package site.n3d.tf

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ReleasesTest {
    @Test fun versionOrder() {
        assertTrue(Releases.newer("3.5", "3.4"))
        assertTrue(Releases.newer("3.10", "3.9"))
        assertTrue(Releases.newer("4.0", "3.12"))
        assertTrue(Releases.newer("3.5.1", "3.5"))
        assertFalse(Releases.newer("3.5", "3.5"))
        assertFalse(Releases.newer("3.5", "3.5.0"))
        assertFalse(Releases.newer("3.4", "3.5"))
        assertFalse(Releases.newer("beta", "3.5"))
    }

    @Test fun picksThisPhonesApk() {
        val names = listOf("ThrowFiles-3.6-armeabi-v7a.apk", "ThrowFiles-3.6-arm64.apk", "ThrowFiles-3.6-universal.apk", "notes.txt")
        assertEquals("ThrowFiles-3.6-arm64.apk", Releases.pickApk(names, listOf("arm64-v8a", "armeabi-v7a")))
        assertEquals("ThrowFiles-3.6-armeabi-v7a.apk", Releases.pickApk(names, listOf("armeabi-v7a")))
        assertEquals("ThrowFiles-3.6-universal.apk", Releases.pickApk(names, listOf("x86_64")))
        assertNull(Releases.pickApk(listOf("ThrowFiles-3.6-arm64.apk"), listOf("armeabi-v7a")))
    }

    private fun release(tag: String, vararg apks: String, draft: Boolean = false, pre: Boolean = false) = """
        {"tag_name":"$tag","draft":$draft,"prerelease":$pre,
         "html_url":"https://github.com/n3d06/throw-files/releases/tag/$tag",
         "assets":[${apks.joinToString(",") { """{"name":"$it","browser_download_url":"https://dl/$it"}""" }}]}
    """

    @Test fun newestAndroidRelease() {
        val json = "[" + listOf(
            release("web-v9.0"),
            release("android-v3.7", "ThrowFiles-3.7-arm64.apk", pre = true),
            release("android-v3.6", "ThrowFiles-3.6-arm64.apk"),
            release("android-v3.5", "ThrowFiles-3.5-arm64.apk"),
        ).joinToString(",") + "]"
        assertEquals(
            Update("3.6", "https://dl/ThrowFiles-3.6-arm64.apk"),
            Releases.latest(json, "3.5", listOf("arm64-v8a")),
        )
        // No APK for this phone: the release page instead.
        assertEquals(
            Update("3.6", "https://github.com/n3d06/throw-files/releases/tag/android-v3.6"),
            Releases.latest(json, "3.5", listOf("armeabi-v7a")),
        )
        assertNull(Releases.latest(json, "3.6", listOf("arm64-v8a")))
    }
}
