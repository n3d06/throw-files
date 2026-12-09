interface Attachment {
  channel: string;
  /** The browser tab behind this socket; stays the same across reconnects. */
  client: string;
  /** This socket replaced an older one from the same tab (a reconnect). */
  rejoined?: boolean;
  /**
   * Transfers this device accepted, newest last. Relayed chunks go only to the
   * devices that accepted them, so a phone that declined, or never answered,
   * does not download the file anyway. Kept in the attachment, not in memory,
   * so it survives hibernation.
   */
  accepted?: string[];
}

/** Client ids are UUIDs from the tab; anything else gets a fresh id. */
const CLIENT_ID = /^[A-Za-z0-9-]{8,64}$/;

/** Transfer ids are UUIDs; this bounds what a socket's attachment holds. */
const TRANSFER_ID = /^[A-Za-z0-9-]{1,64}$/;

/**
 * Accepted transfers remembered per socket. Files are sent one at a time and
 * accepted right before they go, so a few is plenty, and it keeps the
 * attachment far under its 2 KB limit.
 */
const MAX_ACCEPTED = 16;

interface ChunkHeader {
  type: "file-chunk";
  id: string;
  channel: string;
  name: string;
  fileType: string;
  size: number;
  compressed: boolean;
}

/**
 * Optional on a file-offer: the file is one of several sent together, so a
 * receiver can answer once for all of them. Must match parseBatch in
 * client/src/utils/transfer.ts. Anything malformed is dropped, and the offer
 * then goes out as a single file.
 */
function batchFields(msg: { [key: string]: unknown }): {
  batch?: string;
  batchCount?: number;
  batchSize?: number;
} {
  const batch = msg.batch;
  const count = Number(msg.batchCount);
  const size = Number(msg.batchSize);
  if (typeof batch !== "string" || !/^[A-Za-z0-9-]{1,64}$/.test(batch)) return {};
  if (!Number.isInteger(count) || count < 2 || count > 1000 || !(size > 0)) return {};
  return { batch, batchCount: count, batchSize: size };
}

/** Most devices allowed on one channel; stops a guessed code from being flooded. */
const MAX_CHANNEL_SOCKETS = 8;

/** Must match MAX_WS_MESSAGE_BYTES in client/src/utils/transfer.ts. */
const MAX_MESSAGE_BYTES = 1024 * 1024;

/** Must match MAX_TEXT_CHARS in client/src/utils/transfer.ts. */
const MAX_TEXT_CHARS = 50_000;

/** An SDP is a few KB; this leaves headroom without relaying junk. */
const MAX_RTC_SIGNAL_CHARS = 32_000;

/**
 * Durable Object that relays one channel's WebSocket traffic.
 *
 * There is one instance per channel code (see worker/index.ts), so
 * `getWebSockets()` already returns exactly this channel's members. A file
 * chunk goes only to the members that accepted that file (`accepted` above).
 *
 * Uses the WebSocket Hibernation API so the DO sleeps between messages. Channel
 * membership is derived entirely from live sockets; nothing is persisted.
 */
export class ThrowFilesChannel {
  private ctx: DurableObjectState;

