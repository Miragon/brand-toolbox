// The session behind the sign-in page.
//
// The site is gated by a sign-in page (see gate.mjs and login.mjs). A
// successful sign-in sets one signed, HttpOnly session cookie; the edge gate
// lets exactly those requests through. The signature is an HMAC-SHA256 over the
// cookie payload. The key is SESSION_SECRET mixed with the credentials, so
// changing the password also revokes every session it signed. The secret is
// REQUIRED once SITE_PASSWORD is set: a key made of the credentials alone can
// be cracked offline from any cookie. Only a local `netlify dev` run falls back
// to a fixed development secret.
//
// Two runtimes import this file - Deno for the edge function, Node for the
// functions - so it must stay free of runtime-specific APIs. The Web Crypto
// global and atob/btoa exist in both.

import { SESSION_TTL_SECONDS, SessionCookie } from "./session-cookie.mjs";

/** The sessions one pair of credentials signs and recognises. */
export class Session {
    #credentials;
    #cookie;

    constructor(credentials) {
        this.#credentials = credentials;
        this.#cookie = new SessionCookie(credentials.cookieName);
    }

    /**
     * Mint the session cookie VALUE: `v1.<expires>.<signature>`.
     * @param {{now?: number}} [options] clock override for tests, in ms
     */
    async createValue(options = {}) {
        const now = options.now ?? Date.now();
        const payload = `v1.${now + SESSION_TTL_SECONDS * 1000}`;
        const key = await this.#credentials.signingKey("sign");
        const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
        return `${payload}.${this.#base64url(signature)}`;
    }

    /**
     * True when the session cookie value proves a sign-in. Checks shape, expiry
     * and signature (crypto.subtle.verify compares in constant time).
     */
    async verify(value, options = {}) {
        const now = options.now ?? Date.now();
        const parts = String(value || "").split(".");
        if (parts.length !== 3) return false;
        const [version, expires, signature] = parts;
        if (version !== "v1") return false;
        if (!this.#credentials.canSign) return false;
        if (!/^\d+$/.test(expires) || Number(expires) <= now) return false;

        const bytes = this.#bytesOf(signature);
        if (!bytes) return false;
        const key = await this.#credentials.signingKey("verify");
        const payload = new TextEncoder().encode(`v1.${expires}`);
        return crypto.subtle.verify("HMAC", key, bytes, payload);
    }

    /** True when the request carries a valid session cookie. */
    async isCarriedBy(request, options = {}) {
        const value = this.#cookie.valueIn(request.headers.get("cookie"));
        return value ? this.verify(value, options) : false;
    }

    /** The `Set-Cookie` header that starts a session. */
    async start({ secure }) {
        return this.#cookie.setTo(await this.createValue(), { secure });
    }

    /** The `Set-Cookie` header that ends the session. */
    end({ secure }) {
        return this.#cookie.setTo("", { secure, maxAge: 0 });
    }

    #base64url(bytes) {
        return btoa(String.fromCharCode(...new Uint8Array(bytes)))
            .replaceAll("+", "-")
            .replaceAll("/", "_")
            .replaceAll("=", "");
    }

    /** The bytes of a base64url text, or undefined when it is none. */
    #bytesOf(text) {
        try {
            const decoded = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
            return Uint8Array.from(decoded, (c) => c.charCodeAt(0));
        } catch {
            return undefined;
        }
    }
}
