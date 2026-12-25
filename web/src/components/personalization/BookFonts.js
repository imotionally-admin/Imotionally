function getFontFormat(source) {
  const extension = source.split(".").pop().toLowerCase();
  return {
    woff2: "woff2",
    woff: "woff",
    ttf: "truetype",
    otf: "opentype",
  }[extension];
}

export default function BookFonts({ book }) {
  const rules = book.fonts
    .filter((font) => font.web)
    .map((font) => {
      const format = getFontFormat(font.web);
      if (!format) return "";
      return `@font-face{font-family:"${font.family}";src:url("${font.web}") format("${format}");font-display:swap;}`;
    })
    .filter(Boolean)
    .join("");

  return rules ? <style>{rules}</style> : null;
}
