<script setup lang="ts">
import { t } from '../i18n.ts'
import { ref } from 'vue'
import AutoComplete, { type AutoCompleteCompleteEvent } from 'primevue/autocomplete'
import { searchByName } from '../search.ts'

export interface ChallengeOption {
  id: string
  name: string
  detail?: string // shown in grey, tells apart players with the same name
}

interface Props {
  options: ChallengeOption[]
  urlParam: string
  title?: string
  description: string
  placeholder: string
  // 'play' opens the challenge in a new tab; 'share' sends the link to someone else
  // (the person choosing a player already knows the answer).
  action: 'play' | 'share'
}

const props = defineProps<Props>()

const enteredValue = ref<string | ChallengeOption>('')
const selected = ref<ChallengeOption | null>(null)
const suggestions = ref<ChallengeOption[]>([])

const search = (event: AutoCompleteCompleteEvent) => {
  suggestions.value = searchByName(props.options, event.query)
  // typing again after a pick means a new search
  if (selected.value && event.query !== selected.value.name) selected.value = null
}

const handleSelect = (event: { value: ChallengeOption }) => {
  selected.value = event.value
}

const isCopied = ref(false)

const challengeUrl = () =>
  selected.value
    ? `${window.location.origin}${window.location.pathname}?${props.urlParam}=${selected.value.id}`
    : null

const reset = () => {
  enteredValue.value = ''
  selected.value = null
  suggestions.value = []
}

const openChallenge = () => {
  const url = challengeUrl()
  if (!url) return
  window.open(url, '_blank')
  reset()
}

const shareChallenge = async () => {
  const url = challengeUrl()
  if (!url) return
  // Never put the player's name in the message: it is the answer.
  const text = t('shareChallengeText')
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Footble', text, url })
      reset()
    } catch (err) {
      if ((err as Error).name !== 'AbortError') console.error('Share failed:', err)
    }
    return
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`)
    isCopied.value = true
    setTimeout(() => {
      isCopied.value = false
      reset()
    }, 2000)
  } catch (err) {
    console.error('Copy failed:', err)
  }
}
</script>

<template>
  <div class="custom-challenge">
    <h3 v-if="title">{{ title }}</h3>
    <p class="menu-description">{{ description }}</p>

    <div class="challenge-content">
      <AutoComplete
        v-model="enteredValue"
        :suggestions="suggestions"
        option-label="name"
        :delay="0"
        :placeholder="placeholder"
        class="challenge-search"
        @complete="search"
        @option-select="handleSelect"
      >
        <template #option="{ option }">
          <div class="option">
            <span class="option-name">{{ option.name }}</span>
            <span v-if="option.detail" class="option-detail">{{ option.detail }}</span>
          </div>
        </template>
      </AutoComplete>

      <button
        v-if="action === 'share'"
        class="challenge-button"
        :class="{ copied: isCopied }"
        :disabled="!selected"
        @click="shareChallenge"
      >
        {{ isCopied ? t('copied') : t('share') }}
      </button>
      <button v-else class="challenge-button" :disabled="!selected" @click="openChallenge">
        {{ t('play') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.custom-challenge {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.custom-challenge h3 {
  font-size: 1.25rem;
  color: #ffffff;
  margin: 0;
}

.menu-description {
  color: #9ca3af;
  font-size: 0.85rem;
  margin: 0;
}

.challenge-content {
  display: flex;
  gap: 0.4rem;
}

.challenge-search {
  flex: 1;
  min-width: 0;
}

:deep(.p-autocomplete) {
  width: 100%;
}

:deep(.p-autocomplete-input) {
  width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 1rem; /* below 16px, iOS zooms in on focus */
  border: 2px solid #667eea;
  border-radius: 6px;
  background: #ffffff;
  color: #000000;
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

.challenge-button {
  padding: 0 1rem;
  min-width: 7rem; /* same width whatever the label ("Share", "Copied!"…) */
  white-space: nowrap;
  background: #667eea;
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.challenge-button:hover:not(:disabled) {
  background: #764ba2;
}

.challenge-button:active:not(:disabled) {
  transform: scale(0.98);
}

.challenge-button.copied {
  background: #764ba2;
}

.challenge-button:disabled {
  background: #555;
  cursor: not-allowed;
  opacity: 0.5;
}
</style>
