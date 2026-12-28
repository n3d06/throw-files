/** Label colour by kind of file, as in the icon sets of the time. */
const COLORS: [RegExp, string][] = [
  [/^pdf$/, "#c8201c"],
  [/^(docx?|odt|rtf|txt|md)$/, "#2458a8"],
  [/^(xlsx?|ods|csv)$/, "#2c7d32"],
  [/^(pptx?|odp|key)$/, "#c4511a"],
  [/^(png|jpe?g|gif|webp|svg|heic|avif|bmp)$/, "#7a3aa0"],
  [/^(mp[34]|mov|mkv|avi|webm|wav|flac|ogg|m4a)$/, "#0d7a86"],
  [/^(zip|rar|7z|gz|tar|apk|exe|dmg|iso)$/, "#8a5a00"],
];

/** A sheet of paper with a folded corner and the file's extension on it. */
export const FileIcon = ({ name }: { name: string }) => {
  const dot = name.lastIndexOf(".");
  const ext = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
  const label = ext.length <= 4 ? ext.toUpperCase() : "";
  const color = COLORS.find(([kinds]) => kinds.test(ext))?.[1] ?? "#5a6b7a";
  return (
    <svg width="32" height="36" viewBox="0 0 32 36" aria-hidden="true">
      <path d="M4.5 1.5h16l7 7v26h-23z" fill="#fff" stroke="#8a98a5" />
      <path d="M20.5 1.5v7h7z" fill="#dfe7ee" stroke="#8a98a5" />
      <rect x="1" y="17" width="30" height="12" rx="2" fill={color} />
      <text
        x="16"
        y="26.2"
        textAnchor="middle"
        fontSize="9"
        fontWeight="bold"
        fontFamily="Arial, sans-serif"
        fill="#fff"
      >
        {label}
      </text>
    </svg>
  );
};
