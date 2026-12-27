// Renders every ThrowFiles icon from one drawing: a nine-scallop "cookie" in the
// brand blue with the Material "send" arrow in white.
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

/** Cookie outline centred at (c, c): radius r ± a, nine scallops, one pointing up. */
function cookie(c, r, a, steps = 144) {
  const pts = [];
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * 2 * Math.PI;
    const rr = r + a * Math.cos(9 * t);
    const ang = t - Math.PI / 2;
    pts.push(`${(c + rr * Math.cos(ang)).toFixed(2)} ${(c + rr * Math.sin(ang)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
}

// The 48-unit master: same proportions as the web header and the app's logo.
const COOKIE48 = cookie(24, 21.6, 2.4);
// Material "send" (24-unit glyph), moved into the 48 box as the header does.
const ARROW48 = "M15.51 33.5L36.5 24.5 15.51 15.5 15.5 22.5l15 2-15 2z";

/** The logo in a square of `size` units, the 48-unit mark scaled to `scale` of it. */
function logoSvg(size, { scale = 1, bg = null, arrowOnly = false, arrowFill = "#fff", fill = BLUE } = {}) {
  const s = (size / 48) * scale;
  const off = (size - 48 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    (bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : "") +
    `<g transform="translate(${off} ${off}) scale(${s})">` +
    (arrowOnly ? "" : `<path d="${COOKIE48}" fill="${fill}"/>`) +
    `<path d="${ARROW48}" fill="${arrowFill}"/></g></svg>`;
}

function png(svg, width, out) {
  const data = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: true } }).render().asPng();
  fs.writeFileSync(out, data);
  return data;
}

// ── Web ────────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(web, "favicon.svg"), logoSvg(48, { fill: GREY }) + "\n");
// Safari pinned tab: one colour; the arrow is a hole in the cookie.
fs.writeFileSync(path.join(web, "safari-pinned-tab.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill-rule="evenodd" d="${COOKIE48}${ARROW48}"/></svg>\n`);

const ico = [16, 32, 48].map((n) => png(logoSvg(n, { fill: GREY }), n, path.join(require("os").tmpdir(), `tf-${n}.png`)));
png(logoSvg(16, { fill: GREY }), 16, path.join(web, "favicon-16x16.png"));
png(logoSvg(32, { fill: GREY }), 32, path.join(web, "favicon-32x32.png"));
// Transparent "any" icons for the manifest.
png(logoSvg(512), 192, path.join(web, "logo192.png"));
png(logoSvg(512), 512, path.join(web, "logo512.png"));
png(logoSvg(512), 192, path.join(web, "android-chrome-192x192.png"));
// Maskable: launchers crop to their own shape, so the mark sits inside the
// central 80% safe zone on a white tile.
png(logoSvg(512, { scale: 0.66, bg: "#ffffff" }), 512, path.join(web, "logo-maskable.png"));
// iOS fills transparency with black: give it a white tile.
png(logoSvg(180, { scale: 0.78, bg: "#ffffff" }), 180, path.join(web, "apple-touch-icon.png"));
// Windows tile: shown on the blue TileColor, so just the white arrow.
png(logoSvg(150, { scale: 0.75, arrowOnly: true }), 150, path.join(web, "mstile-150x150.png"));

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
<g transform="translate(96 120) scale(2.5)"><path d="${COOKIE48}" fill="#4daafc"/><path d="${ARROW48}" fill="#181818"/></g>
<text x="248" y="206" ${font} font-size="76"><tspan fill="#4daafc">Throw</tspan><tspan fill="#ffffff">Files</tspan></text>
<text x="96" y="372" ${font} font-size="50" font-weight="600" fill="#ffffff">Send files straight to another device</text>
<text x="96" y="436" ${font} font-size="32" fill="#9d9d9d">No account. Nothing stored.</text>
<text x="96" y="605" ${font} font-size="28" fill="#cccccc">tf.n3d.site</text>
</svg>`;
  png(card, 1200, path.join(web, "og_image.png"));
}

// ── Android ────────────────────────────────────────────────────────────────
// Adaptive icon layers are 108dp; launchers show the central ~66dp. The mark
// is drawn 64dp wide so the cookie shows whole inside any mask.
const s108 = 64 / 48;
const t108 = (108 - 64) / 2;
const group = (body) =>
  `    <group android:translateX="${t108}" android:translateY="${t108}" android:scaleX="${s108.toFixed(4)}" android:scaleY="${s108.toFixed(4)}">\n${body}    </group>\n`;
const vector = (w, vp, body) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generated from the same drawing as the web icons. -->\n` +
  `<vector xmlns:android="http://schemas.android.com/apk/res/android"\n    android:width="${w}dp" android:height="${w}dp"\n    android:viewportWidth="${vp}" android:viewportHeight="${vp}">\n${body}</vector>\n`;

fs.mkdirSync(path.join(res, "drawable"), { recursive: true });

// The launcher icon is glass: a blue glass cookie (gradient, light rim, soft
// highlight and a tight shadow) with the white arrow floating on it, on white.
// Vectors can't blur or cast shadows, so both layers are PNGs: 432 px is
// 108 dp at xxxhdpi, and lower densities scale it down.
const COOKIE1024 = cookie(512, 345, 38, 180);
/** tile: draw the white background; mark: size of cookie and arrow, 0 for none. */
function glassSvg({ tile, mark }) {
  const body = mark === 0 ? "" : `
  <g transform="translate(512 512) scale(${mark}) translate(-512 -512)">
    <path d="${COOKIE1024}" fill="${BLUE}" opacity=".25" transform="translate(0 14)" filter="url(#shadow)"/>
    <path d="${COOKIE1024}" fill="url(#glass)"/>
    <g clip-path="url(#cookieClip)"><ellipse cx="390" cy="280" rx="320" ry="160" fill="#fff" opacity=".42" filter="url(#blur)"/></g>
    <path d="${COOKIE1024}" fill="none" stroke="url(#rim)" stroke-width="8"/>
    <path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z" transform="translate(316 308) scale(17)" fill="#fff" filter="url(#arrowShadow)"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>
  <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
  <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f8cff" stop-opacity=".92"/><stop offset="1" stop-color="${BLUE}" stop-opacity=".96"/></linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#bcd3ff" stop-opacity=".7"/></linearGradient>
  <clipPath id="cookieClip"><path d="${COOKIE1024}"/></clipPath>
  <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="36"/></filter>
  <filter id="arrowShadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#06307a" flood-opacity=".5"/></filter>
</defs>${tile ? `<rect width="1024" height="1024" fill="#ffffff"/>` : ""}${body}</svg>`;
}
fs.mkdirSync(path.join(res, "mipmap-xxxhdpi"), { recursive: true });
// The cookie takes about 56% of the layer, so it shows whole inside any mask.
png(glassSvg({ tile: false, mark: 0.75 }), 432, path.join(res, "mipmap-xxxhdpi/ic_launcher_foreground.png"));
png(glassSvg({ tile: true, mark: 0 }), 432, path.join(res, "mipmap-xxxhdpi/ic_launcher_background.png"));
// Themed icons (Android 13+): one colour, the arrow cut out of the cookie.
fs.writeFileSync(path.join(res, "drawable/ic_launcher_monochrome.xml"), vector(108, 108, group(
  `        <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${COOKIE48}${ARROW48}" />\n`)));
// Status bar: the same silhouette, white on transparent as Android requires.
fs.writeFileSync(path.join(res, "drawable/ic_stat.xml"), vector(24, 48,
  `    <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${COOKIE48}${ARROW48}" />\n`));
// Splash screen. The system shows the middle two thirds of a 288 dp icon, as a
// circle; in an 80-unit canvas the 48-unit mark stays inside it even while it
// overshoots. Colours are in values*/splash.xml.
const splash = (xmlns, mark, plane) =>
  `<vector${xmlns}\n    android:width="288dp" android:height="288dp"\n    android:viewportWidth="80" android:viewportHeight="80">\n` +
  `    <group android:name="mark" android:translateX="16" android:translateY="16"${mark}>\n` +
  `        <path android:fillColor="@color/splash_mark" android:pathData="${COOKIE48}" />\n    </group>\n` +
  `    <group android:translateX="16" android:translateY="16">\n` +
  // A circle inside the scallops, so the plane is only ever seen on the cookie.
  `        <clip-path android:pathData="M5 24a19 19 0 1 0 38 0a19 19 0 1 0 -38 0z" />\n` +
  `        <group android:name="plane"${plane}>\n` +
  `            <path android:fillColor="@color/splash_arrow" android:pathData="${ARROW48}" />\n        </group>\n    </group>\n</vector>\n`;
const NS = ` xmlns:android="http://schemas.android.com/apk/res/android"`;
const HEAD = `<?xml version="1.0" encoding="utf-8"?>\n<!-- Generated by scripts/make-icons.js. -->\n`;
// Android 10 and 11 can't animate the splash: they show the finished mark.
fs.writeFileSync(path.join(res, "drawable/splash_logo.xml"), HEAD + splash(NS, "", ""));
// Android 12+: the cookie spins open, then the plane flies in and settles.
const anim = (prop, from, to, start, ms, ease) =>
  `            <objectAnimator android:propertyName="${prop}" android:valueType="floatType"\n` +
  `                android:valueFrom="${from}" android:valueTo="${to}"\n` +
  `                android:startOffset="${start}" android:duration="${ms}"\n` +
  `                android:interpolator="@android:interpolator/${ease}" />\n`;
const target = (name, anims) =>
  `    <target android:name="${name}">\n        <aapt:attr name="android:animation">\n            <set>\n${anims.join("")}            </set>\n        </aapt:attr>\n    </target>\n`;
fs.writeFileSync(path.join(res, "drawable/splash_animated.xml"),
  `${HEAD}<animated-vector${NS}\n    xmlns:aapt="http://schemas.android.com/aapt">\n    <aapt:attr name="android:drawable">\n` +
  splash("", `\n        android:pivotX="24" android:pivotY="24" android:scaleX="0" android:scaleY="0" android:rotation="-120"`,
    ` android:translateX="-44"`) +
  `    </aapt:attr>\n` +
  target("mark", [
    anim("scaleX", 0, 1, 0, 450, "overshoot"),
    anim("scaleY", 0, 1, 0, 450, "overshoot"),
    anim("rotation", -120, 0, 0, 800, "decelerate_cubic"),
  ]) +
  target("plane", [anim("translateX", -44, 0, 300, 500, "overshoot")]) +
  `</animated-vector>\n`);
fs.mkdirSync(path.join(res, "mipmap-anydpi"), { recursive: true });
fs.writeFileSync(path.join(res, "mipmap-anydpi/ic_launcher.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n` +
  `    <background android:drawable="@mipmap/ic_launcher_background" />\n` +
  `    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n` +
  `    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />\n</adaptive-icon>\n`);

console.log("done");
