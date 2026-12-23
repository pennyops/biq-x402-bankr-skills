# /brief response fields

`data` (after unwrapping the outer `{ data }` envelope):

| Field | Type | Meaning |
|---|---|---|
| `asOf` | ISO time | When the snapshot was taken. Always quote it with prices. |
| `coins[]` | array | One entry each for BTC, ETH, SOL, XRP |
| `coins[].symbol` | string | `btc`, `eth`, `sol`, `xrp` |
| `coins[].price` | number | USD price |
| `coins[].change24h` / `change7d` / `change30d` | number | % change over the window |
| `coins[].marketCapRank` | int | CoinGecko-style rank |
| `events[]` | array | Market-moving events in the next 48 hours: `date`, `time` (US Eastern), `title`, `category`, `importance` (1-3, 3 = high) |
| `flags[]` | array | Risk flags (may be empty). Mention any flag to the user. |

Example summary: "BTC $46,884 (+3.9% 24h, -23.4% 30d) as of 14:02 UTC. High-importance event today: US GDP 08:30 ET."
