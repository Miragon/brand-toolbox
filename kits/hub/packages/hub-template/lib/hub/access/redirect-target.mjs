const PLACEHOLDER = "https://x.invalid";

/**
 * Where a visitor asked to go after the sign-in. Only a path on this site may be
 * a redirect target; anything else would make the login an open redirect. A regex
 * is not enough here: the URL parser treats "\" like "/" and drops tabs and
 * newlines, so "/\evil.com" and "/\t/evil.com" both resolve to another origin.
 * So parse it the way the redirect will and compare the origin. Parsing also
 * resolves dot segments, which can leave a path that starts with "//": resolved
 * again, that names a host, so the result is checked too.
 */
export class RedirectTarget {
    #raw;

    constructor(raw) {
        this.#raw = String(raw || "");
    }

    /** The path on this site, or `fallback` when the target leads anywhere else. */
    onThisSiteOr(fallback) {
        if (!this.#raw.startsWith("/")) return fallback;
        let url;
        try {
            url = new URL(this.#raw, PLACEHOLDER);
        } catch {
            return fallback;
        }
        if (url.origin !== PLACEHOLDER || url.pathname.startsWith("//")) return fallback;
        return url.pathname + url.search + url.hash;
    }
}
