// Day and night.
//
// A first visit follows the browser (prefers-color-scheme), and keeps
// following it live: switch the OS to dark at sunset and the town goes dark
// too. Pressing the ☾/☀ button (or T) pins a choice in localStorage, and from
// then on the OS setting is ignored on this device.
//
// index.html sets data-theme with the same rule before first paint, so the
// page never flashes the wrong theme; this module takes over from there.

const KEY = "devtown-theme";
const system = matchMedia("(prefers-color-scheme: dark)");
const META = { light: "#1d2033", dark: "#0f1220" };

const saved = () => {
  const v = localStorage.getItem(KEY);
  return v === "light" || v === "dark" ? v : null;
};

let current = saved() || (system.matches ? "dark" : "light");
const listeners = [];

function apply(theme) {
  current = theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META[theme]);
  for (const fn of listeners) fn(theme);
}

export const theme = () => current;
export const isNight = () => current === "dark";

/** Calls fn now and on every change. */
export function onTheme(fn) {
  listeners.push(fn);
  fn(current);
}

export function setTheme(theme) {
  localStorage.setItem(KEY, theme);
  apply(theme);
}

export const toggleTheme = () => setTheme(isNight() ? "light" : "dark");

system.addEventListener("change", (e) => {
  if (!saved()) apply(e.matches ? "dark" : "light");
});

apply(current);
