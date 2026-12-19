package app.orvi.daily;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.os.Build;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.*;

@CapacitorPlugin(name="OrviDevice", permissions={
    @Permission(alias="alerts",strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class OrviDevice extends Plugin {
    @PluginMethod public void authorize(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("alerts") != PermissionState.GRANTED) {
            requestPermissionForAlias("alerts",call,"permissionResult");
        } else permissionResult(call);
    }

    @PermissionCallback private void permissionResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("allowed",getContext().getSystemService(NotificationManager.class).areNotificationsEnabled());
        call.resolve(result);
    }

    @PluginMethod public void update(PluginCall call) {
        Context context = getContext();
        context.getSharedPreferences("OrviDevice",0).edit()
            .putString("cards",call.getObject("snapshots").toString())
            .putString("alerts",call.getArray("alerts").toString()).apply();
        Widgets.refresh(context);
        Alarm.refresh(context,false);
        call.resolve();
    }

    @PluginMethod public void test(PluginCall call) {
        Alarm.show(getContext(),"Your reminders are ready.");
        call.resolve();
    }

    public static class Alarm extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            refresh(context,true);
            Widgets.refresh(context);
        }

        static PendingIntent open(Context context) {
            Intent app = new Intent(context,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
            return PendingIntent.getActivity(context,0,app,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        }

        static void show(Context context,String body) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (!manager.areNotificationsEnabled()) return;
            manager.createNotificationChannel(new NotificationChannel("habits","Habit reminders",NotificationManager.IMPORTANCE_DEFAULT));
            manager.notify(101,new Notification.Builder(context,"habits")
                .setSmallIcon(R.drawable.orvi_alert).setContentTitle("Orvi").setContentText(body)
                .setStyle(new Notification.BigTextStyle().bigText(body))
                .setContentIntent(open(context)).setAutoCancel(true).build());
        }

        static synchronized void refresh(Context context,boolean fire) {
            SharedPreferences prefs = context.getSharedPreferences("OrviDevice",0);
            AlarmManager manager = context.getSystemService(AlarmManager.class);
            PendingIntent intent = PendingIntent.getBroadcast(context,1,new Intent(context,Alarm.class),PendingIntent.FLAG_IMMUTABLE);
            manager.cancel(intent);
            try {
                JSONArray queue = new JSONArray(prefs.getString("alerts","[]"));
                long now = System.currentTimeMillis();
                JSONObject last = null;
                while (queue.length()>0) {
                    JSONObject entry=queue.getJSONObject(0);
                    long time=entry.getLong("ms");
                    if (time>now) {
                        manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,time,intent);
                        break;
                    }
                    if (now-time<3600000) last=entry;
                    queue.remove(0);
                }
                prefs.edit().putString("alerts",queue.toString()).apply();
                if (fire && last!=null) show(context,last.getString("body"));
            } catch (JSONException ignored) {}
        }
    }
}

