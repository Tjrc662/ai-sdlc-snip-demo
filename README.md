# snip-cli

Zero-dependency Node.js CLI for the [Snip](https://github.com/snip-demo) URL shortener.  
Requires Node.js 18+ (uses global `fetch` and built-in `http`/`https`).

## Usage

```sh
snip add <url>    # shorten a URL; prints the short link
snip ls           # list all links: code, hits, original URL
snip open <code>  # open the target URL in your OS browser
snip help         # show usage
```

## Install

```sh
# link into PATH from the repo
npm link

# or run directly
node cli.js add https://example.com
```

Wrapper scripts are included for all platforms:

| File | Platform |
|------|----------|
| `snip` | Unix / macOS (sh) |
| `snip.cmd` | Windows CMD |
| `snip.ps1` | Windows PowerShell |

On Unix, make the wrapper executable once: `chmod +x snip cli.js`

## Configuration

| Variable | Default | Description |
|----------|---------|-------------|
| `SNIP_API` | `http://localhost:3000` | Backend base URL |

## Examples

```sh
$ snip add https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
http://localhost:3000/aB3xYz

$ snip ls
CODE    HITS  URL
------  ----  --------------------------------------------------
aB3xYz     3  https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API

$ snip open aB3xYz
Opening https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
```
