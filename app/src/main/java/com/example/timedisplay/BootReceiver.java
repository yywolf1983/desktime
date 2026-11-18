package com.example.timedisplay;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) ||
                "android.intent.action.QUICKBOOT_POWERON".equals(intent.getAction()) ||
                "com.htc.intent.action.QUICKBOOT_POWERON".equals(intent.getAction())) {
            Intent startIntent = new Intent(context, MainActivity.class);
            startIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            
            // Android 10/11 起后台启动 Activity 同样受限制，所有分支统一捕获，
            // 避免开机自启时抛 BackgroundActivityStartException 导致 receiver 崩溃。
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                startIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RETAIN_IN_RECENTS);
            }
            try {
                context.startActivity(startIntent);
            } catch (Exception e) {
                e.printStackTrace();
            }
        }
    }
}