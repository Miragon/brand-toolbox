import assert from "node:assert/strict";
import test from "node:test";

import { langOf, loginPath, resolveConfig, startPath } from "../lib/hub/config.mjs";
import { renderLoginPage } from "../lib/hub/login-page.mjs";

test("defaults and derived values", () => {
    const c = resolveConfig({ slug: "my-training", title: "My Training" });
    assert.equal(c.locale, "de");
    assert.equal(c.other, "en");
    assert.deepEqual(c.locales, ["de", "en"]);
    assert.equal(c.siteUser, "training");
    assert.equal(c.cookieName, "my_training_session");
});

test("a bad slug or locale is refused", () => {
    for (const bad of [{}, { slug: "" }, { slug: "Has Space" }, { slug: "-x" }]) {
        assert.throws(() => resolveConfig(bad), /slug/);
    }
    assert.throws(() => resolveConfig({ slug: "x", locale: "fr" }), /locale/);
    for (const locales of [[], ["fr"], ["de", "de"], "de"]) {
        assert.throws(() => resolveConfig({ slug: "x", locales }), /"locales?"/, JSON.stringify(locales));
    }
    assert.throws(() => resolveConfig({ slug: "x", locale: "en", locales: ["de"] }), /root language/);
});

test("a hub in one language has no other language", () => {
    const de = resolveConfig({ slug: "x", locales: ["de"] });
    assert.deepEqual(de.locales, ["de"]);
    assert.equal(de.other, undefined);
    assert.equal(loginPath(de, "en"), "/login/");
    assert.equal(startPath(de, undefined), "/");
    assert.equal(langOf(de, "en"), "de");
    const en = resolveConfig({ slug: "x", locales: ["en"] });
    assert.equal(en.locale, "en", "the only language is the root language");
    assert.deepEqual(resolveConfig({ slug: "x", locale: "en", locales: ["de", "en"] }).locales, ["en", "de"]);
});

test("paths follow the root language", () => {
    const de = resolveConfig({ slug: "x", locale: "de" });
    assert.equal(loginPath(de, "de"), "/login/");
    assert.equal(loginPath(de, "en"), "/en/login/");
    assert.equal(startPath(de, "en"), "/en/");
    const en = resolveConfig({ slug: "x", locale: "en" });
    assert.equal(loginPath(en, "en"), "/login/");
    assert.equal(loginPath(en, "de"), "/de/login/");
    assert.equal(langOf(en, "de"), "de");
    assert.equal(langOf(en, "nonsense"), "en");
});

test("the sign-in page carries the title, the language and the twin link", () => {
    const html = renderLoginPage({ slug: "x", title: "A & B", locale: "en" }, "de");
    assert.match(html, /<html lang="de">/);
    assert.match(html, /A &amp; B/);
    assert.match(html, /action="\/api\/login"/);
    assert.match(html, /href="\/login\/"/, "twin is the root-language page");
    assert.match(html, /name="lang" value="de"/);
    assert.throws(() => renderLoginPage({ slug: "x" }, "fr"), /no language "fr"/);
});

test("a one-language sign-in page links to no other language", () => {
    const html = renderLoginPage({ slug: "x", title: "X", locales: ["de"] }, "de");
    assert.match(html, /<html lang="de">/);
    assert.doesNotMatch(html, /lang-switch|English|\/en\//);
    assert.throws(() => renderLoginPage({ slug: "x", locales: ["de"] }, "en"), /no language "en"/);
    assert.throws(() => renderLoginPage({ slug: "x", locales: ["de"] }, undefined), /build-login-pages/);
});

test("the sign-in page uses the brand palette and loads no font from a third party", () => {
    const html = renderLoginPage({ slug: "x", title: "X", locale: "de" }, "de");
    const palette = new Set(["#335DE5", "#2B50D4", "#6B8AFF", "#1D1D1D", "#FFFFFF", "#F9F7F7", "#CD1839", "#FBEEF0", "#FB6D73", "#282828", "#464646"]);
    const used = [...html.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map(([hex]) => hex.toUpperCase());
    assert.ok(used.length > 0);
    for (const hex of used) assert.ok(palette.has(hex), `${hex} is not a brand colour`);
    assert.doesNotMatch(html, /fonts\.googleapis|Manrope/);
    assert.match(html, /font-family: Geist, Inter, "Helvetica Neue", Arial, sans-serif/);
});
