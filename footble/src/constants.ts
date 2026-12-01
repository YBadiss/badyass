export const MAX_GUESSES = 6
export const STORAGE_KEY = 'footble-v1'
export const MAIN_URL = 'https://footble.net'
export const STARTING_DAY = 9445

// Face reveal: the answer's portrait is split into FACE_COLUMNS x FACE_ROWS tiles and some
// are uncovered after each wrong guess, so that FACE_REVEAL_AT_LAST_GUESS of the face is
// visible when making the last guess. Raise it to make the game easier, lower it for harder.
export const FACE_COLUMNS = 6
export const FACE_ROWS = 8
export const FACE_REVEAL_AT_LAST_GUESS = 0.5
