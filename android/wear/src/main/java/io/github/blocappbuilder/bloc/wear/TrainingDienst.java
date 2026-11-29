package io.github.blocappbuilder.bloc.wear;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;
import androidx.wear.ongoing.OngoingActivity;
import androidx.wear.ongoing.Status;

/**
 * Läuft nur während eines Trainings auf der Uhr: hält die App wach, wenn das Display dunkel ist (Zeit, Vibration, Puls),
 * und zeigt auf dem Zifferblatt ein BLOC-Symbol; ein Tipp öffnet das Training wieder.
 */
public class TrainingDienst extends Service {
    private static final String KANAL = "training";
    private PowerManager.WakeLock wach;

    static void starten(Context c, String text, boolean gps) {
        try { c.startForegroundService(new Intent(c, TrainingDienst.class).putExtra("text", text).putExtra("gps", gps)); } catch (Exception ignored) { }
    }
    static void beenden(Context c) { c.stopService(new Intent(c, TrainingDienst.class)); }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        String text = i != null && i.getStringExtra("text") != null ? i.getStringExtra("text") : "Training";
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.createNotificationChannel(new NotificationChannel(KANAL, "Training", NotificationManager.IMPORTANCE_LOW));
        PendingIntent auf = PendingIntent.getActivity(this, 0, new Intent(this, BlocUhrActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, KANAL)
                .setSmallIcon(R.drawable.ic_training).setContentTitle("BLOC").setContentText(text)
                .setContentIntent(auf).setOngoing(true).setCategory(NotificationCompat.CATEGORY_WORKOUT);
        try {
            new OngoingActivity.Builder(this, 1, b).setStaticIcon(R.drawable.ic_training).setTouchIntent(auf)
                    .setStatus(new Status.Builder().addTemplate(text).build()).build().apply(this);
        } catch (Exception ignored) { }
        Notification n = b.build();
        boolean gps = i != null && i.getBooleanExtra("gps", false);   // Standort nur beim Lauf ohne Handy
        if (!vorne(n, (gps ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION : 0) | ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH)   // „health“ braucht die Puls-Erlaubnis
                && !(gps && vorne(n, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION))) {   // ohne Erlaubnis: ohne Dienst weiter
            stopSelf();
            return START_NOT_STICKY;
        }
        if (wach == null) {
            wach = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bloc:training");
            wach.setReferenceCounted(false);
            wach.acquire(4 * 3600_000L);
        }
        return START_NOT_STICKY;
    }

    private boolean vorne(Notification n, int art) {
        try { startForeground(1, n, art); return true; } catch (Exception e) { return false; }
    }

    @Override public void onTaskRemoved(Intent i) { stopSelf(); }

    @Override
    public void onDestroy() {
        if (wach != null && wach.isHeld()) wach.release();
        super.onDestroy();
    }
}
