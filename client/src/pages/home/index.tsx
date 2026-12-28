import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  ChangeEvent,
  useCallback,
  DragEvent,
  KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Copy,
  Download,
  LogOut,
  Paperclip,
  QrCode as QrIcon,
  RefreshCw,
  Send,
  Share2,
  Type,
  Upload,
  Users,
  X,
} from "lucide-react";
import { Modal } from "../../components/modal";
import { socket, type ConnectionState } from "../../utils/throw-socket";
import { Button, Footer } from "../../components";
import { usePageMeta } from "../../utils/page-meta";
import ThrowFileUpload, {
  UploadError,
  type SubmitFile,
  type UploadErrorEvent,
  type UploadFileInfo,
} from "../../utils/throw-file-upload";
import {
  CHANNEL_CODE_LENGTH,
  generateChannelCode,
  isValidChannelCode,
  normalizeChannelCode,
} from "../../utils/channel";
import { formatFileSize, trimFileName } from "../../utils/format";
import {
  MAX_FILE_BYTES,
  MAX_TEXT_CHARS,
  isPreviewableImage,
  isTransferComplete,
  textSendProblem,
  wouldExceedExpectedSize,
  type Batch,
} from "../../utils/transfer";
import {
  canSaveToDisk,
  MemorySink,
  canSaveToFolder,
  openInFolder,
  openReceiveSink,
  pickFolder,
  type FolderHandle,
  type ReceiveSink,
} from "../../utils/receive-sink";
import { parseControl } from "../../utils/p2p";
import { ChunkHasher, canHash } from "../../utils/integrity";
import { RateMeter, formatTimeLeft } from "../../utils/rate";
import {
  PeerLinks,
  summarizeLinks,
  type LinkStatus,
} from "../../utils/peer-links";
import {
  P2P_CONNECT_TIMEOUT_MS,
  loadTransferMode,
  receiverWantsP2P,
  saveTransferMode,
  supportsP2P,
  type TransferMode,
} from "../../utils/transfer-mode";
import type { TransferPath } from "../../utils/throw-file-upload";
import * as S from "./styles";
import { SnackbarHost, type ToastData, type ToastVariant } from "./snackbar";
import { QrCode, QrModal } from "./qr-modal";
import { STATUS_SLOT_ID } from "../../components/header";

const FRONTEND_URL: string =
  (window as { ENV?: { REACT_APP_FRONTEND_URL?: string } }).ENV
    ?.REACT_APP_FRONTEND_URL ||
  // Falls back to wherever the app is actually served from, so Share can never
  // hand somebody a localhost link in production.
  window.location.origin;

/** A receive fails after this long with no new chunk (reset on every chunk). */
const TRANSFER_TIMEOUT = 5 * 60 * 1000;
const OBJECT_URL_TTL = 60_000;

type Direction = "send" | "receive";

interface Transfer {
  id: string;
  name: string;
  size: number;
  bytes: number;
  direction: Direction;
  compressed: boolean;
  /** Offered but not yet accepted by a receiver. */
  waiting?: boolean;
  /** How the bytes travel, once known. */
  path?: TransferPath;
  /** Smoothed bytes per second. */
  rate?: number;
}

/** A file another device wants to send, waiting for this user's answer. */
interface IncomingOffer {
  id: string;
  name: string;
  type: string;
  size: number;
  compressed: boolean;
  /** Set when the file is one of several sent together. */
  batch?: Batch;
}

/**
 * A fully received file waiting for the user to save it.
 *
 * Received files are no longer written to disk automatically: a synthetic anchor
 * click on every inbound `file-done` meant anyone who guessed a channel code
 * could push a download onto a stranger's machine.
 */
interface ReadyFile {
  id: string;
  name: string;
  size: number;
  type: string;
  compressed: boolean;
  /** In memory, or (when savedToDisk) a disk-backed File read lazily. */
  blob: Blob;
  /** Object URL for an inline preview; set only for image files. */
  previewUrl?: string;
  /** Already written to the place the user picked on accept; no Save step. */
  savedToDisk?: boolean;
  at: number;
}

/** A text snippet sent or received on this channel. Kept in memory only. */
interface TextMessage {
  id: string;
  text: string;
  at: number;
  direction: Direction;
}

/** A file this tab finished sending, kept in the list like in the Android app. */
interface SentFile {
  id: string;
  name: string;
  size: number;
  at: number;
}

/** Oldest snippets fall off past this, so a chatty channel can't grow forever. */
const MAX_MESSAGES = 50;

/** How often transfer progress is redrawn. */
const PROGRESS_FLUSH_MS = 150;

interface ReceiveBuffer {
  /** Where chunks go: the user's chosen file, or memory as a fallback. */
  sink: ReceiveSink;
  /** How bytes are arriving, once the first one does. */
  path?: TransferPath;
  bytes: number;
  info: { name: string; type: string; size: number; compressed: boolean };
  timeoutId: ReturnType<typeof setTimeout>;
  /** Hashes chunks as they arrive, to check against the sender's hash. */
  hasher?: ChunkHasher;
}

const SEND_TABS = [
  { key: "files", label: "Send files" },
  { key: "text", label: "Send text" },
] as const;

/** Modal focuses its first control when it opens; typing should start here instead. */
const focusTextArea = (el: HTMLTextAreaElement | null) => {
  if (el) setTimeout(() => el.focus(), 20);
};

const MODES: { key: TransferMode; label: string; hint: string }[] = [
  {
    key: "auto",
    label: "Auto",
    hint: "Direct and end-to-end encrypted when possible. Otherwise through our server, not end-to-end encrypted.",
  },
  {
    key: "p2p",
    label: "P2P",
    hint: "Direct and end-to-end encrypted. Fails if the devices can't reach each other.",
  },
  {
    key: "relay",
    label: "Relay",
    hint: "Always through our server. Not end-to-end encrypted.",
  },
];

function vibrate(): void {
  if (window.navigator?.vibrate) window.navigator.vibrate(200);
}

