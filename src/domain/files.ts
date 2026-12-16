function clean(value: string) {
  const name = Array.from(value.replace(/[<>:"/\\|?*\p{Cc}\p{Cf}]/gu, "").replace(/^[.\s]+/, ""))
    .slice(0, 100)
    .join("")
    .replace(/[.\s]+$/, "");
  return /^(con|aux|nul|prn|com\d|lpt\d)(\.|$)/i.test(name) ? `_${name}` : name;
}
export const filename = (title: string, id: string) => clean(title) || `video_${id}`;
export const folder = (value: string) => value.split(/[\\/]/).map(clean).filter(Boolean).join("/");
