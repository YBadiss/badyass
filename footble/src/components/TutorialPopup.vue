<script setup lang="ts">
import { ref, onMounted } from 'vue'
import Storage from '../models/Storage.ts'

interface Props {
  storage: Storage
}

const props = defineProps<Props>()

const emit = defineEmits<{
  close: []
}>()

const isVisible = ref(false)

onMounted(() => {
  // Check if tutorial has been seen before
  const hasSeenTutorial = props.storage.retrieve('tutorial/seen')
  if (!hasSeenTutorial) {
    isVisible.value = true
  }
})

const closeTutorial = () => {
  props.storage.store('tutorial/seen', 'true')
  isVisible.value = false
  emit('close')
}

const showTutorial = () => {
  isVisible.value = true
}

defineExpose({ showTutorial })
</script>

<template>
  <Transition name="fade">
    <div v-if="isVisible" class="tutorial-overlay" @click="closeTutorial">
      <div class="tutorial-popup" @click.stop>
        <div class="tutorial-header">
          <h2>How to play</h2>
          <button class="close-button" aria-label="Close" @click="closeTutorial">&times;</button>
        </div>

        <div class="tutorial-content">
          <p class="tutorial-intro">Guess the player of the day from the clubs they played for.</p>

          <div class="tutorial-step">
            <img src="/tuto-guess.png" alt="Two guesses compared with the answer" />
            <ul>
              <li>
                Each guess is compared on <b>position</b>, <b>nationality</b>, <b>age</b> and
                <b>clubs</b>: <span class="green">green</span> is a match,
                <span class="yellow">yellow</span> and <span class="orange">orange</span> are close,
                <span class="red">red</span> is far.
              </li>
              <li>Each wrong guess reveals more of the player's face.</li>
            </ul>
          </div>

          <div class="tutorial-step">
            <img src="/tuto-win.png" alt="The answer found on the third guess" />
            <ul>
              <li>You have <b>6 guesses</b>. A new player every day, then share your result.</li>
              <li>
                Use <b>Club</b> for players from your club, <b>Player</b> to send a friend any
                player.
              </li>
            </ul>
          </div>
        </div>

        <div class="tutorial-footer">
          <button class="start-button" @click="closeTutorial">Let's play!</button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.tutorial-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 1rem;
}

.tutorial-popup {
  background: #1a1a1a;
  border: 2px solid #667eea;
  border-radius: 12px;
  max-width: 560px;
  width: 100%;
  max-height: 92vh;
  overflow-y: auto;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8);
}

.tutorial-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0.75rem 0 1rem;
}

.tutorial-header h2 {
  font-size: 1.15rem;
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

.tutorial-content {
  padding: 0.5rem 1rem 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  color: #e5e7eb;
  font-size: 0.9rem;
  line-height: 1.4;
}

.tutorial-intro {
  margin: 0;
  color: #ffffff;
}

.tutorial-step {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}

.tutorial-step img {
  width: 42%;
  max-width: 200px;
  flex-shrink: 0;
  border-radius: 8px;
  border: 1px solid #333;
}

.tutorial-step ul {
  margin: 0;
  padding-left: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.green {
  color: #4caf50;
}

.yellow {
  color: #ffe70d;
}

.orange {
  color: #ff9800;
}

.red {
  color: #ef4444;
}

.tutorial-footer {
  padding: 1rem;
  display: flex;
  justify-content: center;
}

.start-button {
  padding: 0.6rem 2rem;
  background: #667eea;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.start-button:hover {
  background: #764ba2;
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
