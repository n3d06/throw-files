package site.n3d.tf

import android.app.Application
import android.content.Context
import android.os.Build
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request
import org.json.JSONArray
import java.util.concurrent.TimeUnit

/** A newer release of the app. [url] is the APK for this phone, or else the release page. */
data class Update(val version: String, val url: String)

/** Where releases are published: GitHub, tagged android-vX.Y. */
private const val RELEASES_API = "https://api.github.com/repos/n3d06/throw-files/releases?per_page=20"
private const val TAG_PREFIX = "android-v"
private const val DAY_MS = 24 * 60 * 60 * 1000L

/** The pure part of update checking: reading GitHub's answer. */
object Releases {
    /** "3.10" → [3, 10]; null if it isn't dotted numbers. */
    fun parse(version: String): List<Int>? =
        version.trim().split('.').map { it.toIntOrNull() ?: return null }.takeIf { it.isNotEmpty() }

    /** Whether [a] is a later version than [b]; 3.10 is later than 3.9. */
    fun newer(a: String, b: String): Boolean {
        val x = parse(a) ?: return false
        val y = parse(b) ?: return false
        for (i in 0 until maxOf(x.size, y.size)) {
            val d = x.getOrElse(i) { 0 } - y.getOrElse(i) { 0 }
            if (d != 0) return d > 0
        }
        return false
    }

    /** Names an APK may carry for each CPU type, e.g. ThrowFiles-3.4-arm64.apk. */
    private val abiNames = mapOf(
        "arm64-v8a" to listOf("arm64"),
        "armeabi-v7a" to listOf("armeabi-v7a", "armv7", "arm32"),
        "x86_64" to listOf("x86_64"),
    )

    /** The APK among [names] that runs on a phone with [abis], preferred first. */
    fun pickApk(names: List<String>, abis: List<String>): String? {
        val apks = names.filter { it.endsWith(".apk", ignoreCase = true) }
        for (abi in abis) {
            val keys = abiNames[abi] ?: continue
            apks.firstOrNull { name -> keys.any { name.contains(it, ignoreCase = true) } }?.let { return it }
        }
        return apks.firstOrNull { it.contains("universal", ignoreCase = true) }
    }

    /**
     * The newest Android release in GitHub's release list [json], if it is
     * later than [installed]. Drafts, pre-releases and other tags are skipped.
     */
    fun latest(json: String, installed: String, abis: List<String>): Update? {
        val list = JSONArray(json)
        var best: Update? = null
        for (i in 0 until list.length()) {
            val r = list.getJSONObject(i)
            if (r.optBoolean("draft") || r.optBoolean("prerelease")) continue
            val tag = r.optString("tag_name")
            if (!tag.startsWith(TAG_PREFIX)) continue
            val version = tag.removePrefix(TAG_PREFIX)
            if (parse(version) == null || (best != null && !newer(version, best.version))) continue
            val assets = r.optJSONArray("assets") ?: JSONArray()
            val byName = (0 until assets.length()).associate {
                val a = assets.getJSONObject(it)
                a.optString("name") to a.optString("browser_download_url")
            }
            val apk = pickApk(byName.keys.toList(), abis)
            best = Update(version, apk?.let(byName::get) ?: r.optString("html_url"))
        }
        return best?.takeIf { newer(it.version, installed) }
    }
}

/**
 * Looks on GitHub for a newer release, at most once a day. What the last
 * check found is kept, so the card shows at once and without a network.
 * Hiding the card hides that version only; the next one shows again.
 */
class Updates(private val app: Application) {
    /** A newer release the user hasn't hidden, or null. */
    var available by mutableStateOf<Update?>(null)
        private set

    private val prefs = app.getSharedPreferences("updates", Context.MODE_PRIVATE)
    private val http = OkHttpClient.Builder()
        .callTimeout(15, TimeUnit.SECONDS)
        .build()

    private val installed: String =
        runCatching { app.packageManager.getPackageInfo(app.packageName, 0).versionName }.getOrNull() ?: "0"

    suspend fun check() {
        show(prefs.getString("version", null), prefs.getString("url", null))
        if (System.currentTimeMillis() - prefs.getLong("checkedAt", 0) < DAY_MS) return
        val found = try {
            withContext(Dispatchers.IO) {
                val req = Request.Builder().url(RELEASES_API)
                    .header("Accept", "application/vnd.github+json")
                    .header("User-Agent", "ThrowFiles-Android")
                    .build()
                http.newCall(req).execute().use { res ->
                    if (!res.isSuccessful) error("HTTP ${res.code}")
                    Releases.latest(res.body!!.string(), installed, Build.SUPPORTED_ABIS.toList())
                }
            }
        } catch (e: Exception) {
            // Offline, rate limited, GitHub down: try again next time the app opens.
            Log.i("Updates", "update check failed: $e")
            return
        }
        prefs.edit()
            .putLong("checkedAt", System.currentTimeMillis())
            .putString("version", found?.version)
            .putString("url", found?.url)
            .apply()
        show(found?.version, found?.url)
    }

    /** Hides the card until a later version comes out. */
    fun dismiss() {
        val v = available?.version ?: return
        prefs.edit().putString("dismissed", v).apply()
        available = null
    }

    private fun show(version: String?, url: String?) {
        available = if (version != null && url != null && Releases.newer(version, installed) &&
            version != prefs.getString("dismissed", null)
        ) Update(version, url) else null
    }
}
