// Shared by the server layout (boot script) and the client ThemeToggle.
export type Theme = "system" | "light" | "dark";
export const THEME_STORAGE_KEY = "renisan_theme";

/** Runs before paint (inlined in <head>) so a saved theme never flashes. */
export const themeBootScript = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
