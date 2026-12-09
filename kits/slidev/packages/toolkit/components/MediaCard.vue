<script setup lang="ts">
/**
 * MediaCard — a Card with a picture of its own: a screenshot, a cover, a photo.
 * The picture sits on a stage above the text, or beside it once the card is
 * wide (a single card on a slide). Around the text it can carry a small tag
 * above the title, a subtitle under it, and a link or a footnote at the bottom.
 *
 *   <MediaCard title="Pattern: Saga" image="/resources/05-saga/saga.jpg" image-fit="crop" tag="Article" tag-icon="i-lucide-file-text" subtitle="Chris Richardson · microservices.io" href="https://microservices.io/patterns/data/saga.html">The pattern behind compensation.</MediaCard>
 *
 * Card props such as `title` and `accent` pass straight through.
 */
import { computed } from 'vue'
import Card from './Card.vue'
import Chip from './Chip.vue'

const props = withDefaults(
  defineProps<{
    image?: string
    /* Describe what the picture shows; empty only when the title already does. */
    imageAlt?: string
    /* `contain` shows the whole picture (a cover, a photo), `crop` fills the
       stage and keeps the top (a page screenshot). */
    imageFit?: 'contain' | 'crop'
    /* `accent` lays a soft blue-to-green wash behind the picture, for a
       cut-out or a cover without a background of its own. */
    stage?: 'ground' | 'accent'
    /* A short label above the title, rendered as a small Chip. */
    tag?: string
    tagIcon?: string
    /* A muted line under the title: an author, a source, a role. */
    subtitle?: string
    /* A muted line at the bottom, e.g. "ISBN 978-1492061458". */
    footnote?: string
    href?: string
    /* What the slide shows instead of the full `href`, e.g. a short link. */
    linkLabel?: string
  }>(),
  { imageAlt: '', imageFit: 'contain', stage: 'ground' },
)

const shownLink = computed(
  () => props.linkLabel ?? props.href?.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
)
</script>

<template>
  <Card>
    <template v-if="image" #media>
      <div v-if="stage === 'accent'" class="mg-media__accent" aria-hidden="true"></div>
      <img class="mg-media__image" :class="`mg-media__image--${imageFit}`" :src="image" :alt="imageAlt" />
    </template>
    <template v-if="tag" #eyebrow>
      <Chip size="small" :icon="tagIcon">{{ tag }}</Chip>
    </template>
    <div v-if="subtitle" class="mg-media__subtitle">{{ subtitle }}</div>
    <slot />
    <template v-if="footnote || href" #footer>
      <span v-if="footnote" class="mg-media__ref">{{ footnote }}</span>
      <a v-if="href" class="mg-media__ref mg-media__link" :href="href" target="_blank" rel="noopener">
        <span class="i-lucide-arrow-up-right" aria-hidden="true"></span>{{ shownLink }}
      </a>
    </template>
  </Card>
</template>

<style scoped>
/* Brand blue and green, mixed into the surface so the wash stays calm and
   follows the mode. */
.mg-media__accent {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--miragon-blue) 16%, var(--miragon-surface)),
    color-mix(in srgb, var(--miragon-green) 16%, var(--miragon-surface))
  );
}
/* Positioned, so the picture never sets the card's size: the stage does.
   `--mg-stage-pad` comes from the Card's stage. */
.mg-media__image {
  position: absolute;
  top: var(--mg-stage-pad);
  left: var(--mg-stage-pad);
  width: calc(100% - 2 * var(--mg-stage-pad));
  height: calc(100% - 2 * var(--mg-stage-pad));
}
.mg-media__image--contain {
  object-fit: contain;
  /* The card's own shadow, following the picture's outline rather than the
     letterboxed box. */
  filter: drop-shadow(0 8px 20px color-mix(in srgb, var(--miragon-shadow) 8%, transparent));
}
/* A page screenshot runs off the bottom of the stage, like a page that goes on. */
.mg-media__image--crop {
  height: calc(100% - var(--mg-stage-pad));
  object-fit: cover;
  /* Top left: a narrow stage keeps the site's logo and the start of the lines. */
  object-position: top left;
  border: 1px solid var(--miragon-line);
  border-bottom: none;
  border-radius: 0.375rem 0.375rem 0 0;
}
.mg-media__subtitle {
  margin: 0.15rem 0 0.5rem;
  font-size: 0.75rem;
  line-height: 1.4;
  color: var(--miragon-text-muted);
}
.mg-media__ref { display: inline-flex; align-items: center; gap: 0.2rem; }
.mg-media__ref + .mg-media__ref { margin-left: 0.75rem; }
/* Two classes, so it outranks the layouts' underlined body links. */
.mg-media__ref.mg-media__link {
  font-weight: 600;
  color: var(--miragon-accent-text);
  text-decoration: none;
  border-bottom: none;
  overflow-wrap: anywhere;
}
@container (max-width: 15rem) {
  .mg-media__subtitle { font-size: 0.7rem; }
}
</style>
