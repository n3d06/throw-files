// Styled-components and keyframes for the Home page.
// Split out of index.tsx, which had grown past 2,400 lines with logic and
// presentation interleaved.
// Motion is decorative only: the global prefers-reduced-motion rule in
// App.less collapses every animation and transition here to ~0ms.
import styled, { css, keyframes } from "styled-components";
import { Input } from "../../components";
import { STATUS_BAR } from "../../components/footer";

/** MD3 emphasized decelerate: things entering the screen. */
const spring = "var(--md-ease-emphasized-decelerate)";
/** MD3 standard easing: state changes on things already on screen. */
const easeOut = "var(--md-ease-standard)";

/** Hover of a toolbar button. */
const hot = css`
  border-radius: 5px;

  &:hover:not(:disabled) {
    background: var(--tool-hover);
  }
`;

/**
 * MD3 minimum touch target: an invisible 48×48 hit area centred on controls
 * that are drawn smaller (40dp icon buttons, 32dp chips and small buttons).
 */
export const touchTarget = css`
  position: relative;

  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, 48px);
    height: max(100%, 48px);
    transform: translate(-50%, -50%);
  }
`;

/** Type scale roles used on this page. */
const type = {
  titleMedium: css`
    font-size: var(--font-ui);
    line-height: 20px;
    font-weight: 400;
  `,
  titleSmall: css`
    font-size: var(--font-ui);
    line-height: 20px;
    font-weight: 400;
  `,
  bodyLarge: css`
    font-size: var(--font-ui);
    line-height: 20px;
    font-weight: 400;
  `,
  bodyMedium: css`
    font-size: var(--font-ui);
    line-height: 20px;
    font-weight: 400;
  `,
  bodySmall: css`
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
  `,
  labelLarge: css`
    font-size: var(--font-ui);
    line-height: 20px;
    font-weight: 400;
  `,
  labelMedium: css`
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
  `,
  labelSmall: css`
    font-size: 11px;
    line-height: 16px;
    font-weight: 400;
  `,
};

const popIn = keyframes`
  from { opacity: 0; transform: scale(0.6); }
  to { opacity: 1; transform: scale(1); }
`;

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

export const HomeComponent = styled.div`
  min-height: 100vh;
  min-height: 100dvh; /* avoids the mobile URL-bar gap */
  position: relative;
  z-index: 2;
`;

/** From here up there is a sidebar, and the actions stop floating. */
const wide = "@media (min-width: 768px)";
const SIDEBAR_WIDTH = "260px";

export const MainContainer = styled.div<{ $joined: boolean; $waiting: boolean }>`
  max-width: 640px;
  margin: 0 auto;
  /* Room at the bottom so the toolbar and send button never cover the last item. */
  padding: 64px 16px 112px;

  &:focus:not(:focus-visible) {
    outline: none;
  }

  @media (min-width: 600px) {
    padding: 72px 24px 112px;
  }

  ${wide} {
    ${(p) =>
      p.$joined
        ? css`
            max-width: none;
            margin-left: ${SIDEBAR_WIDTH};
            padding-top: 64px;
            padding-bottom: 56px;
          `
        : css`
            max-width: 528px;
            padding-top: ${p.$waiting ? "72px" : "22vh"};
            padding-bottom: 56px;
          `}
  }
`;

/** Beside the sidebar on wide screens; phones just stack it below the card. */
export const Content = styled.div`
  ${wide} {
    max-width: 800px;
    margin: 0 auto;
  }
`;

/**
 * The channel: full height on the left, or only its card on phones. While
 * waiting for a second device it is the whole page, centred.
 */
export const Sidebar = styled.aside<{ $waiting: boolean }>`
  ${(p) =>
    p.$waiting
      ? css`
          max-width: 280px;
          margin: 0 auto;
        `
      : css`
          ${wide} {
            position: fixed;
            top: 49px;
            left: 0;
            bottom: ${STATUS_BAR};
            width: ${SIDEBAR_WIDTH};
            padding: 16px;
            overflow-y: auto;
            border-right: 1px solid var(--md-outline-variant);
          }
        `}
`;

export const SidebarExtras = styled.div<{ $waiting: boolean }>`
  display: ${(p) => (p.$waiting ? "flex" : "none")};
  flex-direction: column;
  margin-top: 12px;

  ${wide} {
    display: flex;
  }
`;

