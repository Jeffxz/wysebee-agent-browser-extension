// The welcome page: the tab the worker opens once, when the extension is first installed.
// It says what Wysebee Agent and Wysebee Cloud are for, how to pair this browser, where
// the documentation is, and offers a button to Wysebee Cloud to sign in or sign up.
//
// The Wysebee Cloud it points to is the worker's (the Server tab's, else the build's), so a
// self-hosted or local build sends people to their own server. Drawn again whenever the page
// comes back into view, so it says "paired" once the person has paired in the side panel.

import { SERVER } from "../server.js";
import { el, fill, send, t, useBrowserLanguage, useLanguage, useTheme } from "./shared.js";

/** Wysebee's documentation, on its website (www.wysebee.com, never the cloud's server). */
export const DOCS = [
  { key: "extension", url: "https://www.wysebee.com/browser-extension" },
  { key: "mcp", url: "https://www.wysebee.com/docs/mcp" },
  { key: "cloud", url: "https://www.wysebee.com/cloud" },
  { key: "all", url: "https://www.wysebee.com/docs" },
];

/** What the extension and Wysebee Cloud let a person do, each a title and a line. */
export const FEATURES = ["test", "chores", "debug", "anywhere", "control"];

/** The pairing steps, in order. */
export const STEPS = ["signIn", "panel", "pair", "code"];

const page = () => document.getElementById("welcome");

/** This tab's window, for opening the side panel beside it: found once, before any click. */
let windowId;

/**
 * Open the side panel in this window. It must be called straight from the click (the
 * browser opens it only in answer to a gesture); when it cannot, the hint says where the bee is.
 */
function openPanel(hint) {
  const showHint = () => {
    hint.hidden = false;
  };
  try {
    chrome.sidePanel.open({ windowId }).catch(showHint);
  } catch {
    showHint();
  }
}

function link(url, props, ...children) {
  return el("a", { href: url, target: "_blank", rel: "noopener", ...props }, ...children);
}

/** Draw the page from the worker's state (null when it does not answer). */
export async function render() {
  const state = await send({ type: "get_state" });
  if (state) {
    useTheme(state.theme);
    await useLanguage(state.language);
  } else {
    await useBrowserLanguage();
  }
  const server = state?.server || SERVER;
  const agent = state?.link?.phase === "paired" ? state.link.agent : null;
  document.title = t("welcome.pageTitle");

  const hint = el("p", { class: "muted small", hidden: true, text: t("welcome.steps.panel.fallback") });
  fill(
    page(),
    el(
      "header",
      { class: "welcome-hero" },
      el("img", { src: "../icon.png", alt: "", width: 64, height: 64 }),
      el("h1", { text: t("welcome.title") }),
      el("p", { class: "lead", text: t("welcome.lead") }),
      agent
        ? el("p", { class: "notice", text: t("welcome.paired", { label: agent.label || agent.name }) })
        : null,
      el(
        "div",
        { class: "row center" },
        link(server, { class: "btn primary big", text: t("welcome.cta") }),
      ),
      el("p", { class: "muted small", text: t("welcome.ctaHint", { server }) }),
    ),
    el(
      "section",
      { class: "stack" },
      el("h2", { text: t("welcome.features.title") }),
      el(
        "div",
        { class: "welcome-grid" },
        FEATURES.map((key) =>
          el(
            "div",
            { class: "card" },
            el("p", { class: "strong", text: t(`welcome.features.${key}.title`) }),
            el("p", { class: "muted", text: t(`welcome.features.${key}.text`) }),
          ),
        ),
      ),
    ),
    el(
      "section",
      { class: "stack" },
      el("h2", { text: t("welcome.steps.title") }),
      el(
        "ol",
        { class: "welcome-steps" },
        STEPS.map((key, i) =>
          el(
            "li",
            { class: "card" },
            el("span", { class: "step-number", text: String(i + 1) }),
            el(
              "div",
              { class: "stack grow" },
              el("p", { class: "strong", text: t(`welcome.steps.${key}.title`) }),
              el("p", { class: "muted", text: t(`welcome.steps.${key}.text`) }),
              key === "signIn" && el("div", { class: "row" }, link(server, { class: "btn", text: t("welcome.cta") })),
              key === "panel" && [
                el("div", { class: "row" }, el("button", { type: "button", class: "btn", text: t("welcome.steps.panel.open"), onclick: () => openPanel(hint) })),
                hint,
              ],
            ),
          ),
        ),
      ),
    ),
    el(
      "section",
      { class: "stack" },
      el("h2", { text: t("welcome.docs.title") }),
      el(
        "ul",
        { class: "card list" },
        DOCS.map(({ key, url }) =>
          el(
            "li",
            {},
            link(url, { class: "strong", text: t(`welcome.docs.${key}.title`) }),
            el("p", { class: "muted small", text: t(`welcome.docs.${key}.text`) }),
          ),
        ),
      ),
    ),
  );
}

chrome.tabs.getCurrent().then((tab) => {
  windowId = tab?.windowId;
});
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") void render();
});
void render();
