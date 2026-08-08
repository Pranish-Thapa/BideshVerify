import { describe, it, expect } from 'vitest'
import { translations } from './LanguageContext'

/**
 * The language layer has no runtime fallback between locales: if a Nepali
 * string is missing the UI would silently render an English string (or the raw
 * key) mid-sentence. These tests guard that contract at the data level so a
 * translation regression fails the build rather than shipping mixed-language
 * copy.
 */
describe('translation table', () => {
  const keys = Object.keys(translations)

  it('contains entries', () => {
    expect(keys.length).toBeGreaterThan(0)
  })

  it('defines both locales for every key', () => {
    const missing = keys.filter(
      (k) =>
        typeof translations[k].en !== 'string' ||
        typeof translations[k].ne !== 'string',
    )
    expect(missing).toEqual([])
  })

  it('has no empty or whitespace-only strings', () => {
    const empty = keys.filter(
      (k) =>
        translations[k].en.trim().length === 0 ||
        translations[k].ne.trim().length === 0,
    )
    expect(empty).toEqual([])
  })

  it('actually translates Nepali strings rather than copying English', () => {
    // A handful of keys are legitimately identical across locales (brand names,
    // acronyms). Everything else must differ, otherwise it is an untranslated
    // placeholder.
    const allowedIdentical = new Set<string>([])
    const untranslated = keys.filter(
      (k) =>
        !allowedIdentical.has(k) && translations[k].en === translations[k].ne,
    )
    expect(untranslated).toEqual([])
  })

  it('provides Devanagari text for Nepali entries', () => {
    // Every Nepali string should contain at least one Devanagari codepoint.
    const devanagari = /[\u0900-\u097F]/
    const suspect = keys.filter((k) => !devanagari.test(translations[k].ne))
    expect(suspect).toEqual([])
  })

  it('covers the navigation and hero keys used by the shell', () => {
    const required = [
      'nav.verify',
      'nav.how',
      'nav.dashboard',
      'nav.evidence',
      'nav.about',
      'hero.title',
      'hero.subtitle',
      'hero.cta.primary',
      'hero.cta.secondary',
    ]
    const missing = required.filter((k) => !(k in translations))
    expect(missing).toEqual([])
  })
})
