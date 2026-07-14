import { createServer } from 'http'
import { Server } from 'socket.io'

const PORT = 3003

const httpServer = createServer((req, res) => {
  // CORS headers for the emit endpoint (called by Next.js API)
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  if (req.method === 'POST' && req.url === '/emit') {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      try {
        const event = JSON.parse(body)
        // Broadcast to the recipient's room (joined by recipientId)
        io.to(`user:${event.recipientId}`).emit('notification', event)
        // Also emit a global tick for dashboards
        io.emit('booking_update', { type: event.type, payload: event.payload })
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ ok: true }))
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ error: 'invalid json' }))
      }
    })
    return
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'ok', clients: io.engine.clientsCount }))
    return
  }

  res.writeHead(404)
  res.end('Not Found')
})

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  path: '/',
})

io.on('connection', (socket) => {
  console.log(`[realtime] client connected: ${socket.id}`)

  // Client authenticates by sending their user id
  socket.on('authenticate', (userId: string) => {
    if (userId && typeof userId === 'string') {
      socket.join(`user:${userId}`)
      console.log(`[realtime] ${socket.id} joined user:${userId}`)
    }
  })

  socket.on('disconnect', () => {
    console.log(`[realtime] client disconnected: ${socket.id}`)
  })
})

httpServer.listen(PORT, () => {
  console.log(`[realtime] e-Tempahan PS-JTM realtime service running on port ${PORT}`)
})
