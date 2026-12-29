/** Paths in a message: the first ones by name, the others as a number. */
export class Aufzaehlung {
    #pfade;

    constructor(pfade) {
        this.#pfade = pfade;
    }

    toString(hoechstens = 10) {
        const weitere = this.#pfade.length - hoechstens;
        return `${this.#pfade.slice(0, hoechstens).join(", ")}${weitere > 0 ? ` und ${weitere} weitere` : ""}`;
    }
}
