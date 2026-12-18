// Renders the sign-in page for one language.
//
// Deliberately NOT a VitePress page: it must be readable without a session, and
// the site's /assets/ bundles carry every page's content, so the page is
// self-contained (inline styles, one small script) and only leans on the logo,
// which the edge gate lets through. It POSTs to /api/login and works without
// JavaScript; the script only carries ?to through and shows the error message
// after a failed attempt. `scripts/build-login-pages.mjs` writes the files at
// build time, so they are never checked in and never drift from the config.

import { loginPath, resolveConfig, startPath } from "./config.mjs";

const TEXTS = {
    de: {
        title: "Anmelden",
        hint: "Die Zugangsdaten bekommst du von deiner Trainerin oder deinem Trainer.",
        error: "Anmeldung fehlgeschlagen. Bitte prüfe Benutzername und Passwort.",
        user: "Benutzername",
        password: "Passwort",
        submit: "Anmelden",
        switchTo: "Deutsch",
    },
    en: {
        title: "Sign in",
        hint: "You get the credentials from your trainer.",
        error: "Sign-in failed. Please check your username and password.",
        user: "Username",
        password: "Password",
        submit: "Sign in",
        switchTo: "English",
    },
};

const STYLE = `<style>
  :root {
    --blue: #335DE5;
    --blue-hover: #2B50D4;
    --link: #2B50D4;
    --text: #1D1D1D;
    --fg-muted: color-mix(in srgb, #1D1D1D 72%, #FFFFFF);
    --border: color-mix(in srgb, #1D1D1D 14%, #FFFFFF);
    --bg-soft: #F9F7F7;
    --card: #FFFFFF;
    --error-bg: #FBEEF0;
    --error-fg: #1D1D1D;
    --error-border: #CD1839;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      --link: #6B8AFF;
      --text: #FFFFFF;
      --fg-muted: color-mix(in srgb, #FFFFFF 72%, #1D1D1D);
      --border: #464646;
      --bg-soft: #1D1D1D;
      --card: #282828;
      --error-bg: #282828;
      --error-fg: #FB6D73;
      --error-border: #FB6D73;
    }
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 24px;
    font-family: Geist, Inter, "Helvetica Neue", Arial, sans-serif;
    background: var(--bg-soft);
    color: var(--text);
  }
  main {
    width: 100%;
    max-width: 400px;
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 16px;
    padding: 40px 36px 36px;
    box-shadow: 0 12px 40px rgba(29, 29, 29, 0.08);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 28px;
  }
  .brand img { height: 18px; }
  .brand span {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--fg-muted);
  }
  h1 { font-size: 24px; font-weight: 800; margin: 0 0 6px; }
  .hint { font-size: 14px; color: var(--fg-muted); margin: 0 0 24px; line-height: 1.5; }
  label { display: block; font-size: 13px; font-weight: 600; margin: 0 0 6px; }
  input {
    width: 100%;
    font: inherit;
    font-size: 15px;
    color: inherit;
    background: transparent;
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 11px 14px;
    margin-bottom: 18px;
  }
  input:focus {
    outline: none;
    border-color: var(--blue);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--blue) 20%, transparent);
  }
  button {
    width: 100%;
    font: inherit;
    font-size: 15px;
    font-weight: 700;
    color: #FFFFFF;
    background: var(--blue);
    border: none;
    border-radius: 10px;
    padding: 12px;
    cursor: pointer;
  }
  button:hover { background: var(--blue-hover); }
  .error {
    display: none;
    font-size: 14px;
    line-height: 1.5;
    color: var(--error-fg);
    background: var(--error-bg);
    border: 1px solid var(--error-border);
    border-radius: 10px;
    padding: 12px 14px;
    margin: 0 0 20px;
  }
  .error.show { display: block; }
  .lang { margin-top: 24px; text-align: center; font-size: 13px; }
  .lang a { color: var(--link); text-decoration: none; }
  .lang a:hover { text-decoration: underline; }
</style>`;

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Geist inside the page: before sign-in the gate lets no font file through.
const geistFontFace = (woff2) =>
    `\n<style>@font-face { font-family: Geist; src: url(data:font/woff2;base64,${Buffer.from(woff2).toString("base64")}) format("woff2"); font-weight: 100 900; font-display: swap; }</style>`;

/**
 * The sign-in page HTML for `lang` (the root language or the other one).
 * `geist` is the Latin Geist variable font as woff2 bytes; without it the page
 * falls back to the next font of its stack.
 */
export function renderLoginPage(rawConfig, lang, { logo = "/komet.svg", geist } = {}) {
    const config = resolveConfig(rawConfig);
    if (!config.locales.includes(lang)) {
        throw new Error(
            `The hub has no language ${JSON.stringify(lang)} (hub.config "locales"); update scripts/build-login-pages.mjs from @miragon/hub-template`,
        );
    }
    const t = TEXTS[lang];
    const twin = config.locales.find((l) => l !== lang);
    const twinLogin = twin && loginPath(config, twin);
    const title = escapeHtml(config.title);
    const twinLink = twin ? `\n  <p class="lang"><a id="lang-switch" href="${twinLogin}">${TEXTS[twin].switchTo}</a></p>` : "";
    const twinScript = twin ? `\n    document.getElementById("lang-switch").href = "${twinLogin}?to=" + encodeURIComponent(to);` : "";

    return `<!doctype html>
<!-- Generated by scripts/build-login-pages.mjs from hub.config.mjs. Do not edit. -->
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${t.title} – ${title}</title>${geist ? geistFontFace(geist) : ""}
${STYLE}
</head>
<body>
<main>
  <div class="brand">
    <img src="${escapeHtml(logo)}" alt="">
    <span>${title}</span>
  </div>
  <h1>${t.title}</h1>
  <p class="hint">${t.hint}</p>
  <p class="error" id="error">${t.error}</p>
  <form method="post" action="/api/login">
    <input type="hidden" name="to" id="to" value="${startPath(config, lang)}">
    <input type="hidden" name="lang" value="${lang}">
    <label for="user">${t.user}</label>
    <input id="user" name="user" autocomplete="username" autocapitalize="none" autofocus required>
    <label for="password">${t.password}</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required>
    <button type="submit">${t.submit}</button>
  </form>${twinLink}
</main>
<script>
  // Carry the originally requested page through the form, keep it across a
  // failed attempt, and mirror it onto the language switch, if there is one.
  // Only same-site paths: the function checks again, this is just the client half.
  var params = new URLSearchParams(location.search);
  var to = params.get("to") || "";
  var sameSite = false;
  try { sameSite = to.charAt(0) === "/" && new URL(to, "https://x.invalid").origin === "https://x.invalid"; } catch (e) {}
  if (sameSite) {
    document.getElementById("to").value = to;${twinScript}
  }
  if (params.get("error")) document.getElementById("error").classList.add("show");
</script>
</body>
</html>
`;
}
