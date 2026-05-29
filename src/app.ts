import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { html } from 'hono/html'

interface UrlEntry {
  id: string
  url: string
  clicks: number
  createdAt: string
}

const urls = new Map<string, UrlEntry>()

function generateId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

const app = new Hono()

app.use('/api/*', cors())

// API: Create a short URL
app.post('/api/shorten', async (c) => {
  const body = await c.req.json<{ url: string }>()
  const { url } = body

  if (!url) {
    return c.json({ error: 'URL is required' }, 400)
  }

  try {
    new URL(url)
  } catch {
    return c.json({ error: 'Invalid URL format' }, 400)
  }

  const id = generateId()
  const entry: UrlEntry = {
    id,
    url,
    clicks: 0,
    createdAt: new Date().toISOString(),
  }
  urls.set(id, entry)

  return c.json({
    id,
    shortUrl: `${new URL(c.req.url).origin}/${id}`,
    originalUrl: url,
    clicks: 0,
  }, 201)
})

// API: Get stats for a short URL
app.get('/api/stats/:id', (c) => {
  const id = c.req.param('id')
  const entry = urls.get(id)

  if (!entry) {
    return c.json({ error: 'Short URL not found' }, 404)
  }

  return c.json({
    id: entry.id,
    originalUrl: entry.url,
    clicks: entry.clicks,
    createdAt: entry.createdAt,
  })
})

// API: List all URLs
app.get('/api/urls', (c) => {
  const allUrls = Array.from(urls.values()).map((entry) => ({
    id: entry.id,
    originalUrl: entry.url,
    clicks: entry.clicks,
    createdAt: entry.createdAt,
  }))
  return c.json(allUrls)
})

// Frontend
app.get('/', (c) => {
  return c.html(html`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>URL Shortener</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f5f5f5;
      color: #333;
      padding: 2rem;
    }
    .container { max-width: 700px; margin: 0 auto; }
    h1 { text-align: center; margin-bottom: 2rem; color: #ff6b35; }
    .form-section {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      margin-bottom: 2rem;
    }
    .input-group {
      display: flex;
      gap: 0.5rem;
    }
    input[type="url"] {
      flex: 1;
      padding: 0.75rem;
      border: 2px solid #ddd;
      border-radius: 6px;
      font-size: 1rem;
    }
    input[type="url"]:focus { outline: none; border-color: #ff6b35; }
    button {
      padding: 0.75rem 1.5rem;
      background: #ff6b35;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 1rem;
      cursor: pointer;
      font-weight: bold;
    }
    button:hover { background: #e55a2b; }
    .result {
      margin-top: 1rem;
      padding: 1rem;
      background: #e8f5e9;
      border-radius: 6px;
      display: none;
    }
    .result a { color: #2e7d32; font-weight: bold; }
    .urls-section {
      background: white;
      padding: 1.5rem;
      border-radius: 8px;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }
    h2 { margin-bottom: 1rem; color: #555; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 0.75rem; border-bottom: 1px solid #eee; }
    th { color: #888; font-size: 0.85rem; text-transform: uppercase; }
    td a { color: #1976d2; text-decoration: none; }
    td a:hover { text-decoration: underline; }
    .clicks { font-weight: bold; color: #ff6b35; }
    .empty { color: #999; text-align: center; padding: 2rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>URL Shortener</h1>
    <div class="form-section">
      <div class="input-group">
        <input type="url" id="urlInput" placeholder="https://example.com/very/long/url" />
        <button onclick="shortenUrl()">Shorten</button>
      </div>
      <div class="result" id="result">
        Short URL: <a id="shortLink" href="#" target="_blank"></a>
      </div>
    </div>
    <div class="urls-section">
      <h2>Shortened URLs</h2>
      <div id="urlList"></div>
    </div>
  </div>
  <script>
    async function shortenUrl() {
      const input = document.getElementById('urlInput');
      const url = input.value.trim();
      if (!url) return;

      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (res.ok) {
        const result = document.getElementById('result');
        const link = document.getElementById('shortLink');
        link.href = data.shortUrl;
        link.textContent = data.shortUrl;
        result.style.display = 'block';
        input.value = '';
        loadUrls();
      } else {
        alert(data.error || 'Failed to shorten URL');
      }
    }

    async function loadUrls() {
      const res = await fetch('/api/urls');
      const urls = await res.json();
      const container = document.getElementById('urlList');

      if (urls.length === 0) {
        container.innerHTML = '<p class="empty">No URLs shortened yet</p>';
        return;
      }

      container.innerHTML = '<table><thead><tr><th>Short ID</th><th>Original URL</th><th>Clicks</th></tr></thead><tbody>' +
        urls.map(u =>
          '<tr><td><a href="/' + u.id + '" target="_blank">' + u.id + '</a></td>' +
          '<td>' + u.originalUrl.substring(0, 40) + (u.originalUrl.length > 40 ? '...' : '') + '</td>' +
          '<td class="clicks">' + u.clicks + '</td></tr>'
        ).join('') + '</tbody></table>';
    }

    document.getElementById('urlInput').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') shortenUrl();
    });

    loadUrls();
  </script>
</body>
</html>`)
})

// Redirect: must be last to avoid catching other routes
app.get('/:id', (c) => {
  const id = c.req.param('id')
  const entry = urls.get(id)

  if (!entry) {
    return c.json({ error: 'Short URL not found' }, 404)
  }

  entry.clicks++
  return c.redirect(entry.url, 302)
})

export { app }
