package cn.relief.agency;

import org.junit.Test;

import java.io.ByteArrayInputStream;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.StandardCharsets;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertThrows;

public final class BackupFileTest {
    @Test public void unicodeBackupsRoundTripAndCanIncludeBom() throws Exception {
        String text = "{\"name\":\"海港小猫 🐈\"}";
        assertEquals(text, BackupFile.read(new ByteArrayInputStream(BackupFile.encode(text))));
        assertEquals(text, BackupFile.read(new ByteArrayInputStream(
                ("\uFEFF" + text).getBytes(StandardCharsets.UTF_8))));
    }

    @Test public void malformedAndOversizeFilesAreRejected() {
        assertThrows(CharacterCodingException.class, () ->
                BackupFile.read(new ByteArrayInputStream(new byte[]{(byte)0xC3, 0x28})));
        assertThrows(BackupFile.TooLarge.class, () ->
                BackupFile.read(new ByteArrayInputStream(new byte[BackupFile.MAX_BYTES + 1])));
        assertThrows(BackupFile.TooLarge.class, () ->
                BackupFile.encode("星".repeat(BackupFile.MAX_BYTES / 3 + 1)));
    }

    @Test public void exportUsesPlainJsonNames() {
        String safe = "sra_2026-12-27.json";
        assertEquals(safe, BackupFile.suggestedName(safe));
        assertEquals("relief-agency-save.json", BackupFile.suggestedName("../" + safe));
        assertEquals("relief-agency-save.json", BackupFile.suggestedName("save.html"));
    }
}
