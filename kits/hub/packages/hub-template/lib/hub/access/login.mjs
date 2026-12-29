import { Credentials } from "./credentials.mjs";
import { RedirectTarget } from "./redirect-target.mjs";
import { Session } from "./session.mjs";

/** Answers the sign-in form of a hub. */
export class Login {
    #config;
    #getEnv;

    constructor(config, getEnv) {
        this.#config = config;
        this.#getEnv = getEnv;
    }

    async handle(request) {
        if (request.method !== "POST") return this.#json(405, { error: "method not allowed" });

        let form;
        try {
            form = await request.formData();
        } catch {
            return this.#json(400, { error: "invalid form" });
        }

        const lang = this.#config.langOf(form.get("lang"));
        const to = new RedirectTarget(form.get("to")).onThisSiteOr(this.#config.startPath(lang));
        const credentials = Credentials.from(this.#getEnv, this.#config);

        // Gate off → there is nothing to sign in to; just go where you were going.
        if (!credentials.gateIsOn) return this.#redirect(request.url, to);

        // Gate on but nothing to sign with: say so, rather than start a session
        // nobody could verify (or one signed with a guessable key).
        if (credentials.sessionKeyMissing) return this.#json(500, { error: "SESSION_SECRET is not configured" });

        if (!credentials.match(String(form.get("user") ?? ""), String(form.get("password") ?? ""))) {
            return this.#redirect(request.url, `${this.#config.loginPath(lang)}?error=1&to=${encodeURIComponent(to)}`);
        }

        const secure = new URL(request.url).protocol === "https:";
        return this.#redirect(request.url, to, { "set-cookie": await new Session(credentials).start({ secure }) });
    }

    #redirect(url, to, headers = {}) {
        return new Response(null, {
            status: 303,
            headers: { location: new URL(to, url).toString(), "cache-control": "no-store", ...headers },
        });
    }

    #json(status, body) {
        return new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
        });
    }
}
