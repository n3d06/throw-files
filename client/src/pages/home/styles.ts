// Styled-components for the Home page: a main column and a sidebar of boxes.
// Motion is decorative only: the global prefers-reduced-motion rule in
// App.less collapses every animation and transition here to ~0ms.
import styled, { css, keyframes } from "styled-components";
import { Input, field } from "../../components/input";

const narrow = "@media (max-width: 700px)";

export const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 250px;
  align-items: start;
  gap: 16px;
  padding: 20px;

  ${narrow} {
    grid-template-columns: minmax(0, 1fr);
    padding: 16px 12px;
  }
`;

export const Main = styled.main`
  &:focus {
    outline: none;
  }
`;

export const SkipToContent = styled.a`
  position: absolute;
  top: -60px;
  left: 8px;
  z-index: 10;
  padding: 8px 16px;
  background: var(--notice);
  border: 1px solid var(--notice-border);

  &:focus {
    top: 8px;
  }
`;

export const Heading = styled.h1`
  margin-bottom: 12px;
  font-family: var(--font-logo);
  font-size: 24px;
  line-height: 32px;
  letter-spacing: -0.3px;
  color: var(--heading);
`;

export const Muted = styled.p<{ $error?: boolean; $desktop?: boolean }>`
  /* Hints about dragging and keyboard shortcuts mean nothing on a phone. */
  @media (pointer: coarse) {
    ${(p) => p.$desktop && "visibility: hidden; height: 0; margin: 0 !important;"}
  }

  color: ${(p) => (p.$error ? "var(--error)" : "var(--muted)")};
`;

// ── Start ───────────────────────────────────────────────────────────────────

/** The big button on its own patch, then the code form under it. */
export const Hero = styled.div`
  padding: 24px 16px;
  margin-bottom: 16px;
  border: 1px solid var(--line);
  border-radius: 5px;
  background: var(--title-bar);
  text-align: center;

  p {
    margin-top: 12px;
  }
`;

export const InlineForm = styled.div`
  display: flex; /* stretched: the button is as tall as the field */
  gap: 8px;
`;

export const CodeInput = styled(Input)`
  max-width: 220px;

  &:not(:placeholder-shown) {
    font-family: var(--font-code);
    letter-spacing: 3px;
    text-transform: uppercase;
  }
