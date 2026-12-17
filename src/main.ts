import './palette.ts'
import * as game from './game.ts'
import type { GameState, Outcome, Puzzle, SubmitResult } from './game.ts'
import { NAME } from './config.ts'
import { localDate, puzzleNumber } from './dates.ts'
import { loadGame, saveGame, loadStats, saveStats, pruneGames, hasSeenHelp, markHelpSeen } from './storage.ts'
import { recordWin, recordLoss } from './stats.ts'
import { showResult, showStats } from './result.ts'

const SKELETON_WORDS = Array(7).fill('-----')
const KEY_ROWS = [[...'QWERTYUIOP'], [...'ASDFGHJKL'], ['Enter', ...'ZXCVBNM', 'Backspace']]
type PuzzleStatus = 'ready' | 'missing' | 'error'

const MESSAGES: Partial<Record<Outcome | SubmitResult, string>> = {
  incomplete: 'Not enough letters',
  repeat: 'Already tried',
  won: 'You won',
  lost: 'Out of hearts',
}
const STATE_LABELS: Record<string, string> = { end: '', given: 'given by hints' }
const NOTICES: Partial<Record<PuzzleStatus, string>> = {
  missing: "Today's chain is still being forged, check back soon",
  error: "Couldn't load today's puzzle",
}

const board = document.querySelector<HTMLElement>('.game')!
const chain = document.querySelector<HTMLOListElement>('.chain')!
const livesBar = document.querySelector<HTMLElement>('.lives')!
const message = document.querySelector<HTMLElement>('.message')!
const revealButton = document.querySelector<HTMLButtonElement>('.reveal')!
const keyboard = document.querySelector<HTMLElement>('.keyboard')!
const nameLabel = document.querySelector<HTMLElement>('.name')!
const numberLabel = document.querySelector<HTMLElement>('.number')!
const noticeText = document.querySelector<HTMLElement>('.notice-text')!
const retryButton = document.querySelector<HTMLButtonElement>('.retry')!
const header = document.querySelector<HTMLElement>('.header')!
const helpPanel = document.querySelector<HTMLDialogElement>('.help')!
const lifeMarkers = Array.from({ length: game.LIVES }, () => element('span', 'life', livesBar))

let date: string
let state: GameState
let rungs: HTMLLIElement[]
let links: (HTMLSpanElement | false)[]
let tileRows: HTMLSpanElement[][]

function element<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, className: string, parent: Element, index?: number) {
  const el = document.createElement(tag)
  el.className = className
  if (index !== undefined) el.style.setProperty('--i', String(index))
  parent.append(el)
  return el
}

function pulse(el: HTMLElement, className: string, onEnd?: () => void) {
  el.classList.remove(className)
  void el.offsetWidth
  el.classList.add(className)
  el.addEventListener('animationend', function end(event: AnimationEvent) {
    if (event.target !== el) return
    el.classList.remove(className)
    el.removeEventListener('animationend', end)
    onEnd?.()
  })
}

function buildChain(words: string[]) {
  chain.replaceChildren()
  rungs = words.map((_, i) => element('li', 'rung', chain, i))
  links = rungs.map((rung, i) => i > 0 && element('span', 'link', rung))
  links.forEach(link => link && link.setAttribute('aria-hidden', 'true'))
  tileRows = words.map((word, i) => {
    const tiles = element('span', 'tiles', rungs[i])
    tiles.setAttribute('aria-hidden', 'true')
    return [...word].map((_, j) => element('span', 'tile', tiles, j))
  })
}

function showSkeleton() {
  buildChain(SKELETON_WORDS)
  rungs.forEach(rung => (rung.dataset.state = 'hidden'))
  links.forEach(link => link && (link.dataset.connected = 'false'))
  tileRows.flat().forEach(tile => (tile.dataset.state = 'empty'))
}

function play(puzzle: Puzzle) {
  state = loadGame(date) ?? game.newGame(puzzle)
  numberLabel.textContent = `#${puzzleNumber(date)}`
  buildChain(state.words)
  rungs.forEach((rung, i) => ['focus', 'click'].forEach(type => rung.addEventListener(type, () => update(game.focusRung(state, i)))))
  render()
  const outcome = game.outcome(state)
  if (outcome === 'playing') return
  message.textContent = MESSAGES[outcome] ?? ''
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
  keyboard.addEventListener('click', event => {
    const key = (event.target as Element).closest<HTMLElement>('.key')?.dataset.key
    if (key) press(key)
  })
  revealButton.addEventListener('click', () => update(game.reveal(state)))
}

function rungState(i: number) {
  const { status } = state.rungs[i]
  if (status !== 'hidden') return status
  if (!game.activeRungs(state).includes(i)) return 'hidden'
  return i === state.focus ? 'focused' : 'active'
}

function rungLabel(i: number, rungState: string) {
  const lettersIn = (tileState: game.Tile['state']) => game.tiles(state, i).filter(tile => tile.state === tileState).map(tile => tile.letter).join('')
  const typed = lettersIn('typed')
  const content = state.rungs[i].status === 'hidden'
    ? [`${state.words[i].length} letters`, `starts with ${lettersIn('revealed')}`, typed && `typed ${typed}`]
    : [state.words[i]]
  return [`Rung ${i + 1} of ${state.words.length}`, ...content, STATE_LABELS[rungState] ?? rungState].filter(Boolean).join(', ')
}

