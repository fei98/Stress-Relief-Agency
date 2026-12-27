package cn.relief.agency.tap;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.function.BooleanSupplier;
import java.util.function.IntConsumer;

/** One signed-in user's archives. All state transitions occur on the caller's serial dispatcher. */
final class CloudVault {
    static final String PREFIX = "sra_v3_";
    static final int MAX_BYTES = 2 * 1024 * 1024;
    private static final long MAX_INTEGER = 9007199254740991L;
    private static final String FORMAT = "sra-cloud-v1";

    interface Result<T> {
        void deliver(int status, T value);
    }

    interface Transport {
        void monitor(IntConsumer failure);
        void stop();
        void list(Result<List<Slot>> reply);
        void fetch(Slot slot, Result<byte[]> reply);
        void put(String uuid, String name, String metadata, File data, Result<String> reply);
    }

    static final class Slot {
        final String uuid;
        final String file;
        final String name;
        final String metadata;
        final long size;

        Slot(String uuid, String file, String name, String metadata, long size) {
            this.uuid = uuid;
            this.file = file;
            this.name = name;
            this.metadata = metadata;
            this.size = size;
        }
    }

    static String sha256(byte[] bytes) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(bytes);
            StringBuilder hex = new StringBuilder(64);
            for (byte b : digest) {
                hex.append(Character.forDigit((b >> 4) & 15, 16));
                hex.append(Character.forDigit(b & 15, 16));
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException unavailable) {
            throw new IllegalStateException(unavailable);
        }
    }

    private static long integer(JSONObject value, String key) throws JSONException {
        Object n = value.get(key);
        if (!(n instanceof Long) && !(n instanceof Integer)) throw new JSONException("Invalid counter");
        long result = ((Number)n).longValue();
        if (result < 0 || result > MAX_INTEGER) throw new JSONException("Invalid counter");
        return result;
    }

    private static final class Version {
        final long revision;
        final long at;
        final String fingerprint;

        Version(long revision, long at, String fingerprint) {
            this.revision = revision;
            this.at = at;
            this.fingerprint = fingerprint;
        }

        static Version parse(String metadata) throws JSONException {
            if (metadata == null || metadata.length() > 1024) throw new JSONException("Invalid header");
            JSONObject json = new JSONObject(metadata);
            long rev = integer(json, "revision");
            long at = integer(json, "at");
            String hash = json.getString("fingerprint");
            if (rev == 0 || at == 0 || !hash.matches("[a-f0-9]{64}")) throw new JSONException("Invalid version");
            return new Version(rev, at, hash);
        }

        JSONObject json() throws JSONException {
            return new JSONObject().put("revision", revision).put("at", at).put("fingerprint", fingerprint);
        }

        boolean matches(JSONObject base) throws JSONException {
            return revision == integer(base, "revision") && fingerprint.equals(base.get("fingerprint"));
        }
    }

    private static final class Catalog {
        Slot own;
        Slot latest;
        Version head = new Version(0, 0, "");
        final List<String> candidates = new ArrayList<>();

        Catalog(List<Slot> list, String name) throws JSONException {
            if (list == null) throw new JSONException("Missing list");
            for (Slot slot : list) {
                if (slot == null || slot.name == null || !slot.name.startsWith(PREFIX)) continue;
                if (slot.uuid == null || slot.uuid.isEmpty() || slot.file == null || slot.file.isEmpty())
                    throw new JSONException("Invalid slot");
                Version version = Version.parse(slot.metadata);
                boolean local = name.equals(slot.name);
                if (local) {
                    if (own != null) throw new JSONException("Duplicate slot");
                    own = slot;
                }
                if (version.revision < head.revision) continue;
                boolean newer = version.revision > head.revision;
                if (newer) candidates.clear();
                if (!candidates.contains(version.fingerprint)) candidates.add(version.fingerprint);
                // With a fork, show a different device's branch beside the local save.
                if (newer || latest == null || (!local && (name.equals(latest.name)
                        || version.fingerprint.compareTo(head.fingerprint) > 0))) {
                    latest = slot;
                    head = version;
                }
            }
            Collections.sort(candidates);
        }

        boolean forked() { return candidates.size() > 1; }
    }

    private final File cache;
    private final String slotName;
    private final String player;
    private final Transport transport;
    private final Executor main;
    private final Executor worker;
    private final BooleanSupplier authorized;
    private List<String> reviewed = Collections.emptyList();
    private Job current;

    CloudVault(File cache, String slotName, String player, Transport transport, Executor main,
               Executor worker, BooleanSupplier authorized) {
        this.cache = cache;
        this.slotName = slotName;
        this.player = player;
        this.transport = transport;
        this.main = main;
        this.worker = worker;
        this.authorized = authorized;
    }

    void execute(boolean write, JSONObject payload, Result<JSONObject> reply) {
        if (current != null) {
            reply.deliver(429, new JSONObject());
            return;
        }
        if (!player.equals(payload.opt("player"))) {
            reply.deliver(401, new JSONObject());
            return;
        }
        current = new Job(write ? payload : null, reply);
        current.begin();
    }

    void cancel() {
        if (current != null) current.fail(499);
    }

    private final class Job {
        final JSONObject request;
        final Result<JSONObject> reply;
        File temporary;
        Version pending;
        String uploaded;

        Job(JSONObject request, Result<JSONObject> reply) {
            this.request = request;
            this.reply = reply;
        }

        void finish(int status, JSONObject body) {
            if (current != this) return;
            current = null;
            try { transport.stop(); } catch (RuntimeException ignored) { }
            if (temporary != null) temporary.delete();
            reply.deliver(status, body);
        }

        void fail(int status) { finish(status, new JSONObject()); }

        boolean valid() {
            if (current != this) return false;
            if (authorized.getAsBoolean()) return true;
            fail(401);
            return false;
        }

        void begin() {
            if (!valid()) return;
            try {
                transport.monitor(status -> main.execute(() -> fail(status)));
                if (valid()) list();
            } catch (RuntimeException unavailable) {
                fail(503);
            }
        }

        void list() {
            transport.list((status, slots) -> main.execute(() -> {
                if (!valid()) return;
                if (status != 200) { fail(status); return; }
                try {
                    Catalog catalog = new Catalog(slots, slotName);
                    if (uploaded != null) {
                        if (catalog.forked() || catalog.latest == null
                                || !uploaded.equals(catalog.latest.uuid)
                                || !pending.fingerprint.equals(catalog.head.fingerprint)) {
                            fail(409);
                            return;
                        }
                        download(catalog);
                    } else if (request == null) {
                        if (catalog.latest == null) {
                            reviewed = Collections.emptyList();
                            finish(200, catalog.head.json().put("state", JSONObject.NULL));
                        } else download(catalog);
                    } else if (!catalog.head.matches(request)
                            || (catalog.forked() && (!Boolean.TRUE.equals(request.opt("resolve"))
                            || !reviewed.equals(catalog.candidates)))) {
                        fail(409);
                    } else {
                        prepare(catalog);
                    }
                } catch (JSONException badData) {
                    fail(422);
                } catch (RuntimeException unavailable) {
                    fail(503);
                }
            }));
        }

        void download(Catalog catalog) {
            Slot slot = catalog.latest;
            if (slot.size > MAX_BYTES) { fail(413); return; }
            transport.fetch(slot, (status, bytes) -> main.execute(() -> {
                if (!valid()) return;
                if (status != 200) { fail(status); return; }
                if (bytes == null || bytes.length == 0) { fail(422); return; }
                if (bytes.length > MAX_BYTES) { fail(413); return; }
                worker.execute(() -> verify(catalog, bytes));
            }));
        }

        void verify(Catalog catalog, byte[] bytes) {
            try {
                Version h = catalog.head;
                if (!h.fingerprint.equals(sha256(bytes))) throw new JSONException("Content changed");
                String text = StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(bytes)).toString();
                JSONObject data = new JSONObject(text);
                if (!FORMAT.equals(data.get("format")) || !player.equals(data.get("player"))
                        || integer(data, "revision") != h.revision || integer(data, "at") != h.at) {
                    throw new JSONException("Wrong archive");
                }
                JSONObject state = data.getJSONObject("state");
                JSONObject body = h.json();
                if (request == null) body.put("state", state);
                if (catalog.forked()) body.put("conflict", true);
                main.execute(() -> {
                    if (!valid()) return;
                    reviewed = catalog.candidates;
                    finish(200, body);
                });
            } catch (JSONException | CharacterCodingException malformed) {
                main.execute(() -> fail(422));
            }
        }

        void prepare(Catalog catalog) {
            if (catalog.head.revision >= MAX_INTEGER || !(request.opt("state") instanceof JSONObject)) {
                fail(422);
                return;
            }
            worker.execute(() -> {
                File staging = null;
                try {
                    long revision = 1 + catalog.head.revision;
                    long at = System.currentTimeMillis();
                    JSONObject document = new JSONObject().put("format", FORMAT).put("player", player)
                            .put("revision", revision).put("at", at).put("state", request.getJSONObject("state"));
                    byte[] bytes = document.toString().getBytes(StandardCharsets.UTF_8);
                    if (bytes.length > MAX_BYTES) { main.execute(() -> fail(413)); return; }
                    Version version = new Version(revision, at, sha256(bytes));
                    staging = File.createTempFile("sra-vault-", ".json", cache);
                    Files.write(staging.toPath(), bytes);
                    File prepared = staging;
                    main.execute(() -> upload(catalog, version, prepared));
                } catch (JSONException malformed) {
                    main.execute(() -> fail(422));
                } catch (IOException | RuntimeException failure) {
                    if (staging != null) staging.delete();
                    main.execute(() -> fail(503));
                }
            });
        }

        void upload(Catalog catalog, Version version, File file) {
            if (!valid()) { file.delete(); return; }
            temporary = file;
            pending = version;
            String own = catalog.own == null ? null : catalog.own.uuid;
            try {
                transport.put(own, slotName, version.json().toString(), file, (status, uuid) -> main.execute(() -> {
                    if (!valid()) return;
                    if (status != 200) { fail(status); return; }
                    if (uuid == null || uuid.isEmpty() || (own != null && !own.equals(uuid))) {
                        fail(409);
                        return;
                    }
                    uploaded = uuid;
                    try { list(); } catch (RuntimeException unavailable) { fail(503); }
                }));
            } catch (JSONException malformed) {
                fail(422);
            } catch (RuntimeException unavailable) {
                fail(503);
            }
        }
    }
}
