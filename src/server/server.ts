import { createServer, type RequestListener } from 'node:http'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { bytes, requireValue as check } from './files.ts'
import { warehouse } from './store.ts'
import { appPath } from '../shared/routes.ts'

const mime: Record<string, string> = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
}
export function app(
  root: string,
  openFile = async (path: string) => {
    await promisify(execFile)('/usr/bin/open', [path])
  },
  frontend?: RequestListener,
) {
  const store = warehouse(root)
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
    )
    function json(value: unknown) {
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(value))
    }
    try {
      const host = '127.0.0.1:' + req.socket.localPort
      check(
        req.headers.host === host &&
          (!req.headers.origin || req.headers.origin === 'http://' + host),
        'Use the local app address',
      )
      const url = req.url!
      if (req.method === 'GET') {
        if (url === '/api')
          return json({ ...store.catalog(), builds: store.builds(), assemblies: store.assemblies() })
        if (frontend && !url.startsWith('/image/')) return frontend(req, res)
        let file: string, ext: string
        if (url === '/warehouse.svg' || url === '/favicon.svg') {
          file = 'dist' + url
          ext = 'svg'
        } else if (url.startsWith('/image/')) {
          const image = store.file(url.slice(7))
          check(image.ext !== 'pdf')
          file = image.path
          ext = image.ext
        } else {
          const page = appPath.test(url.split('?')[0])
          check(page || /^\/assets\/[\w.-]+\.(js|css)$/.test(url))
          file = page ? 'dist/index.html' : 'dist' + url
          ext = file.split('.').pop()!
        }
        res.setHeader('Content-Type', mime[ext])
        res.end(readFileSync(file))
        return
      }
      check(
        req.method === 'POST' &&
          req.headers['content-type'] === 'application/json' &&
          req.headers['x-warehouse'] === '1',
      )
      const body = JSON.parse((await bytes(req, 48 * 1024 * 1024)).toString())
      if (url === '/save') return json(await store.save(body))
      if (url === '/assembly') return json(store.saveAssembly(body, body.fork === true))
      else if (url === '/create-build') return json(store.createBuild(body.template))
      else if (url === '/build') return json(store.saveBuild(body))
      else if (url === '/delete-build') store.deleteBuild(body.id, body.stamp)
      else if (url === '/open') await openFile(store.file(body.hash).path)
      else if (url === '/status') store.remove(body.id, body.stamp, body.action)
      else throw new RangeError('Unknown request')
      json({})
    } catch (e) {
      res.statusCode = 400
      json({
        error:
          e instanceof RangeError
            ? e.message
            : 'Could not complete the request. Check the file, URL or workspace.',
      })
    }
  })
  server.on('close', store.close)
  return server
}
if (import.meta.main) {
  const root = process.env.WAREHOUSE_HOME || join(homedir(), 'Documents', 'IOT Warehouse')
  const port = Number(process.env.PORT || 4317)
  app(root).listen(port, '127.0.0.1', () => console.log('IOT Warehouse  http://127.0.0.1:' + port))
}
