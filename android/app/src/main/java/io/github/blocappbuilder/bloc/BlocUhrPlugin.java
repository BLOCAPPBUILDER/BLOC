package io.github.blocappbuilder.bloc;

import android.net.Uri;

import java.nio.charset.StandardCharsets;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataEvent;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.MessageClient;
import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.Node;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;

/**
 * Verbindung zur BLOC-Uhr-App (Wear OS) über die Wear-OS-Verbindung (Data Layer):
 * direkt zwischen Handy und Uhr, ohne Konto und ohne Server.
 *  - senden: Favoriten, BLOCs, Katalog, Timer und Programm als JSON unter /bloc/uhr
 *  - abholen: auf der Uhr eingetragene Sätze und „Training fertig“ (/bloc/satz/…) lesen; sie bleiben liegen
 *  - bestaetigen: erst wenn die App sie gesichert hat, werden genau diese Nachrichten gelöscht
 *  - Ereignis „uhrSatz“: neue Sätze, während die App offen ist
 * Ohne gekoppelte Uhr bleibt alles lokal liegen und geht nirgendwohin.
 */
@CapacitorPlugin(name = "BlocUhr")
public class BlocUhrPlugin extends Plugin implements MessageClient.OnMessageReceivedListener, DataClient.OnDataChangedListener {

    private static final String PFAD_SATZ = "/bloc/satz";

    /** Befehle der Uhr beim Lauf (start, pause, weiter, stopp, abbrechen) gehen als Ereignis „uhrBefehl“ an die App */
    @Override
    public void load() {
        try { Wearable.getMessageClient(getContext()).addListener(this); } catch (Exception ignored) { }
        try { Wearable.getDataClient(getContext()).addListener(this); } catch (Exception ignored) { }
    }

    @Override
    protected void handleOnDestroy() {
        try { Wearable.getMessageClient(getContext()).removeListener(this); } catch (Exception ignored) { }
        try { Wearable.getDataClient(getContext()).removeListener(this); } catch (Exception ignored) { }
    }

    @Override
    public void onDataChanged(DataEventBuffer ereignisse) {
        boolean neu = false, lauf = false;
        for (DataEvent e : ereignisse) {
            String pfad = e.getDataItem().getUri().getPath();
            if (e.getType() == DataEvent.TYPE_CHANGED && pfad != null && pfad.startsWith(PFAD_SATZ)) neu = true;
            if (e.getType() == DataEvent.TYPE_CHANGED && pfad != null && pfad.startsWith(PFAD_LAUF)) lauf = true;
        }
        if (neu) notifyListeners("uhrSatz", new JSObject());
        if (lauf) notifyListeners("uhrLauf", new JSObject());
    }

    @Override
    public void onMessageReceived(MessageEvent e) {
        if (!"/bloc/lauf/befehl".equals(e.getPath())) return;
        JSObject o = new JSObject();
        o.put("befehl", new String(e.getData(), StandardCharsets.UTF_8));
        notifyListeners("uhrBefehl", o, true);
    }

