import { readdir, readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { LAUNCH_DATE } from '../src/config.ts'
import type { Puzzle } from '../src/game.ts'
import { addDays, daysBetween, localDate } from '../src/dates.ts'

const PUZZLE_DIR = new URL('../public/puzzles/', import.meta.url)
const SCHEDULE_BUFFER_DAYS = 14
const REUSE_WINDOW_DAYS = 30
const CHAIN_LENGTH = 7
const END_WORD_LENGTH = { min: 2, max: 8 }
const HIDDEN_WORD_LENGTH = { min: 3, max: 7 }
const LETTERS = /^[A-Z]+$/
const HIDDEN_INDEX = /^[1-5]$/

export function puzzlePath(date: string) {
  return `${String(date).slice(0, 7)}/${date}.json`
}

function compound(link: string) {
  return String(link).toLowerCase().replace(/[ -]/g, '')
}

export function puzzleErrors(filename: string, { date, words, links, accept = {} }: Puzzle) {
  const errors: string[] = []
  if (filename !== puzzlePath(date)) errors.push(`date "${date}" does not match the path`)
  if (!Array.isArray(words) || words.length !== CHAIN_LENGTH) {
    errors.push(`words must be a list of ${CHAIN_LENGTH}`)
    return errors
  }

  words.forEach((word, i) => {
    const { min, max } = i === 0 || i === CHAIN_LENGTH - 1 ? END_WORD_LENGTH : HIDDEN_WORD_LENGTH
    if (!LETTERS.test(word)) errors.push(`word "${word}" must be uppercase A to Z`)
    else if (word.length < min || word.length > max) errors.push(`word "${word}" must be ${min} to ${max} letters`)
  })
  if (new Set(words).size !== words.length) errors.push('words must not repeat')

  if (!Array.isArray(links) || links.length !== CHAIN_LENGTH - 1) {
    errors.push(`links must be a list of ${CHAIN_LENGTH - 1}`)
    return errors
  }
  links.forEach((link, i) => {
    if (compound(link) !== compound(words[i] + words[i + 1])) {
      errors.push(`link "${link}" does not match ${words[i]} + ${words[i + 1]}`)
    }
  })

  for (const [index, alternates] of Object.entries(accept)) {
    if (!HIDDEN_INDEX.test(index) || !Array.isArray(alternates)) {
      errors.push(`accept "${index}" must map a hidden index 1 to 5 to a list of words`)
      continue
    }
    const word = words[Number(index)]
    for (const alternate of alternates) {
      if (!LETTERS.test(alternate) || alternate.length !== word.length || alternate[0] !== word[0]) {
        errors.push(`accept "${alternate}" must be uppercase A to Z with the length and first letter of ${word}`)
      }
    }
  }
  return errors
}

export function missingDates(dates: string[], from: string, to: string) {
  const missing: string[] = []
  for (let date = from; date <= to; date = addDays(date, 1)) {
    if (!dates.includes(date)) missing.push(date)
  }
  return missing
}

export function reuseWarnings(puzzles: Pick<Puzzle, 'date' | 'words'>[]) {
  const lastHidden = new Map<string, string>()
  const warnings: string[] = []
  for (const { date, words } of puzzles.toSorted((a, b) => a.date.localeCompare(b.date))) {
    for (const word of words.slice(1, -1)) {
      const previous = lastHidden.get(word)
      if (previous && daysBetween(previous, date) <= REUSE_WINDOW_DAYS) {
        warnings.push(`${word} is hidden on ${date} and ${previous}`)
      }
      lastHidden.set(word, date)
    }
  }
  return warnings
}

async function main() {
  const filenames = (await readdir(PUZZLE_DIR, { recursive: true })).filter(name => name.endsWith('.json'))
  const errors: string[] = []
  const puzzles: Puzzle[] = []
  for (const filename of filenames) {
    try {
      const puzzle = JSON.parse(await readFile(new URL(filename, PUZZLE_DIR), 'utf8'))
      const fileErrors = puzzleErrors(filename, puzzle)
      errors.push(...fileErrors.map(error => `${filename}: ${error}`))
      if (!fileErrors.length) puzzles.push(puzzle)
    } catch (error) {
      errors.push(`${filename}: ${(error as Error).message}`)
    }
  }

  const lastRequired = addDays(localDate(new Date()), SCHEDULE_BUFFER_DAYS)
  const dates = filenames.map(name => basename(name, '.json'))
  errors.push(...missingDates(dates, LAUNCH_DATE, lastRequired).map(date => `missing puzzle for ${date}`))

  reuseWarnings(puzzles).forEach(warning => console.warn(`warning: ${warning}`))
  errors.forEach(error => console.error(`error: ${error}`))
  console.log(`${filenames.length} puzzles checked, ${errors.length} errors`)
  if (errors.length) process.exitCode = 1
}

if (import.meta.main) main()
