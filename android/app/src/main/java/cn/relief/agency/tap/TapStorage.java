package cn.relief.agency.tap;

import com.taptap.sdk.cloudsave.ArchiveData;
import com.taptap.sdk.cloudsave.ArchiveMetadata;
import com.taptap.sdk.cloudsave.TapTapCloudSave;
import com.taptap.sdk.cloudsave.internal.TapCloudSaveCallback;
import com.taptap.sdk.cloudsave.internal.TapCloudSaveRequestCallback;
import com.taptap.sdk.cloudsave.internal.TapCloudSaveResultCode;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.IntConsumer;

/** Maps the native cloud-save API to a single completion per operation. */
final class TapStorage implements CloudVault.Transport {
    private TapCloudSaveCallback listener;

    static int mapFailure(int code) {
        switch (code) {
            case TapCloudSaveResultCode.NEED_LOGIN: return 401;
            case 400000: return 413;
            case 400001: return 429;
            case 400002:
            case 400007: return 409;
            case 400009: return 422;
            default: return 503;
        }
    }

    @Override public void monitor(IntConsumer failure) {
        listener = code -> {
            if (code == TapCloudSaveResultCode.NEED_LOGIN || code == TapCloudSaveResultCode.INIT_FAIL) {
                failure.accept(mapFailure(code));
            }
        };
        TapTapCloudSave.registerCloudSaveCallback(listener);
    }

    @Override public void stop() {
        TapCloudSaveCallback saved = listener;
        listener = null;
        if (saved != null) TapTapCloudSave.unregisterCloudSaveCallback(saved);
    }

    private static class Result<T> implements TapCloudSaveRequestCallback {
        private final AtomicBoolean delivered = new AtomicBoolean(false);
        private final CloudVault.Result<T> target;

        Result(CloudVault.Result<T> target) { this.target = target; }

        void complete(int status, T result) {
            if (delivered.compareAndSet(false, true)) target.deliver(status, result);
        }

        @Override public void onRequestError(int error, String ignored) { complete(mapFailure(error), null); }
        @Override public void onArchiveCreated(ArchiveData entry) { complete(503, null); }
        @Override public void onArchiveUpdated(ArchiveData entry) { complete(503, null); }
        @Override public void onArchiveDeleted(ArchiveData entry) { complete(503, null); }
        @Override public void onArchiveCoverResult(byte[] data) { complete(503, null); }
        @Override public void onArchiveDataResult(byte[] data) { complete(503, null); }
        @Override public void onArchiveListResult(List<ArchiveData> data) { complete(503, null); }
    }

    @Override public void list(CloudVault.Result<List<CloudVault.Slot>> reply) {
        TapTapCloudSave.getArchiveList(new Result<List<CloudVault.Slot>>(reply) {
            @Override public void onArchiveListResult(List<ArchiveData> archives) {
                if (archives == null) { complete(503, null); return; }
                List<CloudVault.Slot> slots = new ArrayList<>();
                for (ArchiveData a : archives) {
                    if (a == null) { complete(422, null); return; }
                    slots.add(new CloudVault.Slot(a.getUuid(), a.getFileId(), a.getName(),
                            a.getExtra(), a.getSaveSize()));
                }
                complete(200, slots);
            }
        });
    }

    @Override public void fetch(CloudVault.Slot slot, CloudVault.Result<byte[]> reply) {
        TapTapCloudSave.getArchiveData(slot.uuid, slot.file, new Result<byte[]>(reply) {
            @Override public void onArchiveDataResult(byte[] data) { complete(200, data); }
        });
    }

    @Override public void put(String uuid, String name, String metadata, File data,
                              CloudVault.Result<String> reply) {
        ArchiveMetadata info = new ArchiveMetadata.Builder().setName(name)
                .setSummary("解压事务所 · 委托簿").setExtra(metadata).setPlaytime(0).build();
        Result<String> output = new Result<String>(reply) {
            @Override public void onArchiveCreated(ArchiveData a) {
                if (uuid == null && a != null) complete(200, a.getUuid());
                else complete(503, null);
            }
            @Override public void onArchiveUpdated(ArchiveData a) {
                if (uuid != null && a != null) complete(200, a.getUuid());
                else complete(503, null);
            }
        };
        if (uuid == null) TapTapCloudSave.createArchive(info, data.getAbsolutePath(), null, output);
        else TapTapCloudSave.updateArchive(uuid, info, data.getAbsolutePath(), null, output);
    }
}