`;

/** Numbered steps with glossy balls, side by side where there is room. */
export const Steps = styled.ol`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 16px;
  list-style: none;
  counter-reset: step;

  li {
    position: relative;
    min-height: 28px;
    padding: 4px 0 4px 36px;
    counter-increment: step;
  }

  ${narrow} {
    grid-template-columns: minmax(0, 1fr);
  }

  li::before {
    content: counter(step);
    position: absolute;
    left: 0;
    top: 0;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: linear-gradient(#ffc25c, #ff9d1e 50%, #f28500 51%, #ffb340);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
    color: #4a2500;
    font: bold 15px/28px var(--font);
    text-align: center;
  }
`;

// ── Connecting the other device ─────────────────────────────────────────────

export const Invite = styled.div`
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 20px;

  @media (max-width: 520px) {
    grid-template-columns: minmax(0, 1fr);

    > :first-child {
      width: 100%;
      max-width: 240px;
      margin: 0 auto;
    }
  }
`;

export const QrFrame = styled.div`
  padding: 4px;
  border: 1px solid var(--field-border);
  background: #fff;

  aside & {
    max-width: 224px;
    margin: 0 auto;
  }
`;

export const FieldRow = styled.div`
  margin-top: 12px;

  label {
    display: block;
    margin-bottom: 4px;
    font-weight: bold;
  }

  > div {
    display: flex;
    gap: 8px;
  }
`;

export const CodeBox = styled(Input)`
  font-family: var(--font-code);
  font-size: 22px;
  letter-spacing: 4px;
`;

// ── Sending ─────────────────────────────────────────────────────────────────

/** Files can be dropped anywhere on the page; this is where it says so. */
export const DropZone = styled.div`
  padding: 20px 12px;
  border: 2px dashed var(--line);
  border-radius: 5px;
  background: var(--field);
  text-align: center;

  p {
    margin-top: 12px;
  }
`;

export const TextArea = styled.textarea`
  ${field}
  display: block;
  height: 80px;
  padding: 8px 12px;
  resize: vertical;
`;

export const FormFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 8px;
`;

/** A keycap. */
export const Key = styled.kbd`
  display: inline-block;
  padding: 0 6px;
  border: 1px solid var(--field-border);
  border-bottom-width: 2px;
  border-radius: 4px;
  background: var(--button);
  color: var(--button-text);
  font: 12px/18px var(--font);
`;

// ── Files and messages ──────────────────────────────────────────────────────

export const FilesSlot = styled.div`
  margin-top: 16px;
`;

/** Zebra rows across the three lists, to the edges of their box. */
export const Lists = styled.div`
  margin: -12px;
`;

export const Row = styled.div<{ $offer?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  background: var(--page);

  &:nth-child(even) {
    background: var(--stripe);
  }

  ${(p) =>
    p.$offer &&
    css`
      &,
      &:nth-child(even) {
        background: var(--notice);
        color: var(--notice-text);
      }
    `}
`;

export const RowBody = styled.div`
  flex: 1;
  min-width: 0;
`;

export const RowTitle = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: bold;
`;

export const RowMeta = styled.div`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  opacity: 0.85;
`;

export const MessageText = styled.div`
  flex: 1;
  min-width: 0;
  max-height: 288px;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
`;

/** On phones these go under the name, so it keeps its room. */
export const RowActions = styled.div<{ $wrap?: boolean }>`
  display: flex;
  align-items: center;
  gap: 16px;

  @media (max-width: 520px) {
    ${(p) => p.$wrap && "flex-basis: 100%; justify-content: flex-end;"}
  }
`;

export const SaveAll = styled.div`
  padding: 8px 12px;
  border-bottom: 1px solid var(--line);
  text-align: right;
`;

const across = keyframes`
  from { transform: translateX(0); }
  to { transform: translateX(100%); }
`;

const arc = keyframes`
  0% { transform: translateY(12px) rotate(-14deg) scale(0.6); opacity: 0; }
  15% { opacity: 1; }
  50% { transform: translateY(-8px) rotate(0deg); }
  85% { opacity: 1; }
  100% { transform: translateY(12px) rotate(14deg) scale(0.6); opacity: 0; }
`;

export const Flight = styled.div`
  display: flex;
  align-items: flex-end;
  max-width: 360px;
  margin: 0 auto;
  padding: 12px;

  > svg {
    flex-shrink: 0;
  }
`;

/** As wide as the gap: sliding it by its own width carries the file across.
    With reduced motion the file rests in the middle. */
export const FlightLane = styled.div<{ $back: boolean }>`
  flex: 1;
  height: 52px;

  div {
    transform: translateX(50%);
    animation: ${across} 1.6s linear infinite;
    animation-direction: ${(p) => (p.$back ? "reverse" : "normal")};
  }

  span {
    display: block;
    width: 32px;
    margin-left: -16px;
    padding-top: 8px;
    animation: ${arc} 1.6s ease-in-out infinite;
    animation-direction: ${(p) => (p.$back ? "reverse" : "normal")};
  }
`;

const stripes = keyframes`
  to { background-position: 24px 0, 0 0; }
`;

export const ProgressTrack = styled.div`
  height: 16px;
  margin: 4px 0;
  border: 1px solid var(--field-border);
  border-radius: 3px;
  background: var(--field);
  box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.2);
  overflow: hidden;
`;

/** The barber pole. */
export const ProgressFill = styled.div`
  /* Progress arrives once per chunk, many times a second: keep it linear and
     short so the bar never lags behind the real byte count. */
  transition: width 0.2s linear;
  height: 100%;
  background:
    linear-gradient(
        -45deg,
        rgba(255, 255, 255, 0.3) 25%,
        transparent 25% 50%,
        rgba(255, 255, 255, 0.3) 50% 75%,
        transparent 75%
      )
      0 0 / 24px 24px,
    var(--bar);
  animation: ${stripes} 0.8s linear infinite;
`;

/** Thumbnail with a white photo border; opens the viewer. */
export const ReadyPreview = styled.button`
  padding: 4px;
  border: 1px solid var(--field-border);
  /* Checkerboard so transparent PNGs stay visible. */
  background: repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%) 50% / 16px 16px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
  cursor: zoom-in;

  img {
    display: block;
    max-width: 100%;
    max-height: 160px;
  }
`;

export const ImageViewer = styled.figure`
  text-align: center;

  img {
    display: block;
    margin: 0 auto 8px;
    max-width: 100%;
    max-height: calc(100dvh - 220px);
  }
`;

// ── Sidebar ─────────────────────────────────────────────────────────────────

export const Details = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 4px 12px;
  margin-bottom: 8px;

  dd {
    font-weight: bold;
  }
`;

export const SideLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  margin-top: 8px;
`;

export type StatusTone = "idle" | "busy" | "p2p" | "relay" | "error";

const TONE_COLOR: Record<StatusTone, string> = {
  idle: "var(--muted)",
  busy: "var(--muted)",
  p2p: "var(--good)",
  relay: "var(--warning)",
  error: "var(--error)",
};

/** The status, with a little lamp. */
export const Status = styled.div<{ $tone: StatusTone }>`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-weight: bold;
  color: ${(p) => TONE_COLOR[p.$tone]};

  &::before {
    content: "";
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 35% 30%, rgba(255, 255, 255, 0.9), transparent 55%),
      currentColor;
    box-shadow: 0 0 2px rgba(0, 0, 0, 0.6);
  }

  button {
    margin-left: auto;
  }
`;

export const Modes = styled.fieldset`
  border: none;

  legend {
    float: left;
    width: 100%;
    margin-bottom: 4px;
    font-weight: bold;
  }

  label {
    clear: both;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 4px 0;
  }

  input {
    margin-top: 3px;
  }

  small {
    display: block;
    font-size: 12px;
    color: var(--muted);
  }
`;

export const Probe = styled.p`
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dotted var(--line);
  font-size: 12px;
  white-space: pre-line;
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
  background: rgba(0, 40, 80, 0.75);
  color: #fff;
  font-family: var(--font-logo);
  font-size: 36px;
  pointer-events: none;
`;

/** The yellow information bar across the top of the window. */
export const SnackbarHost = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1200;
`;

export const Snackbar = styled.div<{ $visible: boolean; $leaving: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 8px 8px 16px;
  border-bottom: 1px solid var(--notice-border);
  background: var(--notice);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
  color: var(--notice-text);
  transform: ${(p) => (p.$visible && !p.$leaving ? "none" : "translateY(-110%)")};
  transition: transform 0.2s ease-out;
`;

/** Clamped to two lines; the full text is in its title. */
export const SnackbarText = styled.div`
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

// QR code — the code morphs into a tick when another device joins.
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
    fill: #6fae1f;
    transform-origin: 50% 50%;
    transform-box: fill-box;
    animation: ${tickDisc} 0.5s ease-out 0.3s both;
  }

  .mark {
    fill: none;
    stroke: #fff;
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 40;
    stroke-dashoffset: 40;
    animation: ${tickDraw} 0.4s ease-out 0.65s forwards;
  }
`;
