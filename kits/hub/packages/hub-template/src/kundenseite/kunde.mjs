/** The slug as in the Miragon Hub: lower case letters, digits, single hyphens, at most 63 characters. */
export const SLUG = /^(?=.{1,63}$)[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** As long as a customer's name may be in the Miragon Hub. */
export const NAME_MAX = 120;

/** The customer a page is for, as the Miragon Hub knows them. */
export class Kunde {
    /** The customer, checked: throws a German message for the terminal. */
    static aus({ slug, name } = {}) {
        if (typeof slug !== "string" || !SLUG.test(slug)) {
            throw new Error(
                `Der Slug ${JSON.stringify(slug)} passt nicht: Kleinbuchstaben, Ziffern und einzelne Bindestriche, höchstens 63 Zeichen, wie im Miragon Hub.`,
            );
        }
        const clean = typeof name === "string" ? name.trim() : "";
        if (!clean || clean.length > NAME_MAX || /[\p{Cc}<>]/u.test(clean)) {
            throw new Error(`Der Name fehlt oder passt nicht: 1 bis ${NAME_MAX} Zeichen, ohne Zeilenumbruch, ohne < und >.`);
        }
        return new Kunde(slug, clean);
    }

    constructor(slug, name) {
        this.slug = slug;
        this.name = name;
    }

    /** The name of the customer's repo and of its folder. */
    get repo() {
        return `hub-${this.slug}`;
    }
}
