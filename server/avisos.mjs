import { createHash, timingSafeEqual } from 'node:crypto'
import { createServer } from 'node:http'

const { TOKEN, PORT = '8090' } = process.env
if (!TOKEN || TOKEN.length < 32) throw new Error('Defina TOKEN com pelo menos 32 caracteres')

const MAX_TOTAL = 1000
const MAX_PER_IP = 20
const clients = new Map()
const hash = s => createHash('sha256').update(s).digest()
const expected = hash(`Bearer ${TOKEN}`)

function listen(req, res) {
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress)
  const same = [...clients.values()].filter(v => v === ip).length
  if (clients.size >= MAX_TOTAL || same >= MAX_PER_IP) return res.writeHead(503).end()
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
  })
  res.write('retry: 30000\n\n')
  clients.set(res, ip)
  res.on('close', () => clients.delete(res))
  res.on('error', () => clients.delete(res))
}

function announce(req, res) {
  req.resume()
  if (!timingSafeEqual(hash(req.headers.authorization ?? ''), expected)) return res.writeHead(401).end()
  for (const c of clients.keys()) c.write('event: release\ndata: {}\n\n')
  console.log(`release anunciada para ${clients.size} app(s)`)
  res.writeHead(200).end(`${clients.size}\n`)
}

const routes = { 'GET /everyboard/avisos': listen, 'POST /everyboard/release': announce }

createServer((req, res) => {
  const route = routes[`${req.method} ${req.url}`]
  if (route) route(req, res)
  else res.writeHead(404).end()
}).listen(Number(PORT), '127.0.0.1', () => console.log(`avisos na porta ${PORT}`))

setInterval(() => {
  for (const c of clients.keys()) c.write(': ping\n\n')
}, 30_000)