  constructor(ctx: DurableObjectState) {
    this.ctx = ctx;
    // Auto-respond to client keepalives without waking the DO.
    this.ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair("ping", "pong"),
    );
  }

  async fetch(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket upgrade", { status: 426 });
    }

    const params = new URL(request.url).searchParams;
    // index.ts has already validated this.
    const channel = params.get("channel") as string;
    const requested = params.get("client") ?? "";
    const client = CLIENT_ID.test(requested) ? requested : crypto.randomUUID();

    // A tab that reconnects (e.g. a phone switching from Wi-Fi to 4G) often
    // leaves its old socket behind with no close frame, so it would linger
    // for minutes and count as another device. Close it now.
    const stale = this.ctx
      .getWebSockets()
      .filter((ws) => (ws.deserializeAttachment() as Attachment | null)?.client === client);
    for (const ws of stale) {
      try {
        ws.close(4000, "replaced by a newer connection");
      } catch {
        /* already closed */
      }
    }

    if (this.ctx.getWebSockets().length - stale.length >= MAX_CHANNEL_SOCKETS) {
      return new Response("Channel is full", { status: 429 });
    }

    const pair = new WebSocketPair();
    const [clientEnd, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);

    // Membership is recorded here, from the upgrade URL, so it exists before any
    // frame can arrive. The old protocol joined via a follow-up message, which
    // meant chunks flushed immediately after a reconnect hit a socket with no
    // channel yet and were dropped on the floor.
    //
    // The greeting itself waits for the client's "hello" rather than being sent
    // here — delivery of a send() issued before this 101 is returned is not
    // guaranteed.
    server.serializeAttachment({
      channel,
      client,
      rejoined: stale.length > 0,
    } satisfies Attachment);

    return new Response(null, { status: 101, webSocket: clientEnd });
  }

  async webSocketMessage(
    ws: WebSocket,
    message: string | ArrayBuffer,
  ): Promise<void> {
    const { channel, rejoined } = (ws.deserializeAttachment() as Attachment) ?? {};
    if (!channel) return;

    if (message instanceof ArrayBuffer) {
      if (message.byteLength > MAX_MESSAGE_BYTES) return;

      // Binary frame = file chunk. [uint32 header_len][header JSON][chunk].
      // Verify the header's channel matches the socket's before relaying.
      let id: string;
      try {
        if (message.byteLength < 4) return;
        const headerLen = new DataView(message).getUint32(0, false);
        if (headerLen === 0 || headerLen > message.byteLength - 4) return;
        const header = JSON.parse(
          new TextDecoder().decode(new Uint8Array(message, 4, headerLen)),
        ) as ChunkHeader;
        if (header.channel !== channel || typeof header.id !== "string") return;
        id = header.id;
      } catch {
        return;
      }

      this.relayBinary(message, ws, id);
      return;
    }

    if (message.length > MAX_MESSAGE_BYTES) return;

    let msg: { type: string; [key: string]: unknown };
    try {
      msg = JSON.parse(message);
    } catch (error) {
      console.error("Failed to parse WebSocket message:", error);
      return;
    }

    switch (msg.type) {
      // Sent by the client as soon as its socket opens. Acknowledging here
      // rather than during the upgrade guarantees the client is listening.
      case "hello":
        this.send(ws, {
          type: "channel-joined",
          channel,
          message: "Connected.",
        });
        // A reconnect is the same device coming back, not someone new.
        if (!rejoined) this.broadcast({ type: "user-joined", channel }, ws);
        this.broadcastConnections();
        break;
      case "file-start":
        this.broadcast(
          {
            type: "file-incoming",
            channel,
            id: String(msg.id ?? ""),
            name: String(msg.name ?? ""),
            size: Number(msg.size ?? 0),
          },
          ws,
        );
        break;
      case "file-done":
        this.broadcast(
          {
            type: "file-done",
            channel,
            id: String(msg.id ?? ""),
            name: String(msg.name ?? ""),
            fileType: String(msg.fileType ?? ""),
            size: Number(msg.size ?? 0),
            // The sender's hash of what it sent; the receiver checks it.
            sha256:
              typeof msg.sha256 === "string" && /^[0-9a-f]{64}$/.test(msg.sha256)
                ? msg.sha256
                : undefined,
          },
          ws,
        );
        break;
      // Consent before data: the sender offers a file, receivers answer, and
      // chunks only flow after an accept. The relay just forwards the three.
      case "file-offer":
        this.broadcast(
          {
            type: "file-offer",
            channel,
            id: String(msg.id ?? ""),
            name: String(msg.name ?? "").slice(0, 255),
            fileType: String(msg.fileType ?? "").slice(0, 255),
            size: Number(msg.size ?? 0),
            compressed: Boolean(msg.compressed),
            ...batchFields(msg),
          },
          ws,
        );
        break;
      case "file-accept":
        // Before the broadcast: the sender starts sending chunks once it hears
        // this, and they must already find this device on the list.
        this.noteAccepted(ws, String(msg.id ?? ""));
        this.broadcast(
          {
            type: "file-accept",
            channel,
            id: String(msg.id ?? ""),
            // The receiver is willing to take this file over WebRTC.
            p2p: msg.p2p === true,
            // The receiver's P2P check id, so the sender can look up whether
            // a direct connection to it already proved impossible.
            from: typeof msg.from === "string" ? msg.from.slice(0, 64) : undefined,
          },
          ws,
        );
        break;
      case "file-decline":
        this.broadcast(
          { type: "file-decline", channel, id: String(msg.id ?? "") },
          ws,
        );
        break;
      // WebRTC signalling (SDP and ICE candidates) for a P2P transfer. The
      // file itself then goes device-to-device and never reaches the Worker.
      case "rtc": {
        const data = msg.data;
        if (typeof data !== "string" || data.length > MAX_RTC_SIGNAL_CHARS) break;
        this.broadcast(
          { type: "rtc", channel, id: String(msg.id ?? ""), data },
          ws,
        );
        break;
      }
      // A text snippet goes out in one control frame — no chunking needed.
      case "text": {
        const text = msg.text;
        if (typeof text !== "string" || !text.trim()) break;
        if (text.length > MAX_TEXT_CHARS) break;
        this.broadcast(
          {
            type: "text",
            channel,
            id: String(msg.id ?? ""),
            text,
          },
          ws,
        );
        break;
      }
      case "file-abort":
        this.broadcast(
          {
            type: "file-abort",
            channel,
            id: String(msg.id ?? ""),
            name: String(msg.name ?? ""),
            // Why the sender stopped; only known values are passed on.
            reason: msg.reason === "p2p-failed" ? "p2p-failed" : undefined,
          },
          ws,
        );
        break;
    }
  }

  async webSocketClose(
    ws: WebSocket,
    code: number,
    reason: string,
  ): Promise<void> {
    // Complete the closing handshake, otherwise the server half lingers.
    // 1006 is never a valid close code to send back.
    try {
      ws.close(code === 1006 ? 1000 : code, reason);
    } catch {
      /* already closed */
    }
    this.left(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> {
    this.left(ws);
  }

  /**
   * A socket closed. Unless the same tab already reconnected on a newer
   * socket, tell everyone that tab is gone, so they drop its P2P state.
   */
  private left(ws: WebSocket): void {
    const { channel, client } = (ws.deserializeAttachment() as Attachment | null) ?? {};
    const stillHere = this.peers(ws).some(
      (other) => (other.deserializeAttachment() as Attachment | null)?.client === client,
    );
    if (client && !stillHere) this.broadcast({ type: "peer-left", channel, client }, ws);
    this.broadcastConnections(ws);
  }

  // ── Broadcast helpers ─────────────────────────────────────────────────────

  private send(ws: WebSocket, payload: object): void {
    try {
      ws.send(JSON.stringify(payload));
    } catch (error) {
      console.error("Failed to send message to client:", error);
    }
  }

  /** Open sockets; ones closed as stale may still be listed while closing. */
  private peers(exclude?: WebSocket): WebSocket[] {
    return this.ctx
      .getWebSockets()
      .filter((ws) => ws !== exclude && ws.readyState === WebSocket.OPEN);
  }

  private broadcast(payload: object, exclude?: WebSocket): void {
    const msg = JSON.stringify(payload);
    for (const client of this.peers(exclude)) {
      try {
        client.send(msg);
      } catch (error) {
        console.error("Failed to send message to client:", error);
      }
    }
  }

  /** Remember that `ws` accepted transfer `id`, so its chunks reach it. */
  private noteAccepted(ws: WebSocket, id: string): void {
    if (!TRANSFER_ID.test(id)) return;
    const attachment = ws.deserializeAttachment() as Attachment | null;
    if (!attachment) return;
    const accepted = (attachment.accepted ?? []).filter((other) => other !== id);
    accepted.push(id);
    ws.serializeAttachment({
      ...attachment,
      accepted: accepted.slice(-MAX_ACCEPTED),
    } satisfies Attachment);
  }

  /**
   * Relay a chunk of transfer `id` to the devices that accepted it. Several
   * can: each gets the file, as when the whole channel says yes.
   */
  private relayBinary(data: ArrayBuffer, exclude: WebSocket, id: string): void {
    for (const client of this.peers(exclude)) {
      const { accepted } = (client.deserializeAttachment() as Attachment | null) ?? {};
      if (!accepted?.includes(id)) continue;
      try {
        client.send(data);
      } catch {
        /* peer went away mid-relay */
      }
    }
  }

  /**
   * Broadcast the live member count.
   *
   * `closing` is excluded explicitly: during webSocketClose the socket can
   * still appear in getWebSockets(), which used to report a count one higher
   * than reality to everyone left in the channel.
   */
  private broadcastConnections(closing?: WebSocket): void {
    const remaining = this.peers(closing);
    // Count devices, not sockets: one tab never counts twice.
    const devices = new Set(
      remaining.map((ws) => (ws.deserializeAttachment() as Attachment | null)?.client ?? ws),
    );
    const msg = JSON.stringify({ type: "connections", count: devices.size });
    for (const client of remaining) {
      try {
        client.send(msg);
      } catch {
        /* peer went away */
      }
    }
  }
}
