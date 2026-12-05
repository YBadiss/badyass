import { ref, watchEffect } from 'vue'

// Tiny i18n: one dictionary per language, the language picked from the browser and
// remembered once the player changes it. To add a language, add it to LOCALES and MESSAGES.

export const LOCALES = {
  en: 'English',
  tr: 'Türkçe',
  es: 'Español',
  fr: 'Français',
  de: 'Deutsch',
  nl: 'Nederlands'
} as const

export type Locale = keyof typeof LOCALES

const en = {
  pageTitle: 'Footble - Guess the player of the day',
  dailyPlayer: "Today's player",
  club: 'Club',
  player: 'Player',
  howToPlay: 'How to play',
  close: 'Close',
  language: 'Language',
  loading: 'Loading...',
  clubChallengeTitle: 'Club Challenge',
  clubChallengeDescription: 'Club fan? Guess players from your club only.',
  clubSearch: 'Search for a club...',
  playerChallengeTitle: 'Player Challenge',
  playerChallengeDescription: 'Pick any player and send the puzzle to a friend.',
  playerSearch: 'Search for a player...',
  play: 'Play',
  share: 'Share',
  copied: 'Copied!',
  shareChallengeText: 'Can you guess this player? ⚽',
  guessPlaceholder: 'Guess the player...',
  age: '{n} y/o',
  clubs: '{n}/{total} clubs',
  answer: 'Answer',
  unknown: 'Unknown',
  faceHint: 'Wrong guesses reveal the face',
  faceRevealed: '{n}% revealed',
  won: 'You won! 🎉',
  lost: 'Game over',
  // Tutorial (may contain markup: <b>, and <span class="green|yellow|orange|red">)
  tutorialIntro: 'Guess the player of the day from the clubs they played for.',
  tutorialCompare:
    'Each guess is compared on <b>position</b>, <b>nationality</b>, <b>age</b> and <b>clubs</b>: <span class="green">green</span> is a match, <span class="yellow">yellow</span> and <span class="orange">orange</span> are close, <span class="red">red</span> is far.',
  tutorialFace: "Each wrong guess reveals more of the player's face.",
  tutorialRules: 'You have <b>6 guesses</b>. A new player every day, then share your result.',
  tutorialButtons:
    'Use <b>Club</b> for players from your club, <b>Player</b> to send a friend any player.',
  tutorialGuessAlt: 'Two guesses compared with the answer',
  tutorialWinAlt: 'The answer found on the third guess',
  tutorialStart: "Let's play!"
}

export type MessageKey = keyof typeof en

