// Kundenseite, verwaltet von @miragon/hub-template (Profil kunde): das Theme von @miragon/docs-starter mit den zwei
// Bausteinen der Kundenseite, die jede Seite ohne Import nutzen kann: <Ansprechpartner /> und <Termine />.
import MiragonTheme from "@miragon/docs-starter/theme"
import type { Theme } from "vitepress"
import Ansprechpartner from "./Ansprechpartner.vue"
import Termine from "./Termine.vue"

export default {
  extends: MiragonTheme,
  enhanceApp({ app }) {
    app.component("Ansprechpartner", Ansprechpartner)
    app.component("Termine", Termine)
  },
} satisfies Theme
