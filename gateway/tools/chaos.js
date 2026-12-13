
import http from 'node:http'

const target = process.env.TARGET || 'http://product-service:3000'
const port = Number(process.env.PORT || 3100)

const defaults = {
  mode: 'ok',
  count: 1,
  status: 503
}

let state = { ...defaults }
let hits = 0
let failed = 0

const server = http.createServer(async (req, res) => {
  if (req.url.startsWith('/__chaos')) {
    if (req.method === 'POST') {
      let body = ''
      for await (const chunk of req) body += chunk
      state = { ...defaults, ...JSON.parse(body || '{}') }
      hits = 0
      failed = 0
    }

    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify({ ...state, hits }))
  }

  hits++

  if (state.mode === 'failFirst' && failed < state.count) {
    failed++
    res.writeHead(state.status, {
      'Content-Type': 'application/json'
    })
    return res.end(JSON.stringify({
      message: 'Kegagalan sementara dari Chaos'
    }))
  }

  try {
    const response = await fetch(target + req.url, {
      method: req.method,
      headers: {
        'Accept': req.headers.accept || 'application/json'
      }
    })

    const data = await response.arrayBuffer()
    res.writeHead(response.status, {
      'Content-Type': response.headers.get('content-type') || 'application/json'
    })
    res.end(Buffer.from(data))
  } catch (error) {
    res.writeHead(502, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ message: 'Product Service tidak dapat dihubungi' }))
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Chaos berjalan pada port ${port}, target ${target}`)
})
