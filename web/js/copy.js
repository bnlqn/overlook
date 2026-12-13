// Copying, the one way every button that offers it does it.

import { t } from "./text.js";

/**
 * Copies text, with a field in within to select it in: a browser lets a page
 * at an address without HTTPS, as many homelabs are, copy only what is
 * selected, and a page behind a dialog can't be selected in.
 */
export async function copy(text, within = document.body) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.className = "spoken";
    const was = document.activeElement;
    within.append(field);
    field.select();
    document.execCommand("copy");
    field.remove();
    was?.focus();
  }
}

/** Copies text, and says so in a button's own words for two seconds. */
export async function copyFrom(button, text) {
  const label = button.querySelector("span");
  label.setAttribute("role", "status");
  const words = label.innerHTML;
  // Pressed again while it still says so, it has nothing else to say.
  if (words === t("copied")) return;
  await copy(text);
  label.innerHTML = t("copied");
  setTimeout(() => {
    label.innerHTML = words;
  }, 2000);
}
