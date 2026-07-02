# snip-backend

Tiny URL shortener — single-file [Bun](https://bun.sh) server, zero dependencies.

## Run

```sh
bun start
# or
bun run server.js
```

## Environment variables

| Variable                | Default                          | Notes                                               |
|-------------------------|----------------------------------|-----------------------------------------------------|
| `PORT`                  | `3000`                           | Port to listen on                                   |
| `BASE_URL`              | `http://localhost:{PORT}`        | Origin used in `shortUrl` values                    |
| `RAILWAY_PUBLIC_DOMAIN` | —                                | Fallback: `https://$RAILWAY_PUBLIC_DOMAIN`          |
| `PUBLIC_DIR`            | —                                | Serve static files from this folder; `/` → `index.html`; a matching file takes priority over a short code |

## API

### `POST /api/links`

Create a shortened link.

**Request body:**
```json
{ "url": "https://example.com/some/long/path" }
```

**Response `201`:**
```json
{
  "code": "aB3xYz",
  "url": "https://example.com/some/long/path",
  "shortUrl": "http://localhost:3000/aB3xYz",
  "hits": 0,
  "createdAt": "2024-01-01T12:00:00.000Z"
}
```

Returns `400` on invalid JSON or a non-http(s) URL.

### `GET /api/links`

Returns an array of all links (same shape as above).

### `GET /:code`

Redirects (`302`) to the original URL and increments `hits`. Returns `404` if the code is unknown.
