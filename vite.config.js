import { pathToFileURL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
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
    server.middlewares.use('/api/ask', serve(() => import(pathToFileURL('api/ask.js'))))
  }
}

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'OPENROUTER'))
  return { plugins: [react(), api] }
})
