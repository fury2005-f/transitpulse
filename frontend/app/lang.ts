// The current UI language, readable from plain helpers (date formatting, API errors) without a React hook.
// LangProvider (i18n.tsx) sets it on every render, before any child renders.
export type Lang = "en" | "ja";

let current: Lang = "en";
export const getLang = (): Lang => current;
export const setCurrentLang = (lang: Lang) => {
  current = lang;
};
