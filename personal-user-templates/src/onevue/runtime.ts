/**
 * OneVue template runtime — DTO reader.
 *
 * The backend's React+Vite adapter generates an equivalent module at
 * `src/onevue/runtime.js` when it adapts a template into the OneVue app. This
 * source-level twin lets a template built in this workspace read a DTO the
 * same way before it is adapted.
 *
 * Two modes:
 *   - Adapted:  `index.html` carries an injected `#__ONEVUE_DTO__` payload.
 *   - Local:    no payload, so the caller falls back to its own state.
 */

export const ONEVUE_DTO_ELEMENT_ID = '__ONEVUE_DTO__'

/** True when the document carries an injected OneVue DTO payload. */
export function hasOneVueDto(): boolean {
  if (typeof document === 'undefined') return false
  return document.getElementById(ONEVUE_DTO_ELEMENT_ID) !== null
}

/**
 * Read the injected DTO payload.
 *
 * Returns `null` — never throws — when there is no payload or the payload is
 * malformed. A malformed payload must not blank the page.
 */
export function readOneVueDto<T = unknown>(): T | null {
  if (typeof document === 'undefined') return null
  const element = document.getElementById(ONEVUE_DTO_ELEMENT_ID)
  if (!element) return null
  const raw = element.textContent
  if (!raw || !raw.trim()) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}