export const SidebarLink = styled.p`
  ${type.bodySmall}
  margin: 8px 0 12px;
  color: var(--md-on-surface-variant);
  text-align: center;
  overflow-wrap: anywhere;
  user-select: all;
`;

/** A labelled toolbar button, one per line. */
export const SidebarButton = styled.button`
  ${type.bodyMedium}
  display: flex;
  align-items: center;
  gap: 10px;
  height: 32px;
  padding: 0 8px;
  border: none;
  background: transparent;
  color: var(--md-on-surface);
  text-align: left;
  ${hot}

  &:disabled {
    cursor: not-allowed;
    opacity: 0.4;
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;

/** Toolbar button: flat until hovered. A tick swaps in after a copy. */
export const IconButton = styled.button<{ $success?: boolean }>`
  ${touchTarget}
  background: transparent;
  border: none;
  color: ${(p) => (p.$success ? "var(--md-primary)" : "inherit")};
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;

  ${hot}

  &:disabled {
    cursor: not-allowed;
    opacity: 0.38;
  }

  svg {
    width: 18px;
    height: 18px;
  }
`;

/** Icon button with a secondary button's face. */
export const IconButtonSecondary = styled(IconButton)`
  border-radius: 2px;
  background: var(--btn-face);

  &:hover:not(:disabled) {
    background: var(--btn-hover);
  }
`;

/** The row's default action. */
export const FilledIconButton = styled(IconButtonSecondary)`
  background: var(--btn-primary);
  color: var(--btn-primary-fg);

  &:hover:not(:disabled) {
    background: var(--btn-primary-hover);
  }

  &:focus-visible {
    outline-offset: 2px;
  }
`;

/** The channel code edit box. */
export const StyledInput = styled(Input)`
  height: 32px;
  font-family: var(--font-code);
  font-size: 16px;
  letter-spacing: 2px;
  text-transform: uppercase;
  font-weight: 500;

  &::placeholder {
    font-family: var(--font-display);
    letter-spacing: 0;
    text-transform: none;
    font-weight: 400;
  }
`;

/** A thin blue bar. */
export const ProgressTrack = styled.div`
  height: 4px;
  background: var(--btn-face);
  overflow: hidden;
  position: relative;
`;

export const ProgressFill = styled.div`
  /* Progress arrives once per chunk, many times a second: keep it linear and
     short so the bar never lags behind the real byte count. */
  transition: width 0.2s linear;
  height: 100%;
  background: var(--btn-primary);
`;

// ── Transfer mode ───────────────────────────────────────────────────────────

export const ModeRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

/** Radio options in one frame, the checked one tinted blue. */
export const SegmentedButton = styled.div`
  display: flex;
  height: 32px;
  border: 1px solid var(--btn-border);
  border-radius: 2px;
`;

export const Segment = styled.button<{ $selected: boolean }>`
  ${touchTarget}
  ${type.labelLarge}
  flex: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border: none;
  background: ${(p) =>
    p.$selected ? "var(--option-active)" : "transparent"};
  color: var(--md-on-surface);
  transition: background-color 0.15s ${easeOut};

  & + & {
    border-left: 1px solid var(--btn-border);
  }

  &:hover:not(:disabled) {
    background: ${(p) =>
      p.$selected ? "var(--option-active)" : "var(--tool-hover)"};
  }

  &:disabled {
    cursor: not-allowed;
    color: color-mix(in srgb, var(--md-on-surface) 38%, transparent);
  }

  &:focus-visible {
    outline-offset: -3px;
  }
`;

export const ModeHint = styled.p`
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
`;

/** Preview across the bottom of a received image's card; opens the viewer. */
export const ReadyPreview = styled.button`
  /* A row of its own, evenly inset: the row pads 12px left, 8px right. */
  flex-basis: calc(100% + 4px);
  display: flex;
  justify-content: center;
  margin: 0 0 0 -4px;
  padding: 0;
  border: none;
  overflow: hidden;
  cursor: zoom-in;
  /* Checkerboard so transparent PNGs stay visible on either theme. */
  background:
    repeating-conic-gradient(var(--md-surface-container-highest) 0% 25%, var(--md-surface-container) 0% 50%)
    50% / 16px 16px;

  img {
    display: block;
    max-width: 100%;
    max-height: 280px;
    object-fit: contain;
    transition: transform 0.3s ${easeOut};
  }

  &:hover img {
    transform: scale(1.02);
  }

