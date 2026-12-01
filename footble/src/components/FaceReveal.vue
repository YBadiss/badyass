<script setup lang="ts">
import { computed } from 'vue'
import Player from '../models/Player.ts'
import { mulberry32 } from '../random.ts'
import { FACE_COLUMNS, FACE_ROWS, FACE_REVEAL_AT_LAST_GUESS } from '../constants.ts'

interface Props {
  player: Player | null
  wrongGuesses: number
  maxGuesses: number
}

const props = defineProps<Props>()

const TILES = FACE_COLUMNS * FACE_ROWS

// Order in which tiles are uncovered. It depends only on the player, so everyone playing the
// same puzzle sees the same pieces. Tiles far from the centre of the face (hair, ears,
// background) tend to come first, the eyes and nose last, with some randomness mixed in.
const revealOrder = computed(() => {
  if (!props.player) return []
  const rng = mulberry32(Number(props.player.id))
  const centre = { x: (FACE_COLUMNS - 1) / 2, y: (FACE_ROWS - 1) * 0.45 }
  const maxDistance = Math.hypot(centre.x, Math.max(centre.y, FACE_ROWS - 1 - centre.y))
  return Array.from({ length: TILES }, (_, i) => {
    const x = i % FACE_COLUMNS
    const y = Math.floor(i / FACE_COLUMNS)
    const closeness = 1 - Math.hypot(x - centre.x, y - centre.y) / maxDistance
    return { i, key: 0.5 * closeness + 0.5 * rng() }
  })
    .sort((a, b) => a.key - b.key)
    .map(t => t.i)
})

// Nothing before the first guess, FACE_REVEAL_AT_LAST_GUESS of the tiles before the last one.
const revealedCount = computed(() => {
  const steps = Math.max(1, props.maxGuesses - 1)
  const fraction = (FACE_REVEAL_AT_LAST_GUESS * Math.min(props.wrongGuesses, steps)) / steps
  return Math.round(TILES * fraction)
})

const revealed = computed(() => new Set(revealOrder.value.slice(0, revealedCount.value)))
</script>

<template>
  <div v-if="player?.bigImageUrl" class="face-reveal">
    <div class="face">
      <img :src="player.bigImageUrl" alt="" draggable="false" />
      <div class="tiles" :style="{ gridTemplateColumns: `repeat(${FACE_COLUMNS}, 1fr)` }">
        <div v-for="i in TILES" :key="i" class="tile" :class="{ open: revealed.has(i - 1) }" />
      </div>
    </div>
    <div class="caption">
      {{
        wrongGuesses === 0
          ? 'Wrong guesses reveal the face'
          : `${Math.round((100 * revealedCount) / TILES)}% revealed`
      }}
    </div>
  </div>
</template>

<style scoped>
.face-reveal {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  width: clamp(84px, 22vw, 130px);
  flex-shrink: 0;
}

.face {
  position: relative;
  width: 100%;
  aspect-ratio: 300 / 390;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid #333;
  background: #262626;
}

.face img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
}

.tiles {
  position: absolute;
  inset: 0;
  display: grid;
}

.tile {
  background: #262626;
  box-shadow: inset 0 0 0 0.5px #1a1a1a;
  transition: opacity 0.5s ease;
}

.tile.open {
  opacity: 0;
}

.caption {
  font-size: 0.7rem;
  line-height: 1.2;
  text-align: center;
  color: #9ca3af;
}
</style>
