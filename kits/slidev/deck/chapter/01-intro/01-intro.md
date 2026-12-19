---
id: s-11f67e16
layout: section
index: "01"
icon: i-lucide-lighthouse
eyebrow: Chapter 01
accent: blue
---

# **Welcome**

What this repository is.

---
id: s-34cb6ce5
layout: person
title: Meet your **speakers**
eyebrow: 01 - Welcome
accent: blue
speakers:
  - name: Jane Doe
    role: Presenter
    photo: /resources/01-intro/speaker-jane-doe.png
    bio: Builds the deck toolkit and keeps the brand in the code, so nobody has to fix it by hand.
    links:
      - type: web
        label: miragon.io
        href: https://miragon.io
  - name: John Roe
    role: Co-Presenter
    photo: /resources/01-intro/speaker-john-roe.png
    bio: Writes the layouts and their checks, and turns your feedback into the next release.
    links:
      - type: github
        label: Miragon
        href: https://github.com/Miragon
---

<!--
  person: one card per entry in `speakers` (one to three). Each entry takes name,
  role, bio, photo and links (type linkedin, github, web, mail or social, a label
  and an optional href). Put a portrait in this chapter's resources/ and set
  `photo: /resources/01-intro/<file>` (square, about 480 px, face centred); omit
  `photo` and the frame shows the initials. The demo portraits are illustrated
  placeholders. The body is one sentence under the title.
  Transition: "One speaker works the same way."
-->

We maintain this template so a Miragon deck takes minutes, not hours.

---
id: s-57548b41
layout: person
title: Meet your **trainer**
eyebrow: 01 - Welcome
accent: blue
speakers:
  - name: Jane Doe
    role: Presenter
    photo: /resources/01-intro/speaker-jane-doe.png
    bio: Builds the deck toolkit and keeps the brand in the code, so nobody has to fix it by hand. Ask her anything about layouts and checks.
    qr: true
    links:
      - type: web
        label: miragon.io
        href: https://miragon.io
      - type: github
        label: Miragon
        href: https://github.com/Miragon
---

<!--
  person with one speaker: the card spans the full width, aligned with the title.
  `qr: true` adds a QR code for the first link with an href (or give a URL);
  only on the one-speaker slide. `qrLabel` changes the line under it.
  Transition: "So what is in the box?"
-->

Two days with the deck template, and one person to ask along the way.

---
id: s-01b3ea2c
layout: hero
eyebrow: 01 - Welcome
accent: blue
align: left
---

<!-- hero: one statement. Transition: "So what is in the box?" -->

# You write the **content**. The brand is already done.

---
id: s-f9e79cf8
layout: content
title: What is in this repository
eyebrow: 01 - Welcome
accent: blue
---

<!--
  The four pillars this deck walks through, one chapter each.
  Transition: "Start with the engine: Slidev."
-->

<v-clicks>

- **Slidev** turns Markdown into slides, live in the browser
- A fixed **Miragon theme** from npm: brand tokens, 17 layouts, 13 components
- **Excalidraw** diagrams you draw in your IDE, or Mermaid from text
- **Claude skills** so an AI pair knows the rules and builds slides with you
- A headless **verify** suite; its source checks gate every CI build

</v-clicks>
