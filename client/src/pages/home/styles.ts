// Styled-components and keyframes for the Home page.
// Split out of index.tsx, which had grown past 2,400 lines with logic and
// presentation interleaved.
// Motion is decorative only: the global prefers-reduced-motion rule in
// App.less collapses every animation and transition here to ~0ms.
import styled, { css, keyframes } from "styled-components";
import { Input } from "../../components";

/** MD3 emphasized decelerate: things entering the screen. */
const spring = "var(--md-ease-emphasized-decelerate)";
/** MD3 standard easing: state changes on things already on screen. */
const easeOut = "var(--md-ease-standard)";

/** MD3 state layer: `color` at hover (8%) / pressed (10%) opacity. */
const stateLayer = (color = "currentColor") => css`
  &:hover:not(:disabled) {
    background-color: color-mix(in srgb, ${color} 8%, transparent);
  }
  &:active:not(:disabled) {
    background-color: color-mix(in srgb, ${color} 10%, transparent);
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
    font-size: 16px;
    line-height: 24px;
    font-weight: 500;
    letter-spacing: 0.15px;
  `,
  titleSmall: css`
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    letter-spacing: 0.1px;
  `,
  bodyLarge: css`
    font-size: 16px;
    line-height: 24px;
    font-weight: 400;
    letter-spacing: 0.5px;
  `,
  bodyMedium: css`
    font-size: 14px;
    line-height: 20px;
    font-weight: 400;
    letter-spacing: 0.25px;
  `,
  bodySmall: css`
    font-size: 12px;
    line-height: 16px;
    font-weight: 400;
    letter-spacing: 0.4px;
  `,
  labelLarge: css`
    font-size: 14px;
    line-height: 20px;
    font-weight: 500;
    letter-spacing: 0.1px;
  `,
  labelMedium: css`
    font-size: 12px;
    line-height: 16px;
    font-weight: 500;
    letter-spacing: 0.5px;
  `,
  labelSmall: css`
    font-size: 11px;
    line-height: 16px;
    font-weight: 500;
    letter-spacing: 0.5px;
  `,
};

export const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
`;

const popIn = keyframes`
  from { opacity: 0; transform: scale(0.6); }
  to { opacity: 1; transform: scale(1); }
`;

/** New list items: a short fade with a small rise (MD3 enter). */
const slideIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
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

export const MainContainer = styled.div`
  max-width: 640px;
  margin: 0 auto;
  /* Room at the bottom so the toolbar and send button never cover the last item. */
  padding: 80px 16px 112px;

  &:focus:not(:focus-visible) {
    outline: none;
  }

  @media (min-width: 600px) {
    padding: 88px 24px 112px;
  }

  @media (min-width: 768px) {
    padding-bottom: 32px;
  }
`;

/**
 * MD3 standard icon button: 40dp, round, inherits its container's content
 * colour. A tick (`$success`) swaps in after a copy.
 */
export const IconButton = styled.button<{ $success?: boolean }>`
  ${touchTarget}
  transition: background-color 0.15s ${easeOut}, color 0.15s ${easeOut};
  border-radius: var(--md-shape-full);
  background: transparent;
  border: none;
  color: ${(p) => (p.$success ? "var(--md-primary)" : "inherit")};
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  ${stateLayer()}

  &:disabled {
    cursor: not-allowed;
    opacity: 0.38;
  }

  svg {
    width: 20px;
    height: 20px;
  }
`;

/** Tonal icon button, in primary-container so it stands out on a card. */
export const IconButtonSecondary = styled(IconButton)`
  background: var(--md-primary-container);
  color: var(--md-on-primary-container);

  &:hover:not(:disabled) {
    background-color: color-mix(
      in srgb,
      var(--md-on-primary-container) 8%,
      var(--md-primary-container)
    );
  }

  &:active:not(:disabled) {
    background-color: color-mix(
      in srgb,
      var(--md-on-primary-container) 10%,
      var(--md-primary-container)
    );
  }
`;

/** MD3 filled icon button: the card's main action. */
export const FilledIconButton = styled(IconButton)`
  background: var(--md-primary);
  color: var(--md-on-primary);

  &:hover:not(:disabled) {
    background-color: color-mix(in srgb, var(--md-on-primary) 8%, var(--md-primary));
  }

  &:active:not(:disabled) {
    background-color: color-mix(in srgb, var(--md-on-primary) 10%, var(--md-primary));
  }
