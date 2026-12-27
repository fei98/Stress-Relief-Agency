package cn.relief.agency.tap;

import org.json.JSONObject;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.function.BooleanSupplier;

import static org.junit.Assert.*;

public final class TapGatewayTest {
    private static final String ALICE = CloudVault.sha256("alice".getBytes(StandardCharsets.UTF_8));
    private static final String BOB = CloudVault.sha256("bob".getBytes(StandardCharsets.UTF_8));

    @Rule public final TemporaryFolder temporary = new TemporaryFolder();

    private final class Stub implements TapGateway.Provider, TapGateway.Clock {
        CloudVault.Result<String> login;
        String account;
        Runnable timeout;
        boolean configured = true;
        int authorizations;

        @Override public boolean configured() { return configured; }
        @Override public void login(CloudVault.Result<String> reply) { authorizations++; login = reply; }
        @Override public void logout() { account = null; }
        @Override public boolean isCurrent(String player) { return player.equals(account); }
        @Override public void detach() { login = null; }

        @Override public CloudVault vault(String player, BooleanSupplier authorized) {
            return new CloudVault(temporary.getRoot(), CloudVault.PREFIX + "test", player,
                    new TapStorage(), Runnable::run, Runnable::run, authorized);
        }

        @Override public void start(Runnable job, long ms) { timeout = job; }
        @Override public void remove(Runnable job) { if (timeout == job) timeout = null; }
    }

    private final Stub stub = new Stub();
    private final TapGateway gateway = new TapGateway(stub, stub);
    private final List<Integer> statuses = new ArrayList<>();
    private final List<JSONObject> bodies = new ArrayList<>();

    private void send(String action, JSONObject input) {
        gateway.request(action, input, (code, body) -> {
            statuses.add(code);
            bodies.add(body);
        });
    }
    private void login() throws Exception { send("login", new JSONObject().put("consent", true)); }

    @Test public void requiresApprovalAndConfiguration() throws Exception {
        send("login", new JSONObject());
        send("login", new JSONObject().put("consent", "true"));
        send("read", new JSONObject().put("player", ALICE));
        stub.configured = false;
        login();
        assertEquals(Arrays.asList(499, 499, 401, 501), statuses);
        assertEquals(0, stub.authorizations);
    }

    @Test public void loginExposesOnlyPseudonymAndRejectsWrongAccount() throws Exception {
        login();
        stub.account = ALICE;
        stub.login.deliver(200, ALICE);
        assertEquals(ALICE, bodies.get(0).getString("player"));
        assertEquals(1, bodies.get(0).length());
        assertNull(stub.timeout);
        stub.account = BOB;
        send("read", new JSONObject().put("player", ALICE));
        stub.account = ALICE;
        send("write", new JSONObject().put("player", ALICE));
        assertEquals(Arrays.asList(200, 401, 401), statuses);
    }

    @Test public void accountChangeDuringAuthorizationIsRejected() throws Exception {
        login();
        stub.account = BOB;
        stub.login.deliver(200, ALICE);
        assertEquals(Collections.singletonList(401), statuses);
        assertEquals(0, bodies.get(0).length());
    }

    @Test public void lateLoginDoesNotResurrectExpiredSession() throws Exception {
        login();
        CloudVault.Result<String> late = stub.login;
        login();
        stub.timeout.run();
        stub.account = ALICE;
        late.deliver(200, ALICE);
        send("read", new JSONObject().put("player", ALICE));
        assertEquals(Arrays.asList(429, 408, 401), statuses);
        login();
        stub.login.deliver(499, null);
        assertEquals(499, statuses.get(3).intValue());
        assertNull(stub.timeout);
    }

    @Test public void logoutAndDestroyDetachPendingSdkCallbacks() throws Exception {
        login();
        CloudVault.Result<String> stale = stub.login;
        send("logout", new JSONObject());
        stub.account = ALICE;
        stale.deliver(200, ALICE);
        send("read", new JSONObject().put("player", ALICE));
        login();
        stale = stub.login;
        gateway.destroy();
        stale.deliver(200, ALICE);
        assertEquals(Arrays.asList(499, 200, 401), statuses);
        assertNull(stub.timeout);
        assertNull(stub.login);
    }

    @Test public void officialSdkErrorsAreTranslated() {
        assertEquals(401, TapStorage.mapFailure(300001));
        assertEquals(503, TapStorage.mapFailure(300002));
        assertEquals(413, TapStorage.mapFailure(400000));
        assertEquals(429, TapStorage.mapFailure(400001));
        assertEquals(409, TapStorage.mapFailure(400002));
        assertEquals(409, TapStorage.mapFailure(400007));
        assertEquals(422, TapStorage.mapFailure(400009));
        assertEquals(503, TapStorage.mapFailure(777));
    }
}
