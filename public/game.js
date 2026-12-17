export const LIVES = 5

export function newGame({ words, accept = {} }) {
  const lastIndex = words.length - 1
  return {
    words,
    accept,
    rungs: words.map((_, i) =>
      i === 0 || i === lastIndex ? { status: 'end' } : { status: 'hidden', revealed: 1, tried: [] }
    ),
    focus: 1,
    typed: '',
  }
}

export function mistakes(state) {
  return state.rungs.reduce((sum, rung) => sum + (rung.revealed ? rung.revealed - 1 : 0), 0)
}

export function lives(state) {
  return LIVES - mistakes(state)
}

export function outcome(state) {
  if (lives(state) <= 0) return 'lost'
  if (!state.rungs.some(isHidden)) return 'won'
  return 'playing'
}

export function activeRungs(state) {
  if (outcome(state) !== 'playing') return []
  const top = state.rungs.findIndex(isHidden)
  const bottom = state.rungs.findLastIndex(isHidden)
  return top === bottom ? [top] : [top, bottom]
}

export function tiles(state, index) {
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

export function focusRung(state, index) {
  if (index === state.focus || !activeRungs(state).includes(index)) return state
  return { ...state, focus: index, typed: '' }
}

export function switchFocus(state) {
  const other = activeRungs(state).find(index => index !== state.focus)
  return other === undefined ? state : focusRung(state, other)
}

export function type(state, letter) {
  if (state.typed.length >= blanks(state)) return state
  return { ...state, typed: state.typed + letter.toUpperCase() }
}

export function backspace(state) {
  return { ...state, typed: state.typed.slice(0, -1) }
}

export function submit(state) {
  if (state.typed.length < blanks(state)) return { state, result: 'incomplete' }

  const word = state.words[state.focus]
  const rung = state.rungs[state.focus]
  const guess = word.slice(0, rung.revealed) + state.typed
  if (rung.tried.includes(guess)) return { state, result: 'repeat' }

  const answers = [word, ...(state.accept[state.focus] ?? [])]
  if (answers.includes(guess)) return { state: solve(state), result: 'right' }

  return { state: revealNextLetter(state, guess), result: 'wrong' }
}

export function reveal(state) {
  return revealNextLetter(state)
}

function isHidden(rung) {
  return rung.status === 'hidden'
}

function blanks(state) {
  return state.words[state.focus].length - state.rungs[state.focus].revealed
}

function solve(state) {
  const next = structuredClone(state)
  next.rungs[next.focus].status = 'solved'
  return settle(next)
}

function revealNextLetter(state, wrongGuess) {
  const next = structuredClone(state)
  const rung = next.rungs[next.focus]
  rung.revealed += 1
  if (wrongGuess) rung.tried.push(wrongGuess)
  if (rung.revealed === next.words[next.focus].length) rung.status = 'given'
  return settle(next)
}

function settle(state) {
  state.typed = ''
  if (outcome(state) === 'lost') {
    state.rungs.filter(isHidden).forEach(rung => (rung.status = 'unsolved'))
  }
  if (!isHidden(state.rungs[state.focus])) state.focus = activeRungs(state)[0] ?? state.focus
  return state
}
