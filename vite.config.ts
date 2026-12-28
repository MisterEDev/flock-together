import type { ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import {
  issueAblyToken,
  normalizeAblyClientId,
  normalizeRoomCodeParam,
} from './api/ably-token.ts'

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

/**
 * Local development fallback for `/api/ably-token`: Vite otherwise only serves
 * static files, so this middleware mirrors the Vercel function server-side.
 * The Ably root key is read from `.env.local` here and never exposed to the
 * client bundle.
 */
function localAblyTokenPlugin(apiKey: string): Plugin {
  return {
    name: 'flock-together-local-ably-token',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const requestUrl = new URL(req.url ?? '/', 'http://localhost')
        if (requestUrl.pathname !== '/api/ably-token') {
          next()
          return
        }

        if (req.method !== 'GET' && req.method !== 'POST') {
          res.setHeader('Allow', 'GET, POST')
          sendJson(res, 405, { error: 'Method not allowed' })
          return
        }

        if (!apiKey) {
          sendJson(res, 500, {
            error: 'ABLY_API_KEY is not configured for local development',
          })
          return
        }

        const clientId = normalizeAblyClientId(
          requestUrl.searchParams.get('clientId'),
        )
        const roomCode = normalizeRoomCodeParam(
          requestUrl.searchParams.get('roomCode') ??
            requestUrl.searchParams.get('room'),
        )

        void issueAblyToken(apiKey, clientId, roomCode)
          .then((tokenDetails) => sendJson(res, 200, tokenDetails))
          .catch(() => sendJson(res, 502, { error: 'Unable to issue Ably token' }))
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Accept common local env names, but only read them on the dev server.
  const localAblyKey = (
    env.ABLY_API_KEY ||
    env.VITE_ABLY_API_KEY ||
    env.VITE_ABLY_ROOT_KEY ||
    env.VITE_ABLY_KEY ||
    ''
  ).trim()

  return {
    plugins: [react(), tailwindcss(), localAblyTokenPlugin(localAblyKey)],
  }
})
