import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseEnv } from 'node:util'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const serve = (load) => async (req, res) => {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const { POST } = await load()
  const request = new Request(`http://${req.headers.host}/api/ask`, {
    method: req.method,
    headers: Object.entries(req.headers).map(([key, value]) => [key, String(value)]),
    body: req.method === 'POST' ? Buffer.concat(chunks) : undefined
  })
  const response = req.method === 'POST' ? await POST(request) : new Response('', { status: 405 })
  res.writeHead(response.status, Object.fromEntries(response.headers))
  res.end(await response.text())
}

const api = {
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use('/api/ask', serve(() => server.ssrLoadModule('/api/ask.js')))
  },
  configurePreviewServer(server) {
    server.middlewares.use('/api/ask', serve(() => import(pathToFileURL(join(import.meta.dirname, 'api/ask.js')))))
  }
}

const keys = join(import.meta.dirname, '.env.local')
if (existsSync(keys)) Object.assign(process.env, parseEnv(readFileSync(keys, 'utf8')))

export default defineConfig({ plugins: [react(), api] })
