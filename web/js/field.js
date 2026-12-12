// A field that was refused: what was typed stays, its edge turns, and the
// reason stands beneath it until something else is typed.

import { stateIcon } from "./draw.js";

/** Says under input why its value was refused, as HTML; with no reason, takes back what was said. */
export function refuse(input, why = "") {
  const label = input.closest(".ask");
  if (label.nextElementSibling?.matches(".refused")) label.nextElementSibling.remove();
  input.toggleAttribute("aria-invalid", false);
  input.removeAttribute("aria-describedby");
  if (!why) return;
  const id = `refused-${input.name || "value"}`;
  input.setAttribute("aria-invalid", "true");
  input.setAttribute("aria-describedby", id);
  label.insertAdjacentHTML(
    "afterend",
    `<p class="refused" id="${id}" role="alert">${stateIcon("down", false, 12)}<span>${why}</span></p>`,
  );
  input.addEventListener("input", () => refuse(input), { once: true });
}
