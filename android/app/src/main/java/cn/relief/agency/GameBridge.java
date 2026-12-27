package cn.relief.agency;

import android.app.Activity;
import android.net.Uri;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebView;

import cn.relief.agency.tap.TapGateway;

import org.json.JSONException;
import org.json.JSONObject;

/** Only the trusted top-level document receives a private MessagePort. */
final class GameBridge extends WebMessagePort.WebMessageCallback {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String ENTRY = ORIGIN + "/index.html";
    private final TapGateway tap;
    private final DocumentPicker picker;
    private final WebView game;
    private final WebMessagePort channel;
    private boolean closed;

    GameBridge(Activity host, WebView game, DocumentPicker picker) {
        this.game = game;
        this.picker = picker;
        tap = new TapGateway(host, BuildConfig.TAP_CLIENT_ID, BuildConfig.TAP_CLIENT_TOKEN);
        WebMessagePort[] ports = game.createWebMessageChannel();
        channel = ports[0];
        channel.setWebMessageCallback(this);
        game.postWebMessage(new WebMessage("sra-bridge-v1", new WebMessagePort[]{ports[1]}), Uri.parse(ORIGIN));
    }

    @Override public void onMessage(WebMessagePort port, WebMessage message) {
        if (closed || !ENTRY.equals(game.getUrl())) return;
        String text = message.getData();
        if (text == null || text.length() > 3 * BackupFile.MAX_BYTES) return;
        String id = null;
        try {
            JSONObject request = new JSONObject(text);
            id = request.getString("id");
            if (!id.matches("[A-Za-z0-9._-]{1,96}")) return;
            final String requestId = id;
            String action = request.getString("action");
            JSONObject payload = request.optJSONObject("payload");
            if (payload == null) payload = new JSONObject();
            switch (action) {
                case "capabilities":
                    JSONObject caps = new JSONObject()
                            .put("android", true)
                            .put("configured", tap.configured())
                            .put("files", true)
                            .put("version", BuildConfig.VERSION_NAME);
                    reply(requestId, 200, caps);
                    break;
                case "export":
                case "import":
                    picker.select(action.equals("export"), payload,
                            (status, body) -> reply(requestId, status, body));
                    break;
                case "login":
                case "read":
                case "write":
                case "logout":
                    tap.request(action, payload, (status, body) -> reply(requestId, status, body));
                    break;
                default:
                    reply(requestId, 400, new JSONObject());
            }
        } catch (JSONException e) {
            if (id != null) reply(id, 400, new JSONObject());
        } catch (RuntimeException e) {
            if (id != null) reply(id, 500, new JSONObject());
        }
    }

    private void reply(String id, int status, JSONObject body) {
        if (closed || !ENTRY.equals(game.getUrl())) return;
        try {
            JSONObject envelope = new JSONObject().put("id", id).put("status", status)
                    .put("body", body == null ? new JSONObject() : body);
            channel.postMessage(new WebMessage(envelope.toString()));
        } catch (JSONException | IllegalStateException ignored) {
            // A document may disappear during an SDK or picker operation.
        }
    }

    void close() {
        if (closed) return;
        closed = true;
        channel.close();
        tap.destroy();
    }
}
