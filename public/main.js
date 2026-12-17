import * as game from './game.js'
import { NAME } from './config.js'
import { localDate, puzzleNumber } from './dates.js'
import { loadGame, saveGame, loadStats, saveStats, pruneGames } from './storage.js'
import { recordWin, recordLoss } from './stats.js'
import { showResult } from './result.js'

const SKELETON_WORDS = Array(7).fill('-----')
const KEY_ROWS = [[...'QWERTYUIOP'], [...'ASDFGHJKL'], ['Enter', ...'ZXCVBNM', 'Backspace']]
const MESSAGES = {
  incomplete: 'Not enough letters',
  repeat: 'Already tried',
  won: 'You won',
  lost: 'Out of lives',
}
const NOTICES = {
  missing: "Today's chain is still being forged, check back soon",
  error: "Couldn't load today's puzzle",
}

const board = document.querySelector('.game')
const chain = document.querySelector('.chain')
const livesBar = document.querySelector('.lives')
const message = document.querySelector('.message')
const revealButton = document.querySelector('.reveal')
const keyboard = document.querySelector('.keyboard')
const nameLabel = document.querySelector('.name')
const numberLabel = document.querySelector('.number')
const noticeText = document.querySelector('.notice-text')
const retryButton = document.querySelector('.retry')

let date
let state
let rungs
let links
let tileRows
let lifeMarkers

function element(tag, className, parent) {
  const el = document.createElement(tag)
  el.className = className
  parent.append(el)
  return el
}

function pulse(el, className, onEnd) {
  el.classList.remove(className)
  void el.offsetWidth
  el.classList.add(className)
  el.addEventListener('animationend', function end(event) {
    if (event.target !== el) return
    el.classList.remove(className)
    el.removeEventListener('animationend', end)
    onEnd?.()
  })
}

function buildChain(words) {
  chain.replaceChildren()
  rungs = words.map(() => element('li', 'rung', chain))
  links = rungs.map((rung, i) => i > 0 && element('span', 'link', rung))
  links.forEach(link => link && link.setAttribute('aria-hidden', 'true'))
  tileRows = words.map((word, i) => {
    const tiles = element('span', 'tiles', rungs[i])
    return [...word].map(() => element('span', 'tile', tiles))
  })
}

function showSkeleton() {
  buildChain(SKELETON_WORDS)
  rungs.forEach(rung => (rung.dataset.state = 'hidden'))
  links.forEach(link => link && (link.dataset.connected = false))
  tileRows.flat().forEach(tile => (tile.dataset.state = 'empty'))
}

function play(puzzle) {
  state = loadGame(date) ?? game.newGame(puzzle)
  numberLabel.textContent = `#${puzzleNumber(date)}`
  buildChain(state.words)
  rungs.forEach((rung, i) => {
    rung.addEventListener('focus', () => update(game.focusRung(state, i)))
    rung.addEventListener('click', () => update(game.focusRung(state, i)))
  })
  render()
  const outcome = game.outcome(state)
  if (outcome === 'playing') return
  message.textContent = MESSAGES[outcome]
  showResult(state, date)
}

function buildKeyboard() {
  KEY_ROWS.forEach(keys => {
    const row = element('div', 'keyboard-row', keyboard)
    keys.forEach(key => {
      const button = element('button', 'key', row)
      button.type = 'button'
      button.dataset.key = key
      button.textContent = key === 'Backspace' ? '⌫' : key
      if (key === 'Backspace') button.setAttribute('aria-label', 'Backspace')
    })
  })
  keyboard.addEventListener('mousedown', event => event.preventDefault())
  revealButton.addEventListener('mousedown', event => event.preventDefault())
  keyboard.addEventListener('click', event => {
    const key = event.target.closest('.key')?.dataset.key
    if (key) press(key)
  })
  revealButton.addEventListener('click', () => update(game.reveal(state)))
}

function rungState(i) {
  const { status } = state.rungs[i]
  if (status !== 'hidden') return status
  if (!game.activeRungs(state).includes(i)) return 'hidden'
  return i === state.focus ? 'focused' : 'active'
}

function isConnected(snapshot, i) {
  const isKnown = j => ['end', 'solved', 'given'].includes(snapshot.rungs[j].status)
  return isKnown(i - 1) && isKnown(i)
}

