package com.mentorapp.dev;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.*;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.*;

@CapacitorPlugin(name = "MentorPdf")
public class MentorPdfPlugin extends Plugin {
    @PluginMethod
    public void exportPdf(PluginCall call) {
        String action = call.getString("action", "");
        String name = call.getString("name", "Rapor.pdf").replaceAll("[^\\p{L}0-9_.-]", "_");
        String data = call.getString("data", "");
        if (!name.endsWith(".pdf") || !data.startsWith("JVBERi0") || data.length() > 32000000) {
            call.reject("PDF geçersiz veya çok büyük.");
            return;
        }
        try {
            if ("save".equals(action)) {
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .setType("application/pdf").addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(Intent.EXTRA_TITLE, name);
                startActivityForResult(call, save, "saveDocument");
                return;
            }
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            if ("print".equals(action)) {
                getActivity().runOnUiThread(() -> {
                    try {
                        PrintManager manager = getActivity().getSystemService(PrintManager.class);
                        manager.print(name, new ReportAdapter(bytes, name), null);
                        call.resolve();
                    } catch (RuntimeException e) {
                        call.reject("Yazdırma ekranı açılamadı.", e);
                    }
                });
            } else if ("share".equals(action)) {
                File dir = new File(getContext().getCacheDir(), "reports");
                dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) {
                    if (f.lastModified() < System.currentTimeMillis() - 86400000L) f.delete();
                }
                File pdf = File.createTempFile("Mentor-", ".pdf", dir);
                try (OutputStream out = new FileOutputStream(pdf)) { out.write(bytes); }
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", pdf, name);
                Intent share = new Intent(Intent.ACTION_SEND).setType("application/pdf")
                    .putExtra(Intent.EXTRA_STREAM, uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(Intent.createChooser(share, "PDF paylaş"));
                call.resolve();
            } else call.reject("Bilinmeyen PDF işlemi.");
        } catch (Exception e) {
            call.reject("PDF işlemi başlatılamadı.", e);
        }
    }

    @ActivityCallback
    private void saveDocument(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            JSObject response = new JSObject();
            response.put("cancelled", true);
            call.resolve(response);
            return;
        }
        Uri uri = result.getData().getData();
        getBridge().execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                if (out == null) throw new IOException();
                out.write(Base64.decode(call.getString("data"), Base64.DEFAULT));
            } catch (Exception e) {
                call.reject("Dosya kaydedilemedi.", e);
                return;
            }
            call.resolve();
        });
    }

    private static class ReportAdapter extends PrintDocumentAdapter {
        private final byte[] data;
        private final String name;

        ReportAdapter(byte[] data, String name) {
            this.data = data;
            this.name = name;
        }

        @Override
        public void onLayout(PrintAttributes previous, PrintAttributes current, CancellationSignal signal,
                             LayoutResultCallback callback, Bundle extras) {
            if (signal.isCanceled()) callback.onLayoutCancelled();
            else callback.onLayoutFinished(new PrintDocumentInfo.Builder(name)
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN).build(), false);
        }

        @Override
        public void onWrite(PageRange[] ranges, ParcelFileDescriptor destination, CancellationSignal signal,
                            WriteResultCallback callback) {
            new Thread(() -> {
                try (OutputStream out = new ParcelFileDescriptor.AutoCloseOutputStream(destination)) {
                    if (!signal.isCanceled()) out.write(data);
                } catch (IOException e) {
                    callback.onWriteFailed("PDF yazdırılamadı.");
                    return;
                }
                if (signal.isCanceled()) callback.onWriteCancelled();
                else callback.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
            }).start();
        }
    }
}
