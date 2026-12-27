package cn.relief.agency.tap;

import org.json.JSONObject;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.IntConsumer;

import static org.junit.Assert.*;

public final class CloudVaultTest {
    private static final String PLAYER = repeat('a', 64);
    private static final String SELF = CloudVault.PREFIX + "0000000000000001";
    private static final String OTHER = CloudVault.PREFIX + "0000000000000002";

    private static String repeat(char value, int count) {
        char[] chars = new char[count];
        Arrays.fill(chars, value);
        return String.valueOf(chars);
    }

    @Rule public final TemporaryFolder temp = new TemporaryFolder();

    private final Offline transport = new Offline();
    private boolean authorized = true;

    private static final class Offline implements CloudVault.Transport {
        final Map<String, CloudVault.Slot> slots = new HashMap<>();
        final Map<String, byte[]> contents = new HashMap<>();
        IntConsumer events;
        CloudVault.Result<byte[]> waiting;
        int puts;
        int reads;
        int creates;
        int listStatus = 200;
        int uploadStatus = 200;
        boolean halt;
        boolean corrupt;
        boolean loseHead;

        @Override public void monitor(IntConsumer failure) { events = failure; }
        @Override public void stop() { events = null; }

        @Override public void list(CloudVault.Result<List<CloudVault.Slot>> cb) {
            cb.deliver(listStatus, new ArrayList<>(slots.values()));
        }

        @Override public void fetch(CloudVault.Slot slot, CloudVault.Result<byte[]> cb) {
            reads++;
            if (halt) { waiting = cb; return; }
            byte[] body = contents.get(slot.uuid);
            cb.deliver(200, corrupt ? new byte[]{1} : body);
        }

        @Override public void put(String id, String name, String meta, File file, CloudVault.Result<String> cb) {
            puts++;
            if (uploadStatus != 200) { cb.deliver(uploadStatus, null); return; }
            if (id == null) {
                creates++;
                id = name;
            } else assertEquals(id, name);
            try {
                byte[] data = Files.readAllBytes(file.toPath());
                contents.put(id, data);
                if (!loseHead) slots.put(id, new CloudVault.Slot(id, "data-" + puts, name, meta, data.length));
                cb.deliver(200, id);
            } catch (IOException e) {
                throw new AssertionError(e);
            }
        }
    }

    private CloudVault vault(String slot) {
        return new CloudVault(temp.getRoot(), slot, PLAYER, transport,
                Runnable::run, Runnable::run, () -> authorized);
    }

    private static JSONObject request(int stars, JSONObject original) throws Exception {
        return new JSONObject().put("player", PLAYER).put("state", new JSONObject().put("stars", stars))
                .put("revision", original == null ? 0 : original.getLong("revision"))
                .put("fingerprint", original == null ? "" : original.getString("fingerprint"));
    }

    private JSONObject run(CloudVault vault, JSONObject payload, int expected) throws Exception {
        List<JSONObject> responses = new ArrayList<>();
        vault.execute(payload != null, payload == null ? new JSONObject().put("player", PLAYER) : payload,
                (code, body) -> {
                    assertEquals(expected, code);
                    responses.add(body);
                });
        assertEquals(1, responses.size());
        assertNull(transport.events);
        assertArrayEquals(new String[0], temp.getRoot().list());
        return responses.get(0);
    }

    @Test public void firstSaveAndUpdateReadBackDataAndReuseOnlyOurSlot() throws Exception {
        CloudVault a = vault(SELF);
        transport.slots.put("other", new CloudVault.Slot("other", "data", "another-game", "{}", 1));
        JSONObject empty = run(a, null, 200);
        assertTrue(empty.isNull("state"));
        assertEquals(0, empty.getInt("revision"));
        JSONObject one = run(a, request(6, empty), 200);
        assertEquals(1, one.getInt("revision"));
        assertEquals(64, one.getString("fingerprint").length());
        assertFalse(one.has("state"));
        assertEquals(1, transport.reads);
        assertEquals(6, run(a, null, 200).getJSONObject("state").getInt("stars"));
        JSONObject two = run(a, request(8, one), 200);
        assertEquals(2, two.getInt("revision"));
        assertEquals(1, transport.creates);
        assertEquals(2, transport.puts);
        assertEquals(8, run(a, null, 200).getJSONObject("state").getInt("stars"));
        assertTrue(transport.slots.containsKey("other"));
    }

    @Test public void staleRevisionOrWrongFingerprintCannotReplaceNewerDevice() throws Exception {
        CloudVault a = vault(SELF);
        CloudVault b = vault(OTHER);
        JSONObject one = run(a, request(5, null), 200);
        run(b, request(8, null), 409);
        run(b, request(8, one).put("fingerprint", repeat('0', 64)), 409);
        assertEquals(1, transport.puts);
        run(b, request(10, one), 200);
        run(a, request(12, one).put("resolve", true), 409);
        assertEquals(10, run(a, null, 200).getJSONObject("state").getInt("stars"));
        assertEquals(2, transport.creates);
    }

