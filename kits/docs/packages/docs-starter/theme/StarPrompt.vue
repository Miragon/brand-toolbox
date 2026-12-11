<!--
  Miragon-Doku-Kit: die Bitte um einen Stern am Ende jeder Seite mit Seitenleiste, über „Edit this
  page on GitHub“. Eine graue Fläche mit Frage und Satz, rechts Pillen wie GitHub im Repo-Header:
  Haarlinie, grüner Stern, die Zahl der Sterne, daneben Sponsor mit Herz (sponsor: false lässt ihn weg). Texte, Link und Zahl kommen aus
  themeConfig.miragon.github (miragonDocs setzt sie, starPrompt: false lässt die Bitte weg), die Zahl
  im Browser live aus der GitHub-API (useStars.ts), bei githubStars: false steht der Knopf ohne Zahl. Aussehen in
  theme/miragon.css (Abschnitt GITHUB).

  Quelle: Miragon/corporate-identity, Skill docs-site. Im Repo unverändert unter
  docs/.vitepress/miragon/theme/StarPrompt.vue.
-->
<script setup lang="ts">
import { computed } from "vue"
import { useStars } from "./useStars"

const { github, stars } = useStars()
const knopf = computed(() =>
  stars.value === undefined ? github.value?.prompt?.button : `${github.value?.prompt?.button} · ${stars.value}`,
)
</script>

<template>
  <aside v-if="github?.prompt" class="miragon-star-prompt">
    <div>
      <p class="miragon-star-prompt-title">{{ github.prompt.title }}</p>
      <p>{{ github.prompt.text }}</p>
    </div>
    <div class="miragon-star-prompt-actions">
      <a :href="github.link" target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 .25a.75.75 0 01.67.42l1.88 3.81 4.2.61a.75.75 0 01.42 1.28l-3.04 2.96.72 4.19a.75.75 0 01-1.09.79L8 12.33l-3.76 1.98a.75.75 0 01-1.09-.79l.72-4.19L.83 6.37a.75.75 0 01.42-1.28l4.2-.61L7.33.67A.75.75 0 018 .25z"
          />
        </svg>
        {{ knopf }}
      </a>
      <a
        v-if="github.prompt.sponsor"
        class="miragon-star-prompt-sponsor"
        :href="github.prompt.sponsor.link"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            fill="currentColor"
            d="M7.655 14.916v-.001h-.002l-.006-.003-.018-.01a22.066 22.066 0 01-3.744-2.584C2.045 10.731 0 8.35 0 5.5 0 2.836 2.086 1 4.25 1 5.797 1 7.153 1.802 8 3.02 8.847 1.802 10.203 1 11.75 1 13.914 1 16 2.836 16 5.5c0 2.85-2.044 5.231-3.886 6.818a22.094 22.094 0 01-3.433 2.414 7.152 7.152 0 01-.31.17l-.018.01-.008.004a.75.75 0 01-.69 0z"
          />
        </svg>
        {{ github.prompt.sponsor.button }}
      </a>
    </div>
  </aside>
</template>
