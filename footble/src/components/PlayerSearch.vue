<script setup lang="ts">
import { t } from '../i18n.ts'
import { ref } from 'vue'
import AutoComplete, { type AutoCompleteCompleteEvent } from 'primevue/autocomplete'
import Player from '../models/Player.ts'
import { searchByName } from '../search.ts'

interface Props {
  allPlayers: Array<Player> | null
  guessedPlayers?: Array<Player>
  isGameOver?: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  playerSelected: [player: Player]
}>()

// The text typed, or the player object once one is picked from the list.
const value = ref<string | Player>('')
const suggestions = ref<Player[]>([])

// PrimeVue opens the list when `suggestions` changes after a `complete` event, so the
// list must be (re)assigned here, not derived from the typed text beforehand.
const search = (event: AutoCompleteCompleteEvent) => {
  const guessed = new Set(props.guessedPlayers?.map(p => p.id))
  const available = (props.allPlayers ?? []).filter(p => !guessed.has(p.id))
  suggestions.value = searchByName(available, event.query)
}

const handleSelect = (event: { value: Player }) => {
  emit('playerSelected', event.value)
  value.value = ''
  suggestions.value = []
}

const birthYear = (player: Player) => player.date_of_birth?.slice(0, 4)
</script>

<template>
  <div v-if="!isGameOver" class="search-container">
    <AutoComplete
      v-model="value"
      :suggestions="suggestions"
      option-label="name"
      :delay="0"
      :placeholder="t('guessPlaceholder')"
      class="search-input"
      @complete="search"
      @option-select="handleSelect"
    >
      <template #option="{ option }">
        <div class="option">
          <span class="option-name">{{ option.name }}</span>
          <span class="option-flags">
            <span
              v-for="c in option.citizenship"
              :key="c.alpha2"
              :class="`fi fi-${c.alpha2.toLowerCase()}`"
            ></span>
          </span>
          <span class="option-detail">{{ birthYear(option) }}</span>
        </div>
      </template>
    </AutoComplete>
  </div>
</template>

<style scoped>
.search-container {
  width: 100%;
  max-width: 600px;
  padding: 0.4rem;
  margin: 0 auto;
  display: flex;
  justify-content: center;
}

.search-input {
  width: 100%;
}

/* Input field styling */
:deep(.p-autocomplete) {
  width: 100%;
}

:deep(.p-autocomplete-input) {
  width: 100%;
  padding: 0.55rem 0.75rem;
  font-size: 1rem; /* below 16px, iOS zooms in on focus */
  border: 2px solid #667eea;
  border-radius: 8px;
  background: #ffffff !important;
  color: #000000 !important;
  transition: all 0.3s ease;
}

:deep(.p-autocomplete-input:focus) {
  outline: none;
  border-color: #764ba2;
  box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.3);
}

:deep(.p-autocomplete-input::placeholder) {
  color: #999;
}
</style>

<style>
/* Dropdown list (PrimeVue 4 renders it in <body>, so these styles are global and also
   apply to the Club/Player challenge searches). Rows are tall enough to tap on a phone.
   PrimeVue injects its own unthemed base styles after ours: "body" outranks them. */
body .p-autocomplete-overlay {
  background: #ffffff;
  border: 2px solid #667eea;
  border-radius: 8px;
  margin-top: 0.25rem;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5);
  overflow: hidden;
}

body .p-autocomplete-list-container {
  max-height: min(50vh, 22rem);
  overflow-y: auto;
}

body .p-autocomplete-list {
  list-style: none;
  margin: 0;
  padding: 0.25rem;
}

body .p-autocomplete-option {
  padding: 0.6rem 0.75rem;
  min-height: 2.75rem;
  display: flex;
  align-items: center;
  border-radius: 6px;
  color: #000000;
  cursor: pointer;
  font-size: 1rem;
}

body .p-autocomplete-option:hover,
body .p-autocomplete-option.p-focus {
  background: #e8ecff;
}

body .p-autocomplete-option .option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
}

body .option-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

body .option-flags {
  display: flex;
  gap: 0.2rem;
  font-size: 0.8rem;
}

body .option-detail {
  color: #6b7280;
  font-size: 0.8rem;
}

body .p-autocomplete-empty-message {
  padding: 0.75rem;
  color: #666666;
  text-align: center;
  font-style: italic;
}
</style>
