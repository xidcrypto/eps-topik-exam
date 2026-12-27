export const THEME_STORAGE_KEY = "eps-theme";

export type ThemeChoice = "light" | "dark";

export const themeColors: Record<ThemeChoice, string> = {
  light: "#f6f7f4",
  dark: "#0a0f1a",
};

/** Runs before paint. Visitor choice wins; otherwise the server default stays. */
export function themeInitScript(fallback: ThemeChoice) {
  const key = JSON.stringify(THEME_STORAGE_KEY);
  const fallbackJson = JSON.stringify(fallback);
  const light = JSON.stringify(themeColors.light);
  const dark = JSON.stringify(themeColors.dark);
  return `(function(){try{var k=${key};var s=localStorage.getItem(k);var t=s==="dark"||s==="light"?s:${fallbackJson};var el=document.documentElement;el.setAttribute("data-theme",t);el.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="dark"?${dark}:${light});}catch(e){}})();`;
}
