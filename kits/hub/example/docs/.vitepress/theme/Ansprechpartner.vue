<!--
  Kundenseite, verwaltet von @miragon/hub-template (Profil kunde): die Ansprechpartner bei Miragon als Karten mit Foto,
  Name, Rolle, Mail und dem Weg zur Buchung. Die Liste steht in ../kundenseite.ts, dieselbe bietet „Termine“ zum Buchen
  an.
-->
<script setup lang="ts">
import { withBase } from "vitepress"
import { ansprechpartner } from "../kundenseite"
</script>

<template>
  <div v-if="ansprechpartner.length" class="kundenseite-ansprechpartner">
    <article v-for="person in ansprechpartner" :key="person.calUser" class="kundenseite-person">
      <img v-if="person.photo" :src="withBase(person.photo)" alt="" width="64" height="64" />
      <div>
        <p class="kundenseite-name">{{ person.name }}</p>
        <p class="kundenseite-rolle">{{ person.role }}</p>
        <p><a :href="`mailto:${person.mail}`">{{ person.mail }}</a></p>
        <p><a :href="withBase('/termine')">Termin buchen</a></p>
      </div>
    </article>
  </div>
  <p v-else>Eure Ansprechpartner tragen wir hier bald ein.</p>
</template>

<style scoped>
.kundenseite-ansprechpartner {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 16px;
  margin: 16px 0;
}
.kundenseite-person {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  padding: 20px;
  border: 1px solid var(--cd-ui-linie);
  border-radius: 12px;
  background: var(--cd-ui-flaeche-hoch);
}
.kundenseite-person img {
  flex-shrink: 0;
  width: 64px;
  height: 64px;
  border-radius: 50%;
  object-fit: cover;
}
.kundenseite-person p {
  margin: 0;
  line-height: 24px;
}
.kundenseite-name {
  font-weight: 600;
}
.kundenseite-rolle {
  color: var(--cd-ui-text-leise);
}
</style>