const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  en,
  tr: {
    pageTitle: 'Footble - Günün oyuncusunu tahmin et',
    dailyPlayer: 'Günün oyuncusu',
    club: 'Kulüp',
    player: 'Oyuncu',
    howToPlay: 'Nasıl oynanır',
    close: 'Kapat',
    language: 'Dil',
    loading: 'Yükleniyor...',
    clubChallengeTitle: 'Kulüp Modu',
    clubChallengeDescription: 'Taraftar mısın? Sadece kulübünün oyuncularını tahmin et.',
    clubSearch: 'Kulüp ara...',
    playerChallengeTitle: 'Arkadaşına Meydan Oku',
    playerChallengeDescription: 'Bir oyuncu seç ve bulmacayı bir arkadaşına gönder.',
    playerSearch: 'Oyuncu ara...',
    play: 'Oyna',
    share: 'Paylaş',
    copied: 'Kopyalandı!',
    shareChallengeText: 'Bu oyuncuyu tahmin edebilir misin? ⚽',
    guessPlaceholder: 'Oyuncuyu tahmin et...',
    age: '{n} yaş',
    clubs: '{n}/{total} kulüp',
    answer: 'Cevap',
    unknown: 'Bilinmiyor',
    faceHint: 'Yanlış tahminler yüzü açar',
    faceRevealed: '%{n} açıldı',
    won: 'Kazandın! 🎉',
    lost: 'Oyun bitti',
    tutorialIntro: 'Günün oyuncusunu oynadığı kulüplerden tahmin et.',
    tutorialCompare:
      'Her tahmin <b>mevki</b>, <b>uyruk</b>, <b>yaş</b> ve <b>kulüpler</b> açısından karşılaştırılır: <span class="green">yeşil</span> eşleşme, <span class="yellow">sarı</span> ve <span class="orange">turuncu</span> yakın, <span class="red">kırmızı</span> uzak demektir.',
    tutorialFace: 'Her yanlış tahmin, oyuncunun yüzünü biraz daha açar.',
    tutorialRules: '<b>6 tahmin</b> hakkın var. Her gün yeni bir oyuncu; sonra sonucunu paylaş.',
    tutorialButtons:
      'Kulübünün oyuncuları için <b>Kulüp</b>, bir arkadaşına istediğin oyuncuyu göndermek için <b>Oyuncu</b>.',
    tutorialGuessAlt: 'Cevapla karşılaştırılan iki tahmin',
    tutorialWinAlt: 'Üçüncü tahminde bulunan cevap',
    tutorialStart: 'Hadi oynayalım!'
  },
  es: {
    pageTitle: 'Footble - Adivina el jugador del día',
    dailyPlayer: 'Jugador del día',
    club: 'Club',
    player: 'Jugador',
    howToPlay: 'Cómo jugar',
    close: 'Cerrar',
    language: 'Idioma',
    loading: 'Cargando...',
    clubChallengeTitle: 'Reto de club',
    clubChallengeDescription: '¿Eres hincha? Adivina solo jugadores de tu club.',
    clubSearch: 'Busca un club...',
    playerChallengeTitle: 'Reto de jugador',
    playerChallengeDescription: 'Elige cualquier jugador y envía el reto a un amigo.',
    playerSearch: 'Busca un jugador...',
    play: 'Jugar',
    share: 'Compartir',
    copied: '¡Copiado!',
    shareChallengeText: '¿Puedes adivinar este jugador? ⚽',
    guessPlaceholder: 'Adivina el jugador...',
    age: '{n} años',
    clubs: '{n}/{total} clubes',
    answer: 'Respuesta',
    unknown: 'Desconocida',
    faceHint: 'Los fallos revelan la cara',
    faceRevealed: '{n}% revelado',
    won: '¡Has ganado! 🎉',
    lost: 'Fin del juego',
    tutorialIntro: 'Adivina el jugador del día a partir de los clubes en los que jugó.',
    tutorialCompare:
      'Cada intento se compara por <b>posición</b>, <b>nacionalidad</b>, <b>edad</b> y <b>clubes</b>: <span class="green">verde</span> es acierto, <span class="yellow">amarillo</span> y <span class="orange">naranja</span> están cerca, <span class="red">rojo</span> está lejos.',
    tutorialFace: 'Cada fallo revela más de la cara del jugador.',
    tutorialRules:
      'Tienes <b>6 intentos</b>. Un jugador nuevo cada día; después, comparte tu resultado.',
    tutorialButtons:
      'Usa <b>Club</b> para jugadores de tu club y <b>Jugador</b> para enviar cualquier jugador a un amigo.',
    tutorialGuessAlt: 'Dos intentos comparados con la respuesta',
    tutorialWinAlt: 'La respuesta encontrada en el tercer intento',
    tutorialStart: '¡A jugar!'
  },
  fr: {
    pageTitle: 'Footble - Devine le joueur du jour',
    dailyPlayer: 'Joueur du jour',
    club: 'Club',
    player: 'Joueur',
    howToPlay: 'Comment jouer',
    close: 'Fermer',
    language: 'Langue',
    loading: 'Chargement...',
    clubChallengeTitle: 'Défi club',
    clubChallengeDescription: 'Supporter ? Devine uniquement des joueurs de ton club.',
    clubSearch: 'Cherche un club...',
    playerChallengeTitle: 'Défi joueur',
    playerChallengeDescription: "Choisis n'importe quel joueur et envoie le défi à un ami.",
    playerSearch: 'Cherche un joueur...',
    play: 'Jouer',
    share: 'Partager',
    copied: 'Copié !',
    shareChallengeText: 'Sauras-tu deviner ce joueur ? ⚽',
    guessPlaceholder: 'Devine le joueur...',
    age: '{n} ans',
    clubs: '{n}/{total} clubs',
    answer: 'Réponse',
    unknown: 'Inconnu',
    faceHint: 'Les erreurs dévoilent le visage',
    faceRevealed: '{n} % dévoilé',
    won: 'Gagné ! 🎉',
    lost: 'Partie terminée',
    tutorialIntro: 'Devine le joueur du jour à partir des clubs où il a joué.',
    tutorialCompare:
      'Chaque essai est comparé sur le <b>poste</b>, la <b>nationalité</b>, l’<b>âge</b> et les <b>clubs</b> : <span class="green">vert</span> = identique, <span class="yellow">jaune</span> et <span class="orange">orange</span> = proche, <span class="red">rouge</span> = loin.',
    tutorialFace: 'Chaque erreur dévoile un peu plus le visage du joueur.',
    tutorialRules:
      'Tu as <b>6 essais</b>. Un nouveau joueur chaque jour, puis partage ton résultat.',
    tutorialButtons:
      '<b>Club</b> pour les joueurs de ton club, <b>Joueur</b> pour envoyer n’importe quel joueur à un ami.',
    tutorialGuessAlt: 'Deux essais comparés à la réponse',
    tutorialWinAlt: 'La réponse trouvée au troisième essai',
    tutorialStart: "C'est parti !"
  },
  de: {
    pageTitle: 'Footble - Errate den Spieler des Tages',
    dailyPlayer: 'Spieler des Tages',
    club: 'Verein',
    player: 'Spieler',
    howToPlay: 'So wird gespielt',
    close: 'Schließen',
    language: 'Sprache',
    loading: 'Lädt...',
    clubChallengeTitle: 'Vereins-Challenge',
    clubChallengeDescription: 'Fan? Errate nur Spieler deines Vereins.',
    clubSearch: 'Verein suchen...',
    playerChallengeTitle: 'Spieler-Challenge',
    playerChallengeDescription: 'Wähle einen Spieler und schick das Rätsel an Freunde.',
    playerSearch: 'Spieler suchen...',
    play: 'Spielen',
    share: 'Teilen',
    copied: 'Kopiert!',
    shareChallengeText: 'Errätst du diesen Spieler? ⚽',
    guessPlaceholder: 'Errate den Spieler...',
    age: '{n} J.',
    clubs: '{n}/{total} Vereine',
    answer: 'Lösung',
    unknown: 'Unbekannt',
    faceHint: 'Falsche Tipps zeigen das Gesicht',
    faceRevealed: '{n} % sichtbar',
    won: 'Gewonnen! 🎉',
    lost: 'Spiel vorbei',
    tutorialIntro: 'Errate den Spieler des Tages anhand seiner Vereine.',
    tutorialCompare:
      'Jeder Tipp wird nach <b>Position</b>, <b>Nationalität</b>, <b>Alter</b> und <b>Vereinen</b> verglichen: <span class="green">Grün</span> ist ein Treffer, <span class="yellow">Gelb</span> und <span class="orange">Orange</span> sind nah dran, <span class="red">Rot</span> ist weit weg.',
    tutorialFace: 'Jeder falsche Tipp zeigt mehr vom Gesicht des Spielers.',
    tutorialRules:
      'Du hast <b>6 Versuche</b>. Jeden Tag ein neuer Spieler, danach teilst du dein Ergebnis.',
    tutorialButtons:
      '<b>Verein</b> für Spieler deines Vereins, <b>Spieler</b>, um Freunden einen beliebigen Spieler zu schicken.',
    tutorialGuessAlt: 'Zwei Tipps im Vergleich mit der Lösung',
    tutorialWinAlt: 'Die Lösung im dritten Versuch gefunden',
    tutorialStart: "Los geht's!"
  },
  nl: {
    pageTitle: 'Footble - Raad de speler van de dag',
    dailyPlayer: 'Speler van de dag',
    club: 'Club',
    player: 'Speler',
    howToPlay: 'Hoe speel je',
    close: 'Sluiten',
    language: 'Taal',
    loading: 'Laden...',
    clubChallengeTitle: 'Clubuitdaging',
    clubChallengeDescription: 'Fan? Raad alleen spelers van jouw club.',
    clubSearch: 'Zoek een club...',
    playerChallengeTitle: 'Speleruitdaging',
    playerChallengeDescription: 'Kies een speler en stuur de puzzel naar een vriend.',
    playerSearch: 'Zoek een speler...',
    play: 'Spelen',
    share: 'Delen',
    copied: 'Gekopieerd!',
    shareChallengeText: 'Kun jij deze speler raden? ⚽',
    guessPlaceholder: 'Raad de speler...',
    age: '{n} jr',
    clubs: '{n}/{total} clubs',
    answer: 'Antwoord',
    unknown: 'Onbekend',
    faceHint: 'Foute gokken tonen het gezicht',
    faceRevealed: '{n}% zichtbaar',
    won: 'Gewonnen! 🎉',
    lost: 'Spel voorbij',
    tutorialIntro: 'Raad de speler van de dag aan de hand van de clubs waar hij speelde.',
    tutorialCompare:
      'Elke gok wordt vergeleken op <b>positie</b>, <b>nationaliteit</b>, <b>leeftijd</b> en <b>clubs</b>: <span class="green">groen</span> is raak, <span class="yellow">geel</span> en <span class="orange">oranje</span> zitten dichtbij, <span class="red">rood</span> zit ver weg.',
    tutorialFace: 'Elke foute gok onthult meer van het gezicht van de speler.',
    tutorialRules:
      'Je hebt <b>6 pogingen</b>. Elke dag een nieuwe speler, daarna deel je je resultaat.',
    tutorialButtons:
      '<b>Club</b> voor spelers van jouw club, <b>Speler</b> om een vriend een willekeurige speler te sturen.',
    tutorialGuessAlt: 'Twee gokken vergeleken met het antwoord',
    tutorialWinAlt: 'Het antwoord gevonden bij de derde gok',
    tutorialStart: 'Spelen maar!'
  }
}

