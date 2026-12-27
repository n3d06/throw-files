// Renders every ThrowFiles icon from one drawing: a soft-cornered file with an
// arrow flying into it, cut out so the background shows through.
// Usage, from the repo root:
//   npm i --no-save @resvg/resvg-js@2 && node scripts/make-icons.js .
const fs = require("fs");
const path = require("path");
const { Resvg } = require("@resvg/resvg-js");

const repo = process.argv[2];
const web = path.join(repo, "client/public");
const res = path.join(repo, "android/app/src/main/res");
const BLUE = "#0b57d0";
// Browser tab icon: a mid grey with 3:1 or more on light and dark tab strips.
const GREY = "#808080";

// The 48-unit master; client/src/components/header has a copy of MARK48.
// The arrow, from the file's left edge to its tip (5.5-unit round strokes).
const ARROW_EDGE = "H21.86L18.56 33.06A2.75 2.75 0 0 0 22.44 36.94L30.44 28.94A2.75 2.75 0 0 0 30.44 25.06" +
  "L22.44 17.06A2.75 2.75 0 0 0 18.56 20.94L21.86 24.25H";
const file48 = (leftEdge) =>
  `M23.9 3H34A7 7 0 0 1 41 10V38A7 7 0 0 1 34 45H14A7 7 0 0 1 7 38${leftEdge}V19.9A7 7 0 0 1 9.05 14.95L18.95 5.05A7 7 0 0 1 23.9 3Z`;
const FILE48 = file48("");
const MARK48 = file48(`V29.75${ARROW_EDGE}7`);
// On its own, with a tail long enough to reach past the edge while it moves.
const ARROW48 = `M-20 29.75${ARROW_EDGE}-20Z`;

/** The logo in a square of `size` units, the 48-unit mark scaled to `scale` of it. */
function logoSvg(size, { scale = 1, bg = null, fill = BLUE } = {}) {
  const s = (size / 48) * scale;
  const off = (size - 48 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    (bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : "") +
    `<g transform="translate(${off} ${off}) scale(${s})">` +
    `<path d="${MARK48}" fill="${fill}"/></g></svg>`;
}

function png(svg, width, out) {
  const data = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: true } }).render().asPng();
  fs.writeFileSync(out, data);
  return data;
}

