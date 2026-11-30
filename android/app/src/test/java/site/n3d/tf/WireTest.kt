package site.n3d.tf

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class WireTest {
    @Test fun hashMatchesWebClient() {
        // Expected value computed with the web client's algorithm in Node.
        val h = ChunkHasher()
        "hello ".toByteArray().let { h.add(it, 0, it.size) }
        "world".toByteArray().let { h.add(it, 0, it.size) }
        assertEquals("66189ed7991e1e0fce065399c5ca05fc15c281865a7a2991bdd667c1466a91a4", h.hex())
    }

    @Test fun frameRoundTrip() {
        val header = JSONObject().put("id", "x").put("channel", "ABC123").toString().toByteArray()
        val frame = Wire.frame(header, byteArrayOf(1, 2, 3, 4, 5), 3)
        val (json, at) = Wire.parse(frame)!!
        assertEquals("ABC123", json.getString("channel"))
        assertEquals(listOf<Byte>(1, 2, 3), frame.copyOfRange(at, frame.size).toList())
        assertNull(Wire.parse(byteArrayOf(0, 0, 0, 9, 1)))
    }

    @Test fun channelCodes() {
        assertEquals("AB12CD", ChannelCode.normalize("ab-12 cd99"))
        assertEquals(true, ChannelCode.isValid(ChannelCode.random()))
        assertEquals(false, ChannelCode.isValid("abc123"))
    }
}
