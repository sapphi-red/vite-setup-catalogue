import { test, expect } from '@playwright/test'
import { createHash, X509Certificate } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { spawn } from 'cross-spawn'
import {
  collectAndWaitUntilOutput,
  getWorkspaceFileURL,
  killProcess
} from '../utils/index.js'

test('serves the edited module over HTTP/3 after a same-port WSS update', async ({
  playwright
}) => {
  const cwd = getWorkspaceFileURL('example', 'http3')
  const source = new URL('web/message.js', cwd)
  const original = await readFile(source, 'utf8')
  const server = spawn(process.execPath, ['server.js'], { cwd })
  try {
    await collectAndWaitUntilOutput(
      server.stdout,
      server.stderr,
      'Listening on https://localhost:3020'
    )
    const cert = new X509Certificate(
      await readFile(new URL('.certs/cert.pem', cwd))
    )
    const pin = createHash('sha256')
      .update(cert.publicKey.export({ type: 'spki', format: 'der' }))
      .digest('base64')
    const browser = await playwright.chromium.launch({
      channel: 'chromium',
      args: [
        `--ignore-certificate-errors-spki-list=${pin}`,
        '--host-resolver-rules=MAP localhost 127.0.0.1',
        // Permit QUIC with the local certificate. Leave the application port to Alt-Svc discovery.
        '--origin-to-force-quic-on=localhost:1'
      ]
    })
    try {
      const page = await browser.newPage()
      const network = await page.context().newCDPSession(page)
      await network.send('Network.enable')
      await network.send('Network.setCacheDisabled', { cacheDisabled: true })
      const protocols = new Map<string, string>()
      network.on('Network.responseReceived', ({ response }) => {
        if (response.protocol) protocols.set(response.url, response.protocol)
      })
      const url = 'https://localhost:3020/'
      await expect
        .poll(async () => {
          const connected = page
            .waitForEvent(
              'websocket',
              socket => new URL(socket.url()).origin === 'wss://localhost:3020'
            )
            .then(socket =>
              socket.waitForEvent('framereceived', frame =>
                String(frame.payload).includes('"connected"')
              )
            )
          await Promise.all([page.goto(url), connected])
          return protocols.get(url)
        })
        .toBe('h3')
      await expect(page.locator('#message')).toHaveText('Hello from Vite')
      expect(protocols.get(url + 'message.js')).toBe('h3')
      await page.getByRole('textbox').fill('keep this text')
      const updated = page.waitForResponse(response =>
        response.url().startsWith(url + 'message.js?t=')
      )
      await writeFile(
        source,
        original.replace('Hello from Vite', 'Edited in Vite')
      )
      const module = await updated
      await expect(page.locator('#message')).toHaveText('Edited in Vite')
      expect(protocols.get(module.url())).toBe('h3')
      await expect(page.getByRole('textbox')).toHaveValue('keep this text')
    } finally {
      await browser.close()
    }
  } finally {
    await killProcess(server)
    await writeFile(source, original)
  }
})