export const Home = memo(() => {
  /** Checks P2P with each device as soon as it joins the channel. */
  const probeRef = useRef<PeerLinks | null>(null);
  const [probeStatuses, setLinkStatuses] = useState<Map<string, LinkStatus>>(
    () => new Map(),
  );
  if (!probeRef.current)
    probeRef.current = new PeerLinks(
      socket,
      () => receiverWantsP2P(transferModeRef.current) && supportsP2P(),
      setLinkStatuses,
    );
  const probe = probeRef.current;

  const uploaderRef = useRef<ThrowFileUpload | null>(null);
  // An offer counts as declined once every other device on the channel says no.
  if (!uploaderRef.current)
    uploaderRef.current = new ThrowFileUpload(
      socket,
      () => Math.max(1, connectedUsersRef.current - 1),
      () => transferModeRef.current,
      {
        status: (peerId) => probeRef.current?.status(peerId),
        openChannel: (peerId, id, maxWaitMs) =>
          probeRef.current?.openChannel(peerId, id, maxWaitMs) ?? Promise.resolve(null),
      },
    );
  const uploader = uploaderRef.current;

  const [code, setCode] = useState("");
  const [joinedChannel, setJoinedChannel] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>(
    socket.connectionState,
  );
  const [connectedUsers, setConnectedUsers] = useState(0);
  const [peerJoinCount, setPeerJoinCount] = useState(0);
  /** Another device has been on this channel, even if it left since. */
  const [metPeer, setMetPeer] = useState(false);
  // Read inside sendFiles, which must not be recreated on every count change.
  const connectedUsersRef = useRef(0);
  connectedUsersRef.current = connectedUsers;
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [readyFiles, setReadyFiles] = useState<ReadyFile[]>([]);
  /** Relay, P2P or Auto; applies to files this device sends and receives. */
  const [transferMode, setTransferModeState] =
    useState<TransferMode>(loadTransferMode);
  const transferModeRef = useRef(transferMode);
  transferModeRef.current = transferMode;
  const setTransferMode = useCallback((mode: TransferMode) => {
    saveTransferMode(mode);
    setTransferModeState(mode);
  }, []);
  /** Files other devices want to send, oldest first; the first is prompted. */
  const [offers, setOffers] = useState<IncomingOffer[]>([]);
  const offersRef = useRef<IncomingOffer[]>([]);
  /** Batches this user answered: their other files get the same answer. */
  const acceptedBatches = useRef(new Set<string>());
  const declinedBatches = useRef(new Set<string>());
  /** acceptOffer for the socket handlers, which are registered only once. */
  const autoAcceptRef = useRef<(offer: IncomingOffer) => void>(() => {});
  /** The folder each accepted batch is being written into. */
  const batchFolders = useRef(new Map<string, FolderHandle>());
  offersRef.current = offers;
  /** The save picker is open for the current offer. */
  const [accepting, setAccepting] = useState(false);
  /** Received image open in the full-size viewer. */
  const [viewingId, setViewingId] = useState<string | null>(null);
  const viewing = readyFiles.find((f) => f.id === viewingId && f.previewUrl);

  // Preview URLs pin their blobs in memory; release whatever is left on unmount.
  const readyFilesRef = useRef<ReadyFile[]>([]);
  readyFilesRef.current = readyFiles;
  useEffect(
    () => () =>
      readyFilesRef.current.forEach(
        (f) => f.previewUrl && URL.revokeObjectURL(f.previewUrl),
      ),
    [],
  );
  const [sentFiles, setSentFiles] = useState<SentFile[]>([]);
  const [toasts, setToasts] = useState<ToastData[]>([]);
  const [showMode, setShowMode] = useState(false);
  const [showText, setShowText] = useState(false);
  const [sendTab, setSendTab] = useState<"files" | "text">("files");
  const [sendMenuOpen, setSendMenuOpen] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [textDraft, setTextDraft] = useState("");
  const [messages, setMessages] = useState<TextMessage[]>([]);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const buffersRef = useRef<Record<string, ReceiveBuffer>>({});
  const dragDepthRef = useRef(0);

  // Read by socket handlers that are registered once and must not go stale.
  const joinedChannelRef = useRef<string | null>(null);
  joinedChannelRef.current = joinedChannel;

  const transferring = transfers.length > 0;

  // ── Toasts ────────────────────────────────────────────────────────────────

  const addToast = useCallback(
    (title: string, description: string, type: ToastVariant) => {
      // MD3 shows one snackbar at a time: a newer message replaces the current.
      setToasts([{ id: crypto.randomUUID(), title, description, type }]);
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ── Transfer list ─────────────────────────────────────────────────────────

  const upsertTransfer = useCallback((transfer: Transfer) => {
    setTransfers((prev) => {
      const index = prev.findIndex((t) => t.id === transfer.id);
      if (index === -1) return [...prev, transfer];
      const next = [...prev];
      next[index] = transfer;
      return next;
    });
  }, []);

  /** Speed of each running transfer, for the speed and time-left readout. */
  const rateMetersRef = useRef(new Map<string, RateMeter>());

  /**
   * Progress arrives once per chunk, which at full speed is over a thousand
   * times a second. Re-rendering that often starved the transfer itself, so
   * updates are collected here and drawn at most every PROGRESS_FLUSH_MS.
   */
  const pendingBytesRef = useRef(new Map<string, number>());
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setTransferBytes = useCallback((id: string, bytes: number) => {
    let meter = rateMetersRef.current.get(id);
    if (!meter) {
      meter = new RateMeter();
      rateMetersRef.current.set(id, meter);
    }
    meter.update(bytes);
    pendingBytesRef.current.set(id, bytes);
    if (progressTimerRef.current) return;
    progressTimerRef.current = setTimeout(() => {
      progressTimerRef.current = null;
      const pending = pendingBytesRef.current;
      pendingBytesRef.current = new Map();
      setTransfers((prev) =>
        prev.map((t) => {
          const latest = pending.get(t.id);
          return latest === undefined
            ? t
            : { ...t, bytes: latest, rate: rateMetersRef.current.get(t.id)?.rate };
        }),
      );
    }, PROGRESS_FLUSH_MS);
  }, []);

  const setTransferPath = useCallback((id: string, path: TransferPath) => {
    setTransfers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, path } : t)),
    );
  }, []);

  /**
   * The receive handlers live inside the socket effect; P2P DataChannels
   * reach them through this ref so both paths share one code path.
   */
  const receiveRef = useRef<{
    onChunk: (data: { id: string; file: ArrayBuffer }, path: TransferPath) => void;
    onFileDone: (data: { id: string; sha256?: string }) => void;
    onFileAbort: (data: { id: string }) => void;
    onP2PLost: (id: string) => void;
  } | null>(null);

  const dropTransfer = useCallback((id: string) => {
    rateMetersRef.current.delete(id);
    pendingBytesRef.current.delete(id);
    setTransfers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  /**
   * Feed a P2P DataChannel's messages into the shared receive path. Called
   * synchronously when the channel opens, so no early chunk is missed.
   */
  const attachReceiveChannel = useCallback(
    (id: string, channel: RTCDataChannel) => {
      let finished = false;
      channel.onmessage = ({ data }) => {
        const rx = receiveRef.current;
        if (!rx) return;
        if (data instanceof ArrayBuffer) {
          rx.onChunk({ id, file: data }, "p2p");
          return;
        }
        const control = typeof data === "string" ? parseControl(data) : null;
        if (control?.t === "done") {
          finished = true;
          rx.onFileDone({ id, sha256: control.sha256 });
        } else if (control?.t === "abort") {
          finished = true;
          rx.onFileAbort({ id });
        }
      };
      channel.onclose = () => {
        if (!finished) receiveRef.current?.onP2PLost(id);
      };
    },
    [],
  );

  // Files sent over the connection opened when the other device joined.
  useEffect(() => {
    probe.onIncomingChannel = (id, channel) => {
      if (buffersRef.current[id]) attachReceiveChannel(id, channel);
      else channel.close(); // not a transfer this device accepted
    };
  }, [probe, attachReceiveChannel]);

  /** Tear down a partial receive: timer, buffer and progress row together. */
  const discardBuffer = useCallback(
    (id: string) => {
      const buffer = buffersRef.current[id];
      if (buffer) {
        clearTimeout(buffer.timeoutId);
        buffer.sink.abort();
      }
      delete buffersRef.current[id];
      dropTransfer(id);
    },
    [dropTransfer],
  );

  // ── Channel ───────────────────────────────────────────────────────────────

  const joinChannel = useCallback(
    (next: string) => {
      const normalized = normalizeChannelCode(next);
      if (!isValidChannelCode(normalized)) {
        addToast(
          "Invalid code",
          `Channel codes are exactly ${CHANNEL_CODE_LENGTH} letters or digits.`,
          "error",
        );
        return;
      }
      setCode(normalized);
      setJoinedChannel(normalized);
      setMetPeer(false);
      socket.setChannel(normalized);
      // replaceState, never pushState: pushing on every change trapped the
      // browser's Back button behind one entry per keystroke.
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}?channel=${normalized}`,
      );
    },
    [addToast],
  );

  const handleCodeChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    // Typing no longer joins anything — the old effect fired a join and a
    // history entry for every prefix of the code.
    setCode(normalizeChannelCode(event.target.value));
  }, []);

  const handleCodeKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        joinChannel(code);
      }
    },
    [code, joinChannel],
  );

  const handleGenerate = useCallback(() => {
    joinChannel(generateChannelCode());
  }, [joinChannel]);

  /** Back to the code field. Off while files are moving; those are cancelled first. */
  const leaveChannel = useCallback(() => {
    offersRef.current.forEach((o) => socket.emit("file-decline", { id: o.id }));
    setOffers([]);
    socket.disconnect();
    probe.reset();
    setConnectedUsers(0);
    setJoinedChannel(null);
    setCode("");
    setSendMenuOpen(false);
    window.history.replaceState({}, "", window.location.pathname);
  }, [probe]);

  // ── Sending ───────────────────────────────────────────────────────────────

  /** Whether somebody is there to receive; says why when not. */
  const readyToSend = useCallback((): boolean => {
    if (!joinedChannelRef.current || !socket.connected) {
      addToast("Not connected", "Join a channel first.", "error");
      return false;
    }
    // The relay drops chunks when nobody else is in the channel, so sending
    // alone would report success for a file nobody received.
    if (connectedUsersRef.current < 2) {
      addToast(
        "No one to send to",
        "Wait for another device to join this channel first.",
        "warning",
      );
      return false;
    }
    return true;
  }, [addToast]);

  const sendFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const channel = joinedChannelRef.current;
      if (!channel || !readyToSend()) return;
      if (uploader.hasActiveUploads) {
        addToast(
          "Already sending",
          "Wait for the current transfer to finish.",
          "warning",
        );
        return;
      }

      // Several files go as one batch: each arrives on its own, the receiver
      // answers once.
      await uploader.submitFiles(files as SubmitFile[], channel);
    },
    [addToast, readyToSend, uploader],
  );

  const addMessage = useCallback((message: TextMessage) => {
    setMessages((prev) => [message, ...prev].slice(0, MAX_MESSAGES));
  }, []);

  const sendText = useCallback(() => {
    const text = textDraft;
    const problem = textSendProblem(text);
    if (problem === "empty") return;
    if (problem === "too-long") {
      addToast(
        "Text too long",
        `Keep it under ${MAX_TEXT_CHARS.toLocaleString("en-US")} characters, or send it as a file.`,
        "error",
      );
      return;
    }
    if (!readyToSend()) return;

    const id = crypto.randomUUID();
    socket.emit("text", { id, text });
    addMessage({ id, text, at: Date.now(), direction: "send" });
    setTextDraft("");
    setShowText(false);
  }, [textDraft, addToast, readyToSend, addMessage]);

  const handleTextKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
      // Enter alone adds a newline; Ctrl/Cmd+Enter sends.
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        sendText();
      }
    },
    [sendText],
  );

  const dismissMessage = useCallback((id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const cancelTransfer = useCallback(
    (transfer: Transfer) => {
      if (transfer.direction === "send") {
        uploader.cancelUpload(transfer.id);
        return;
      }
      discardBuffer(transfer.id);
      addToast("Cancelled", `Stopped receiving ${transfer.name}.`, "info");
    },
    [uploader, discardBuffer, addToast],
  );

  // ── Receiving ─────────────────────────────────────────────────────────────

  const saveFile = useCallback((file: ReadyFile) => {
    const url = URL.createObjectURL(file.blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = file.name;
    anchor.rel = "noopener";
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_TTL);
  }, []);

  const dismissReadyFile = useCallback((id: string) => {
    setReadyFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
    setViewingId((current) => (current === id ? null : current));
  }, []);

  /** An image whose bytes didn't decode loses its preview, keeping its row. */
  const dropPreview = useCallback((id: string) => {
    setReadyFiles((prev) =>
      prev.map((f) => {
        if (f.id !== id || !f.previewUrl) return f;
        URL.revokeObjectURL(f.previewUrl);
        return { ...f, previewUrl: undefined };
      }),
    );
  }, []);

  /** (Re)start the no-progress timer for a receive. */
  const armTimeout = useCallback(
    (id: string) => {
      const buffer = buffersRef.current[id];
      if (!buffer) return;
      clearTimeout(buffer.timeoutId);
      buffer.timeoutId = setTimeout(() => {
        if (buffersRef.current[id] !== buffer) return;
        addToast(
          "Transfer timed out",
          `${buffer.info.name} stopped arriving. Nothing was saved.`,
          "error",
        );
        discardBuffer(id);
      }, TRANSFER_TIMEOUT);
    },
    [addToast, discardBuffer],
  );

  /**
   * Accept an offer. Where the browser allows it the save picker opens first,
   * so the file streams straight to disk; otherwise it collects in memory.
   * Closing the picker leaves the prompt open.
   */
  const acceptOffer = useCallback(
    async (offer: IncomingOffer, auto = false) => {
      setAccepting(true);
      let sink: ReceiveSink | null;
      try {
        if (offer.batch) {
          // A batch asks for one folder on the Accept click; the batch's later
          // files arrive with nobody clicking, so they reuse it. Without a
          // folder picker the batch stays in the tab until saved.
          let folder = batchFolders.current.get(offer.batch.id) ?? null;
          if (!auto && canSaveToFolder()) {
            folder = await pickFolder();
            if (!folder) return; // picker closed: the prompt stays open
            batchFolders.current.set(offer.batch.id, folder);
          }
          sink = folder ? await openInFolder(folder, offer.name) : new MemorySink();
        } else {
          sink = await openReceiveSink(offer.name);
        }
      } catch (error) {
        addToast(
          "Can't save there",
          error instanceof Error ? error.message : "Pick another location.",
          "error",
        );
        // Nobody is there to pick again: say no so the sender doesn't wait.
        if (auto) socket.emit("file-decline", { id: offer.id });
        return;
      } finally {
        setAccepting(false);
      }
      if (!sink) return;

      if (offer.batch) acceptedBatches.current.add(offer.batch.id);
      // The sender may have cancelled while the picker was open.
      if (!auto && !offersRef.current.some((o) => o.id === offer.id)) {
        sink.abort();
        addToast("No longer offered", `${offer.name} was withdrawn.`, "info");
        return;
      }

      buffersRef.current[offer.id] = {
        sink,
        bytes: 0,
        info: {
          name: offer.name,
          type: offer.type,
          size: offer.size,
          compressed: offer.compressed,
        },
        timeoutId: undefined as unknown as ReturnType<typeof setTimeout>,
        hasher: canHash() ? new ChunkHasher() : undefined,
      };
      armTimeout(offer.id);
      upsertTransfer({
        id: offer.id,
        name: offer.name,
        size: offer.size,
        bytes: 0,
        direction: "receive",
        compressed: offer.compressed,
      });
      setOffers((prev) => prev.filter((o) => o.id !== offer.id));

      // Offer P2P unless this device is set to relay only. If the sender
      // opens a DataChannel on the open link, peer-links hands it over
      // (onIncomingChannel); otherwise the file comes over the relay.
      const p2p = receiverWantsP2P(transferModeRef.current) && supportsP2P();
      socket.emit("file-accept", { id: offer.id, p2p, from: probe.selfId });
    },
    [addToast, armTimeout, upsertTransfer, probe],
  );

  autoAcceptRef.current = (offer) => void acceptOffer(offer, true);

  const declineOffer = useCallback((offer: IncomingOffer) => {
    if (offer.batch) declinedBatches.current.add(offer.batch.id);
    socket.emit("file-decline", { id: offer.id });
    setOffers((prev) => prev.filter((o) => o.id !== offer.id));
  }, []);

  useEffect(() => {
    probe.start();
    return () => probe.stop();
  }, [probe]);

  // Leaving Relay mode checks P2P again; entering it drops the results.
  const probedModeRef = useRef(transferMode);
  useEffect(() => {
    const wasRelay = probedModeRef.current === "relay";
    probedModeRef.current = transferMode;
    if (transferMode === "relay") probe.reset();
    else if (wasRelay) probe.restart();
  }, [probe, transferMode]);

  const probeSummary =
    transferMode === "relay" || connectedUsers < 2
      ? null
      : summarizeLinks([...probeStatuses.values()]);
  const probeDetail = [...probeStatuses.values()]
    .flatMap((s) => (s.state === "failed" ? [s.detail] : []))
    .join("\n");

  // Re-render once a second while a check runs, to count the seconds up.
  const probeSince = probeSummary?.since;
  const [, setProbeTick] = useState(0);
  useEffect(() => {
    if (probeSince === undefined) return;
    const timer = setInterval(() => setProbeTick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [probeSince]);
  const probeText =
    probeSince === undefined
      ? probeSummary?.text
      : `${probeSummary?.text} ${Math.floor((Date.now() - probeSince) / 1000)} s (up to ${
          P2P_CONNECT_TIMEOUT_MS / 1000
        } s)`;

  // ── Socket wiring (registered once) ───────────────────────────────────────

  useEffect(() => {
    const onState = (state: ConnectionState) => {
      setConnectionState(state);
      if (state === "failed") {
        addToast(
          "Connection lost",
          "We stopped trying to reconnect. Use Retry when you're back online.",
          "error",
        );
      }
    };

    const onPeerJoined = () => {
      vibrate();
      setPeerJoinCount((n) => n + 1);
      addToast("Device connected", "Another device joined this channel.", "info");
    };

    const onConnections = (count: unknown) => {
      const users = typeof count === "number" ? count : 0;
      setConnectedUsers(users);
      if (users > 1) setMetPeer(true);
    };

    const onOffer = (data: IncomingOffer) => {
      // An implausible size never reaches the user: decline it outright.
      if (!(data.size > 0) || data.size > MAX_FILE_BYTES) {
        socket.emit("file-decline", { id: data.id });
        return;
      }
      // The rest of a batch this user already answered gets the same answer.
      if (data.batch && declinedBatches.current.has(data.batch.id)) {
        socket.emit("file-decline", { id: data.id });
        return;
      }
      if (data.batch && acceptedBatches.current.has(data.batch.id)) {
        autoAcceptRef.current({
          ...data,
          name: data.name || "download",
          type: data.type || "application/octet-stream",
        });
        return;
      }
      vibrate();
      setOffers((prev) =>
        prev.some((o) => o.id === data.id)
          ? prev
          : [
              ...prev,
              {
                ...data,
                name: data.name || "download",
                type: data.type || "application/octet-stream",
              },
            ],
      );
    };

    // Chunks only land for transfers this user accepted. Anything else (an
    // offer declined here, or accepted on another device) is dropped unread.
    const onChunk = (
      data: { id: string; file: ArrayBuffer },
      path: TransferPath = "relay",
    ) => {
      const buffer = buffersRef.current[data.id];
      if (!buffer || !data.file || data.file.byteLength === 0) return;

      // The first chunk fixes the path; bytes from the other one are ignored.
      if (!buffer.path) {
        buffer.path = path;
        setTransferPath(data.id, path);
      } else if (buffer.path !== path) {
        return;
      }

      if (
        wouldExceedExpectedSize(buffer.bytes, data.file.byteLength, buffer.info.size)
      ) {
        addToast(
          "Transfer failed",
          `${buffer.info.name} sent more data than it declared.`,
          "error",
        );
        discardBuffer(data.id);
        return;
      }

      buffer.hasher?.add(data.file);
      buffer.sink.write(data.file);
      buffer.bytes += data.file.byteLength;
      armTimeout(data.id);
      setTransferBytes(data.id, buffer.bytes);
    };

    const onFileDone = async (data: { id: string; name?: string; sha256?: string }) => {
      const buffer = buffersRef.current[data.id];
      if (!buffer) return;

      clearTimeout(buffer.timeoutId);
      delete buffersRef.current[data.id];
      dropTransfer(data.id);

      // Never keep a file that is missing bytes: a dropped frame would
      // otherwise produce a truncated file reported as a success.
      if (!isTransferComplete(buffer.bytes, buffer.info.size)) {
        buffer.sink.abort();
        addToast(
          "Transfer incomplete",
          `${buffer.info.name} arrived with ${formatFileSize(buffer.bytes)} of ${formatFileSize(buffer.info.size)}. Nothing was saved.`,
          "error",
        );
        return;
      }

      // Same size is not proof of same bytes: compare with the sender's hash.
      let verified = false;
      if (data.sha256 && buffer.hasher) {
        let ours: string | null = null;
        try {
          ours = await buffer.hasher.hex();
        } catch {
          /* hashing unavailable: saved, but not reported as verified */
        }
        if (ours !== null && ours !== data.sha256) {
          buffer.sink.abort();
          console.info(`[integrity] ${buffer.info.name}: expected ${data.sha256}, got ${ours}`);
          addToast(
            "File corrupted",
            `${buffer.info.name} didn't match what was sent (SHA-256), so it was discarded. Send it again.`,
            "error",
          );
          return;
        }
        verified = ours === data.sha256;
      }

      let blob: Blob;
      try {
        blob = await buffer.sink.close(buffer.info.type);
      } catch (error) {
        addToast(
          "Couldn't save",
          error instanceof Error ? error.message : `${buffer.info.name} could not be written.`,
          "error",
        );
        return;
      }

      const onDisk = buffer.sink.onDisk;
      setReadyFiles((prev) => [
        {
          id: data.id,
          name: buffer.info.name,
          size: buffer.info.size,
          type: buffer.info.type,
          compressed: buffer.info.compressed,
          blob,
          savedToDisk: onDisk,
          at: Date.now(),
          previewUrl:
            !buffer.info.compressed &&
            isPreviewableImage(buffer.info.type, buffer.info.size)
              ? URL.createObjectURL(blob)
              : undefined,
        },
        ...prev,
      ]);
      vibrate();
      const check = verified ? " Integrity verified (SHA-256)." : "";
      addToast(
        onDisk ? "File saved" : "File ready",
        onDisk
          ? `${buffer.info.name} is saved where you chose.${check}`
          : `${buffer.info.name} — press Save to download it.${check}`,
        "success",
      );
    };

    const onFileAbort = (data: {
      id: string;
      name?: string;
      reason?: "p2p-failed";
    }) => {
      const offer = offersRef.current.find((o) => o.id === data.id);
      if (offer) {
        setOffers((prev) => prev.filter((o) => o.id !== data.id));
        addToast("Offer withdrawn", `${offer.name} is no longer being sent.`, "info");
        return;
      }
      const buffer = buffersRef.current[data.id];
      if (!buffer) return;
      const { name } = buffer.info;
      if (data.reason === "p2p-failed") {
        discardBuffer(data.id);
        addToast(
          "Couldn't connect directly (P2P)",
          `${name} was not sent: the sender is set to P2P only. Tap the status at the top to see why.`,
          "warning",
        );
        return;
      }
      discardBuffer(data.id);
      addToast("Sender cancelled", `${name} was not sent.`, "warning");
    };

    const onText = (data: { id?: unknown; text: string }) => {
      if (!data.text) return;
      vibrate();
      addMessage({
        id: typeof data.id === "string" && data.id ? data.id : crypto.randomUUID(),
        text: data.text.slice(0, MAX_TEXT_CHARS),
        at: Date.now(),
        direction: "receive",
      });
      addToast("Text received", data.text.slice(0, 80), "success");
    };

    const onDisconnected = () => {
      // Offers die with the connection; the sender sees it drop too.
      setOffers([]);
      // A P2P transfer that is already flowing does not need the relay.
      const ids = Object.keys(buffersRef.current).filter(
        (id) => buffersRef.current[id].path !== "p2p",
      );
      if (ids.length === 0) return;
      ids.forEach((id) => discardBuffer(id));
      addToast(
        "Transfer interrupted",
        "The connection dropped mid-transfer, so the partial data was discarded.",
        "error",
      );
    };

    // Relay "file-done" only finishes relay transfers; P2P ones finish on
    // the DataChannel's own "done".
    const onRelayFileDone = (data: { id: string; sha256?: string }) => {
      if (buffersRef.current[data.id]?.path === "p2p") return;
      void onFileDone(data);
    };
    const onRelayChunk = (data: { id: string; file: ArrayBuffer }) =>
      onChunk(data, "relay");

    const onP2PLost = (id: string) => {
      const buffer = buffersRef.current[id];
      if (!buffer || buffer.path !== "p2p") return;
      discardBuffer(id);
      addToast(
        "Transfer interrupted",
        `The direct connection dropped while receiving ${buffer.info.name}. Nothing was saved.`,
        "error",
      );
    };

    receiveRef.current = {
      onChunk,
      onFileDone: (data) => void onFileDone(data),
      onFileAbort,
      onP2PLost,
    };

    socket.on("state", onState);
    socket.on("peer-joined", onPeerJoined);
    socket.on("connections", onConnections);
    socket.on("file-offer", onOffer);
    socket.on("chunk", onRelayChunk);
    socket.on("file-done", onRelayFileDone);
    socket.on("file-abort", onFileAbort);
    socket.on("text", onText);
    socket.on("disconnected", onDisconnected);

    return () => {
      socket.off("state", onState);
      socket.off("peer-joined", onPeerJoined);
      socket.off("connections", onConnections);
      socket.off("file-offer", onOffer);
      socket.off("chunk", onRelayChunk);
      socket.off("file-done", onRelayFileDone);
      socket.off("file-abort", onFileAbort);
      socket.off("text", onText);
      socket.off("disconnected", onDisconnected);
      receiveRef.current = null;
    };
  }, [
    addToast,
    addMessage,
    armTimeout,
    discardBuffer,
    dropTransfer,
    setTransferBytes,
    setTransferPath,
  ]);

  // ── Uploader wiring ───────────────────────────────────────────────────────

  useEffect(() => {
    const row = (file: UploadFileInfo, waiting: boolean): Transfer => ({
      id: file.id,
      name: file.name,
      size: file.size,
      bytes: 0,
      direction: "send",
      compressed: file.compressed,
      waiting,
    });
    const onOffer = ({ file }: { file: UploadFileInfo }) =>
      upsertTransfer(row(file, true));
    const onStart = ({ file, path }: { file: UploadFileInfo; path: TransferPath }) =>
      upsertTransfer({ ...row(file, false), path });

    const onProgress = ({ id, bytesSent }: { id: string; bytesSent: number }) =>
      setTransferBytes(id, bytesSent);

    const onComplete = ({ file }: { file: UploadFileInfo }) => {
      dropTransfer(file.id);
      setSentFiles((prev) => [
        { id: file.id, name: file.name, size: file.size, at: Date.now() },
        ...prev,
      ]);
      addToast("Sent", `${file.name} was delivered.`, "success");
      if (fileRef.current) fileRef.current.value = "";
    };

    // Every failure mode surfaces now; previously only the size error did, so
    // an empty file or a read failure left the UI stuck mid-transfer forever.
    const onError = (event: UploadErrorEvent) => {
      if (event.id) dropTransfer(event.id);
      const [title, kind]: [string, ToastVariant] =
        event.code === UploadError.Cancelled
          ? ["Cancelled", "info"]
          : event.code === UploadError.Declined
            ? ["Declined", "warning"]
            : event.code === UploadError.NoAnswer
              ? ["No answer", "warning"]
              : event.code === UploadError.P2PFailed ||
                  event.code === UploadError.P2PRefused
                ? ["P2P unavailable", "warning"]
                : ["Send failed", "error"];
      addToast(title, event.message, kind);
      if (fileRef.current) fileRef.current.value = "";
    };

    uploader.addEventListener("offer", onOffer);
    uploader.addEventListener("start", onStart);
    uploader.addEventListener("progress", onProgress);
    uploader.addEventListener("complete", onComplete);
    uploader.addEventListener("error", onError);

    return () => {
      uploader.removeEventListener("offer", onOffer);
      uploader.removeEventListener("start", onStart);
      uploader.removeEventListener("progress", onProgress);
      uploader.removeEventListener("complete", onComplete);
      uploader.removeEventListener("error", onError);
    };
  }, [
    uploader,
    addToast,
    dropTransfer,
    setTransferBytes,
    upsertTransfer,
  ]);

  // ── Mount ─────────────────────────────────────────────────────────────────

  useEffect(() => {
    // Without a valid link nothing is joined: the page asks for a code.
    // Shared links are normalized, so `?channel=abc123` now works instead of
    // silently failing validation and never connecting.
    const raw = new URLSearchParams(window.location.search).get("channel");
    const fromUrl = normalizeChannelCode(raw);
    if (raw && !isValidChannelCode(fromUrl)) {
      addToast(
        "Link problem",
        "That link's channel code is incomplete. Type the code instead.",
        "warning",
      );
    }
    if (isValidChannelCode(fromUrl)) joinChannel(fromUrl);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      Object.values(buffersRef.current).forEach((b) => {
        clearTimeout(b.timeoutId);
        b.sink.abort();
      });
      buffersRef.current = {};
      uploader.dispose();
    },
    [uploader],
  );

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = event.clipboardData?.files;
      if (!files || files.length === 0) return;
      // Only emptiness disqualifies a file. Requiring a non-empty MIME type used
      // to silently discard extensionless files the browser could not classify.
      const valid = Array.from(files).filter((file) => file.size > 0);
      if (valid.length === 0) {
        addToast("Nothing to send", "The clipboard held no files.", "warning");
        return;
      }
      void sendFiles(valid);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [sendFiles, addToast]);

  // ── Drag and drop ─────────────────────────────────────────────────────────

  const dragHasFiles = (event: DragEvent) =>
    Array.from(event.dataTransfer?.types ?? []).includes("Files");

  const handleDragEnter = useCallback((event: DragEvent) => {
    event.preventDefault();
    if (!dragHasFiles(event)) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  }, []);

  const handleDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
  }, []);

  const handleDragLeave = useCallback((event: DragEvent) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsDragging(false);
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length > 0) void sendFiles(files);
    },
    [sendFiles],
  );

  // ── Clipboard / share ─────────────────────────────────────────────────────

  const fallbackCopy = useCallback(
    (text: string) => {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        addToast("Copied", "Copied to clipboard.", "success");
      } catch {
        addToast("Copy failed", "Copy the code manually instead.", "error");
      }
      textarea.remove();
    },
    [addToast],
  );

  const copyCode = useCallback(async () => {
    const value = joinedChannel ?? code;
    try {
      await navigator.clipboard.writeText(value);
      addToast("Copied", "Channel code copied.", "success");
      setCopied(true);
    } catch {
      fallbackCopy(value);
    }
  }, [joinedChannel, code, addToast, fallbackCopy]);

  // Swap the copy icon for a tick briefly after a successful copy.
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const copyMessage = useCallback(
    async (message: TextMessage) => {
      try {
        await navigator.clipboard.writeText(message.text);
        setCopiedMessageId(message.id);
      } catch {
        fallbackCopy(message.text);
      }
    },
    [fallbackCopy],
  );

  useEffect(() => {
    if (!copiedMessageId) return;
    const t = setTimeout(() => setCopiedMessageId(null), 1500);
    return () => clearTimeout(t);
  }, [copiedMessageId]);

  const shareUrl = `${FRONTEND_URL}/?channel=${joinedChannel ?? code}`;
  const shareLink = useCallback(async () => {
    const url = shareUrl;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "ThrowFiles",
          text: "Share files instantly",
          url,
        });
        return;
      } catch {
        // User dismissed the share sheet — nothing to report.
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      addToast("Copied", "Share link copied.", "success");
    } catch {
      fallbackCopy(url);
    }
  }, [shareUrl, addToast, fallbackCopy]);

  const openFilePicker = useCallback(() => fileRef.current?.click(), []);

  const handleFileInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (files && files.length > 0) void sendFiles(Array.from(files));
    },
    [sendFiles],
  );

  const retryConnection = useCallback(() => {
    if (joinedChannel) socket.setChannel(joinedChannel);
  }, [joinedChannel]);

  const hasPeer = connectedUsers > 1;

  // The header sits outside this page; the status pill goes into its slot.
  usePageMeta("ThrowFiles: send files between devices", "/");

  const [statusSlot, setStatusSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setStatusSlot(document.getElementById(STATUS_SLOT_ID)), []);

  /** One word for the connection, as in the Android app's status pill. */
  const status: { tone: S.StatusTone; label: string } = !joinedChannel
    ? { tone: "idle", label: MODES.find((m) => m.key === transferMode)!.label }
    : connectionState === "failed"
      ? { tone: "error", label: "Offline" }
      : connectionState !== "open"
        ? { tone: "busy", label: "Connecting" }
        : !hasPeer
          ? { tone: "idle", label: "Waiting" }
          : transferMode === "relay"
            ? { tone: "relay", label: "Relay" }
            : probeSummary?.tone === "ok"
              ? { tone: "p2p", label: "P2P" }
              : probeSummary?.tone === "checking"
                ? { tone: "busy", label: "Checking" }
                : transferMode === "p2p"
                  ? { tone: "error", label: "No P2P" }
                  : { tone: "relay", label: "Relay" };
  const offline = Boolean(joinedChannel) && connectionState === "failed";
  // Until a second device shows up there is nothing to send to: the page is
  // only about getting it here. Once one has, the layout stays put.
  const waiting = joinedChannel !== null && !hasPeer && !metPeer;
  // Not before the first device count: a device joining by code would see the
  // QR code flash by.
  const showChannelQr = !waiting || connectedUsers > 0 || offline;

  // The send menu closes on Escape and on a click anywhere else.
  const sendMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!sendMenuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSendMenuOpen(false);
    };
    const onDown = (event: PointerEvent) => {
      if (!sendMenuRef.current?.contains(event.target as Node)) setSendMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [sendMenuOpen]);

  // The text composer: in the tab on wide screens, in a dialog on phones.
  const textArea = (
    <S.TextArea
      ref={focusTextArea}
      value={textDraft}
      onChange={(e) => setTextDraft(e.target.value)}
      onKeyDown={handleTextKeyDown}
      placeholder="Text or link"
      aria-label="Text or link"
      rows={6}
      spellCheck="false"
    />
  );
  const textActions = (
    <>
      <S.TextHint $over={textDraft.length > MAX_TEXT_CHARS}>
        {textDraft.length > MAX_TEXT_CHARS
          ? `${textDraft.length.toLocaleString("en-US")} / ${MAX_TEXT_CHARS.toLocaleString("en-US")} characters`
          : hasPeer
            ? "Ctrl + Enter to send"
            : "Waiting for another device"}
      </S.TextHint>
      <Button
        variant="primary"
        onClick={sendText}
        disabled={!hasPeer || textSendProblem(textDraft) !== null}
      >
        <Send size={16} />
        Send
      </Button>
    </>
  );

  const unsaved = readyFiles.filter((f) => !f.savedToDisk);
  // Everything that is done, newest first. The sort is stable and each list is
  // already newest first, so ties keep their order.
  const history: { at: number; node: ReactNode }[] = [
    ...readyFiles.map((file) => ({
      at: file.at,
      node: (
        <S.Card key={file.id}>
          <Download aria-label="Received" />
          <S.CardBody>
            <S.CardTitle title={file.name}>{file.name}</S.CardTitle>
            <S.CardMeta>
              {formatFileSize(file.size)} · {file.savedToDisk ? "Saved" : "Received"}
            </S.CardMeta>
          </S.CardBody>
          {!file.savedToDisk && (
            <S.FilledIconButton
              type="button"
              onClick={() => saveFile(file)}
              title="Save"
              aria-label={`Save ${file.name}`}
            >
              <Download />
            </S.FilledIconButton>
          )}
          <S.IconButton
            type="button"
            onClick={() => dismissReadyFile(file.id)}
            title={file.savedToDisk ? "Remove from list" : "Discard"}
            aria-label={`${file.savedToDisk ? "Remove" : "Discard"} ${file.name}`}
          >
            <X />
          </S.IconButton>
          {file.previewUrl && (
            <S.ReadyPreview
              type="button"
              onClick={() => setViewingId(file.id)}
              aria-label={`View ${file.name} full size`}
            >
              <img
                src={file.previewUrl}
                alt={file.name}
                onError={() => dropPreview(file.id)}
              />
            </S.ReadyPreview>
          )}
        </S.Card>
      ),
    })),
    ...sentFiles.map((file) => ({
      at: file.at,
      node: (
        <S.Card key={file.id}>
          <Upload aria-label="Sent" />
          <S.CardBody>
            <S.CardTitle title={file.name}>{file.name}</S.CardTitle>
            <S.CardMeta>{formatFileSize(file.size)} · Sent</S.CardMeta>
          </S.CardBody>
          <S.IconButton
            type="button"
            onClick={() =>
              setSentFiles((prev) => prev.filter((f) => f.id !== file.id))
            }
            title="Remove from list"
            aria-label={`Remove ${file.name}`}
          >
            <X />
          </S.IconButton>
        </S.Card>
      ),
    })),
    ...messages.map((message) => ({
      at: message.at,
      node: (
        <S.Card key={message.id}>
          {message.direction === "send" ? (
            <Upload aria-label="Sent text" />
          ) : (
            <Download aria-label="Received text" />
          )}
          <S.MessageText>{message.text}</S.MessageText>
          <S.IconButton
            type="button"
            onClick={() => void copyMessage(message)}
            title="Copy text"
            aria-label="Copy text"
            $success={copiedMessageId === message.id}
          >
            {copiedMessageId === message.id ? <Check /> : <Copy />}
          </S.IconButton>
          <S.IconButton
            type="button"
            onClick={() => dismissMessage(message.id)}
            title="Remove"
            aria-label="Remove message"
          >
            <X />
          </S.IconButton>
        </S.Card>
      ),
    })),
  ].sort((a, b) => b.at - a.at);
  const empty =
    offers.length + transfers.length + history.length === 0;

  return (
    <S.HomeComponent
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <S.SkipToContent href="#main-content">
        Skip to main content
      </S.SkipToContent>

      <SnackbarHost toast={toasts[toasts.length - 1]} onRemove={removeToast} />

      <QrModal
        visible={showQr}
        onClose={() => setShowQr(false)}
        value={shareUrl}
        joinSignal={peerJoinCount}
      />

      <Modal
        visible={Boolean(viewing)}
        onClose={() => setViewingId(null)}
        title={viewing ? trimFileName(viewing.name, 40) : ""}
        width={880}
        footer={
          viewing && (
            <S.ModalFooter>
              <Button variant="text" onClick={() => setViewingId(null)}>
                Close
              </Button>
              <Button variant="primary" onClick={() => saveFile(viewing)}>
                <Download size={16} />
                Save
              </Button>
            </S.ModalFooter>
          )
        }
      >
        {viewing?.previewUrl && (
          <S.ImageViewer>
            <img src={viewing.previewUrl} alt={viewing.name} />
            <S.ImageViewerMeta>{formatFileSize(viewing.size)}</S.ImageViewerMeta>
          </S.ImageViewer>
        )}
      </Modal>

      {statusSlot &&
        createPortal(
          <S.StatusPill
            type="button"
            onClick={offline ? retryConnection : () => setShowMode(true)}
            title={
              offline
                ? "Retry"
                : status.tone === "relay"
                  ? "Through our server, not end-to-end encrypted"
                  : "Connection and transfer mode"
            }
          >
            <S.StatusDot $tone={status.tone} aria-hidden="true" />
            <span role="status">{status.label}</span>
            {offline && <RefreshCw size={14} aria-label="Retry" />}
          </S.StatusPill>,
          statusSlot,
        )}

      <Modal
        visible={showMode}
        onClose={() => setShowMode(false)}
        title="Transfer mode"
        width={400}
      >
        <S.ModeRow>
          <S.SegmentedButton role="radiogroup" aria-label="Transfer mode">
            {MODES.map((option) => {
              const selected = transferMode === option.key;
              return (
                <S.Segment
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  $selected={selected}
                  disabled={option.key !== "relay" && !supportsP2P()}
                  onClick={() => setTransferMode(option.key)}
                >
                  {selected && <Check size={18} aria-hidden="true" />}
                  {option.label}
                </S.Segment>
              );
            })}
          </S.SegmentedButton>
          <S.ModeHint>{MODES.find((m) => m.key === transferMode)?.hint}</S.ModeHint>
          {probeText && <S.ModeHint>{probeText}</S.ModeHint>}
          {probeDetail && <S.ModeHint>{probeDetail}</S.ModeHint>}
        </S.ModeRow>
      </Modal>

      <Modal
        visible={showText && joinedChannel !== null}
        onClose={() => setShowText(false)}
        title="Send text"
        width={480}
        footer={
          <S.ModalFooter>
            {textActions}
          </S.ModalFooter>
        }
      >
        {textArea}
      </Modal>

      <S.MainContainer
        id="main-content"
        role="main"
        tabIndex={-1}
        $joined={joinedChannel !== null && !waiting}
        $waiting={waiting}
      >
        {joinedChannel ? (
          <S.Sidebar $waiting={waiting}>
            {waiting ? (
              <S.Intro>
                <h1>
                  {offline
                    ? "Can't connect"
                    : connectedUsers === 0
                      ? "Connecting…"
                      : "Open this channel on your other device"}
                </h1>
                {offline ? (
                  <p>Check your network, then press Offline at the top to retry.</p>
                ) : (
                  connectedUsers > 0 && (
                    <p>Scan the QR code, or enter this code at {new URL(shareUrl).host}</p>
                  )
                )}
              </S.Intro>
            ) : (
              <S.VisuallyHidden as="h1">Channel {joinedChannel}</S.VisuallyHidden>
            )}
            <S.ChannelCard
              type="button"
              onClick={copyCode}
              title="Copy code"
            >
              <S.ChannelCode key={joinedChannel}>{joinedChannel}</S.ChannelCode>
              {copied && (
                <S.Copied>
                  <Check size={20} aria-hidden="true" />
                </S.Copied>
              )}
              {connectionState === "open" && (
                <S.DeviceCount title="Devices on this channel">
                  <Users size={20} aria-hidden="true" />
                  {connectedUsers}
                  <S.VisuallyHidden> devices</S.VisuallyHidden>
                </S.DeviceCount>
              )}
            </S.ChannelCard>
            {/* Once joined, phones have the toolbar at the bottom instead. */}
            <S.SidebarExtras $waiting={waiting}>
              {showChannelQr && (
                <>
                  <QrCode value={shareUrl} joinSignal={peerJoinCount} />
                  <S.SidebarLink>{shareUrl.replace(/^https?:\/\//, "")}</S.SidebarLink>
                </>
              )}
              <S.SidebarButton type="button" onClick={shareLink}>
                <Share2 aria-hidden="true" />
                Share link
              </S.SidebarButton>
              <S.SidebarButton
                type="button"
                onClick={leaveChannel}
                disabled={transferring}
                title={transferring ? "Cancel the transfers to leave" : undefined}
              >
                <LogOut aria-hidden="true" />
                Leave channel
              </S.SidebarButton>
            </S.SidebarExtras>
          </S.Sidebar>
        ) : (
          <>
            <S.Intro>
              <h1>Send files straight to another device</h1>
              <p>No account. Nothing stored.</p>
            </S.Intro>
            <S.JoinCard>
              <S.StyledInput
                id="channel-code-input"
                onChange={handleCodeChange}
                onKeyDown={handleCodeKeyDown}
                placeholder="Channel code"
                aria-label="Channel code"
                value={code}
                maxLength={CHANNEL_CODE_LENGTH}
                autoComplete="off"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck="false"
                enterKeyHint="go"
              />
              {/* The first device has no code to type: starting a channel is the
                  default until there is a complete code to join. */}
              <Button
                variant={isValidChannelCode(code) ? "primary" : "secondary"}
                onClick={() => joinChannel(code)}
                disabled={!isValidChannelCode(code)}
              >
                Join
              </Button>
              <Button
                variant={isValidChannelCode(code) ? "secondary" : "primary"}
                onClick={handleGenerate}
              >
                New channel
              </Button>
            </S.JoinCard>
          </>
        )}

        <S.Content>
          {joinedChannel && !waiting && (
            <S.BottomBar>
              {/* Wide screens: tabs, with the panel below. Phones get the send button. */}
              <S.SendTabs role="tablist" aria-label="What to send">
                {SEND_TABS.map((tab, i) => (
                  <S.SendTab
                    key={tab.key}
                    id={`send-tab-${tab.key}`}
                    type="button"
                    role="tab"
                    aria-selected={sendTab === tab.key}
                    aria-controls="send-panel"
                    tabIndex={sendTab === tab.key ? 0 : -1}
                    $active={sendTab === tab.key}
                    onClick={() => setSendTab(tab.key)}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                      event.preventDefault();
                      const next = SEND_TABS[(i + 1) % SEND_TABS.length];
                      setSendTab(next.key);
                      document.getElementById(`send-tab-${next.key}`)?.focus();
                    }}
                  >
                    {tab.label}
                  </S.SendTab>
                ))}
              </S.SendTabs>
              <S.Toolbar role="toolbar" aria-label="Channel">
                <S.IconButton
                  type="button"
                  onClick={() => setShowQr(true)}
                  title="Show QR code"
                  aria-label="Show QR code"
                >
                  <QrIcon />
                </S.IconButton>
                <S.IconButton
                  type="button"
                  onClick={shareLink}
                  title="Share link"
                  aria-label="Share link"
                >
                  <Share2 />
                </S.IconButton>
                <S.IconButton
                  type="button"
                  onClick={leaveChannel}
                  disabled={transferring}
                  title={transferring ? "Cancel the transfers to leave" : "Leave channel"}
                  aria-label="Leave channel"
                >
                  <LogOut />
                </S.IconButton>
              </S.Toolbar>
              <S.SendMenu ref={sendMenuRef}>
                {sendMenuOpen && (
                  <S.SendMenuItems id="send-menu">
                    <S.SendMenuItem
                      type="button"
                      onClick={() => {
                        setSendMenuOpen(false);
                        if (readyToSend()) openFilePicker();
                      }}
                    >
                      <Paperclip aria-hidden="true" />
                      Files
                    </S.SendMenuItem>
                    <S.SendMenuItem
                      type="button"
                      onClick={() => {
                        setSendMenuOpen(false);
                        if (readyToSend()) setShowText(true);
                      }}
                    >
                      <Type aria-hidden="true" />
                      Text
                    </S.SendMenuItem>
                  </S.SendMenuItems>
                )}
                <S.SendFab
                  type="button"
                  onClick={() => {
                    setToasts([]); // the snackbar would cover the menu
                    setSendMenuOpen((open) => !open);
                  }}
                  aria-expanded={sendMenuOpen}
                  aria-controls="send-menu"
                  title={sendMenuOpen ? "Close" : "Send"}
                  aria-label={sendMenuOpen ? "Close" : "Send"}
                  $open={sendMenuOpen}
                >
                  {sendMenuOpen ? <X /> : <Send />}
                </S.SendFab>
              </S.SendMenu>
            </S.BottomBar>
          )}
          {joinedChannel && !waiting && (
            <S.SendPanel
              id="send-panel"
              role="tabpanel"
              aria-labelledby={`send-tab-${sendTab}`}
            >
              {sendTab === "files" ? (
                <S.FilesPanel>
                  <Button
                    variant="primary"
                    disabled={!hasPeer}
                    onClick={() => {
                      if (readyToSend()) openFilePicker();
                    }}
                  >
                    Choose files…
                  </Button>
                  <S.CardMeta>
                    {hasPeer
                      ? "or drop or paste them anywhere on this page"
                      : "Waiting for another device"}
                  </S.CardMeta>
                </S.FilesPanel>
              ) : (
                <>
                  {textArea}
                  <S.ModalFooter>{textActions}</S.ModalFooter>
                </>
              )}
            </S.SendPanel>
          )}

          {/* Announced to screen readers: files wait here for a yes or no. */}
          <S.CardList aria-label="Incoming files" aria-live="polite">
            {offers.map((offer) => (
              <S.Card key={offer.id}>
                <Download aria-hidden="true" />
                <S.CardBody>
                  <S.CardTitle title={offer.name}>
                    {offer.batch ? `${offer.batch.count} files` : offer.name}
                  </S.CardTitle>
                  <S.CardMeta>
                    {formatFileSize(offer.batch?.size ?? offer.size)}
                    {(offer.batch ? canSaveToFolder() : canSaveToDisk())
                      ? " · choose where to save"
                      : " · kept in this tab"}
                  </S.CardMeta>
                </S.CardBody>
                <S.OfferActions>
                  <Button
                    type="button"
                    onClick={() => declineOffer(offer)}
                    disabled={accepting}
                    aria-label={`Decline ${offer.name}`}
                  >
                    Decline
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => void acceptOffer(offer)}
                    disabled={accepting}
                    aria-label={`Accept ${offer.name}`}
                  >
                    Accept
                  </Button>
                </S.OfferActions>
              </S.Card>
            ))}
          </S.CardList>

          <S.CardList aria-label="Transfers">
            {transfers.map((transfer) => {
              const receiving = transfer.direction === "receive";
              const percent =
                transfer.size > 0
                  ? Math.min(100, (transfer.bytes / transfer.size) * 100)
                  : 0;
              const left =
                transfer.rate && transfer.bytes < transfer.size
                  ? formatTimeLeft(transfer.size - transfer.bytes, transfer.rate)
                  : null;
              const meta = [
                transfer.waiting
                  ? formatFileSize(transfer.size)
                  : `${formatFileSize(transfer.bytes)} / ${formatFileSize(transfer.size)}`,
                transfer.waiting && "Waiting for the other device to accept",
                transfer.path && (transfer.path === "p2p" ? "P2P" : "Relay"),
                transfer.rate &&
                  transfer.bytes < transfer.size &&
                  `${formatFileSize(transfer.rate)}/s`,
                left,
              ].filter(Boolean);
              return (
                <S.Card key={transfer.id}>
                  {transfer.bytes === 0 ? (
                    <S.CircularProgress aria-hidden="true" />
                  ) : receiving ? (
                    <Download aria-label="Receiving" />
                  ) : (
                    <Upload aria-label="Sending" />
                  )}
                  <S.CardBody>
                    <S.CardTitle title={transfer.name}>{transfer.name}</S.CardTitle>
                    {transfer.bytes > 0 && (
                      <S.ProgressTrack
                        role="progressbar"
                        aria-valuenow={Math.round(percent)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${transfer.name} progress`}
                      >
                        <S.ProgressFill style={{ width: `${percent}%` }} />
                      </S.ProgressTrack>
                    )}
                    <S.CardMeta>{meta.join(" · ")}</S.CardMeta>
                  </S.CardBody>
                  <S.IconButton
                    type="button"
                    onClick={() => cancelTransfer(transfer)}
                    title="Cancel"
                    aria-label={`Cancel ${transfer.name}`}
                  >
                    <X />
                  </S.IconButton>
                </S.Card>
              );
            })}
          </S.CardList>

          <S.CardList aria-label="Files and messages" aria-live="polite">
            {/* Where files can't go straight to a folder, one click saves them all. */}
            {unsaved.length > 1 && (
              <S.SaveAll>
                <Button variant="text" onClick={() => unsaved.forEach(saveFile)}>
                  <Download size={18} />
                  Save all ({unsaved.length})
                </Button>
              </S.SaveAll>
            )}
            {history.map((row) => row.node)}
          </S.CardList>

          {empty && !waiting && (
            <S.Hint $phoneOnly={Boolean(joinedChannel) && hasPeer}>
              {!joinedChannel
                ? "Type the code from your other device, or start a new channel."
                : hasPeer
                  ? "Press the send button to send files or text."
                  : "Open this channel on another device to start."}
            </S.Hint>
          )}
        </S.Content>
      </S.MainContainer>

      <Footer />

      {isDragging && (
        <S.DropOverlay aria-hidden="true">
          <Upload size={32} />
          Drop to send
        </S.DropOverlay>
      )}

      <input
        type="file"
        ref={fileRef}
        id="file_input"
        multiple
        hidden
        onChange={handleFileInputChange}
        aria-label="Select files to send"
      />
    </S.HomeComponent>
  );
});