function isConnected(snapshot: GameState, i: number) {
  const isKnown = (j: number) => ['end', 'solved', 'given'].includes(snapshot.rungs[j].status)
  return isKnown(i - 1) && isKnown(i)
}

function render() {
  const active = game.activeRungs(state)
  rungs.forEach((rung, i) => {
    const shown = rungState(i)
    rung.dataset.state = shown
    rung.setAttribute('aria-label', rungLabel(i, shown))
    if (active.includes(i)) rung.tabIndex = 0
    else rung.removeAttribute('tabindex')
    const link = links[i]
    if (link) link.dataset.connected = String(isConnected(state, i))
    game.tiles(state, i).forEach((tile, j) => {
      tileRows[i][j].textContent = tile.letter
      tileRows[i][j].dataset.state = tile.state
    })
  })

  const livesLeft = game.lives(state)
  lifeMarkers.forEach((life, i) => (life.dataset.lost = String(i >= livesLeft)))
  livesBar.setAttribute('aria-label', `${livesLeft} ${livesLeft === 1 ? 'heart' : 'hearts'} left`)

  const outcome = game.outcome(state)
  board.dataset.outcome = outcome
  revealButton.disabled = outcome !== 'playing'
  const focusIsOnBoard = document.activeElement === document.body || rungs.some(rung => rung === document.activeElement)
  if (outcome === 'playing' && focusIsOnBoard) rungs[state.focus].focus()
}

function animate(previous: GameState, result?: SubmitResult) {
  state.rungs.forEach((rung, i) => {
    const before = previous.rungs[i]
    const link = links[i]
    if (rung.status !== before.status) pulse(rungs[i], `just-${rung.status}`)
    if (game.isWordRung(rung) && game.isWordRung(before) && rung.revealed > before.revealed) pulse(tileRows[i][rung.revealed - 1], 'just-revealed')
    if (link && isConnected(state, i) && !isConnected(previous, i)) pulse(link, 'just-connected')
  })

  for (let i = game.lives(state); i < game.lives(previous); i++) pulse(lifeMarkers[i], 'just-lost')
  if (result === 'wrong') pulse(rungs[previous.focus], 'just-wrong')
  if (result === 'incomplete') pulse(rungs[state.focus], 'just-incomplete')
  const outcome = game.outcome(state)
  if (state.focus !== previous.focus && outcome === 'playing') pulse(rungs[state.focus], 'just-focused')
}

function finish(outcome: Outcome) {
  const stats = loadStats()
  saveStats(outcome === 'won' ? recordWin(stats, date, game.LIVES - game.lives(state)) : recordLoss(stats))
  pulse(board, `just-${outcome}`, () => showResult(state, date))
}

function update(next: GameState, result?: SubmitResult) {
  if (game.outcome(state) !== 'playing') return
  if (next === state && !result) return
  const previous = state
  state = next
  saveGame(date, state)
  render()
  animate(previous, result)
  const outcome = game.outcome(state)
  message.textContent = MESSAGES[outcome] ?? (result && MESSAGES[result]) ?? ''
  if (outcome !== 'playing') finish(outcome)
}

function press(key: string) {
  if (!state) return
  if (key === 'Enter') {
    const { state: next, result } = game.submit(state)
    return update(next, result)
  }
  if (key === 'Backspace') return update(game.backspace(state))
  if (/^[a-z]$/i.test(key)) update(game.type(state, key))
}

function handleKeydown(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (document.querySelector('dialog[open]')) return
  if (event.key === 'Enter' && event.target instanceof Element && event.target.closest('button')) return
  if (!/^([a-z]|Enter|Backspace)$/i.test(event.key)) return
  event.preventDefault()
  press(event.key)
}

function openStats() {
  if (state && game.outcome(state) !== 'playing') return showResult(state, date)
  showStats(date)
}

async function fetchPuzzle(date: string): Promise<{ status: PuzzleStatus; puzzle?: Puzzle }> {
  try {
    const response = await fetch(`puzzles/${date.slice(0, 7)}/${date}.json`)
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
  chain.ariaBusy = 'true'
  showSkeleton()
  const { status, puzzle } = await fetchPuzzle(date)
  board.dataset.puzzle = status
  chain.ariaBusy = 'false'
  noticeText.textContent = NOTICES[status] ?? ''
  if (puzzle) play(puzzle)
}

document.title = NAME
nameLabel.textContent = NAME
buildKeyboard()
document.addEventListener('keydown', handleKeydown)
retryButton.addEventListener('click', load)
for (const el of [keyboard, revealButton, header]) el.addEventListener('mousedown', event => event.preventDefault())
header.querySelector('.help-button')!.addEventListener('click', () => helpPanel.showModal())
header.querySelector('.stats-button')!.addEventListener('click', openStats)
if (!hasSeenHelp()) {
  markHelpSeen()
  helpPanel.showModal()
}
pruneGames(localDate(new Date()))
load()
