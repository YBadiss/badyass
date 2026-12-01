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
    <div v-if="isGameOver && !isGameWon && targetPlayer" class="header-section">
      <div class="answer-divider">
        <span>The answer was:</span>
      </div>
      <PlayerGuess
        :index="null"
        :guess="targetPlayer"
        :max-guesses="maxGuesses"
        :target-player="targetPlayer"
        class="answer-guess"
      />
    </div>
    <div class="guesses-list">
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

.header-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.guesses-list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.answer-divider {
  text-align: center;
  padding: 1rem 0;
  color: #ffffff;
  font-size: 1rem;
  font-weight: 600;
  position: relative;
}

.answer-divider span {
  background: #1a1a1a;
  padding: 0 1rem;
  position: relative;
  z-index: 1;
}

.answer-divider::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 2px;
  background: #667eea;
}

.answer-guess {
  border: 2px solid #667eea;
}
</style>