function render() {
  const active = game.activeRungs(state)
  rungs.forEach((rung, i) => {
    rung.dataset.state = rungState(i)
    if (active.includes(i)) rung.tabIndex = 0
    else rung.removeAttribute('tabindex')
    if (links[i]) links[i].dataset.connected = isConnected(state, i)
    game.tiles(state, i).forEach((tile, j) => {
      tileRows[i][j].textContent = tile.letter
      tileRows[i][j].dataset.state = tile.state
    })
  })

  const livesLeft = game.lives(state)
  lifeMarkers.forEach((life, i) => (life.dataset.lost = i >= livesLeft))
  livesBar.setAttribute('aria-label', `${livesLeft} ${livesLeft === 1 ? 'life' : 'lives'} left`)

  const outcome = game.outcome(state)
  board.dataset.outcome = outcome
  revealButton.disabled = outcome !== 'playing'
  const focusIsOnBoard = document.activeElement === document.body || rungs.includes(document.activeElement)
  if (outcome === 'playing' && focusIsOnBoard) rungs[state.focus].focus()
}

function animate(previous, result) {
  state.rungs.forEach((rung, i) => {
    const before = previous.rungs[i]
    if (rung.status !== before.status) pulse(rungs[i], `just-${rung.status}`)
    if (rung.revealed > before.revealed) pulse(tileRows[i][rung.revealed - 1], 'just-revealed')
    if (links[i] && isConnected(state, i) && !isConnected(previous, i)) pulse(links[i], 'just-connected')
  })

  for (let i = game.lives(state); i < game.lives(previous); i++) pulse(lifeMarkers[i], 'just-lost')
  if (result === 'wrong') pulse(rungs[previous.focus], 'just-wrong')
  if (result === 'incomplete') pulse(rungs[state.focus], 'just-incomplete')
  const outcome = game.outcome(state)
  if (state.focus !== previous.focus && outcome === 'playing') pulse(rungs[state.focus], 'just-focused')
}

function finish(outcome) {
  const stats = loadStats()
  saveStats(outcome === 'won' ? recordWin(stats, date, game.LIVES - game.lives(state)) : recordLoss(stats))
  pulse(board, `just-${outcome}`, () => showResult(state, date))
}

function update(next, result) {
  if (game.outcome(state) !== 'playing') return
  if (next === state && !result) return
  const previous = state
  state = next
  saveGame(date, state)
  render()
  animate(previous, result)
  const outcome = game.outcome(state)
  message.textContent = MESSAGES[outcome] ?? MESSAGES[result] ?? ''
  if (outcome !== 'playing') finish(outcome)
}

function press(key) {
  if (!state) return
  if (key === 'Enter') {
    const { state: next, result } = game.submit(state)
    return update(next, result)
  }
  if (key === 'Backspace') return update(game.backspace(state))
  if (key === 'Tab') return update(game.switchFocus(state))
  if (/^[a-z]$/i.test(key)) update(game.type(state, key))
}

function isSwitchingRungs(event) {
  return event.key === 'Tab' && !event.shiftKey && rungs.includes(document.activeElement) && game.activeRungs(state).length === 2
}

function handleKeydown(event) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key === 'Enter' && event.target.closest?.('button')) return
  if (!isSwitchingRungs(event) && !/^([a-z]|Enter|Backspace)$/i.test(event.key)) return
  event.preventDefault()
  press(event.key)
}

async function fetchPuzzle(date) {
  try {
    const response = await fetch(`puzzles/${date}.json`)
    if (response.status === 404) return { status: 'missing' }
    if (!response.ok) return { status: 'error' }
    return { status: 'ready', puzzle: await response.json() }
  } catch {
    return { status: 'error' }
  }
}

async function load() {
  date = localDate(new Date())
  board.dataset.puzzle = 'loading'
  showSkeleton()
  const { status, puzzle } = await fetchPuzzle(date)
  board.dataset.puzzle = status
  noticeText.textContent = NOTICES[status] ?? ''
  if (puzzle) play(puzzle)
}

document.title = NAME
nameLabel.textContent = NAME
lifeMarkers = Array.from({ length: game.LIVES }, () => element('span', 'life', livesBar))
buildKeyboard()
document.addEventListener('keydown', handleKeydown)
retryButton.addEventListener('click', load)
pruneGames(localDate(new Date()))
load()
