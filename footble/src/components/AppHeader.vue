<script setup lang="ts">
import { ref } from 'vue'
import Menu, { type ChallengeKind } from './Menu.vue'
import type Club from '../models/Club'

const props = defineProps<{
  club?: Club | null
  clubMapping: Record<string, string> | null
  playerMapping: Record<string, string> | null
}>()

const emit = defineEmits<{
  showTutorial: []
}>()

const openChallenge = ref<ChallengeKind | null>(null)
</script>

<template>
  <header class="app-header">
    <a class="logo-title" href="./" title="Today's player">
      <img v-if="club" :src="club.logoUrl" :alt="club.name" class="club-logo" />
      <h1 :class="{ 'with-club': club }">
        <span>F</span>
        <img src="/footble-icon.png" alt="o" class="logo-icon" />
        <span>otble</span>
      </h1>
    </a>
    <nav class="header-actions">
      <button class="header-button" @click="openChallenge = 'club'">Club</button>
      <button class="header-button" @click="openChallenge = 'player'">Player</button>
      <button class="header-button help" aria-label="How to play" @click="emit('showTutorial')">
        ?
      </button>
    </nav>

    <Transition name="fade">
      <Menu
        v-if="openChallenge"
        :kind="openChallenge"
        :club-mapping="props.clubMapping"
        :player-mapping="props.playerMapping"
        @close="openChallenge = null"
      />
    </Transition>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  max-width: 600px;
  margin: 0 auto 0.25rem;
}

.logo-title {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  text-decoration: none;
  min-width: 0;
}

h1 {
  display: flex;
  align-items: center;
  font-size: 2.25rem;
  font-weight: 700;
  color: #667eea;
}

/* make room for the club logo on narrow phones */
h1.with-club {
  font-size: clamp(1.6rem, 7.5vw, 2.25rem);
}

h1.with-club .logo-icon {
  height: 0.62em;
  margin-top: 0.2em;
}

.logo-icon {
  height: 1.4rem;
  width: auto;
  margin: 0.45rem -0.08rem 0;
  display: inline-block;
}

.club-logo {
  height: 2.25rem;
  width: auto;
  border-radius: 4px;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
}

.header-button {
  height: 2rem;
  padding: 0 0.7rem;
  border: 2px solid #667eea;
  border-radius: 999px;
  background: transparent;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.header-button:hover {
  background: #667eea;
}

.header-button.help {
  width: 2rem;
  padding: 0;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