`;

export const ImageViewer = styled.figure`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  margin: 0;

  img {
    display: block;
    max-width: 100%;
    max-height: calc(100dvh - 260px);
    object-fit: contain;
    }
`;

export const ImageViewerMeta = styled.figcaption`
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
`;

// ── Text fields ────────────────────────────────────────────────────────────

/** Multi-line edit box. */
export const TextArea = styled.textarea`
  width: 100%;
  flex: 1;
  min-height: 80px;
  max-height: 240px;
  /* Fixed size: the panel sets the height and long text scrolls inside. */
  resize: none;
  padding: 8px;
  font-family: inherit;
  font-size: 16px; /* below 16px iOS zooms in on focus */
  line-height: 24px;
  color: var(--md-on-surface);
  caret-color: var(--md-primary);
  background: var(--field-bg);
  border: none;
  border-radius: 2px;
  box-shadow: inset 0 0 0 1px var(--field-border);
  transition: box-shadow 0.15s ${easeOut};

  &:focus,
  &:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 1px var(--focus-border);
  }

  &::placeholder {
    color: var(--md-on-surface-variant);
  }

  &:disabled {
    cursor: not-allowed;
    box-shadow: inset 0 0 0 1px
      color-mix(in srgb, var(--md-on-surface) 12%, transparent);
  }
`;

/** Supporting text under the field (Body small). */
export const TextHint = styled.span<{ $over?: boolean }>`
  ${type.bodySmall}
  margin-right: auto;
  color: ${(p) =>
    p.$over ? "var(--md-error)" : "var(--md-on-surface-variant)"};
  font-variant-numeric: tabular-nums;
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

/** MD3 two-line-ish list item: 56dp, leading avatar, state layer on hover. */

// ── Layout close to the Android app: status, channel, list, actions ─────────

export type StatusTone = "idle" | "busy" | "p2p" | "relay" | "error";

const TONE_COLOR: Record<StatusTone, string> = {
  idle: "var(--md-outline)",
  busy: "var(--md-primary)",
  p2p: "var(--md-success)",
  relay: "var(--md-warning)",
  error: "var(--md-error)",
};

/** Connection and P2P state: a coloured dot and one word. */
export const StatusPill = styled.button`
  ${touchTarget}
  ${type.labelMedium}
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 24px;
  padding: 0 8px;
  border: none;
  background: transparent;
  color: var(--md-on-surface);
  ${hot}

  > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  svg {
    flex-shrink: 0;
  }
`;

export const StatusDot = styled.i<{ $tone: StatusTone }>`
  width: 8px;
  height: 8px;
  flex-shrink: 0;
  border-radius: 50%;
  background: ${(p) => TONE_COLOR[p.$tone]};
`;

/** Fields and lists: editor colour in a 1px border. */
const field = css`
  background: var(--md-surface-container-high);
  color: var(--md-on-surface);
  border: 1px solid var(--md-outline-variant);
`;

/** On a channel, the whole card copies the code. */
export const ChannelCard = styled.button`
  ${field}
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 10px 12px;
  text-align: left;

  &:hover {
    background: var(--row-hover);
  }
`;

/** Monospaced so the code reads unambiguously. */
export const ChannelCode = styled.span`
  flex: 1;
  font-family: var(--font-code);
  font-size: 28px;
  line-height: 36px;
  letter-spacing: 2px;
  animation: ${fadeIn} 0.3s ${easeOut} both;
`;

export const Copied = styled.span`
  display: flex;
  color: var(--md-primary);
  animation: ${popIn} 0.3s ${spring} both;
`;

export const DeviceCount = styled.span`
  ${type.titleMedium}
  display: flex;
  align-items: center;
  gap: 4px;
`;

/** What this is, for someone who has never seen it. */
export const Intro = styled.div`
  margin: 16px 0 24px;
  text-align: center;

  h1 {
    font-size: 22px;
    line-height: 30px;
    font-weight: 600;
    text-wrap: balance;
  }

  p {
    ${type.bodyMedium}
    margin-top: 4px;
    color: var(--md-on-surface-variant);
  }

  ${wide} {
    h1 {
      font-size: 26px;
      line-height: 34px;
    }
  }
`;

