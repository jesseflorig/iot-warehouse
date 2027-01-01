import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { app } from './server.ts'

export async function devServer(root: string, openFile?: (path: string) => Promise<void>) {
  const nonce = randomUUID()
  const server = app(root, openFile, (req, res) => {
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; connect-src 'self' ws://127.0.0.1:${req.socket.localPort}; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'`,
    )
    vite.middlewares(req, res)
  })
  const vite = await createServer({
    plugins: [react()],
    html: { cspNonce: nonce },
    server: {
      middlewareMode: true,
      hmr: { server },
      // Native file events can be unavailable in sandboxed macOS sessions.
      watch: { usePolling: process.platform === 'darwin', interval: 250 },
      cors: false,
    },
  })
  server.on('close', () => void vite.close())
  return server
}

if (import.meta.main) {
  const root = process.env.WAREHOUSE_HOME || mkdtempSync(join(tmpdir(), 'iot-preview-'))
  const port = Number(process.env.PORT || 4318)
  const server = await devServer(root)
  server.listen(port, '127.0.0.1', () => console.log('IOT Warehouse dev  http://127.0.0.1:' + port))
}
