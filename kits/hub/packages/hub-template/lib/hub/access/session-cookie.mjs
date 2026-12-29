// Long enough for a multi-day training; signing in again is one form away.
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

/** The cookie a session lives in, as the `Cookie` and `Set-Cookie` headers write it. */
export class SessionCookie {
    #name;

    constructor(name) {
        this.#name = name;
    }

    /** The value out of a `Cookie:` header, or "". */
    valueIn(header) {
        for (const part of String(header || "").split(";")) {
            const eq = part.indexOf("=");
            if (eq < 0) continue;
            if (part.slice(0, eq).trim() === this.#name) return part.slice(eq + 1).trim();
        }
        return "";
    }

    /**
     * The `Set-Cookie` header that stores (or, with maxAge 0, deletes) the session.
     * `Secure` only over https, so `netlify dev` on plain http keeps working.
     */
    setTo(value, { secure, maxAge = SESSION_TTL_SECONDS } = {}) {
        return [`${this.#name}=${value}`, "Path=/", `Max-Age=${maxAge}`, "HttpOnly", "SameSite=Lax", ...(secure ? ["Secure"] : [])].join("; ");
    }
}
