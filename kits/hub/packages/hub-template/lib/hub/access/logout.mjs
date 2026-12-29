import { Credentials } from "./credentials.mjs";
import { Session } from "./session.mjs";

/** Ends the session of a visitor and sends them to the sign-in page. */
export class Logout {
    #config;
    #getEnv;

    constructor(config, getEnv) {
        this.#config = config;
        this.#getEnv = getEnv;
    }

    async handle(request) {
        const url = new URL(request.url);
        const lang = this.#config.langOf(await this.#requestedLang(request, url));
        const session = new Session(Credentials.from(this.#getEnv, this.#config));

        return new Response(null, {
            status: 303,
            headers: {
                location: new URL(this.#config.loginPath(lang), url).toString(),
                "set-cookie": session.end({ secure: url.protocol === "https:" }),
                "cache-control": "no-store",
            },
        });
    }

    async #requestedLang(request, url) {
        const inQuery = url.searchParams.get("lang");
        if (request.method !== "POST") return inQuery;
        try {
            return String((await request.formData()).get("lang") ?? inQuery ?? "");
        } catch {
            return inQuery; // No form body is fine; the query parameter decides.
        }
    }
}
