package expo.modules.kesinalarm

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import org.json.JSONArray

// Bildirim çubuğunda sıradaki vakit. Liste (zaman, başlık, gövde) uygulamadan gelir ve saklanır;
// her vakit girdiğinde alarm bu bildirimi sıradaki vakitle günceller. Geri sayımı Android'in
// kronometresi gösterir, bu yüzden dakika dakika güncelleme gerekmez.
object KaliciBildirim {
  private const val KANAL = "kalici_vakit"
  private const val NO = 7301
  private const val TERCIH = "kaza_defteri_kalici"
  const val EYLEM = "expo.modules.kesinalarm.KALICI_GUNCELLE"

  fun kaydet(ctx: Context, liste: String, kanalAdi: String) {
    ctx.getSharedPreferences(TERCIH, Context.MODE_PRIVATE).edit()
      .putString("liste", liste)
      .putString("kanal", kanalAdi)
      .putBoolean("acik", true)
      .apply()
  }

  fun kapat(ctx: Context) {
    ctx.getSharedPreferences(TERCIH, Context.MODE_PRIVATE).edit().putBoolean("acik", false).apply()
    yonetici(ctx).cancel(NO)
    alarm(ctx).cancel(bekleyen(ctx))
  }

  fun goster(ctx: Context) {
    val tercih = ctx.getSharedPreferences(TERCIH, Context.MODE_PRIVATE)
    if (!tercih.getBoolean("acik", false)) return
    val liste = try { JSONArray(tercih.getString("liste", "[]")) } catch (e: Exception) { JSONArray() }
    val simdi = System.currentTimeMillis()
    var secilen = -1
    for (i in 0 until liste.length()) {
      if (liste.getJSONObject(i).getLong("zaman") > simdi) { secilen = i; break }
    }
    if (secilen < 0) { yonetici(ctx).cancel(NO); return }
    val o = liste.getJSONObject(secilen)
    val zaman = o.getLong("zaman")

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val kanal = NotificationChannel(KANAL, tercih.getString("kanal", "Sıradaki vakit"), NotificationManager.IMPORTANCE_LOW)
      kanal.setShowBadge(false)
      yonetici(ctx).createNotificationChannel(kanal)
    }
    val b = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(ctx, KANAL) else Notification.Builder(ctx)
    b.setSmallIcon(kucukSimge(ctx))
      .setContentTitle(o.optString("baslik"))
      .setContentText(o.optString("govde"))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setShowWhen(true)
      .setWhen(zaman)
      .setUsesChronometer(true)
      .setCategory(Notification.CATEGORY_REMINDER)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) b.setChronometerCountDown(true)
    ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let { ac ->
      b.setContentIntent(PendingIntent.getActivity(ctx, 0, ac, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
    }
    try { yonetici(ctx).notify(NO, b.build()) } catch (e: SecurityException) { return }

    // Vakit girince bir sonrakine geç.
    val am = alarm(ctx)
    val tetik = zaman + 1000
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S && !am.canScheduleExactAlarms()) {
      am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, tetik, bekleyen(ctx))
    } else {
      am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, tetik, bekleyen(ctx))
    }
  }

  private fun kucukSimge(ctx: Context): Int {
    val r = ctx.resources
    val p = ctx.packageName
    for ((ad, tur) in listOf("notification_icon" to "drawable", "ic_launcher_monochrome" to "mipmap", "ic_launcher_foreground" to "mipmap")) {
      val id = r.getIdentifier(ad, tur, p)
      if (id != 0) return id
    }
    return ctx.applicationInfo.icon
  }

  private fun yonetici(ctx: Context) = ctx.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
  private fun alarm(ctx: Context) = ctx.getSystemService(Context.ALARM_SERVICE) as AlarmManager
  private fun bekleyen(ctx: Context): PendingIntent {
    val i = Intent(ctx, KaliciAlici::class.java).setAction(EYLEM)
    return PendingIntent.getBroadcast(ctx, NO, i, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }
}

/** Vakit girdiğinde, telefon açıldığında ve uygulama güncellendiğinde bildirimi yeniler. */
class KaliciAlici : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    KaliciBildirim.goster(context)
  }
}
