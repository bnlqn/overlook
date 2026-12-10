// The sign-in page (ADR 0023): the password goes to Overlook with the token
// the server put in the page, and nowhere else. The password stays in the
// field, and is never kept, logged or put in an address.

import { choices, listen } from "./choices.js";
import { MARK } from "./draw.js";
import { loadWords, t, translate } from "./text.js";

const $ = (id) => document.getElementById(id);

async function signIn(form) {
  const button = form.querySelector("button");
  const answer = $("signin-answer");
  button.disabled = true;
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
  form.elements.password.value = "";
  form.elements.password.focus();
  const wait = Number(r?.headers.get("Retry-After"));
  if (r?.status === 429) answer.innerHTML = t("signin.wait", { n: wait });
  else if (r?.status === 401) answer.innerHTML = t("signin.wrong");
  else if (r?.status === 403) answer.innerHTML = t("signin.expired");
  else answer.innerHTML = t("overlook.no_answer");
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
