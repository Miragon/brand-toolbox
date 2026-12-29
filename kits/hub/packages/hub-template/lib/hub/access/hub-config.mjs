/** The languages the sign-in has texts for. */
export const LOCALES = ["de", "en"];

/** The settings of one training hub: its languages, the paths that follow from them and the session's names. */
export class HubConfig {
    /** The config with defaults filled in, or an Error saying what is wrong. */
    static resolve(raw = {}) {
        const slug = String(raw.slug ?? "").trim().toLowerCase();
        if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
            throw new Error(`hub.config: "slug" must be lowercase letters, digits and dashes, got ${JSON.stringify(raw.slug)}`);
        }
        const locale = raw.locale ?? (Array.isArray(raw.locales) ? raw.locales[0] : undefined) ?? "de";
        if (!LOCALES.includes(locale)) {
            throw new Error(`hub.config: "locale" must be one of ${LOCALES.join(", ")}, got ${JSON.stringify(locale)}`);
        }
        const locales = HubConfig.#resolveLocales(raw.locales, locale);
        return new HubConfig({
            slug,
            title: String(raw.title ?? slug),
            locale,
            locales,
            other: locales.find((l) => l !== locale),
            siteUser: String(raw.siteUser ?? "training"),
            cookieName: `${slug.replaceAll("-", "_")}_session`,
        });
    }

    /** The languages of the hub, root language first: both unless `raw` names fewer. */
    static #resolveLocales(raw, locale) {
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

    /** From values that are already resolved. */
    constructor({ slug, title, locale, locales, other, siteUser, cookieName }) {
        this.slug = slug;
        this.title = title;
        this.locale = locale;
        this.locales = locales;
        this.other = other;
        this.siteUser = siteUser;
        this.cookieName = cookieName;
    }

    /** Path of the sign-in page for a language: the root language lives at /login/. */
    loginPath(lang) {
        return this.#isOther(lang) ? `/${this.other}/login/` : "/login/";
    }

    /** Start page for a language. */
    startPath(lang) {
        return this.#isOther(lang) ? `/${this.other}/` : "/";
    }

    /** The language a form field or query value names; anything unknown is the root language. */
    langOf(value) {
        return this.#isOther(value) ? this.other : this.locale;
    }

    /** The language of the page at `path`. */
    langAt(path) {
        const inOther = this.other && (path === `/${this.other}` || path.startsWith(`/${this.other}/`));
        return inOther ? this.other : this.locale;
    }

    #isOther(lang) {
        return this.other !== undefined && lang === this.other;
    }
}
