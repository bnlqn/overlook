// The sign-in page (ADR 0023): the password goes to Overlook with the token
// the server put in the page, and nowhere else. The password stays in the
// field, and is never kept, logged or put in an address.

import { choices, listen } from "./choices.js";
import { MARK, stateIcon } from "./draw.js";
import { refuse } from "./field.js";
import { loadWords, t, translate } from "./text.js";

const $ = (id) => document.getElementById(id);

async function signIn(form) {
  const button = form.querySelector("button");
  button.disabled = true;
  $("signin-answer").textContent = "";
  let r;
  try {
    r = await fetch("signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: document.querySelector('meta[name="signin-token"]').content,
        password: form.elements.password.value,
      }),
    });
  } catch {
    r = undefined;
  } finally {
    button.disabled = false;
  }
  if (r?.ok) return location.assign("./");
  const { password } = form.elements;
  password.value = "";
  password.focus();
  const why = { 401: "signin.wrong", 403: "signin.expired", 429: "signin.wait" }[r?.status] ?? "overlook.no_answer";
  const said = t(why, { n: Number(r?.headers.get("Retry-After")) });
  // The page's age and a server that is away are not the password's doing.
  if (r?.status === 401 || r?.status === 429) refuse(password, said);
  else $("signin-answer").innerHTML = `${stateIcon("down", false, 12)}<span>${said}</span>`;
}

async function start() {
  await loadWords();
  translate(document);
  document.querySelector("main").insertAdjacentHTML("afterend", `<footer class="foot">${choices()}</footer>`);
  listen();
  document.title = t("signin.title");
  $("hello-mark").innerHTML = MARK();
  // Drawn here, as the setup page draws its fields, so that its label is a word from the table.
  $("signin-form").insertAdjacentHTML(
    "afterbegin",
    `<label class="ask"><span>${t("signin.password")}</span><input name="password" type="password" autocomplete="current-password" required></label>`,
  );
  $("signin-form").elements.password.focus();
  $("signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    signIn(e.target);
  });
}

start();
