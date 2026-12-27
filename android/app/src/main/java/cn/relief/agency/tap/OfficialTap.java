package cn.relief.agency.tap;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;

import com.taptap.sdk.core.TapTapEventOptions;
import com.taptap.sdk.core.TapTapRegion;
import com.taptap.sdk.core.TapTapSdk;
import com.taptap.sdk.core.TapTapSdkOptions;
import com.taptap.sdk.initializer.api.TapInitCallback;
import com.taptap.sdk.initializer.api.model.ScreenOrientation;
import com.taptap.sdk.kit.internal.callback.TapTapCallback;
import com.taptap.sdk.kit.internal.exception.TapTapException;
import com.taptap.sdk.login.Scopes;
import com.taptap.sdk.login.TapTapAccount;
import com.taptap.sdk.login.TapTapLogin;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;
import java.util.function.BooleanSupplier;

/** Integration with the China-region TapTap SDK, initialized only after consent. */
final class OfficialTap implements TapGateway.Provider {
    private static final Executor DISK = Executors.newSingleThreadExecutor();
    private static boolean initialized;
    private final Activity activity;
    private final String clientId;
    private final String clientToken;
    private final Executor main;
    private TapInitCallback init;
    private CloudVault.Result<String> current;

    OfficialTap(Activity host, String clientId, String clientToken, Executor main) {
        this.activity = host;
        this.clientId = clientId;
        this.clientToken = clientToken;
        this.main = main;
    }

    @Override public boolean configured() {
        return clientId != null && !clientId.trim().isEmpty()
                && clientToken != null && !clientToken.trim().isEmpty();
    }

    private String identity(TapTapAccount account) {
        if (account == null) return null;
        String id = account.getOpenId();
        if (id == null || id.trim().isEmpty()) return null;
        return CloudVault.sha256(("sra.player.v1:" + clientId + ":" + id).getBytes(StandardCharsets.UTF_8));
    }

    @Override public boolean isCurrent(String player) {
        if (!initialized || activity.isDestroyed() || activity.isFinishing()) return false;
        try {
            return player.equals(identity(TapTapLogin.getCurrentTapAccount()));
        } catch (RuntimeException expired) {
            return false;
        }
    }

    @Override public void login(CloudVault.Result<String> reply) {
        current = reply;
        if (initialized) {
            signIn(reply);
            return;
        }
        init = new TapInitCallback() {
            @Override public void onInitSuccess() {
                main.execute(() -> {
                    if (current != reply || init != this) return;
                    removeListener();
                    initialized = true;
                    signIn(reply);
                });
            }
            @Override public void onInitFail(int code, String message) {
                main.execute(() -> {
                    if (init == this) reply.deliver(503, null);
                });
            }
        };
        TapTapSdk.addInitCallback(init);
        TapTapSdkOptions options = new TapTapSdkOptions(clientId, clientToken, TapTapRegion.CN);
        options.setScreenOrientation(ScreenOrientation.PORTRAIT);
        options.setEnableLog(false);
        TapTapSdk.init(activity, options, TapTapEventOptions.builder()
                .enableTapTapEvent(false)
                .autoIAPEventEnabled(false)
                .disableAutoLogDeviceLogin(true)
                .disableReflectionOAID(true)
                .build());
    }

    private void signIn(CloudVault.Result<String> reply) {
        if (current != reply || activity.isFinishing() || activity.isDestroyed()) return;
        try {
            // Reauthorize so changing the player in TapTap cannot reopen a previous save.
            TapTapLogin.logout();
            TapTapLogin.loginWithScopes(activity, new String[]{Scopes.SCOPE_BASIC_INFO},
                    new TapTapCallback<TapTapAccount>() {
                        @Override public void onSuccess(TapTapAccount account) {
                            main.execute(() -> {
                                if (current == reply) reply.deliver(200, identity(account));
                            });
                        }

                        @Override public void onFail(TapTapException error) {
                            main.execute(() -> reply.deliver(503, null));
                        }

                        @Override public void onCancel() {
                            main.execute(() -> reply.deliver(499, null));
                        }
                    });
        } catch (RuntimeException failure) {
            reply.deliver(503, null);
        }
    }

    @Override public void logout() {
        detach();
        if (initialized) TapTapLogin.logout();
    }

    private void removeListener() {
        TapInitCallback cb = init;
        init = null;
        if (cb != null) {
            try { TapTapSdk.removeInitCallback(cb); } catch (RuntimeException ignored) { }
        }
    }

    @Override public void detach() {
        current = null;
        removeListener();
    }

    @Override public CloudVault vault(String player, BooleanSupplier authorized) {
        Context context = activity.getApplicationContext();
        SharedPreferences names = context.getSharedPreferences("sra.installation.slots", Context.MODE_PRIVATE);
        String key = names.getString(player, "");
        if (key == null || !key.matches("[a-f0-9]{16}")) {
            key = UUID.randomUUID().toString().replace("-", "").substring(0, 16);
            if (!names.edit().putString(player, key).commit()) throw new IllegalStateException("Slot unavailable");
        }
        return new CloudVault(context.getCacheDir(), CloudVault.PREFIX + key, player,
                new TapStorage(), main, DISK, authorized);
    }
}