`;

export const OutlinedIconButton = styled(IconButton)`
  box-shadow: inset 0 0 0 1px var(--md-outline);
`;

/** MD3 outlined text field, 56dp tall. */
export const StyledInput = styled(Input)`
  height: 56px;
  font-family: var(--font-code);
  font-size: 16px;
  letter-spacing: 3px;
  text-transform: uppercase;
  font-weight: 500;

  &::placeholder {
    font-family: var(--font-display);
    letter-spacing: 0;
    text-transform: none;
    font-weight: 400;
  }
`;

/** MD3 linear progress indicator: 4dp, rounded, secondary-container track. */
export const ProgressTrack = styled.div`
  height: 4px;
  background: var(--md-secondary-container);
  border-radius: var(--md-shape-full);
  overflow: hidden;
  margin: 0 8px 8px 0;
  position: relative;
`;

export const ProgressFill = styled.div`
  /* Progress arrives once per chunk, many times a second: keep it linear and
     short so the bar never lags behind the real byte count. */
  transition: width 0.2s linear;
  height: 100%;
  background: var(--md-primary);
  border-radius: var(--md-shape-full);
`;

// ── Transfer mode ───────────────────────────────────────────────────────────

export const ModeRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

/** MD3 segmented button: outlined pill split into segments. */
export const SegmentedButton = styled.div`
  display: flex;
  height: 40px;
  border: 1px solid var(--md-outline);
  border-radius: var(--md-shape-full);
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
  cursor: pointer;
  background: ${(p) =>
    p.$selected ? "var(--md-secondary-container)" : "transparent"};
  color: ${(p) =>
    p.$selected ? "var(--md-on-secondary-container)" : "var(--md-on-surface)"};
  transition: background-color 0.15s ${easeOut};

  & + & {
    border-left: 1px solid var(--md-outline);
  }

  /* Rounded ends instead of overflow: hidden, which would clip the 48dp
     touch target. */
  &:first-child {
    border-radius: var(--md-shape-full) 0 0 var(--md-shape-full);
  }
  &:last-child {
    border-radius: 0 var(--md-shape-full) var(--md-shape-full) 0;
  }

  &:hover:not(:disabled) {
    background-color: ${(p) =>
      p.$selected
        ? "color-mix(in srgb, var(--md-on-secondary-container) 8%, var(--md-secondary-container))"
        : "color-mix(in srgb, var(--md-on-surface) 8%, transparent)"};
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
  margin: 0 16px;
`;

/** Preview across the bottom of a received image's card; opens the viewer. */
export const ReadyPreview = styled.button`
  /* A row of its own, evenly inset: the card pads 16px left, 12px right. */
  flex-basis: calc(100% + 4px);
  display: flex;
  justify-content: center;
  margin: 0 0 0 -4px;
  padding: 0;
  border: none;
  border-radius: var(--md-shape-sm);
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
    border-radius: var(--md-shape-sm);
  }
`;

export const ImageViewerMeta = styled.figcaption`
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
`;

// ── Text fields ────────────────────────────────────────────────────────────

/**
 * MD3 outlined text field label. The <label> follows its input/textarea; it
 * rests inside the field and floats onto the outline (Body small, in primary
 * while focused) once the field is focused or filled. `$bg` is the surface the
 * field sits on, used to cut the outline behind the floated label. The
 * placeholder only shows while focused, so it never collides with the label.
 */
export const OutlinedField = styled.div<{ $bg: string; $grow?: boolean }>`
  position: relative;
  min-width: 0;
  ${(p) =>
    p.$grow &&
    css`
      flex: 1;
      display: flex;
      flex-direction: column;
      min-height: 0;
    `}

  > label {
    position: absolute;
    left: 12px;
    top: 16px;
    max-width: calc(100% - 24px);
    padding: 0 4px;
    ${type.bodyLarge}
    color: var(--md-on-surface-variant);
    background: transparent;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    pointer-events: none;
    transform-origin: left center;
    transition:
      top 0.2s ${easeOut},
      font-size 0.2s ${easeOut},
      line-height 0.2s ${easeOut},
      color 0.2s ${easeOut},
      background-color 0s 0.1s;
  }

  > input:not(:focus)::placeholder,
  > textarea:not(:focus)::placeholder {
    color: transparent;
  }

  > :is(input, textarea):focus + label,
  > :is(input, textarea):not(:placeholder-shown) + label {
    top: -8px;
    ${type.bodySmall}
    background: ${(p) => p.$bg};
    transition:
      top 0.2s ${easeOut},
      font-size 0.2s ${easeOut},
      line-height 0.2s ${easeOut},
      color 0.2s ${easeOut},
      background-color 0s;
  }

  > :is(input, textarea):focus + label {
    color: var(--md-primary);
  }
