<script setup lang="ts">
import type { ChallengeOption } from './CustomChallenge.vue'
import CustomChallenge from './CustomChallenge.vue'
import { t, type MessageKey } from '../i18n.ts'

export type ChallengeKind = 'club' | 'player'

interface Props {
  kind: ChallengeKind
  clubOptions: ChallengeOption[]
  playerOptions: ChallengeOption[]
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const CHALLENGES: Record<
  ChallengeKind,
  { title: MessageKey; description: MessageKey; placeholder: MessageKey; action: 'play' | 'share' }
> = {
  club: {
    title: 'clubChallengeTitle',
    description: 'clubChallengeDescription',
    placeholder: 'clubSearch',
    action: 'play'
  },
  player: {
    title: 'playerChallengeTitle',
    description: 'playerChallengeDescription',
    placeholder: 'playerSearch',
    action: 'share'
  }
}
</script>

<template>
  <div class="menu-overlay" @click="emit('close')">
    <div class="menu-popup" @click.stop>
      <div class="menu-header">
        <h2>{{ t(CHALLENGES[kind].title) }}</h2>
        <button class="close-button" :aria-label="t('close')" @click="emit('close')">
          &times;
        </button>
      </div>
      <div class="menu-content">
        <CustomChallenge
          :options="kind === 'club' ? props.clubOptions : props.playerOptions"
          :url-param="kind"
          :description="t(CHALLENGES[kind].description)"
          :placeholder="t(CHALLENGES[kind].placeholder)"
          :action="CHALLENGES[kind].action"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.menu-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  z-index: 1000;
  padding: 4.5rem 1rem 1rem; /* just under the top bar, clear of the on-screen keyboard */
}

.menu-popup {
  background: #1a1a1a;
  border: 2px solid #667eea;
  border-radius: 12px;
  max-width: 380px;
  width: 100%;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8);
}

.menu-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0.75rem 0 1rem;
}

.menu-header h2 {
  font-size: 1.1rem;
  color: #ffffff;
  margin: 0;
}

.close-button {
  background: none;
  border: none;
  color: #ffffff;
  font-size: 1.6rem;
  cursor: pointer;
  padding: 0;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s ease;
}

.close-button:hover {
  color: #667eea;
}

.menu-content {
  padding: 0.4rem 1rem 1rem;
}

/* The popup already frames the challenge: drop its own card styling */
.menu-content :deep(.custom-challenge) {
  padding: 0;
  background: none;
  border: none;
}
</style>