    /** Live-Stand des Laufs (Zeit, km, Pace, Pause) an die verbundene Uhr; kurze Nachricht, wird nicht gespeichert */
    @PluginMethod
    public void laufLive(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("kein json"); return; }
        String pfad = "/bloc/handy".equals(call.getString("pfad")) ? "/bloc/handy" : "/bloc/lauf";   // /bloc/handy: Timer oder Satz-Training vom Handy
        if (pfad.equals("/bloc/lauf")) Sprecher.handyLauf(json.contains("\"lauf\":1"));   // das Handy misst und sagt an: Ansagen der Uhren still
        try {
            byte[] daten = json.getBytes(StandardCharsets.UTF_8);
            Wearable.getNodeClient(getContext()).getConnectedNodes().addOnSuccessListener(knoten -> {
                for (Node n : knoten) Wearable.getMessageClient(getContext()).sendMessage(n.getId(), pfad, daten);
                call.resolve();
            }).addOnFailureListener(x -> call.resolve());
        } catch (Exception e) {
            call.resolve();
        }
    }

    /** Auf dem Handy beginnt ein Training: BLOC auf der gekoppelten Uhr öffnen (nichts passiert ohne Uhr oder ohne Uhr-App) */
    @PluginMethod
    public void uhrOeffnen(PluginCall call) {
        try {
            android.content.Intent i = new android.content.Intent(android.content.Intent.ACTION_VIEW, Uri.parse("bloc-uhr://training"))
                    .addCategory(android.content.Intent.CATEGORY_BROWSABLE);
            new androidx.wear.remote.interactions.RemoteActivityHelper(getContext(), Runnable::run).startRemoteActivity(i, null);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void senden(PluginCall call) {
        String json = call.getString("json");
        if (json == null) { call.reject("kein json"); return; }
        try {
            // Gezippt als Anhang (Asset): ein Datenpaket darf sonst nur rund 100 KB gross sein
            java.io.ByteArrayOutputStream bytes = new java.io.ByteArrayOutputStream();
            try (java.util.zip.GZIPOutputStream gz = new java.util.zip.GZIPOutputStream(bytes)) {
                gz.write(json.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            }
            PutDataMapRequest r = PutDataMapRequest.create("/bloc/uhr");
            r.getDataMap().putAsset("daten", com.google.android.gms.wearable.Asset.createFromBytes(bytes.toByteArray()));
            Wearable.getDataClient(getContext()).putDataItem(r.asPutDataRequest().setUrgent())
                    .addOnSuccessListener(x -> call.resolve())
                    .addOnFailureListener(e -> call.reject("senden fehlgeschlagen"));
        } catch (Exception e) {
            call.reject("keine Uhr-Verbindung");
        }
    }

    private static final String PFAD_LAUF = "/bloc/lauf-uhr";

    /** Läufe und Fahrten, die die Uhr ohne Handy aufgezeichnet hat: { laeufe:[{ uri, json }] } (gezippter Anhang); sie bleiben liegen bis laufWeg */
    @PluginMethod
    public void laeufe(PluginCall call) {
        new Thread(() -> {
            JSArray l = new JSArray();
            try {
                DataClient dc = Wearable.getDataClient(getContext());
                com.google.android.gms.wearable.DataItemBuffer puffer = com.google.android.gms.tasks.Tasks.await(
                        dc.getDataItems(new Uri.Builder().scheme("wear").path(PFAD_LAUF).build(), DataClient.FILTER_PREFIX));
                for (DataItem it : puffer) {
                    com.google.android.gms.wearable.Asset a = DataMapItem.fromDataItem(it).getDataMap().getAsset("lauf");
                    if (a == null) continue;
                    try (java.io.InputStream in = new java.util.zip.GZIPInputStream(com.google.android.gms.tasks.Tasks.await(dc.getFdForAsset(a)).getInputStream())) {
                        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
                        byte[] b = new byte[16384];
                        int n;
                        while ((n = in.read(b)) > 0 && out.size() < 20000000) out.write(b, 0, n);
                        JSObject o = new JSObject();
                        o.put("uri", it.getUri().toString());
                        o.put("json", out.toString("UTF-8"));
                        l.put(o);
                    } catch (Exception ignored) { }
                }
                puffer.release();
            } catch (Exception ignored) { }
            JSObject o = new JSObject();
            o.put("laeufe", l);
            call.resolve(o);
        }).start();
    }

    /** Lauf ist gesichert: auf Uhr und Handy aus der Übertragung löschen */
    @PluginMethod
    public void laufWeg(PluginCall call) {
        try {
            Uri uri = Uri.parse(call.getString("uri", ""));
            if (uri.getPath() != null && uri.getPath().startsWith(PFAD_LAUF)) Wearable.getDataClient(getContext()).deleteDataItems(uri);
        } catch (Exception ignored) { }
        call.resolve();
    }

    @PluginMethod
    public void abholen(PluginCall call) {
        try {
            DataClient dc = Wearable.getDataClient(getContext());
            Uri uri = new Uri.Builder().scheme("wear").path(PFAD_SATZ).build();
            dc.getDataItems(uri, DataClient.FILTER_PREFIX).addOnSuccessListener(puffer -> {
                JSArray l = new JSArray(), uris = new JSArray();
                for (DataItem it : puffer) {
                    String j = DataMapItem.fromDataItem(it).getDataMap().getString("json");
                    if (j == null) continue;
                    l.put(j);
                    uris.put(it.getUri().toString());
                }
                puffer.release();
                JSObject o = new JSObject();
                o.put("saetze", l);
                o.put("uris", uris);
                call.resolve(o);
            }).addOnFailureListener(e -> { JSObject o = new JSObject(); o.put("saetze", new JSArray()); call.resolve(o); });
        } catch (Exception e) {
            JSObject o = new JSObject();
            o.put("saetze", new JSArray());
            call.resolve(o);
        }
    }

    /** Gesicherte Nachrichten löschen: { eintraege:[{ uri, json }] }. Hat die Uhr eine inzwischen korrigiert (anderer Inhalt), bleibt sie für das nächste Abholen liegen. */
    @PluginMethod
    public void bestaetigen(PluginCall call) {
        try {
            JSArray l = call.getArray("eintraege", new JSArray());
            DataClient dc = Wearable.getDataClient(getContext());
            for (int i = 0; i < l.length(); i++) {
                org.json.JSONObject e = l.optJSONObject(i);
                if (e == null) continue;
                Uri uri = Uri.parse(e.optString("uri"));
                String json = e.optString("json");
                if (uri.getPath() == null || !uri.getPath().startsWith(PFAD_SATZ)) continue;
                dc.getDataItem(uri).addOnSuccessListener(it -> {
                    if (it != null && json.equals(DataMapItem.fromDataItem(it).getDataMap().getString("json"))) dc.deleteDataItems(uri);
                });
            }
        } catch (Exception ignored) { }
        call.resolve();
    }
}
