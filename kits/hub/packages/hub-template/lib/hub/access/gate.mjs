import { Credentials } from "./credentials.mjs";
import { Session } from "./session.mjs";

/** Decides for each request to a hub whether it passes, and where it goes instead. */
export class Gate {
    #config;
    #getEnv;
    #open;

    constructor(config, getEnv) {
        this.#config = config;
        this.#getEnv = getEnv;
        this.#open = new Set([
            "/login",
            "/login/",
            ...(config.other ? [`/${config.other}/login`, `/${config.other}/login/`] : []),
            "/api/login",
            "/api/logout",
            "/.netlify/functions/logout",
            "/favicon.ico",
            "/logo.svg",
            "/komet.svg",
            "/miragon-logo.svg",
        ]);
    }

    /** The answer instead of the page, or undefined to let the request through. */
    async handle(request) {
        const credentials = Credentials.from(this.#getEnv, this.#config);

        // No password configured → do not gate.
        if (!credentials.gateIsOn) return;

        // Gate on, but no SESSION_SECRET: nobody could sign in. Fail loudly
        // instead of sending visitors round a login that cannot succeed.
        if (credentials.sessionKeyMissing) return this.#notConfigured();

        const url = new URL(request.url);
        if (this.#isOpen(url.pathname)) return;
        if (await new Session(credentials).isCarriedBy(request)) return; // signed in → continue

        // An API call answers in JSON: a redirect would hand fetch() a login
        // page where it expects data.
        if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/.netlify/")) return this.#unauthorized();
        return this.#toSignIn(url);
    }

    #isOpen(path) {
        return this.#open.has(path) || path.startsWith("/fonts/");
    }

    #notConfigured() {
        return new Response("SESSION_SECRET is not configured. Set it in the Netlify environment variables.", {
            status: 503,
            headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        });
    }

    #unauthorized() {
        return new Response(JSON.stringify({ error: "unauthorized" }), {
            status: 401,
            headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
        });
    }

    /** To the sign-in page, which brings the visitor back to the page they actually asked for. */
    #toSignIn(url) {
        const signIn = this.#config.loginPath(this.#config.langAt(url.pathname));
        const to = encodeURIComponent(url.pathname + url.search);
        return Response.redirect(new URL(`${signIn}?to=${to}`, url), 302);
    }
}
