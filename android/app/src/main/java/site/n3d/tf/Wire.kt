package site.n3d.tf

import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.security.MessageDigest
import java.security.SecureRandom

// Wire format and integrity check, matching the web client
// (client/src/utils/throw-file-upload.ts, transfer.ts, integrity.ts). Relay frame:
//   [uint32 big-endian: header byte length][header JSON][chunk bytes]
object Wire {
    const val MAX_CHUNK_BYTES = 512 * 1024

    fun pickChunkSize(fileSize: Long): Int {
        val kb = 1024L
        val mb = 1024 * kb
        return when {
            fileSize < 256 * kb -> 32 * 1024
            fileSize < mb -> 64 * 1024
            fileSize < 5 * mb -> 128 * 1024
            fileSize < 10 * mb -> 256 * 1024
            else -> MAX_CHUNK_BYTES
        }
    }

    fun frame(header: ByteArray, chunk: ByteArray, len: Int): ByteArray {
        val h = header.size
        val out = ByteArray(4 + h + len)
        out[0] = (h ushr 24).toByte(); out[1] = (h ushr 16).toByte()
        out[2] = (h ushr 8).toByte(); out[3] = h.toByte()
        header.copyInto(out, 4)
        chunk.copyInto(out, 4 + h, 0, len)
        return out
    }

    /** The frame's header and the index its chunk starts at, or null if malformed. */
    fun parse(frame: ByteArray): Pair<JSONObject, Int>? {
        if (frame.size < 4) return null
        val h = ((frame[0].toInt() and 0xff) shl 24) or ((frame[1].toInt() and 0xff) shl 16) or
            ((frame[2].toInt() and 0xff) shl 8) or (frame[3].toInt() and 0xff)
        if (h <= 0 || h > frame.size - 4) return null
        return try {
            JSONObject(String(frame, 4, h, Charsets.UTF_8)) to 4 + h
        } catch (e: Exception) {
            null
        }
    }
}

/** SHA-256 over the SHA-256 of each chunk, in order (see integrity.ts). */
class ChunkHasher {
    private val digests = ByteArrayOutputStream()

    fun add(buf: ByteArray, off: Int, len: Int) {
        val md = MessageDigest.getInstance("SHA-256")
        md.update(buf, off, len)
        digests.write(md.digest())
    }

    fun hex(): String = MessageDigest.getInstance("SHA-256").digest(digests.toByteArray())
        .joinToString("") { "%02x".format(it) }
}

/** Channel codes are exactly 6 of A-Z0-9 (client/src/utils/channel.ts). */
object ChannelCode {
    private const val ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
    fun normalize(raw: String) = raw.uppercase().filter { it in ALPHABET }.take(6)
    fun isValid(code: String) = code.length == 6 && normalize(code) == code
    fun random(): String {
        val rnd = SecureRandom()
        return (1..6).map { ALPHABET[rnd.nextInt(ALPHABET.length)] }.joinToString("")
    }
}
