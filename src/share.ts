import { LIVES, isWordRung, lives, outcome, type GameState } from './game.ts'
import { NAME, SITE_URL } from './config.ts'

type Mark = 'perfect' | 'solved' | 'missed'

export const SQUARES: Record<Mark, string> = { perfect: '🟩', solved: '🟨', missed: '🟥' }
const MARK_NAMES: Record<Mark, string> = { perfect: 'solved cleanly', solved: 'solved after mistakes', missed: 'missed' }

export function marks(state: GameState) {
  return state.rungs
    .filter(isWordRung)
    .map((rung): Mark => {
      if (rung.status !== 'solved') return 'missed'
      return rung.revealed === 1 ? 'perfect' : 'solved'
    })
}

export function marksLabel(marks: Mark[]) {
  return Object.entries(MARK_NAMES)
    .map(([mark, name]) => [marks.filter(each => each === mark).length, name])
    .filter(([count]) => count)
    .map(([count, name]) => `${count} ${name}`)
    .join(', ')
}

function hearts(state: GameState) {
  if (outcome(state) === 'lost') return '💔'
  const left = lives(state)
  return '❤️'.repeat(left) + '🤍'.repeat(LIVES - left)
}

export function shareText(state: GameState, number: number) {
  const squares = marks(state).map(mark => SQUARES[mark]).join('')
  return `${NAME} #${number} ${hearts(state)}\n${squares}\n${SITE_URL}`
}
