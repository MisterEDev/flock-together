export const ROOM_CODE_LENGTH = 6

const ROOM_CODE_PATTERN = /^\d{6}$/
const MAX_GENERATION_ATTEMPTS = 128
const QUERY_PARAM_KEYS = ['room', 'code', 'roomCode'] as const

function randomSixDigits(): string {
  const bytes = new Uint8Array(ROOM_CODE_LENGTH)
  const cryptoApi = globalThis.crypto

  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    cryptoApi.getRandomValues(bytes)
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256)
    }
  }

  let code = ''
  for (const byte of bytes) {
    code += String(byte % 10)
  }
  return code
}

/**
 * Generates a 6-digit room code. Leading zeroes are preserved (e.g. `016525`).
 * Pass currently active codes to avoid collisions within the local session.
 */
export function generateRoomCode(excludedCodes?: ReadonlySet<string>): string {
  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = randomSixDigits()
    if (!excludedCodes?.has(candidate)) return candidate
  }

  return randomSixDigits()
}

/** Trims whitespace and common separators typed by players (e.g. `016 525`). */
export function normalizeRoomCode(input: string): string {
  return input.replace(/[\s-]+/g, '')
}

export function isValidRoomCode(value: unknown): value is string {
  return typeof value === 'string' && ROOM_CODE_PATTERN.test(value)
}

/** Extracts a validated room code from a URL query string (`?room=016525`). */
export function parseRoomCodeFromSearch(search: string): string | null {
  const params = new URLSearchParams(
    search.startsWith('?') ? search.slice(1) : search,
  )

  for (const key of QUERY_PARAM_KEYS) {
    const rawValue = params.get(key)
    if (!rawValue) continue

    const candidate = normalizeRoomCode(rawValue)
    if (isValidRoomCode(candidate)) return candidate
  }

  return null
}

/** Parses quick-join query parameters or `/join/<code>` style paths. */
export function parseRoomCodeFromUrl(
  url: string,
  base = 'http://localhost',
): string | null {
  try {
    const parsed = new URL(url, base)
    const fromQuery = parseRoomCodeFromSearch(parsed.search)
    if (fromQuery) return fromQuery

    const segments = parsed.pathname.split('/').filter(Boolean)
    for (let index = segments.length - 1; index >= 0; index -= 1) {
      const segment = segments[index]
      if (!segment) continue

      const candidate = normalizeRoomCode(decodeURIComponent(segment))
      if (isValidRoomCode(candidate)) return candidate
    }

    return null
  } catch {
    return null
  }
}

/** Builds a shareable quick-join link for a room code. */
export function buildQuickJoinUrl(roomCode: string, base?: string): string {
  const normalized = normalizeRoomCode(roomCode)
  if (!isValidRoomCode(normalized)) {
    throw new Error('Room code must be exactly 6 digits')
  }

  const fallbackBase =
    typeof window === 'undefined'
      ? 'http://localhost/'
      : `${window.location.origin}${window.location.pathname}`

  const url = new URL(base ?? fallbackBase)
  url.searchParams.set('room', normalized)
  return url.toString()
}
