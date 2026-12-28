// Styled-components for the Home page: one centred column, no panels.
// Motion is decorative only: the global prefers-reduced-motion rule in
// App.less collapses every animation and transition here to ~0ms.
import styled, { css, keyframes } from "styled-components";
import { Input, field } from "../../components/input";

const phone = "@media (max-width: 599px)";

export const HomeComponent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

export const Main = styled.main<{ $landing: boolean }>`
  flex: 1;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: ${(p) => (p.$landing ? "15vh" : "4vh")} 20px 48px;
  text-align: center;

  &:focus {
    outline: none;
  }
`;

export const SkipToContent = styled.a`
  position: absolute;
  top: -48px;
  left: 12px;
  z-index: 10;
  padding: 10px 20px;
  border-radius: 20px;
  background: var(--accent);
  color: var(--on-accent);

  &:focus {
    top: 12px;
  }
`;

export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

// ── Start page ──────────────────────────────────────────────────────────────

export const Logo = styled.div`
  font-size: 68px;

  ${phone} {
    font-size: 46px;
  }
`;

export const Tagline = styled.h1`
  margin: 12px 0 32px;
  font-size: 16px;
  line-height: 24px;
  font-weight: 400;
  color: var(--muted);
`;

/** Monospaced capitals once there is a code in it. */
export const CodeInput = styled(Input)`
  text-align: center;

  &:not(:placeholder-shown) {
    font-family: var(--font-code);
    font-size: 20px;
    letter-spacing: 0.2em;
    text-transform: uppercase;
  }
`;

/** The two buttons under the field. */
export const Actions = styled.div`
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-top: 24px;
`;

export const Note = styled.p<{ $error?: boolean }>`
  margin-top: 20px;
  font-size: 13px;
  color: ${(p) => (p.$error ? "var(--error)" : "var(--muted)")};
`;

// ── On a channel ────────────────────────────────────────────────────────────

export const Title = styled.h1`
  font-size: 28px;
  line-height: 36px;
  font-weight: 500;
  letter-spacing: -0.02em;
  text-wrap: balance;

  ${phone} {
    font-size: 24px;
    line-height: 32px;
  }
`;

export const Subtitle = styled.p`
  margin: 8px 0 24px;
  color: var(--muted);
`;

export const QrBox = styled.div`
  width: min(260px, 100%);
  margin: 0 auto;
`;

/** The code itself is the copy button. */
export const ChannelCode = styled.button`
  position: relative;
  margin-top: 12px;
  padding: 4px 16px;
  border-radius: 16px;
  font-family: var(--font-code);
  font-size: 44px;
  line-height: 56px;
  letter-spacing: 0.08em;

  &:hover {
    background: var(--soft);
  }

  svg {
    position: absolute;
    left: 100%;
    top: 20px;
    color: var(--accent);
  }
`;

/** Device count and the few things that are not sending, in one quiet line. */
export const Links = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  color: var(--muted);

  > span {
    padding: 0 12px;
  }
`;

/** A button that looks like plain text. */
export const TextButton = styled.button`
  display: inline-flex;
  align-items: center;
  height: 44px;
  padding: 0 12px;
  border-radius: 22px;
  color: var(--muted);

  &:hover:not(:disabled) {
    color: var(--text);
    text-decoration: underline;
  }

  &:disabled {
    opacity: 0.5;
  }
`;

/** Grows with its text (rows, and field-sizing where wrapping counts too). */
export const TextArea = styled.textarea`
  ${field}
  display: block;
  field-sizing: content;
  max-height: 240px;
  margin-top: 28px;
  padding: 13px 24px;
  resize: none;
`;

// ── Status, top right ───────────────────────────────────────────────────────

export type StatusTone = "idle" | "busy" | "p2p" | "relay" | "error";

const TONE_COLOR: Record<StatusTone, string> = {
  idle: "var(--muted)",
  busy: "var(--muted)",
  p2p: "var(--accent)",
  relay: "var(--warning)",
  error: "var(--error)",
};

export const StatusPill = styled(TextButton)`
  gap: 8px;
`;

export const StatusDot = styled.i<{ $tone: StatusTone }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${(p) => TONE_COLOR[p.$tone]};
`;

// ── Files and messages ──────────────────────────────────────────────────────

export const Lists = styled.div`
  margin-top: 40px;
  text-align: left;
`;

export const Row = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  min-height: 60px;
  padding: 6px 0;

  > svg {
    width: 20px;
    height: 20px;
    margin-right: 8px;
    flex-shrink: 0;
    color: var(--muted);
  }
`;

export const RowBody = styled.div`
  flex: 1;
  min-width: 0;
`;

export const RowTitle = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
  line-height: 22px;
`;

export const RowMeta = styled.div`
  font-size: 13px;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
`;

export const MessageText = styled.div`
  flex: 1;
  min-width: 0;
  max-height: 288px;
  overflow-y: auto;
  font-size: 15px;
  line-height: 22px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

export const IconButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 50%;
  color: var(--muted);

  &:hover {
    background: var(--soft);
    color: var(--text);
  }

  svg {
    width: 18px;
    height: 18px;
  }
`;

