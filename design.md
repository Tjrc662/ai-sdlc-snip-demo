# Snip Design System

Visual language borrowed from lovable.dev — dark minimal with warm hero glow.
Look and feel only; no logos, names, or marketing copy.

---

## Color Tokens

| Token | Value | Usage |
|---|---|---|
| `--bg` | `#09090e` | Page background |
| `--surface` | `#111118` | Cards, pill-form backdrop |
| `--surface-alt` | `#16161e` | Table header rows, hover fills |
| `--border` | `rgba(255,255,255,0.08)` | Card / input borders |
| `--border-hi` | `rgba(255,255,255,0.18)` | Focused element border |
| `--text` | `#f2f2f7` | Primary text |
| `--muted` | `#88889a` | Secondary text, placeholders, labels |
| `--accent-a` | `#ff6b6b` | Gradient stop — coral |
| `--accent-b` | `#ff8e53` | Gradient stop — orange |
| `--accent-c` | `#ff6b8a` | Gradient stop — rose |
| `--accent` | `#ff7b59` | Solid accent fallback (links, tags) |
| `--success-bg` | `rgba(52,211,153,0.08)` | Success notice fill |
| `--success-br` | `rgba(52,211,153,0.22)` | Success notice border |
| `--error` | `#ff6b6b` | Inline error text |

---

## Gradients

```
--grad-accent: linear-gradient(135deg, #ff6b6b, #ff8e53, #ff6b8a)
```
Used on the CTA button and hero headline text-fill.

```
--grad-glow: radial-gradient(
  ellipse 80% 55% at 50% 0%,
  rgba(255,107,107,0.17) 0%,
  rgba(255,142,83,0.09) 45%,
  transparent 70%
)
```
Applied as `body::before` (fixed, pointer-events:none) so the warm glow sits
permanently behind the hero area regardless of scroll position.

---

## Typography

- **Font stack**: `'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif`
  — Inter loaded via Google Fonts `<link>` in index.html
- **Hero headline** (`h1`): `clamp(2rem, 5vw, 3rem)`, weight `700`,
  tracking `-0.03em`, gradient text-fill via `background-clip: text`
- **Subtitle** (`.subtitle`): `1.05rem`, `--muted`, weight `400`
- **Body**: `1rem`, `line-height 1.6`
- **Table / card labels**: `0.68–0.7rem`, `uppercase`, tracking `0.08–0.1em`

---

## Spacing

| Context | Value |
|---|---|
| Page padding | `4rem 1.5rem 7rem` |
| Hero → form gap | `2.5rem` |
| Form → card gap | `2rem` |
| Card internal padding | `0.9rem 1.4rem` |
| Input padding | `0.8rem 1.2rem` |
| Button padding | `0.65rem 1.35rem` |

---

## Border Radii

| Context | Value |
|---|---|
| URL form + CTA button | `9999px` (pill) |
| Cards, notices | `14px` |

---

## Elevation & Glow

| Surface | Style |
|---|---|
| Card (`links-section`) | `border: 1px solid var(--border)` + `box-shadow: 0 4px 32px rgba(0,0,0,0.55)` |
| Input focus ring | `box-shadow: 0 0 0 1px rgba(255,107,107,0.18), 0 0 30px rgba(255,107,107,0.12)` |
| CTA button hover | `box-shadow: 0 0 22px rgba(255,107,107,0.38)` |

---

## Element Mapping

| Snip element | Design role |
|---|---|
| `<h1>` inside `.hero` | Hero headline — centred, large, gradient text |
| `.subtitle` | Short muted subline beneath hero |
| `.shorten form` | Chat-style pill input — absolute centrepiece of the page |
| `button[type=submit]` | Pill CTA — gradient fill, coral hover glow |
| `.result` | Success card — green-tinted surface, border, rounded |
| `.error` | Inline coral text below the form |
| `.links-section` | Dark surface card — rounded, bordered, drop-shadowed |
| `.links-header > h2` | Card section label — tiny uppercase muted |
| `table thead` | Slightly elevated surface row inside the card |