`;

/** MD3 outlined text field, multi-line. */
export const TextArea = styled.textarea`
  width: 100%;
  flex: 1;
  min-height: 96px;
  max-height: 240px;
  /* Fixed size: the panel sets the height and long text scrolls inside. */
  resize: none;
  padding: 16px;
  font-family: inherit;
  ${type.bodyLarge}
  color: var(--md-on-surface);
  caret-color: var(--md-primary);
  background: transparent;
  border: none;
  border-radius: var(--md-shape-xs);
  box-shadow: inset 0 0 0 1px var(--md-outline);
  transition: box-shadow 0.15s ${easeOut};

  &:hover:not(:focus):not(:disabled) {
    box-shadow: inset 0 0 0 1px var(--md-on-surface);
  }

  &:focus,
  &:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--md-primary);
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
  margin-left: 16px;
  color: ${(p) =>
    p.$over ? "var(--md-error)" : "var(--md-on-surface-variant)"};
  font-variant-numeric: tabular-nums;
`;

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

/** MD3 two-line-ish list item: 56dp, leading avatar, state layer on hover. */

// ── Layout shared with the Android app: status pill, cards, bottom bar ──────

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
  height: 28px;
  padding: 0 12px 0 10px;
  border: none;
  border-radius: var(--md-shape-full);
  background: var(--md-surface-container-high);
  color: var(--md-on-surface);
  cursor: pointer;

  &:hover {
    background: var(--md-surface-container-highest);
  }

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

const card = css`
  background: var(--md-surface-container-high);
  color: var(--md-on-surface);
  border-radius: var(--md-shape-lg);
`;

/** On a channel, the whole card copies the code. */
export const ChannelCard = styled.button`
  ${card}
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 16px;
  border: none;
  cursor: pointer;
  text-align: left;
  transition: background-color 0.15s ${easeOut};

  &:hover {
    background: var(--md-surface-container-highest);
  }
`;

/** Monospaced so the code reads unambiguously. */
export const ChannelCode = styled.span`
  flex: 1;
  font-family: var(--font-code);
  font-size: 32px;
  line-height: 40px;
  font-weight: 500;
  letter-spacing: 1px;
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

export const JoinCard = styled.div`
  ${card}
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px;

  > :first-child {
    flex: 1;
  }

  input {
    padding-right: 56px;
  }
`;

/** The arrow inside the code field. */
export const JoinButton = styled(IconButton)`
  position: absolute;
  top: 8px;
  right: 8px;
`;

export const CardList = styled.section`
  display: flex;
  flex-direction: column;
  gap: 12px;

  &:not(:empty) {
    margin-top: 12px;
  }
`;

export const Card = styled.div`
  ${card}
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 12px 12px 12px 16px;
  min-height: 72px;
  animation: ${slideIn} 0.4s ${spring} both;

  > svg {
    width: 24px;
    height: 24px;
    margin-right: 4px;
    flex-shrink: 0;
    color: var(--md-on-surface-variant);
  }
`;

export const CardBody = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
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

export const SaveAll = styled.div`
  display: flex;
  justify-content: flex-end;
`;

/** Waiting for an answer or the first byte. */
export const CircularProgress = styled.div`
  width: 24px;
  height: 24px;
  margin-right: 4px;
  flex-shrink: 0;
  border-radius: 50%;
  border: 3px solid var(--md-secondary-container);
  border-top-color: var(--md-primary);
  animation: ${spin} 1s linear infinite;
`;

export const Hint = styled.p`
  ${type.bodyMedium}
  margin: 24px 16px 0;
  text-align: center;
  color: var(--md-on-surface-variant);
`;