/** A row of their own on phones, so the file name keeps its room. */
export const OfferActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;

  ${phone} {
    flex-basis: 100%;
  }
`;

export const SaveAll = styled.div`
  display: flex;
  justify-content: flex-end;
`;

export const ProgressTrack = styled.div`
  height: 4px;
  margin: 6px 0;
  border-radius: 2px;
  background: var(--soft-hover);
  overflow: hidden;
`;

export const ProgressFill = styled.div`
  /* Progress arrives once per chunk, many times a second: keep it linear and
     short so the bar never lags behind the real byte count. */
  transition: width 0.2s linear;
  height: 100%;
  background: var(--accent);
`;

/** Preview under a received image's row; opens the viewer. */
export const ReadyPreview = styled.button`
  flex-basis: 100%;
  border-radius: 16px;
  overflow: hidden;
  cursor: zoom-in;
  /* Checkerboard so transparent PNGs stay visible on either theme. */
  background: repeating-conic-gradient(var(--soft-hover) 0% 25%, var(--soft) 0% 50%)
    50% / 16px 16px;

  img {
    display: block;
    margin: 0 auto;
    max-width: 100%;
    max-height: 280px;
  }
`;

export const ImageViewer = styled.figure`
  text-align: center;
  color: var(--muted);

  img {
    display: block;
    margin: 0 auto 8px;
    max-width: 100%;
    max-height: calc(100dvh - 260px);
  }
`;

// ── Transfer mode ───────────────────────────────────────────────────────────

export const Modes = styled.div`
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  padding: 4px;
  border-radius: 24px;
  background: var(--soft-hover);
`;

export const Mode = styled.button<{ $selected: boolean }>`
  flex: 1;
  height: 40px;
  border-radius: 20px;

  ${(p) =>
    p.$selected &&
    css`
      background: var(--accent);
      color: var(--on-accent);
      font-weight: 500;
    `}

  &:disabled {
    opacity: 0.4;
  }
`;

export const ModeHint = styled.p`
  margin-top: 8px;
  color: var(--muted);
`;

// ── Over the page ───────────────────────────────────────────────────────────

/** Covers the page while a file is dragged over it. */
export const DropOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg);
  color: var(--accent);
  font-size: 28px;
  font-weight: 500;
  letter-spacing: -0.02em;
  opacity: 0.94;
  pointer-events: none;
`;

export const SnackbarHost = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(24px + env(safe-area-inset-bottom));
  transform: translateX(-50%);
  z-index: 1200;
  width: min(420px, calc(100vw - 32px));
  pointer-events: none;
`;

/** The page's colours the other way round. */
export const Snackbar = styled.div<{ $visible: boolean; $leaving: boolean }>`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 8px 12px 20px;
  border-radius: 16px;
  background: var(--text);
  color: var(--bg);
  opacity: ${(p) => (p.$visible && !p.$leaving ? 1 : 0)};
  transform: ${(p) => (p.$visible ? "none" : "translateY(16px)")};
  transition:
    opacity 0.2s,
    transform 0.3s var(--ease);
`;

export const SnackbarText = styled.div`
  flex: 1;
  min-width: 0;
`;

export const SnackbarTitle = styled.div`
  font-weight: 500;
`;

/** Clamped to three lines; the full text is in its title. */
export const SnackbarSupporting = styled.div`
  opacity: 0.8;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

export const SnackbarClose = styled(IconButton)`
  color: inherit;

  &:hover {
    background: none;
    color: inherit;
  }

  &:focus-visible {
    outline-color: currentColor;
  }
`;

// QR dialog — the code morphs into a tick when another device joins.
const tickDisc = keyframes`
  0% { transform: scale(0); }
  60% { transform: scale(1.12); }
  80% { transform: scale(0.96); }
  100% { transform: scale(1); }
`;

const tickDraw = keyframes`
  to { stroke-dashoffset: 0; }
`;

const tickThump = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
`;

export const QrStage = styled.div<{ $scanned: boolean }>`
  position: relative;
  aspect-ratio: 1;
  border-radius: 16px;
  background: ${(p) => (p.$scanned ? "transparent" : "#fff")};
  transition: background 0.4s ease 0.15s;

  .qr {
    display: block;
    width: 100%;
    height: 100%;
    transition:
      transform 0.45s cubic-bezier(0.5, 0, 0.75, 0),
      opacity 0.35s ease 0.1s;
    transform: ${(p) => (p.$scanned ? "scale(0.2) rotate(-25deg)" : "none")};
    opacity: ${(p) => (p.$scanned ? 0 : 1)};
  }
`;

export const QrTick = styled.div`
  position: absolute;
  inset: 18%;
  animation: ${tickThump} 0.35s ease-in-out 1s both;

  svg {
    width: 100%;
    height: 100%;
    overflow: visible;
  }

  .disc {
    fill: var(--accent);
    transform-origin: 50% 50%;
    transform-box: fill-box;
    animation: ${tickDisc} 0.5s var(--ease) 0.3s both;
  }

  .mark {
    fill: none;
    stroke: var(--on-accent);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 40;
    stroke-dashoffset: 40;
    animation: ${tickDraw} 0.4s var(--ease) 0.65s forwards;
  }
`;
