export const LIVES = 5

export type Puzzle = {
  date: string
  words: string[]
  links: string[]
  accept?: Record<number, string[]>
}

type EndRung = { status: 'end' }
export type WordRung = { status: 'hidden' | 'solved' | 'given' | 'unsolved'; revealed: number; tried: string[] }
export type Rung = EndRung | WordRung

export type GameState = {
  words: string[]
  accept: Record<number, string[]>
  rungs: Rung[]
  focus: number
  typed: string
}

export type Outcome = 'won' | 'lost' | 'playing'
export type SubmitResult = 'incomplete' | 'repeat' | 'right' | 'wrong'
export type Tile = { letter: string; state: 'revealed' | 'typed' | 'empty' }

export function newGame({ words, accept = {} }: Pick<Puzzle, 'words' | 'accept'>): GameState {
  const lastIndex = words.length - 1
  return {
    words,
    accept,
    rungs: words.map((_, i): Rung =>
      i === 0 || i === lastIndex ? { status: 'end' } : { status: 'hidden', revealed: 1, tried: [] }
    ),
    focus: 1,
    typed: '',
  }
}

export function isWordRung(rung: Rung): rung is WordRung {
  return rung.status !== 'end'
}

export function lives(state: GameState) {
  return state.rungs.filter(isWordRung).reduce((left, rung) => left - (rung.revealed - 1), LIVES)
}

export function outcome(state: GameState): Outcome {
  if (lives(state) <= 0) return 'lost'
  if (!state.rungs.some(isHidden)) return 'won'
  return 'playing'
}

export function activeRungs(state: GameState) {
  if (outcome(state) !== 'playing') return []
  const top = state.rungs.findIndex(isHidden)
  const bottom = state.rungs.findLastIndex(isHidden)
  return top === bottom ? [top] : [top, bottom]
}

export function tiles(state: GameState, index: number): Tile[] {
  const word = state.words[index]
  const rung = state.rungs[index]
  if (!isHidden(rung)) return [...word].map(letter => ({ letter, state: 'revealed' }))

  const typed = index === state.focus ? state.typed : ''
  return [...word].map((letter, i) => {
    if (i < rung.revealed) return { letter, state: 'revealed' }
    const typedLetter = typed[i - rung.revealed]
    return typedLetter ? { letter: typedLetter, state: 'typed' } : { letter: '', state: 'empty' }
  })
}

export function focusRung(state: GameState, index: number) {
  if (index === state.focus || !activeRungs(state).includes(index)) return state
  return { ...state, focus: index, typed: '' }
}

export function type(state: GameState, letter: string) {
  if (state.typed.length >= blanks(state)) return state
  return { ...state, typed: state.typed + letter.toUpperCase() }
}

export function backspace(state: GameState) {
  return { ...state, typed: state.typed.slice(0, -1) }
}

export function submit(state: GameState): { state: GameState; result: SubmitResult } {
  if (state.typed.length < blanks(state)) return { state, result: 'incomplete' }

  const word = state.words[state.focus]
  const rung = focusedRung(state)
  const guess = word.slice(0, rung.revealed) + state.typed
  if (rung.tried.includes(guess)) return { state, result: 'repeat' }

  const answers = [word, ...(state.accept[state.focus] ?? [])]
  if (answers.includes(guess)) return { state: solve(state), result: 'right' }

  return { state: reveal(state, guess), result: 'wrong' }
}

function isHidden(rung: Rung): rung is WordRung {
  return rung.status === 'hidden'
}

function focusedRung(state: GameState) {
  return state.rungs[state.focus] as WordRung
}

function blanks(state: GameState) {
  return state.words[state.focus].length - focusedRung(state).revealed
}

function solve(state: GameState) {
  const next = structuredClone(state)
  focusedRung(next).status = 'solved'
  return settle(next)
}

export function reveal(state: GameState, wrongGuess?: string) {
  const next = structuredClone(state)
  const rung = focusedRung(next)
  rung.revealed += 1
  if (wrongGuess) rung.tried.push(wrongGuess)
  if (rung.revealed === next.words[next.focus].length) rung.status = 'given'
  return settle(next)
}

function settle(state: GameState) {
  state.typed = ''
  if (outcome(state) === 'lost') {
    state.rungs.filter(isHidden).forEach(rung => (rung.status = 'unsolved'))
  }
  if (!isHidden(state.rungs[state.focus])) state.focus = activeRungs(state)[0] ?? state.focus
  return state
}
