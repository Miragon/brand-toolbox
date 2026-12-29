// Fixed secret for `netlify dev` only; anywhere else a missing SESSION_SECRET
// means no sessions at all (see `sessionKeyMissing`).
const LOCAL_DEV_SECRET = "hub-template-local-dev-only";

/**
 * The credential pair of a hub plus the signing secret.
 *
 * Deno (the edge function) and Node (the functions) both import this file, so it
 * must stay free of runtime-specific APIs. The caller passes its own env reader in.
 */
export class Credentials {
    /**
     * @param {(key: string) => string | undefined} get env reader for this runtime
     * @param {{cookieName: string, slug: string, siteUser: string}} config resolved hub config
     */
    static from(get, config) {
        return new Credentials({
            siteUser: get("SITE_USER") || config.siteUser,
            sitePassword: get("SITE_PASSWORD") || "",
            sessionSecret: get("SESSION_SECRET") || "",
            // Netlify sets CONTEXT to "dev" under `netlify dev`.
            isLocal: get("CONTEXT") === "dev" || get("NETLIFY_DEV") === "true",
            cookieName: config.cookieName,
            keyPrefix: config.slug,
        });
    }

    constructor({ siteUser, sitePassword, sessionSecret, isLocal, cookieName, keyPrefix }) {
        this.siteUser = siteUser;
        this.sitePassword = sitePassword;
        this.sessionSecret = sessionSecret;
        this.isLocal = isLocal;
        this.cookieName = cookieName;
        this.keyPrefix = keyPrefix;
    }

    /** Without a password the gate is off. */
    get gateIsOn() {
        return Boolean(this.sitePassword);
    }

    /**
     * Does this user/password pair, as entered on the sign-in page, check out?
     * An empty password never authenticates: a variable accidentally left blank
     * must not turn into "no password needed".
     */
    match(user, password) {
        return this.gateIsOn && user === this.siteUser && password === this.sitePassword;
    }

    /** Is there a secret to sign sessions with? */
    get canSign() {
        return Boolean(this.#signingSecret);
    }

    /**
     * True when the gate is on but there is no secret to sign sessions with. The
     * site then refuses to start sessions instead of falling back to a key an
     * attacker could derive.
     */
    get sessionKeyMissing() {
        return this.gateIsOn && !this.canSign;
    }

    /** The HMAC key for `usage`: "sign" or "verify". */
    async signingKey(usage) {
        return crypto.subtle.importKey("raw", new TextEncoder().encode(this.#keyMaterial()), { name: "HMAC", hash: "SHA-256" }, false, [usage]);
    }

    get #signingSecret() {
        return this.sessionSecret || (this.isLocal ? LOCAL_DEV_SECRET : "");
    }

    // The secret first, then the credentials, separated by NUL so no
    // concatenation of values can collide.
    #keyMaterial() {
        if (!this.canSign) throw new Error("SESSION_SECRET is not set");
        return [this.#signingSecret, this.keyPrefix, this.siteUser, this.sitePassword].join("\u0000");
    }
}