/** For screen readers only. */
export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

export const JoinCard = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  input {
    flex: 1;
    min-width: 0;
  }
`;

/** A list view: rows in one frame with hairlines between them. */
export const CardList = styled.section`
  display: flex;
  flex-direction: column;

  &:not(:empty) {
    ${field}
    margin-top: 12px;
  }

  > * + * {
    border-top: 1px solid var(--md-outline-variant);
  }
`;

export const Card = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 8px 8px 8px 12px;
  min-height: 52px;

  &:hover {
    background: var(--row-hover);
  }

  > svg {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    color: var(--md-on-surface-variant);
  }
`;

export const CardBody = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

export const CardTitle = styled.span`
  ${type.titleMedium}
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const CardMeta = styled.span`
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
  font-variant-numeric: tabular-nums;
`;

export const MessageText = styled.div`
  ${type.bodyLarge}
  flex: 1;
  min-width: 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 288px;
  overflow-y: auto;
`;

/** Accept and Decline: a row of their own on phones, so the name keeps its room. */
export const OfferActions = styled.div`
  display: flex;
  flex-basis: 100%;
  justify-content: flex-end;
  gap: 8px;

  ${wide} {
    flex-basis: auto;
  }
`;

export const SaveAll = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 4px 8px;
`;

/** Waiting for an answer or the first byte. */
export const CircularProgress = styled.div`
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 2px solid var(--md-secondary-container);
  border-top-color: var(--md-primary);
  animation: ${spin} 1s linear infinite;
`;

export const Hint = styled.p<{ $phoneOnly?: boolean }>`
  ${type.bodyMedium}
  margin: 24px 16px 0;
  text-align: center;
  color: var(--md-on-surface-variant);

  ${wide} {
    ${(p) => p.$phoneOnly && "display: none;"}
  }
`;

/**
 * Phones: toolbar left, send button right, floating at the bottom. Wide
 * screens: just the tabs, on top of the send panel.
 */
export const BottomBar = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(12px + ${STATUS_BAR});
  transform: translateX(-50%);
  z-index: 900;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  width: min(592px, calc(100% - 32px));
  pointer-events: none;

  > * {
    pointer-events: auto;
  }

  ${wide} {
    position: static;
    transform: none;
    width: 100%;
  }
`;

/** Editor tabs, wide screens only. The active one has a blue top and joins the panel. */
export const SendTabs = styled.div`
  display: none;

  ${wide} {
    display: flex;
    align-self: flex-end;
    margin-bottom: -1px;
    border: 1px solid var(--md-outline-variant);
    border-bottom: none;
  }
`;

export const SendTab = styled.button<{ $active: boolean }>`
  ${type.bodyMedium}
  height: 35px;
  padding: 0 16px;
  border: none;
  background: ${(p) =>
    p.$active ? "var(--md-surface-container-high)" : "transparent"};
  box-shadow: ${(p) =>
    p.$active ? "0 -1px 0 var(--btn-primary), inset 0 1px 0 var(--btn-primary)" : "none"};
  color: ${(p) =>
    p.$active ? "var(--md-on-surface)" : "var(--md-on-surface-variant)"};
  z-index: 1; /* over the panel's top border */

  & + & {
    border-left: 1px solid var(--md-outline-variant);
  }

  &:hover {
    background: var(--md-surface-container-high);
    color: var(--md-on-surface);
  }
`;

export const SendPanel = styled.div`
  display: none;

  ${wide} {
    ${field}
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    height: 160px; /* the same for both tabs, so switching moves nothing */
    padding: 12px;
  }
`;

export const FilesPanel = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
`;

export const Toolbar = styled.div`
  ${field}
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 8px;

  ${wide} {
    display: none; /* the sidebar has these */
  }
`;

export const SendMenu = styled.div`
  position: relative;

  ${wide} {
    display: none;
  }
`;

export const SendMenuItems = styled.div`
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  display: flex;
  flex-direction: column;
  width: 160px;
  padding: 4px;
  border-radius: 5px;
  background: var(--md-surface-container-high);
  box-shadow: var(--md-elevation-3);
`;

