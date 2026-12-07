package io.github.blocappbuilder.bloc;

import android.app.Application;

/** Beim Start des App-Prozesses (auch wenn Garmin Connect ihn nur für eine Nachricht der Uhr weckt): Garmin-Empfang einrichten */
public class BlocApplication extends Application {
    @Override
    public void onCreate() {
        super.onCreate();
        GarminEmpfang.starten(this);
    }
}
