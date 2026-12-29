import { SELF } from "../package.mjs";

// The site's VitePress, Mermaid and their helpers: this package's own devDependencies,
// which test/kundenseite.test.mjs holds to the pins of kits/docs/example.
export const SITE_PINS = SELF.devDependencies;

// npm honours overrides only in the root manifest, the deck's. Scoped to VitePress
// and its Mermaid plugin, so Slidev keeps its own vite, as in the brand-toolbox root.
export const HUB_OVERRIDES = {
    vitepress: { vite: "6.4.6" },
    "vitepress-plugin-mermaid": { mermaid: SITE_PINS.mermaid },
};

// The version a new hub starts at. Never released, so the first `feat:` makes 0.1.0.
// create-deck writes it into the root package.json, the manifest below repeats it.
export const HUB_INITIAL_VERSION = "0.0.0";

export const HUB_SCRIPTS = {
    build: "npm run build:site",
    'build:deck': "slidev build deck/slides.md --out ../dist",
    "build:slides": "node scripts/build-slides.mjs",
    "build:login": "node scripts/build-login-pages.mjs",
    "build:site": "npm run build:slides && npm run build --workspace site",
    "dev:site": "npm run build:login && npm run dev:app --workspace site",
};
