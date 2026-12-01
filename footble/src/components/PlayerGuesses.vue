<script setup lang="ts">
import { computed } from 'vue'
import PlayerGuess from './PlayerGuess.vue'
import Player from '../models/Player.ts'

interface Props {
  guesses: Player[]
  targetPlayer: Player | null
  maxGuesses: number
  isGameWon: boolean
  isGameOver: boolean
}

const props = defineProps<Props>()

// Latest guess first, keeping each guess's number
const guessesNewestFirst = computed(() =>
  props.guesses.map((guess, index) => ({ guess, index })).reverse()
)
</script>

<template>
  <div v-if="guesses.length > 0" class="guesses-container">
    <div class="guesses-list">
      <!-- On a loss, the answer sits on top of the guesses so they can be compared -->
      <PlayerGuess
        v-if="isGameOver && !isGameWon && targetPlayer"
        :index="null"
        :guess="targetPlayer"
        :max-guesses="maxGuesses"
        :target-player="targetPlayer"
        class="answer-guess"
      />
      <PlayerGuess
        v-for="{ guess, index } in guessesNewestFirst"
        :key="`guess-${index}`"
        :index="index"
        :max-guesses="maxGuesses"
        :guess="guess"
        :target-player="targetPlayer"
      />
    </div>
  </div>
</template>

<style scoped>
.guesses-container {
  width: 100%;
  max-width: 600px;
  margin: 0.25rem auto 0;
  padding: 0;
}

.guesses-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.answer-guess {
  border: 2px solid #667eea;
}
</style>
