import { LIVES, lives, outcome, type GameState } from './game.ts'
import { NAME } from './config.ts'
import { SQUARES, marks, marksLabel, shareText } from './share.ts'
import { loadStats } from './storage.ts'
import type { Stats } from './stats.ts'
import { streakOn, winPercent } from './stats.ts'
import { formatCountdown, msUntilNextPuzzle, puzzleNumber } from './dates.ts'

const TOAST_MS = 2000
const TICK_MS = 1000

const dialog = document.querySelector<HTMLDialogElement>('.result')!
const headline = dialog.querySelector<HTMLElement>('.result-headline')!
const detail = dialog.querySelector<HTMLElement>('.result-detail')!
const squares = dialog.querySelector<HTMLElement>('.squares')!
const shareButton = dialog.querySelector<HTMLButtonElement>('.share')!
const statsBlock = dialog.querySelector<HTMLElement>('.stats')!
const nextButton = dialog.querySelector<HTMLButtonElement>('.next')!
const toast = dialog.querySelector<HTMLElement>('.toast')!
const statsPanel = document.querySelector<HTMLDialogElement>('.stats-panel')!

let text: string
let countdown: ReturnType<typeof setInterval> | undefined
let toastTimer: ReturnType<typeof setTimeout> | undefined

function renderStats(container: HTMLElement, stats: Stats, date: string) {
  const numbers = [
    ['Played', stats.played],
    ['Win %', winPercent(stats)],
    ['Current streak', streakOn(stats, date)],
    ['Max streak', stats.maxStreak],
  ]
  const most = Math.max(1, ...Object.values(stats.distribution))
  container.innerHTML = `
    <dl class="stats-numbers">
      ${numbers.map(([label, value]) => `<div class="stat"><dt>${label}</dt><dd>${value}</dd></div>`).join('')}
    </dl>
    <h3 class="distribution-title">Mistakes</h3>
    <ol class="distribution">
      ${Object.entries(stats.distribution).map(([bucket, count]) => `
        <li class="bar" data-bucket="${bucket}" style="--fraction: ${count / most}">
          <span class="bar-label">${bucket === 'lost' ? '✕' : bucket}</span>
          <span class="bar-count">${count}</span>
        </li>`).join('')}
    </ol>`
}

function summary(state: GameState) {
  if (outcome(state) === 'lost') return ['Chain snapped', 'Out of hearts. Close this to see the answers.']
  const mistakes = LIVES - lives(state)
  if (!mistakes) return ['Perfect chain', 'No mistakes']
  return ['Chain complete', `${mistakes} ${mistakes === 1 ? 'mistake' : 'mistakes'}`]
}

function tick(date: string) {
  const left = msUntilNextPuzzle(date, new Date())
  nextButton.disabled = left > 0
  nextButton.textContent = left > 0 ? `Next ${NAME} in ${formatCountdown(left)}` : 'New puzzle ready'
}

export function showResult(state: GameState, date: string) {
  const [title, subtitle] = summary(state)
  headline.textContent = title
  detail.textContent = subtitle
  dialog.dataset.outcome = outcome(state)
  squares.setAttribute('aria-label', marksLabel(marks(state)))
  squares.innerHTML = marks(state).map((mark, i) => `<span class="square" data-mark="${mark}" style="--i: ${i}">${SQUARES[mark]}</span>`).join('')
  renderStats(statsBlock, loadStats(), date)
  const bucket = outcome(state) === 'lost' ? 'lost' : LIVES - lives(state)
  statsBlock.querySelector<HTMLElement>(`[data-bucket="${bucket}"]`)!.dataset.today = ''
  text = shareText(state, puzzleNumber(date))
  tick(date)
  clearInterval(countdown)
  countdown = setInterval(() => tick(date), TICK_MS)
  if (!dialog.open) dialog.showModal()
}

export function showStats(date: string) {
  const stats = loadStats()
  renderStats(statsPanel.querySelector<HTMLElement>('.stats')!, stats, date)
  statsPanel.querySelector<HTMLElement>('.stats-empty')!.hidden = stats.played > 0
  statsPanel.showModal()
}

function flash(message: string, failed: boolean) {
  toast.textContent = message
  toast.toggleAttribute('data-failed', failed)
  toast.hidden = false
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.hidden = true), TOAST_MS)
}

async function copy() {
  try {
    await navigator.clipboard.writeText(text)
    flash('Copied', false)
  } catch {
    flash("Couldn't copy", true)
  }
}

function share() {
  if (!navigator.share) return copy()
  navigator.share({ text }).catch((error: Error) => {
    if (error.name !== 'AbortError') return copy()
  })
}

shareButton.addEventListener('click', share)
nextButton.addEventListener('click', () => location.reload())
