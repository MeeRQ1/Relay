# Relay

## [Launch Relay on ChatGPT Sites ↗](https://relay-search-mq1.awareaspen13.chatgpt.site/)

No installation required. Choose **Open Google** to go directly to [Google.com](https://www.google.com/) in your browser. This button requires direct access to Google. The hosted search form tries Google News when regular web results are unavailable.

## Local version

Personal, read-only Google Search proxy. **View Google** fetches a fresh homepage preview. The search form asks a temporary server-side Chromium session for result links. When no links can be extracted, the site tries to show a read-only preview. Google may block automation, show consent or require verification. External links and the direct search fallback open outside the proxy.

## Run locally with Node 24

```sh
npm ci
npx playwright-core install --with-deps chromium --only-shell
npm test
npm start
```

Open http://127.0.0.1:3000. The server handles one Chromium request at a time. Set CHROME_PATH for an existing Chromium binary. For private hosting use a Node server with browser dependencies, HTTPS and authentication in front of the app. GitHub Pages cannot run this backend. Keep the server private. Queries are visible to Google and may appear in hosting access logs. No sign-in, CAPTCHA solving or arbitrary URL forwarding is supported.
