package cn.relief.agency.tap;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;

import org.json.JSONException;
import org.json.JSONObject;

import java.util.concurrent.Executor;
import java.util.function.BooleanSupplier;

/** Main-thread bridge for explicit account operations. SDK credentials remain in native code. */
public final class TapGateway {
    public interface Reply {
        void finish(int status, JSONObject body);
    }

    interface Provider {
        boolean configured();
        void login(CloudVault.Result<String> reply);
        void logout();
        void detach();
        boolean isCurrent(String player);
        CloudVault vault(String player, BooleanSupplier authorized);
    }

    interface Clock {
        void start(Runnable job, long delayMs);
        void remove(Runnable job);
    }

    private final Provider provider;
    private final Clock clock;
    private String player;
    private CloudVault vault;
    private Call pending;
    private boolean closed;

    public TapGateway(Activity host, String clientId, String clientToken) {
        Handler main = new Handler(Looper.getMainLooper());
        Executor dispatch = command -> main.post(command);
        provider = new OfficialTap(host, clientId, clientToken, dispatch);
        clock = new Clock() {
            @Override public void start(Runnable job, long delayMs) { main.postDelayed(job, delayMs); }
            @Override public void remove(Runnable job) { main.removeCallbacks(job); }
        };
    }

    TapGateway(Provider provider, Clock clock) {
        this.provider = provider;
        this.clock = clock;
    }

    public boolean configured() {
        return provider.configured();
    }

    private boolean active(String expected) {
        return !closed && expected.equals(player) && provider.isCurrent(expected);
    }

    private void clearSession() {
        player = null;
        CloudVault old = vault;
        vault = null;
        if (old != null) old.cancel();
    }

    public void request(String action, JSONObject payload, Reply callback) {
        if (closed) { callback.finish(499, new JSONObject()); return; }
        if ("logout".equals(action)) {
            abort();
            clearSession();
            try {
                provider.logout();
                callback.finish(200, new JSONObject());
            } catch (RuntimeException unavailable) {
                callback.finish(503, new JSONObject());
            }
            return;
        }
        if (!configured()) { callback.finish(501, new JSONObject()); return; }
        if (pending != null) { callback.finish(429, new JSONObject()); return; }
        if (payload == null || action == null) { callback.finish(422, new JSONObject()); return; }
        boolean login = "login".equals(action);
        if (login && !Boolean.TRUE.equals(payload.opt("consent"))) {
            callback.finish(499, new JSONObject());
            return;
        }
        if (!login && !"read".equals(action) && !"write".equals(action)) {
            callback.finish(422, new JSONObject());
            return;
        }
        Call call = new Call(callback, login);
        pending = call;
        clock.start(call, login ? 120000 : 45000);
        try {
            if (login) {
                clearSession();
                provider.login(call::authorize);
            } else if (vault == null || !player.equals(payload.opt("player")) || !active(player)) {
                call.finish(401, new JSONObject());
            } else {
                vault.execute("write".equals(action), payload, call::archive);
            }
        } catch (RuntimeException failure) {
            call.finish(503, new JSONObject());
        }
    }

    public void destroy() {
        if (closed) return;
        closed = true;
        abort();
        clearSession();
        provider.detach();
    }

    private void abort() {
        if (pending != null) pending.finish(499, new JSONObject());
    }

    private final class Call implements Runnable {
        final Reply callback;
        final boolean login;

        Call(Reply callback, boolean login) {
            this.callback = callback;
            this.login = login;
        }

        @Override public void run() {
            finish(408, new JSONObject());
        }

        void authorize(int status, String key) {
            if (pending != this || closed) return;
            if (status != 200) { finish(status, new JSONObject()); return; }
            try {
                if (key == null || !key.matches("[0-9a-f]{64}") || !provider.isCurrent(key)) {
                    finish(401, new JSONObject());
                    return;
                }
                player = key;
                vault = provider.vault(key, () -> active(key));
                finish(200, new JSONObject().put("player", key));
            } catch (RuntimeException | JSONException failure) {
                finish(503, new JSONObject());
            }
        }

        void archive(int status, JSONObject body) {
            if (pending != this) return;
            if (status == 200 && (player == null || !active(player))) {
                finish(401, new JSONObject());
                return;
            }
            finish(status, body);
        }

        void finish(int status, JSONObject body) {
            if (pending != this) return;
            pending = null;
            clock.remove(this);
            if (login) provider.detach();
            if (status == 401 || (login && status != 200)) clearSession();
            else if (status == 408 && vault != null) vault.cancel();
            if (!closed) callback.finish(status, body);
        }
    }
}
