import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newGame, type, submit, reveal, focusRung } from '../public/game.js'
import { shareText, marksLabel } from '../public/share.js'
import { SITE_URL } from '../public/config.js'

const puzzle = { words: ['SUN', 'FLOWER', 'POT', 'HOLE', 'PUNCH', 'LINE', 'DANCE'] }

function guess(state, index, letters) {
  const focused = focusRung(state, index)
  return submit([...letters].reduce(type, focused)).state
}

function solve(state, index) {
  return guess(state, index, state.words[index].slice(state.rungs[index].revealed))
}

test('shares a perfect win with five hearts and all green', () => {
  const won = [1, 2, 3, 4, 5].reduce(solve, newGame(puzzle))
  assert.equal(shareText(won, 12), `Rungs #12 ❤️❤️❤️❤️❤️\n🟩🟩🟩🟩🟩\n${SITE_URL}`)
})

test('shares a win with mistakes as yellow for costly words and red for given ones', () => {
  const wrongOnFlower = guess(newGame(puzzle), 1, 'AAAAA')
  const potGiven = reveal(reveal(solve(wrongOnFlower, 1)))
  const won = [3, 4, 5].reduce(solve, potGiven)
  assert.equal(shareText(won, 12), `Rungs #12 ❤️❤️🤍🤍🤍\n🟨🟥🟩🟩🟩\n${SITE_URL}`)
})

test('shares a loss with a broken heart and red for every word not solved', () => {
  const twoSolved = solve(reveal(focusRung(solve(newGame(puzzle), 1), 2)), 2)
  const lineGiven = reveal(reveal(reveal(focusRung(twoSolved, 5))))
  const lost = reveal(lineGiven)
  assert.equal(shareText(lost, 12), `Rungs #12 💔\n🟩🟨🟥🟥🟥\n${SITE_URL}`)
})

test('describes the squares by count in the order perfect, costly, missed and skips empty groups', () => {
  assert.equal(marksLabel(['missed', 'perfect', 'missed', 'solved', 'missed']), '1 solved cleanly, 1 solved after mistakes, 3 missed')
  assert.equal(marksLabel(['perfect', 'perfect', 'perfect', 'perfect', 'perfect']), '5 solved cleanly')
})
