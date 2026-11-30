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
function logoSvg(size, { scale = 1, bg = null, arrowOnly = false, arrowFill = "#fff" } = {}) {
  const s = (size / 48) * scale;
  const off = (size - 48 * s) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">` +
    (bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : "") +
    `<g transform="translate(${off} ${off}) scale(${s})">` +
    (arrowOnly ? "" : `<path d="${COOKIE48}" fill="${BLUE}"/>`) +
    `<path d="${ARROW48}" fill="${arrowFill}"/></g></svg>`;
}

function png(svg, width, out) {
  const data = new Resvg(svg, { fitTo: { mode: "width", value: width }, font: { loadSystemFonts: true } }).render().asPng();
  fs.writeFileSync(out, data);
  return data;
}

// ── Web ────────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(web, "favicon.svg"), logoSvg(48) + "\n");
// Safari pinned tab: one colour; the arrow is a hole in the cookie.
fs.writeFileSync(path.join(web, "safari-pinned-tab.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill-rule="evenodd" d="${COOKIE48}${ARROW48}"/></svg>\n`);

const ico = [16, 32, 48].map((n) => png(logoSvg(n), n, path.join(require("os").tmpdir(), `tf-${n}.png`)));
png(logoSvg(16), 16, path.join(web, "favicon-16x16.png"));
png(logoSvg(32), 32, path.join(web, "favicon-32x32.png"));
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

// Social preview card, same layout as before with the new mark and name.
{
  const card = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420">
<rect width="800" height="420" fill="#f8f8fa"/>
<rect x="55.5" y="55.5" width="689" height="309" rx="24" fill="#fff" stroke="#e1e3e8"/>
<g transform="translate(92 88) scale(1.8)"><path d="${COOKIE48}" fill="${BLUE}"/><path d="${ARROW48}" fill="#fff"/></g>
<text x="95" y="250" font-family="Segoe UI, Roboto, Arial, sans-serif" font-size="44"><tspan fill="${BLUE}">Throw</tspan><tspan fill="#1f1f23">Files</tspan></text>
<text x="95" y="304" font-family="Segoe UI, Roboto, Arial, sans-serif" font-size="20" fill="#44474e">Send files straight from one device to another.</text>
<text x="95" y="334" font-family="Segoe UI, Roboto, Arial, sans-serif" font-size="14" fill="#74777f">Direct P2P or relayed in memory. Nothing stored. No account.</text>
</svg>`;
  png(card, 800, path.join(web, "og_image.png"));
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
fs.writeFileSync(path.join(res, "drawable/ic_launcher_foreground.xml"), vector(108, 108, group(
  `        <path android:fillColor="${BLUE}" android:pathData="${COOKIE48}" />\n` +
  `        <path android:fillColor="#FFFFFF" android:pathData="${ARROW48}" />\n`)));
// Themed icons (Android 13+): one colour, the arrow cut out of the cookie.
fs.writeFileSync(path.join(res, "drawable/ic_launcher_monochrome.xml"), vector(108, 108, group(
  `        <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${COOKIE48}${ARROW48}" />\n`)));
// Status bar: the same silhouette, white on transparent as Android requires.
fs.writeFileSync(path.join(res, "drawable/ic_stat.xml"), vector(24, 48,
  `    <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="${COOKIE48}${ARROW48}" />\n`));
fs.mkdirSync(path.join(res, "mipmap-anydpi"), { recursive: true });
fs.writeFileSync(path.join(res, "mipmap-anydpi/ic_launcher.xml"),
  `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n` +
  `    <background android:drawable="@color/ic_launcher_background" />\n` +
  `    <foreground android:drawable="@drawable/ic_launcher_foreground" />\n` +
  `    <monochrome android:drawable="@drawable/ic_launcher_monochrome" />\n</adaptive-icon>\n`);

console.log("done");
