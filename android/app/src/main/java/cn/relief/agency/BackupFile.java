package cn.relief.agency;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

/** The game validates the schema after the host has bounded and decoded the file. */
final class BackupFile {
    static final int MAX_BYTES = 1024 * 1024;

    static final class TooLarge extends IOException {}

    static String suggestedName(String name) {
        if (!name.matches("[A-Za-z0-9][A-Za-z0-9_-]{0,95}\\.json")) {
            return "relief-agency-save.json";
        }
        return name;
    }

    static byte[] encode(String text) throws TooLarge {
        if (text.length() > MAX_BYTES) throw new TooLarge();
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        if (bytes.length > MAX_BYTES) throw new TooLarge();
        return bytes;
    }

    static String read(InputStream in) throws IOException {
        byte[] chunk = new byte[8192];
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        int count;
        while ((count = in.read(chunk)) != -1) {
            if (bytes.size() + count > MAX_BYTES) throw new TooLarge();
            bytes.write(chunk, 0, count);
        }
        String decoded = StandardCharsets.UTF_8.newDecoder()
                .decode(ByteBuffer.wrap(bytes.toByteArray())).toString();
        return decoded.startsWith("\uFEFF") ? decoded.substring(1) : decoded;
    }
}
