# URL Shortener

A simple URL shortener API built with [Hono](https://hono.dev).

## Features

- **Create short URLs** — `POST /api/shorten`
- **Redirect** — `GET /:id` (redirects to original URL)
- **Click tracking** — `GET /api/stats/:id`
- **List all URLs** — `GET /api/urls`
- **Frontend UI** — `GET /`

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## API Usage

### Shorten a URL

```bash
curl -X POST http://localhost:3000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"url": "https://github.com/honojs/hono"}'
```

### Get click stats

```bash
curl http://localhost:3000/api/stats/<id>
```

### List all shortened URLs

```bash
curl http://localhost:3000/api/urls
```
