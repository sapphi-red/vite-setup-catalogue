import { createDevTls } from '@currentspace/http3'
import { createNodeServerFactory } from '@currentspace/http3/node'
import { createServer as createViteServer } from 'vite'

const { key, cert } = createDevTls({ directory: '.certs' })
const server = createNodeServerFactory({
  key,
  cert,
  runtimeMode: 'portable',
  allowHTTP1: true
})((req, res) => vite.middlewares(req, res))
const vite = await createViteServer({
  server: { middlewareMode: true, ws: { server, protocol: 'wss' } }
})

server.listen(3020, '127.0.0.1', () => {
  console.log('Listening on https://localhost:3020')
})
