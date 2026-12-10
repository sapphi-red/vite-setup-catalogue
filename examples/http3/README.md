# HTTP/3 in middleware mode

Run `pnpm --filter http3 dev` from the repository root with Node.js 24+, OpenSSL, and the workspace dependencies installed. The example uses a native transport on macOS or Linux (x64 or arm64).

Open <https://localhost:3020>, type something in the input, and edit the greeting in `web/message.js`. Vite sends the update notification over a secure HTTP/1.1 WebSocket on the same port. The browser fetches the changed module over HTTP/3 or HTTP/2 and keeps the input value.

The example creates a local development certificate in `.certs/`. Browsers can discover HTTP/3 through the server's `Alt-Svc` header after an initial HTTPS request. A browser that doesn't trust the certificate may keep using HTTP/2. From this directory, use an HTTP/3-enabled curl to check each protocol directly:

```sh
curl -4 --cacert .certs/ca.pem --http3-only -so /dev/null -w '%{http_version}\n' https://localhost:3020/
curl -4 --cacert .certs/ca.pem --http2 -so /dev/null -w '%{http_version}\n' https://localhost:3020/
```
