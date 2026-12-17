import * as game from './game.js'

const PUZZLE_URL = 'puzzles/2027-01-01.json'
const KEY_ROWS = [[...'QWERTYUIOP'], [...'ASDFGHJKL'], ['Enter', ...'ZXCVBNM', 'Backspace']]
const MESSAGES = {
  incomplete: 'Not enough letters',
  repeat: 'Already tried',
  won: 'You won',
  lost: 'Out of lives',
}

const board = document.querySelector('.game')
const chain = document.querySelector('.chain')
const livesBar = document.querySelector('.lives')
const message = document.querySelector('.message')
const revealButton = document.querySelector('.reveal')
const keyboard = document.querySelector('.keyboard')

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

function pulse(el, className) {
  el.classList.remove(className)
  void el.offsetWidth
  el.classList.add(className)
  el.addEventListener('animationend', function end(event) {
    if (event.target !== el) return
    el.classList.remove(className)
    el.removeEventListener('animationend', end)
  })
}

function buildBoard() {
  rungs = state.words.map(() => element('li', 'rung', chain))
  links = rungs.map((rung, i) => i > 0 && element('span', 'link', rung))
  links.forEach(link => link && link.setAttribute('aria-hidden', 'true'))
  tileRows = state.words.map((word, i) => {
    const tiles = element('span', 'tiles', rungs[i])
    return [...word].map(() => element('span', 'tile', tiles))
  })
  lifeMarkers = Array.from({ length: game.LIVES }, () => element('span', 'life', livesBar))

  rungs.forEach((rung, i) => {
    rung.addEventListener('focus', () => update(game.focusRung(state, i)))
    rung.addEventListener('click', () => update(game.focusRung(state, i)))
  })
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
  keepDomFocusOnFocusedRung(outcome)
}

function keepDomFocusOnFocusedRung(outcome) {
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
  if (state.focus !== previous.focus && game.outcome(state) === 'playing') pulse(rungs[state.focus], 'just-focused')

  const outcome = game.outcome(state)
  if (outcome !== game.outcome(previous)) pulse(board, `just-${outcome}`)
}

function showMessage(result) {
  const outcome = game.outcome(state)
  message.textContent = MESSAGES[outcome] ?? MESSAGES[result] ?? ''
}

function update(next, result) {
  if (game.outcome(state) !== 'playing') return
  if (next === state && !result) return
  const previous = state
  state = next
  render()
  animate(previous, result)
  showMessage(result)
}

function press(key) {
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
  if (event.key === 'Enter' && event.target.closest('button')) return
  if (!isSwitchingRungs(event) && !/^([a-z]|Enter|Backspace)$/i.test(event.key)) return
  event.preventDefault()
  press(event.key)
}

async function start() {
  const response = await fetch(PUZZLE_URL)
  state = game.newGame(await response.json())
  buildBoard()
  buildKeyboard()
  render()
  document.addEventListener('keydown', handleKeydown)
}

start()
