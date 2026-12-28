import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHttpClient } from '@ably/pubsub-server'
import type { TokenDetails, capabilityOp } from '@ably/pubsub-server'

const ROOM_CAPABILITY_OPS: capabilityOp[] = [
  'publish',
  'subscribe',
  'presence',
]

// Ably capability wildcards only match whole `:`-delimited segments, so the
// legacy `room-*` expression is kept only for keys configured with it; active
// rooms also receive an exact `room-<code>` grant.
const ROOM_CAPABILITY: { [key: string]: capabilityOp[] } = {
  'room-*': ROOM_CAPABILITY_OPS,
}

const ROOM_CODE_PATTERN = /^\d{6}$/
const TOKEN_TTL_MS = 60 * 60 * 1000
const MAX_CLIENT_ID_LENGTH = 128

interface VercelApiRequest extends IncomingMessage {
  query?: Record<string, string | string[] | undefined>
}

/**
 * Normalizes an Ably clientId supplied by the browser. Returns undefined for
 * malformed values so callers can fall back to an anonymous token.
 */
export function normalizeAblyClientId(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined

  const trimmed = value.trim()
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_CLIENT_ID_LENGTH ||
    trimmed.includes('*')
  ) {
    return undefined
  }

  return trimmed
}

/**
 * Issues a short-lived Ably token scoped only to `room-*` channels. The root
 * key is used exclusively server-side (Vercel function or local Vite middleware).
 */
export function normalizeRoomCodeParam(
  value: string | null | undefined,
): string | undefined {
  if (!value) return undefined

  const trimmed = value.trim()
  return ROOM_CODE_PATTERN.test(trimmed) ? trimmed : undefined
}

export function buildRoomCapability(
  roomCode?: string,
): { [key: string]: capabilityOp[] } {
  const capability: { [key: string]: capabilityOp[] } = {
    ...ROOM_CAPABILITY,
    'room-*': [...ROOM_CAPABILITY_OPS],
  }

  if (roomCode) {
    capability[`room-${roomCode}`] = [...ROOM_CAPABILITY_OPS]
  }

  return capability
}

export async function issueAblyToken(
  apiKey: string,
  clientId?: string,
  roomCode?: string,
): Promise<TokenDetails> {
  const client = createHttpClient({ key: apiKey })

  return client.auth.requestToken({
    capability: buildRoomCapability(roomCode),
    ttl: TOKEN_TTL_MS,
    ...(clientId ? { clientId } : {}),
  })
}

function readQueryParam(
  req: VercelApiRequest,
  key: string,
): string | undefined {
  const raw = req.query?.[key]

  if (typeof raw === 'string') return raw
  if (Array.isArray(raw) && typeof raw[0] === 'string') return raw[0]
  return undefined
}

function readRequestClientId(
  req: VercelApiRequest,
): string | undefined {
  return normalizeAblyClientId(readQueryParam(req, 'clientId'))
}

function readRequestRoomCode(req: VercelApiRequest): string | undefined {
  return normalizeRoomCodeParam(
    readQueryParam(req, 'roomCode') ?? readQueryParam(req, 'room'),
  )
}

function sendJson(
  res: ServerResponse,
  statusCode: number,
  body: unknown,
): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(body))
}

export default async function handler(
  req: VercelApiRequest,
  res: ServerResponse,
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    sendJson(res, 405, { error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.ABLY_API_KEY?.trim()
  if (!apiKey) {
    sendJson(res, 500, { error: 'Ably is not configured on the server' })
    return
  }

  try {
    const tokenDetails = await issueAblyToken(
      apiKey,
      readRequestClientId(req),
      readRequestRoomCode(req),
    )
    sendJson(res, 200, tokenDetails)
  } catch {
    sendJson(res, 502, { error: 'Unable to issue Ably token' })
  }
}
