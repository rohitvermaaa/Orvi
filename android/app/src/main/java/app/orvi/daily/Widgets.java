package app.orvi.daily;

import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import org.json.*;
import java.time.LocalDate;

public class Widgets extends AppWidgetProvider {
    public static class Progress extends Widgets {}
    public static class Next extends Widgets {}
    public static class Week extends Widgets {}
    public static class Streak extends Widgets {}
    static final Class<?>[] kinds={Progress.class,Next.class,Week.class,Streak.class};
    @Override public void onUpdate(Context context,AppWidgetManager manager,int[] ids) {
        refresh(context);
    }
    static void refresh(Context context) {
        AppWidgetManager manager=AppWidgetManager.getInstance(context);
        if (manager==null) return;
        JSONArray cards=null;
        try {
            String raw=context.getSharedPreferences("OrviDevice",0).getString("cards","{}");
            cards=new JSONObject(raw).optJSONArray(LocalDate.now().toString());
        } catch (JSONException ignored) {}
        for(int i=0;i<kinds.length;i++) {
            int[] ids=manager.getAppWidgetIds(new ComponentName(context,kinds[i]));
            if(ids.length==0)continue;
            JSONObject card=cards==null?null:cards.optJSONObject(i);
            RemoteViews view=new RemoteViews(context.getPackageName(),R.layout.orvi_widget);
            view.setTextViewText(R.id.heading,card==null?"Orvi":"Orvi  ·  "+card.optString("title"));
            view.setTextViewText(R.id.metric,card==null?"Open Orvi":card.optString("value"));
            view.setTextViewText(R.id.caption,card==null?"Refresh your habits":card.optString("note"));
            view.setOnClickPendingIntent(R.id.widget_root,OrviDevice.Alarm.open(context));
            manager.updateAppWidget(ids,view);
        }
    }
}