// ── Web ────────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(web, "favicon.svg"), logoSvg(48, { fill: GREY }) + "\n");
// Safari pinned tab: one colour.
fs.writeFileSync(path.join(web, "safari-pinned-tab.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="${MARK48}"/></svg>\n`);

const ico = [16, 32, 48].map((n) => png(logoSvg(n, { fill: GREY }), n, path.join(require("os").tmpdir(), `tf-${n}.png`)));
png(logoSvg(16, { fill: GREY }), 16, path.join(web, "favicon-16x16.png"));
png(logoSvg(32, { fill: GREY }), 32, path.join(web, "favicon-32x32.png"));
// Transparent "any" icons for the manifest.
png(logoSvg(512), 192, path.join(web, "logo192.png"));
png(logoSvg(512), 512, path.join(web, "logo512.png"));
png(logoSvg(512), 192, path.join(web, "android-chrome-192x192.png"));
// Maskable: launchers crop to their own shape, so the mark sits inside the
// central 80% safe zone on a white tile.
png(logoSvg(512, { scale: 0.68, bg: "#ffffff" }), 512, path.join(web, "logo-maskable.png"));
// iOS fills transparency with black: give it a white tile.
png(logoSvg(180, { scale: 0.78, bg: "#ffffff" }), 180, path.join(web, "apple-touch-icon.png"));
// Windows tile: shown on the blue TileColor, so white.
png(logoSvg(150, { scale: 0.6, fill: "#fff" }), 150, path.join(web, "mstile-150x150.png"));

// favicon.ico: PNG-compressed entries (supported since Windows Vista).
{
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(ico.length, 4);
  let offset = 6 + 16 * ico.length;
  const entries = ico.map((data, i) => {
    const n = [16, 32, 48][i];
    const e = Buffer.alloc(16);
    e.writeUInt8(n, 0); e.writeUInt8(n, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(data.length, 8); e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  fs.writeFileSync(path.join(web, "favicon.ico"), Buffer.concat([header, ...entries, ...ico]));
}

// Social preview card in the site's dark colours.
{
  const font = 'font-family="Segoe UI, Roboto, Inter, Arial, sans-serif"';
  const card = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="#181818"/>
<rect y="558" width="1200" height="72" fill="#1f1f1f"/>
<rect y="557" width="1200" height="2" fill="#2b2b2b"/>
<g transform="translate(96 120) scale(2.5)"><path d="${MARK48}" fill="${GREY}"/></g>
<text x="248" y="206" ${font} font-size="76"><tspan fill="#9d9d9d">Throw</tspan><tspan fill="#ffffff">Files</tspan></text>
<text x="96" y="372" ${font} font-size="50" font-weight="600" fill="#ffffff">Send files straight to another device</text>
<text x="96" y="436" ${font} font-size="32" fill="#9d9d9d">No account. Nothing stored.</text>
<text x="96" y="605" ${font} font-size="28" fill="#cccccc">tf.n3d.site</text>
</svg>`;
  png(card, 1200, path.join(web, "og_image.png"));
}

// ── Android ────────────────────────────────────────────────────────────────
// Adaptive icon layers are 108dp; launchers show the central ~66dp. The mark
// is drawn in a 56dp box so it shows whole inside any mask.
const s108 = 56 / 48;
const t108 = (108 - 56) / 2;
const group = (body) =>
  `    <group android:translateX="${t108}" android:translateY="${t108}" android:scaleX="${s108.toFixed(4)}" android:scaleY="${s108.toFixed(4)}">\n${body}    </group>\n`;
const vector = (w, vp, body) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generated from the same drawing as the web icons. -->\n` +
  `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="${w}dp" android:height="${w}dp"\n    android:viewportWidth="${vp}" android:viewportHeight="${vp}">\n${body}</vector>\n`;

fs.mkdirSync(path.join(res, "drawable"), { recursive: true });

// The launcher icon is glass: the mark in blue glass (gradient, light rim, soft
// highlight and a tight shadow) on white, which shows through the arrow.
// Vectors can't blur or cast shadows, so both layers are PNGs: 432 px is
// 108 dp at xxxhdpi, and lower densities scale it down.
/** tile: draw the white background; mark: size of the 48-unit mark in px of 1024, 0 for none. */
function glassSvg({ tile, mark }) {
  const k = mark / 48;
  const body = mark === 0 ? "" : `
  <g transform="translate(${512 - mark / 2} ${512 - mark / 2}) scale(${k})">
    <path d="${MARK48}" fill="${BLUE}" opacity=".25" transform="translate(0 .8)" filter="url(#shadow)"/>
    <path d="${MARK48}" fill="url(#glass)"/>
    <g clip-path="url(#markClip)"><ellipse cx="17" cy="10" rx="19" ry="10" fill="#fff" opacity=".42" filter="url(#blur)"/></g>
    <path d="${MARK48}" fill="none" stroke="url(#rim)" stroke-width=".5"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".8"/></filter>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff" stop-opacity=".92"/><stop offset="1" stop-color="${BLUE}" stop-opacity=".96"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#bcd3ff" stop-opacity=".7"/></linearGradient>
  <clipPath id="markClip"><path d="${MARK48}"/></clipPath>
  <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.1"/></filter>
</defs>${tile ? `<rect width="1024" height="1024" fill="#ffffff"/>` : ""}${body}</svg>`;
}
fs.mkdirSync(path.join(res, "mipmap-xxxhdpi"), { recursive: true });
// The file is about half the layer high, so it shows whole inside any mask.
png(glassSvg({ tile: false, mark: 580 }), 432, path.join(res, "mipmap-xxxhdpi/ic_launcher_foreground.png"));
png(glassSvg({ tile: true, mark: 0 }), 432, path.join(res, "mipmap-xxxhdpi/ic_launcher_background.png"));
// Themed icons (Android 13+): one colour.
fs.writeFileSync(path.join(res, "drawable/ic_launcher_monochrome.xml"), vector(108, 108, group(
  `        <path android:fillColor="#FFFFFFFF" android:pathData="${MARK48}" />\n`)));
// Status bar, white on transparent as Android requires. The app tints it for its own logo.
fs.writeFileSync(path.join(res, "drawable/ic_stat.xml"), vector(24, 48,
  `    <path android:fillColor="#FFFFFFFF" android:pathData="${MARK48}" />\n`));
// Splash screen. The system shows the middle two thirds of a 288 dp icon, as a
// circle; in an 80-unit canvas the 48-unit mark stays inside it even while it
// overshoots. Colours are in values*/splash.xml.
const splash = (xmlns, mark, arrow) =>
  `<vector${xmlns}\n    android:width="288dp" android:height="288dp"\n    android:viewportWidth="80" android:viewportHeight="80">\n` +
  `    <group android:name="mark" android:translateX="16" android:translateY="16"${mark}>\n` +
  `        <path android:fillColor="@color/splash_mark" android:pathData="${FILE48}" />\n` +
  // The arrow is background-coloured and only ever seen on the file, so it reads as a cut-out.
  `        <group>\n            <clip-path android:pathData="${FILE48}" />\n` +
  `            <group android:name="arrow"${arrow}>\n` +
  `                <path android:fillColor="@color/splash_background" android:pathData="${ARROW48}" />\n` +
  `            </group>\n        </group>\n    </group>\n</vector>\n`;
const NS = ` xmlns:android="http://schemas.android.com/apk/res/android"`;
const HEAD = `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generated by scripts/make-icons.js. -->\n`;
// Android 10 and 11 can't animate the splash: they show the finished mark.
fs.writeFileSync(path.join(res, "drawable/splash_logo.xml"), HEAD + splash(NS, "", ""));
// Android 12+: the file swings open, then the arrow flies into it and settles.
const anim = (prop, from, to, start, ms, ease) =>
  `            <objectAnimator android:propertyName="${prop}" android:valueType="floatType"\n` +
  `                android:valueFrom="${from}" android:valueTo="${to}"\n` +
  `                android:startOffset="${start}" android:duration="${ms}"\n` +
  `                android:interpolator="@android:interpolator/${ease}" />\n`;
const target = (name, anims) =>
  `    <target android:name="${name}">\n        <aapt:attr name="android:animation">\n            <set>\n${anims.join("")}            </set>\n        </aapt:attr>\n    </target>\n`;
fs.writeFileSync(path.join(res, "drawable/splash_animated.xml"),
  `${HEAD}<animated-vector${NS}\n    xmlns:aapt="http://schemas.android.com/aapt">\n    <aapt:attr name="android:drawable">\n` +
  splash("", `\n        android:pivotX="24" android:pivotY="24" android:scaleX="0" android:scaleY="0" android:rotation="-30"`,
    ` android:translateX="-44"`) +
  `    </aapt:attr>\n` +
  target("mark", [
    anim("scaleX", 0, 1, 0, 450, "overshoot"),
    anim("scaleY", 0, 1, 0, 450, "overshoot"),
    anim("rotation", -30, 0, 0, 450, "overshoot"),
  ]) +
  target("arrow", [anim("translateX", -44, 0, 300, 500, "overshoot")]) +
  `</animated-vector>\n`);
fs.mkdirSync(path.join(res, "mipmap-anydpi"), { recursive: true });
fs.writeFileSync(path.join(res, "mipmap-anydpi/ic_launcher.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n` +
  `    <background android:drawable="@mipmap/ic_launcher_background" />\n` +
  `    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n` +
  `    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />\n</adaptive-icon>\n`);

console.log("done");
