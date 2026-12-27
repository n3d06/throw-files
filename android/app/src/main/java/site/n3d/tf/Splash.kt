package site.n3d.tf

import android.animation.ValueAnimator
import android.app.Activity
import android.os.Build
import android.view.animation.AnticipateInterpolator
import android.window.SplashScreenView
import androidx.annotation.RequiresApi
import java.time.Duration
import java.time.Instant

private const val THROW_MS = 350L
private const val FADE_MS = 200L

/**
 * Android 12+ plays res/drawable/splash_animated.xml while the app starts; this
 * lets it finish, then throws the logo off the screen. Android 10 and 11 show a
 * still logo as the window background, which is dropped here.
 */
fun Activity.setUpSplash() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) {
        window.setBackgroundDrawableResource(R.color.splash_background)
        return
    }
    splashScreen.setOnExitAnimationListener { splash ->
        // Animations turned off in the system settings: straight to the app.
        if (!ValueAnimator.areAnimatorsEnabled()) splash.remove()
        else splash.postDelayed({ throwAway(splash) }, remainingMs(splash))
    }
}

/** How long the icon animation still has to run; 0 when there is none. */
@RequiresApi(Build.VERSION_CODES.S)
private fun remainingMs(splash: SplashScreenView): Long {
    val start = splash.iconAnimationStart ?: return 0
    val total = splash.iconAnimationDuration ?: return 0
    // Clamped: the start is wall-clock time, which can jump.
    return (total - Duration.between(start, Instant.now())).toMillis().coerceIn(0, total.toMillis())
}

/** The logo pulls back and flies off the way its plane points, as the background fades. */
@RequiresApi(Build.VERSION_CODES.S)
private fun throwAway(splash: SplashScreenView) {
    splash.iconView?.animate()
        ?.translationX(splash.width.toFloat())
        ?.setInterpolator(AnticipateInterpolator())
        ?.setDuration(THROW_MS)
    splash.animate()
        .alpha(0f)
        .setStartDelay(THROW_MS - FADE_MS)
        .setDuration(FADE_MS)
        .withEndAction(splash::remove)
}
