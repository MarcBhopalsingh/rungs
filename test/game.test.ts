import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame, activeRungs, focusRung, type, backspace, submit, reveal, tiles, lives, outcome,
} from '../src/game.ts'
import type { GameState, WordRung } from '../src/game.ts'

const puzzle = {
  words: ['SUN', 'FLOWER', 'POT', 'HOLE', 'PUNCH', 'LINE', 'DANCE'],
  accept: { 3: ['HELD'] },
}

function typeWord(state: GameState, letters: string) {
  return [...letters].reduce(type, state)
}

function guess(state: GameState, letters: string) {
  return submit(typeWord(state, letters))
}

function solveRungs(state: GameState, words: string[]) {
  return words.reduce((current, word) => {
    const index = current.words.indexOf(word)
    return guess(focusRung(current, index), word.slice((current.rungs[index] as WordRung).revealed)).state
  }, state)
}

test('starts with first letters shown, five lives and the two rungs next to the ends active', () => {
  const state = newGame(puzzle)
  assert.equal(lives(state), 5)
  assert.deepEqual(activeRungs(state), [1, 5])
  assert.equal(state.focus, 1)
  assert.deepEqual(tiles(state, 2).map(tile => tile.state), ['revealed', 'empty', 'empty'])
})

test('only active rungs take focus', () => {
  const state = newGame(puzzle)
  assert.equal(focusRung(state, 3).focus, 1)
  assert.equal(focusRung(state, 5).focus, 5)
})

test('typing stops at the word length and backspace never removes a revealed letter', () => {
  const state = backspace(backspace(backspace(typeWord(newGame(puzzle), 'lowersx'))))
  assert.equal(state.typed, 'LO')
  assert.equal(backspace(backspace(backspace(state))).typed, '')
  assert.deepEqual(tiles(typeWord(newGame(puzzle), 'lo'), 1).map(tile => tile.state), ['revealed', 'typed', 'typed', 'empty', 'empty', 'empty'])
})

test('enter does nothing until every blank is filled', () => {
  const { state, result } = guess(newGame(puzzle), 'LOWE')
  assert.equal(result, 'incomplete')
  assert.equal(lives(state), 5)
})

test('a right guess in any case solves the rung, keeps lives and moves focus to the top active rung', () => {
  const { state, result } = guess(newGame(puzzle), 'lower')
  assert.equal(result, 'right')
  assert.equal(state.rungs[1].status, 'solved')
  assert.equal(lives(state), 5)
  assert.deepEqual(activeRungs(state), [2, 5])
  assert.equal(state.focus, 2)
})

test('an accepted alternate is correct', () => {
  const { state, result } = guess(solveRungs(newGame(puzzle), ['FLOWER', 'POT']), 'ELD')
  assert.equal(result, 'right')
  assert.equal(state.rungs[3].status, 'solved')
  assert.equal(tiles(state, 3).map(tile => tile.letter).join(''), 'HOLE')
})

test('a wrong guess costs a life, reveals the next letter and clears the typing', () => {
  const { state, result } = guess(newGame(puzzle), 'AAAAA')
  assert.equal(result, 'wrong')
  assert.equal(lives(state), 4)
  assert.equal((state.rungs[1] as WordRung).revealed, 2)
  assert.equal(state.typed, '')
})

test('repeating a wrong guess on the same rung is already tried and costs nothing', () => {
  const wrong = guess(newGame(puzzle), 'LAAAA').state
  const { state, result } = guess(wrong, 'AAAA')
  assert.equal(result, 'repeat')
  assert.equal(lives(state), 4)
  assert.equal((state.rungs[1] as WordRung).revealed, 2)
})

test('revealing the last letter marks the rung given and moves on', () => {
  const state = solveRungs(newGame(puzzle), ['FLOWER'])
  const given = reveal(reveal(state))
  assert.equal(given.rungs[2].status, 'given')
  assert.equal(lives(given), 3)
  assert.deepEqual(activeRungs(given), [3, 5])
  assert.equal(given.focus, 3)
})

test('solving every hidden word with lives left wins', () => {
  const state = solveRungs(reveal(newGame(puzzle)), ['FLOWER', 'POT', 'HOLE', 'PUNCH', 'LINE'])
  assert.equal(outcome(state), 'won')
  assert.equal(lives(state), 4)
  assert.deepEqual(activeRungs(state), [])
})

test('running out of lives loses at once and reveals every word as unsolved', () => {
  const fourLivesLost = reveal(reveal(reveal(reveal(newGame(puzzle)))))
  const lost = reveal(focusRung(fourLivesLost, 5))
  assert.equal(outcome(lost), 'lost')
  assert.equal(lives(lost), 0)
  assert.deepEqual(activeRungs(lost), [])
  assert.deepEqual(lost.rungs.map(rung => rung.status), ['end', 'unsolved', 'unsolved', 'unsolved', 'unsolved', 'unsolved', 'end'])
  assert.equal(tiles(lost, 3).map(tile => tile.letter).join(''), 'HOLE')
})
