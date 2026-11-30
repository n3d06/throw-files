package site.n3d.tf

import android.Manifest
import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.text.format.Formatter
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

const val CHANNEL_CONNECTION = "connection"
const val CHANNEL_OFFERS = "offers"

/**
 * Holds the one [ThrowClient] for the whole process, so closing the screen
 * (Back) doesn't drop the channel. While a channel is joined,
 * [ConnectionService] keeps the process running in the background.
 */
class App : Application() {
    lateinit var client: ThrowClient
        private set

    /** Whether the main screen is on screen; offers only notify when it isn't. */
    @Volatile var visible = false

    override fun onCreate() {
        super.onCreate()
        val nm = getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_CONNECTION, "Connection", NotificationManager.IMPORTANCE_LOW),
        )
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_OFFERS, "Incoming files", NotificationManager.IMPORTANCE_HIGH),
        )
        client = ThrowClient(this).apply {
            onChannelChanged = { channel ->
                try {
                    if (channel != null) ConnectionService.start(this@App, channel)
                    else ConnectionService.stop(this@App)
                } catch (e: Exception) {
                    // Starting a foreground service from the background is refused;
                    // joins come from the screen, so this is only a safety net.
                    Log.w("App", "connection service", e)
                }
            }
            onOffer = { if (!visible) notifyOffer(it) }
            onOfferGone = { NotificationManagerCompat.from(this@App).cancel(it.hashCode()) }
            canAutoLeave = { !visible }
        }
    }

    fun openAppIntent(): PendingIntent = PendingIntent.getActivity(
        this, 0,
        Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
        PendingIntent.FLAG_IMMUTABLE,
    )

    private fun notifyOffer(offer: Offer) {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
            != PackageManager.PERMISSION_GRANTED
        ) return
        val n = NotificationCompat.Builder(this, CHANNEL_OFFERS)
            .setSmallIcon(R.drawable.ic_stat)
            .setContentTitle(offer.batch?.let { "${it.count} incoming files" } ?: "Incoming file")
            .setContentText(
                (offer.batch?.let { "${Formatter.formatShortFileSize(this, it.size)} in all" }
                    ?: "${offer.name} (${Formatter.formatShortFileSize(this, offer.size)})") + ". Tap to accept or decline.",
            )
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(openAppIntent())
            .setAutoCancel(true)
            .build()
        NotificationManagerCompat.from(this).notify(offer.id.hashCode(), n)
    }
}
