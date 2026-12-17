import { LIVES, lives, outcome } from './game.js'
import { NAME, SITE_URL } from './config.js'

export const SQUARES = { perfect: '🟩', solved: '🟨', missed: '🟥' }

export function marks(state) {
  return state.rungs
    .filter(rung => rung.status !== 'end')
    .map(rung => {
      if (rung.status !== 'solved') return 'missed'
      return rung.revealed === 1 ? 'perfect' : 'solved'
    })
}

function hearts(state) {
  if (outcome(state) === 'lost') return '💔'
  const left = lives(state)
  return '❤️'.repeat(left) + '🤍'.repeat(LIVES - left)
}

export function shareText(state, number) {
  const squares = marks(state).map(mark => SQUARES[mark]).join('')
  return `${NAME} #${number} ${hearts(state)}\n${squares}\n${SITE_URL}`
}