const STORAGE_KEY = 'footble-v1/locale'

const isLocale = (value: string | null | undefined): value is Locale => !!value && value in LOCALES

function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // storage blocked: fall through to the browser language
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag.toLowerCase().split('-')[0]
    if (isLocale(base)) return base
    if (base === 'az') return 'tr' // Azerbaijani speakers read Turkish easily
  }
  return 'en'
}

export const locale = ref<Locale>(detectLocale())

export function setLocale(value: Locale) {
  locale.value = value
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // not remembered, still applied for this visit
  }
}

watchEffect(() => {
  document.documentElement.lang = locale.value
  document.title = MESSAGES[locale.value].pageTitle
})

/** Translated message, with {placeholders} filled in. Reactive: re-renders on language change. */
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = MESSAGES[locale.value][key] ?? en[key]
  return template.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? `{${name}}`))
}

const regionNames: Partial<Record<Locale, Intl.DisplayNames>> = {}

// The UK home nations play as separate football teams, but Intl only names sovereign states.
const HOME_NATIONS: Record<string, Record<Locale, string>> = {
  'GB-ENG': {
    en: 'England',
    tr: 'İngiltere',
    es: 'Inglaterra',
    fr: 'Angleterre',
    de: 'England',
    nl: 'Engeland'
  },
  'GB-SCT': {
    en: 'Scotland',
    tr: 'İskoçya',
    es: 'Escocia',
    fr: 'Écosse',
    de: 'Schottland',
    nl: 'Schotland'
  },
  'GB-WLS': {
    en: 'Wales',
    tr: 'Galler',
    es: 'Gales',
    fr: 'Pays de Galles',
    de: 'Wales',
    nl: 'Wales'
  },
  'GB-NIR': {
    en: 'Northern Ireland',
    tr: 'Kuzey İrlanda',
    es: 'Irlanda del Norte',
    fr: 'Irlande du Nord',
    de: 'Nordirland',
    nl: 'Noord-Ierland'
  }
}

/** Country name in the current language, from its ISO alpha-2 code (or GB-ENG etc.). */
export function countryName(alpha2: string, fallback: string): string {
  const homeNation = HOME_NATIONS[alpha2.toUpperCase()]
  if (homeNation) return homeNation[locale.value]
  try {
    regionNames[locale.value] ??= new Intl.DisplayNames([locale.value], { type: 'region' })
    return regionNames[locale.value]!.of(alpha2.toUpperCase()) ?? fallback
  } catch {
    return fallback
  }
}
