import { get } from 'node:https'
import { lookup } from 'node:dns'
import { isIP } from 'node:net'
import { maxFile } from '../shared/model.ts'
import type { IncomingMessage } from 'node:http'

export function requireValue(value: unknown, message = 'Invalid request'): asserts value {
  if (!value) throw new RangeError(message)
}
export function link(value: string) {
  const u = URL.parse(value)
  requireValue(
    u && ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password,
    'Use an HTTP or HTTPS URL without credentials',
  )
  return u
}
export async function bytes(stream: IncomingMessage, limit: number) {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of stream) {
    size += chunk.length
    requireValue(size <= limit, 'File or request too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
export function publicAddress(ip: string) {
  const [a, b] = ip.split('.').map(Number)
  return (
    isIP(ip) === 4 &&
    ![0, 10, 127].includes(a) &&
    a < 224 &&
    !(a === 100 && b >= 64 && b <= 127) &&
    !(a === 169 && b === 254) &&
    !(a === 172 && b >= 16 && b <= 31) &&
    !(a === 192 && [0, 168].includes(b)) &&
    !(a === 198 && [18, 19].includes(b))
  )
}
export async function download(value: string): Promise<Buffer> {
  const url = link(value)
  requireValue(
    url.protocol === 'https:' && !url.port && !isIP(url.hostname) && !url.hostname.includes(':'),
    'Downloads require a public HTTPS hostname',
  )
  return new Promise((resolve, reject) => {
    get(
      url,
      {
        agent: false,
        family: 4,
        signal: AbortSignal.timeout(20000),
        lookup(host, _, callback) {
          lookup(host, 4, (err, ip) => {
            if (err || !publicAddress(ip))
              return callback(new RangeError('Public host required'), ' ', 4)
            callback(null, ip, 4)
          })
        },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.destroy()
          reject(new RangeError('Use a direct HTTPS file URL without redirects'))
        } else bytes(res, maxFile).then(resolve, reject)
      },
    ).on('error', reject)
  })
}
export function extension(data: Buffer) {
  requireValue(data.length <= maxFile, 'Maximum file size is 16 MiB')
  if (data.subarray(0, 5).toString() === '%PDF-') return 'pdf'
  if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png'
  if (data.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg'
  if (data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP')
    return 'webp'
  throw new RangeError('Choose a PDF, JPEG, PNG or WebP file')
}
