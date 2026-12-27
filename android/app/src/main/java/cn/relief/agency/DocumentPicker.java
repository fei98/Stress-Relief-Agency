package cn.relief.agency;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.CharacterCodingException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** User-selected, single-use document access. No permanent filesystem grants. */
final class DocumentPicker {
    interface Reply { void finish(int status, JSONObject body); }

    private static final int DOCUMENT_REQUEST = 1407;
    private final Activity activity;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private Reply pending;
    private byte[] exportBytes;

    DocumentPicker(Activity activity) {
        this.activity = activity;
    }

    void select(boolean exporting, JSONObject payload, Reply reply) {
        if (pending != null) {
            reply.finish(409, new JSONObject());
            return;
        }
        pending = reply;
        Intent intent = new Intent(exporting ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE);
        try {
            if (exporting) {
                exportBytes = BackupFile.encode(payload.getString("text"));
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, BackupFile.suggestedName(payload.optString("name")));
            } else {
                intent.setType("*/*");
                intent.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{
                        "application/json", "application/octet-stream", "text/plain", "text/json"
                });
            }
            activity.startActivityForResult(intent, DOCUMENT_REQUEST);
        } catch (BackupFile.TooLarge e) {
            finish(413, new JSONObject());
        } catch (JSONException e) {
            finish(400, new JSONObject());
        } catch (ActivityNotFoundException | SecurityException e) {
            finish(503, new JSONObject());
        }
    }

    void onResult(int request, int status, Intent data) {
        if (request != DOCUMENT_REQUEST || pending == null) return;
        if (status != Activity.RESULT_OK) {
            finish(499, new JSONObject());
            return;
        }
        Uri uri = data == null ? null : data.getData();
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) {
            finish(400, new JSONObject());
            return;
        }
        byte[] bytes = exportBytes;
        worker.execute(() -> transfer(uri, bytes));
    }

    private void transfer(Uri uri, byte[] bytes) {
        ContentResolver resolver = activity.getContentResolver();
        JSONObject body = new JSONObject();
        int status;
        try {
            if (bytes != null) {
                try (OutputStream stream = resolver.openOutputStream(uri, "wt")) {
                    if (stream == null) throw new IOException("No output stream");
                    stream.write(bytes);
                }
            } else {
                try (InputStream stream = resolver.openInputStream(uri)) {
                    if (stream == null) throw new IOException("No input stream");
                    body.put("text", BackupFile.read(stream));
                }
            }
            status = 200;
        } catch (BackupFile.TooLarge e) {
            status = 413;
        } catch (CharacterCodingException e) {
            status = 422;
        } catch (IOException | RuntimeException | JSONException e) {
            status = 500;
        }
        final int result = status;
        activity.runOnUiThread(() -> finish(result, result == 200 ? body : new JSONObject()));
    }

    private void finish(int status, JSONObject body) {
        Reply reply = pending;
        pending = null;
        exportBytes = null;
        if (reply != null) reply.finish(status, body);
    }

    void destroy() {
        pending = null;
        exportBytes = null;
        worker.shutdownNow();
    }
}
