# /calendar response fields

`data` is an array of events (about 30 over the next 90 days), each:

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Stable id, e.g. `fred:53:2026-12-23` |
| `date` / `time` | string | Event date and time (`HH:MM` US Eastern; may be empty for all-day items) |
| `title` / `detail` | string | Name and one-line description |
| `category` | string | `Macro`, `Monetary`, `Crypto`, `Regulatory` |
| `region` | string | e.g. `US` |
| `importance` | int | 1-3 (3 = high impact) |
| `firm` | bool | `true` = officially scheduled date, `false` = estimated |
| `source` / `sourceUrl` | string | Where the date comes from (FRED, issuer site); cite it when asked |
| `updatedAt` | ISO time | Last time the entry changed |

Good default view: importance 3 events in the next 7 days, then everything else by date. Mark `firm: false` dates as estimates.
