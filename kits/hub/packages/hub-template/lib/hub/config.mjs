// The per-training settings, read from `hub.config.mjs` in the repo root.
//
//   export default {
//     slug: "my-training",        // names the session cookie (my_training_session)
//     title: "My Training",       // shown on the sign-in page
//     locale: "de",               // language of the site root: "de" or "en"
//     locales: ["de"],            // optional: the languages the hub has, default both
//     siteUser: "training",       // default user name (SITE_USER overrides it)
//   }
//
// The other language, if the hub has it, lives under /<other>/, as in the
// training hubs this was taken from. Only "de" and "en" have sign-in texts.

export const LOCALES = ["de", "en"];

/** The config with defaults filled in, or an Error saying what is wrong. */
export function resolveConfig(raw = {}) {
    const slug = String(raw.slug ?? "").trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
        throw new Error(`hub.config: "slug" must be lowercase letters, digits and dashes, got ${JSON.stringify(raw.slug)}`);
    }
    const locale = raw.locale ?? (Array.isArray(raw.locales) ? raw.locales[0] : undefined) ?? "de";
    if (!LOCALES.includes(locale)) {
        throw new Error(`hub.config: "locale" must be one of ${LOCALES.join(", ")}, got ${JSON.stringify(locale)}`);
    }
    const locales = resolveLocales(raw.locales, locale);
    return {
        slug,
        title: String(raw.title ?? slug),
        locale,
        locales,
        other: locales.find((l) => l !== locale),
        siteUser: String(raw.siteUser ?? "training"),
        cookieName: `${slug.replaceAll("-", "_")}_session`,
    };
}

/** The languages of the hub, root language first: both unless `raw` names fewer. */
function resolveLocales(raw, locale) {
    if (raw === undefined) return [locale, ...LOCALES.filter((l) => l !== locale)];
    const valid = Array.isArray(raw) && raw.length > 0 && raw.every((l) => LOCALES.includes(l)) && new Set(raw).size === raw.length;
    if (!valid) {
        throw new Error(`hub.config: "locales" must name ${LOCALES.join(" and/or ")} without repeats, got ${JSON.stringify(raw)}`);
    }
    if (!raw.includes(locale)) {
        throw new Error(`hub.config: "locales" must include the root language ${JSON.stringify(locale)}, got ${JSON.stringify(raw)}`);
    }
    return [locale, ...raw.filter((l) => l !== locale)];
}

const isOther = (config, lang) => config.other !== undefined && lang === config.other;

/** Path of the sign-in page for a language: the root language lives at /login/. */
export const loginPath = (config, lang) => (isOther(config, lang) ? `/${config.other}/login/` : "/login/");

/** Start page for a language. */
export const startPath = (config, lang) => (isOther(config, lang) ? `/${config.other}/` : "/");

/** The language a form field or query value names; anything unknown is the root language. */
export const langOf = (config, value) => (isOther(config, value) ? config.other : config.locale);