    @Test public void aForkRequiresPreviewAndExplicitResolution() throws Exception {
        CloudVault a = vault(SELF);
        CloudVault b = vault(OTHER);
        run(a, request(7, null), 200);
        CloudVault.Slot first = transport.slots.remove(SELF);
        JSONObject remote = run(b, request(13, null), 200);
        transport.slots.put(SELF, first);
        run(a, request(8, remote).put("resolve", true), 409);
        JSONObject preview = run(a, null, 200);
        assertTrue(preview.getBoolean("conflict"));
        assertEquals(13, preview.getJSONObject("state").getInt("stars"));
        run(a, request(8, preview), 409);
        JSONObject selected = run(a, request(8, preview).put("resolve", true), 200);
        assertEquals(2, selected.getInt("revision"));
        assertFalse(run(b, null, 200).optBoolean("conflict"));
        assertEquals(8, run(b, null, 200).getJSONObject("state").getInt("stars"));
    }

    @Test public void aNewForkAfterPreviewForcesAnotherDecision() throws Exception {
        CloudVault a = vault(SELF);
        CloudVault b = vault(OTHER);
        run(a, request(7, null), 200);
        CloudVault.Slot first = transport.slots.remove(SELF);
        run(b, request(13, null), 200);
        transport.slots.put(SELF, first);
        JSONObject preview = run(a, null, 200);
        Map<String, CloudVault.Slot> previous = new HashMap<>(transport.slots);
        transport.slots.clear();
        run(vault(CloudVault.PREFIX + "3"), request(20, null), 200);
        transport.slots.putAll(previous);
        run(a, request(8, preview).put("resolve", true), 409);
        assertEquals(3, transport.puts);
    }

    @Test public void archiveForAnotherAccountEvenWithValidDigestIsRejected() throws Exception {
        CloudVault a = vault(SELF);
        run(a, request(2, null), 200);
        CloudVault wrongPlayer = new CloudVault(temp.getRoot(), OTHER, repeat('b', 64), transport,
                Runnable::run, Runnable::run, () -> true);
        List<Integer> out = new ArrayList<>();
        wrongPlayer.execute(false, new JSONObject().put("player", repeat('b', 64)), (c, body) -> out.add(c));
        assertEquals(Arrays.asList(422), out);
        run(a, request(3, null).put("player", "somebody-else"), 401);
        assertEquals(1, transport.puts);
    }

    @Test public void invalidHeadersAndTooLargeDataAreStoppedBeforeReplacement() throws Exception {
        CloudVault a = vault(SELF);
        run(a, request(4, null).put("revision", "0"), 422);
        run(a, request(4, null).put("state", "{}"), 422);
        run(a, request(4, null).put("state", new JSONObject()
                .put("value", repeat('x', CloudVault.MAX_BYTES))), 413);
        assertEquals(0, transport.puts);
        transport.slots.put(SELF, new CloudVault.Slot("bad", "f", SELF, "{}", 8));
        run(a, null, 422);
        run(a, request(4, null), 422);
        transport.slots.clear();
        run(a, request(5, null), 200);
        CloudVault.Slot slot = transport.slots.get(SELF);
        transport.slots.put(SELF, new CloudVault.Slot(SELF, slot.file, SELF,
                slot.metadata, CloudVault.MAX_BYTES + 1L));
        int fetches = transport.reads;
        run(a, null, 413);
        assertEquals(fetches, transport.reads);
    }

    @Test public void writeRequiresSuccessfulReadback() throws Exception {
        CloudVault a = vault(SELF);
        transport.loseHead = true;
        run(a, request(1, null), 409);
        transport.loseHead = false;
        transport.corrupt = true;
        run(a, request(2, null), 422);
        transport.corrupt = false;
        transport.uploadStatus = 503;
        run(a, request(3, run(a, null, 200)), 503);
        transport.listStatus = 503;
        run(a, null, 503);
    }

    @Test public void logoutAndDuplicateCallbacksCannotDeliverAnOldDownload() throws Exception {
        CloudVault a = vault(SELF);
        run(a, request(3, null), 200);
        transport.halt = true;
        List<Integer> out = new ArrayList<>();
        JSONObject input = new JSONObject().put("player", PLAYER);
        a.execute(false, input, (status, body) -> out.add(status));
        CloudVault.Result<byte[]> delayed = transport.waiting;
        a.execute(false, input, (status, body) -> out.add(status));
        a.cancel();
        delayed.deliver(200, transport.contents.get(SELF));
        assertEquals(Arrays.asList(429, 499), out);
        a.execute(false, input, (status, body) -> out.add(status));
        authorized = false;
        transport.waiting.deliver(200, transport.contents.get(SELF));
        assertEquals(Arrays.asList(429, 499, 401), out);
    }

    @Test public void canceledWritesRemoveStagingFilesBeforeSdkIsCalled() throws Exception {
        List<Runnable> work = new ArrayList<>();
        CloudVault a = new CloudVault(temp.getRoot(), SELF, PLAYER, transport,
                Runnable::run, work::add, () -> authorized);
        List<Integer> out = new ArrayList<>();
        a.execute(true, request(1, null), (status, body) -> out.add(status));
        a.cancel();
        work.remove(0).run();
        assertEquals(Arrays.asList(499), out);
        assertEquals(0, transport.puts);
        assertArrayEquals(new String[0], temp.getRoot().list());
    }
}