/** From here up the actions sit under the channel card instead of floating. */
const wide = "@media (min-width: 768px)";

/**
 * Phones: toolbar left, send button right, floating at the bottom. Wide
 * screens: a plain row under the channel card, sending first.
 */
export const BottomBar = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(16px + env(safe-area-inset-bottom));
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
    align-items: center;
    width: 100%;
    margin-top: 12px;
  }
`;

export const WideSend = styled.div`
  display: none;
  gap: 8px;

  ${wide} {
    display: flex;
  }
`;

export const Toolbar = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 12px;
  border-radius: var(--md-shape-full);
  background: var(--md-surface-container-highest);
  color: var(--md-on-surface);
  box-shadow: var(--md-elevation-3);

  ${wide} {
    height: 40px;
    padding: 0;
    background: transparent;
    box-shadow: none;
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
  align-items: flex-end;
  gap: 8px;
`;

export const SendMenuItem = styled.button`
  ${type.titleMedium}
  display: flex;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 24px 0 20px;
  border: none;
  border-radius: var(--md-shape-full);
  background: var(--md-primary-container);
  color: var(--md-on-primary-container);
  box-shadow: var(--md-elevation-2);
  cursor: pointer;
  animation: ${slideIn} 0.25s ${spring} both;

  &:hover {
    background: color-mix(
      in srgb,
      var(--md-on-primary-container) 8%,
      var(--md-primary-container)
    );
  }
`;

/** Square with round corners when closed, a full circle while the menu is open. */
export const SendFab = styled.button<{ $open: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border: none;
  border-radius: ${(p) => (p.$open ? "28px" : "16px")};
  background: ${(p) =>
    p.$open ? "var(--md-primary)" : "var(--md-primary-container)"};
  color: ${(p) =>
    p.$open ? "var(--md-on-primary)" : "var(--md-on-primary-container)"};
  box-shadow: var(--md-elevation-3);
  cursor: pointer;
  transition:
    border-radius 0.3s ${spring},
    background-color 0.2s ${easeOut};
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
  border-radius: var(--md-shape-xl);
  background: color-mix(in srgb, var(--md-primary-container) 90%, transparent);
  color: var(--md-on-primary-container);
  pointer-events: none;
`;

export const Footer = styled.div`
  margin-top: 24px;
  text-align: center;
  animation: ${fadeUp} 0.5s ${spring} 0.6s both;
`;

export const FooterLinks = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
  flex-wrap: wrap;
`;

/** Text-button-like footer link with a state layer. */
export const FooterLink = styled.a`
  ${touchTarget}
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: var(--md-shape-full);
  color: var(--md-on-surface-variant);
  text-decoration: none;
  transition: background-color 0.15s ${easeOut};
  ${stateLayer("var(--md-on-surface-variant)")}
`;

// Modal Components

export const ModalFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
`;

// MD3 snackbar: inverse surface, 4dp corners, level 3, one at a time.
export const SnackbarHost = styled.div`
  position: fixed;
  left: 50%;
  bottom: calc(96px + env(safe-area-inset-bottom)); /* above the toolbar */
  transform: translateX(-50%);
  z-index: 9999;
  width: min(560px, calc(100vw - 32px));
  pointer-events: none;

  @media (min-width: 768px) {
    bottom: 24px;
  }
`;

export const Snackbar = styled.div<{ $visible: boolean; $leaving: boolean }>`
  pointer-events: auto;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 6px 8px 6px 16px;
  background: var(--md-inverse-surface);
  color: var(--md-inverse-on-surface);
  border-radius: var(--md-shape-xs);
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
  ${stateLayer()}
  ${touchTarget}
  transition: background-color 0.15s ${easeOut};
  border-radius: var(--md-shape-full);
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  width: 40px;
  height: 40px;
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
  border-radius: var(--md-shape-full);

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
  border-radius: var(--md-shape-lg);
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

export const QrCaption = styled.p<{ $scanned: boolean }>`
  margin-top: 12px;
  ${type.bodySmall}
  color: var(--md-on-surface-variant);
  word-break: break-all;
  text-align: center;
  transition: opacity 0.3s, transform 0.3s;
  opacity: ${(p) => (p.$scanned ? 0 : 1)};
  transform: ${(p) => (p.$scanned ? "translateY(6px)" : "none")};
`;
