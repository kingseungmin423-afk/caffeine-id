import http from 'node:http'; import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'; import { resolve, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'
const here = dirname(fileURLToPath(import.meta.url)); const out = process.argv[2]; mkdirSync(out, { recursive: true })
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x')
  if (req.method === 'POST' && u.pathname === '/save') {
    const name = u.searchParams.get('name').replace(/[\/]/g, ''); const chunks = []
    req.on('data', (c) => chunks.push(c)); req.on('end', () => { writeFileSync(resolve(out, name), Buffer.concat(chunks)); console.log('saved', name); res.end('ok') }); return
  }
  try { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(readFileSync(resolve(here, 'index.html'))) } catch { res.statusCode = 404; res.end() }
}).listen(4190, () => console.log('listening 4190'))