export const SendMenuItem = styled.button`
  ${type.bodyLarge}
  display: flex;
  align-items: center;
  gap: 12px;
  height: 44px;
  padding: 0 12px;
  border: none;
  border-radius: 3px;
  background: transparent;
  color: var(--md-on-surface);

  &:hover {
    background: var(--row-hover);
  }

  svg {
    width: 18px;
    height: 18px;
  }
`;

export const SendFab = styled.button<{ $open: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 48px;
  border: none;
  border-radius: 2px;
  background: ${(p) =>
    p.$open ? "var(--btn-primary-hover)" : "var(--btn-primary)"};
  color: var(--btn-primary-fg);

  &:hover {
    background: var(--btn-primary-hover);
  }

  &:focus-visible {
    outline-offset: 2px;
  }
`;

/** Covers the page while a file is dragged over it. */
export const DropOverlay = styled.div`
  ${type.titleMedium}
  position: fixed;
  inset: 12px;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  border: 2px dashed var(--md-primary);
  background: color-mix(in srgb, var(--md-primary-container) 90%, transparent);
  color: var(--md-on-primary-container);
  pointer-events: none;
`;

// Modal Components

export const ModalFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
`;

// A notification toast, one at a time.
export const SnackbarHost = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(76px + ${STATUS_BAR}); /* above the toolbar */
  transform: translateX(-50%);
  z-index: 9999;
  width: min(560px, calc(100vw - 32px));
  pointer-events: none;

  /* Bottom right, clear of the list. */
  ${wide} {
    left: auto;
    right: 16px;
    bottom: calc(16px + ${STATUS_BAR});
    transform: none;
    width: 400px;
  }
`;

export const Snackbar = styled.div<{ $visible: boolean; $leaving: boolean }>`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 6px 10px 6px 16px;
  background: var(--md-inverse-surface);
  color: var(--md-inverse-on-surface);
  border-radius: 4px;
  box-shadow: var(--md-elevation-3);
  opacity: ${(p) => (p.$visible && !p.$leaving ? 1 : 0)};
  transform: ${(p) =>
    !p.$visible ? "translateY(16px)" : p.$leaving ? "scale(0.96)" : "none"};
  transition:
    opacity ${(p) => (p.$leaving ? "0.15s" : "0.25s")} var(--md-ease-standard),
    transform 0.3s ${spring};
`;

/** Icon + text; a newer message replaces them in place, without animating. */
export const SnackbarContent = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 12px;
`;

/** Leading icon in the snackbar's accent roles (inverse-primary / error). */
export const SnackbarIcon = styled.span<{
  $type: "success" | "error" | "info" | "warning";
}>`
  display: flex;
  flex-shrink: 0;
  color: ${(p) =>
    p.$type === "error" || p.$type === "warning"
      ? "var(--md-inverse-error)"
      : "var(--md-inverse-primary)"};
`;

export const SnackbarText = styled.div`
  flex: 1;
  min-width: 0;
  padding: 4px 0;
`;

export const SnackbarTitle = styled.div`
  ${type.labelLarge}
`;

/** Body medium, clamped to two lines as MD3 allows. */
export const SnackbarSupporting = styled.div`
  ${type.bodyMedium}
  opacity: 0.85;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

/** Close affordance: a standard icon button on the inverse surface. */
export const SnackbarClose = styled.button`
  ${hot}
  ${touchTarget}
  transition: background-color 0.15s ${easeOut};
  background: transparent;
  border: none;
  color: inherit;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

export const SkipToContent = styled.a`
  position: absolute;
  top: -48px;
  left: 8px;
  background: var(--md-primary);
  color: var(--md-on-primary);
  ${type.labelLarge}
  height: 40px;
  display: inline-flex;
  align-items: center;
  padding: 0 24px;
  z-index: 9999;
  text-decoration: none;

  &:focus {
    top: 12px;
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
    fill: var(--md-success);
    transform-origin: 50% 50%;
    transform-box: fill-box;
    animation: ${tickDisc} 0.5s ${spring} 0.3s both;
  }

  .mark {
    fill: none;
    stroke: var(--md-on-success);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 40;
    stroke-dashoffset: 40;
    animation: ${tickDraw} 0.4s ${easeOut} 0.65s forwards;
  }
`;
