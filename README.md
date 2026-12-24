# biq-x402-bankr-skills

[![test](https://github.com/pennyops/biq-x402-bankr-skills/actions/workflows/test.yml/badge.svg)](https://github.com/pennyops/biq-x402-bankr-skills/actions/workflows/test.yml)

Four [Bankr](https://bankr.bot) skills that give an agent live market data from the [Blockchain IQ x402 API](https://www.blockchainiq.co/api/x402/v1), paid per call in USDC on Base. No API key or account: the agent's wallet pays when it uses the skill.

| Skill | Endpoint | Price | What the agent gets |
|---|---|---|---|
| [`biq-market-brief`](skills/biq-market-brief) | `/brief` | $0.01 | BTC, ETH, SOL, XRP prices, 24h/7d/30d moves, events in the next 48h, risk flags |
| [`biq-event-calendar`](skills/biq-event-calendar) | `/calendar` | $0.03 | About 30 market-moving events over 90 days: rate decisions, US data, unlocks, regulatory deadlines, upgrades |
| [`biq-macro`](skills/biq-macro) | `/macro` | $0.05 | US growth, inflation, labor, rates, plus oil, gold, silver, each with prior reading |
| [`biq-pre-trade-check`](skills/biq-pre-trade-check) | `/brief` (+ `/calendar` for horizons > 48h) | $0.01 / $0.04 | A **CLEAR / REDUCE SIZE / WAIT** verdict before a trade, with reasons |

## The idea: a guard rail in front of the trade button

Bankr agents execute swaps on request. `biq-pre-trade-check` makes the agent look before it leaps: when a user asks to buy or sell BTC, ETH, SOL or XRP, it pays a cent for the live brief (and three more cents for the 90-day calendar if the user is holding longer than two days), then answers with a verdict:

- **WAIT**: a high-importance event (FOMC, CPI, GDP, ECB/BoJ, large unlock) is within 12 hours or was released in the last hour. Suggest trading after it.
- **REDUCE SIZE**: a high-importance event falls inside the holding horizon, or the asset already moved 8%+ in 24h.
- **CLEAR**: neither.

Every reason is listed (event, ET time, hours away, risk flags from the brief), and on WAIT the agent asks again before executing. The rules are deterministic (`references/rules.md`), implemented in a pure function (`scripts/verdict.mjs`) and unit-tested, including EST/EDT conversion of event times. Real output from a live check (ETH, 72h horizon, 2026-12-23 14:09 UTC):

```json
{ "ok": true, "verdict": "WAIT", "asset": "eth", "price": 1509.54, "change24h": 3.02, "horizonHours": 72,
  "events": [ { "date": "2026-12-23", "time": "08:30", "title": "US GDP", "importance": 3, "hoursAway": -0.7 },
              { "date": "2026-12-23", "time": "08:30", "title": "US PCE inflation and spending", "importance": 3, "hoursAway": -0.7 } ],
  "reasons": [ "high-importance event within 12h or just released: US GDP (...); US PCE inflation and spending (...)",
               "risk flag: 2 high-importance events in the next 48h: ..." ],
  "costUsd": 0.04, "paidTx": ["0xd424fc99...83ab", "0x2bd2d66f...d224"] }
```

The three data skills stay useful on their own (a market brief, an event calendar, a macro snapshot), and each ships a `references/fields.md` so the agent reports figures with their timestamps and periods instead of guessing.

## Install in Bankr

Tell your Bankr agent:

```text
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-market-brief
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-event-calendar
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-macro
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-pre-trade-check
```

Then ask things like "buy $200 of ETH, I'll hold for a week" (the pre-trade check runs first), "what's the market doing?", "anything big on the calendar this week?" or "how's US inflation trending?". Inside Bankr the skill tells the agent to use its built-in x402 payment with a hard maximum of twice the list price, so a changed quote is refused rather than paid. Each skill's `references/fields.md` explains every response field so the agent reports figures with their timestamps and periods.

## Use outside Bankr (any agent with Node)

Each skill folder also has a standalone script that pays with its own wallet:

```bash
git clone https://github.com/pennyops/biq-x402-bankr-skills
cd biq-x402-bankr-skills
npm install
npm test                                             # offline, no wallet, no payment
npm run demo                                         # free: live 402 quotes checked against each cap + example verdict
BIQ_PRIVATE_KEY=0x... node skills/biq-market-brief/scripts/brief.mjs
BIQ_PRIVATE_KEY=0x... node skills/biq-event-calendar/scripts/calendar.mjs
BIQ_PRIVATE_KEY=0x... node skills/biq-macro/scripts/macro.mjs
BIQ_PRIVATE_KEY=0x... node skills/biq-pre-trade-check/scripts/precheck.mjs eth 72   # asset, horizon hours
```

Output is one line of JSON: `{ "ok": true, "data": ..., "paidTx": "0x..." }` on success, or `{ "ok": false, "code": "...", "error": "..." }` and exit code 1.

What the script does about money:

- **Spend cap.** Each script refuses to sign if the server quotes more than 2x the list price (`OVER_CAP`).
- **Seller allowlist (opt-in).** Set `BIQ_ALLOW_PAY_TO` (comma list of seller payout wallets; Blockchain IQ's is `0x617dA9383fbA67e86137BC4924b8b7E400fB7C9e`) and every script refuses a quote whose `payTo` is not listed, before signing (`PAYTO_NOT_ALLOWED`). Checked live 2026-12-23 with a non-matching list: refused, nothing paid.
- **Base USDC only.** The payment selector accepts only USDC (`0x8335...2913`) on Base (`eip155:8453`).
- **Receipts.** Every paid result includes the Base settlement tx hash (`paidTx`).
- **Typed failures.** `NO_KEY`, `BAD_KEY`, `OVER_CAP`, `PAYTO_NOT_ALLOWED`, `NO_BASE_USDC`, `PAYMENT_REJECTED`, `UNAVAILABLE` (503, not charged), `NETWORK`, `HTTP`.
- **No secrets in the repo.** The key comes only from `BIQ_PRIVATE_KEY`. Use a dedicated hot wallet holding a little USDC; no ETH is needed because payments are EIP-3009 authorizations settled by the facilitator.

Payments use the official x402 client packages (`@x402/fetch`, `@x402/evm`). Each skill folder is self-contained (its own copy of `biq-client.mjs`), so a single folder can be copied on its own; a test checks the copies stay identical.

## Verified live

Paid calls made with these scripts on 2026-12-23 (Base mainnet):

| Skill | Tx |
|---|---|
| biq-market-brief ($0.01) | [0x6970b619...1529](https://basescan.org/tx/0x6970b61907cbff1a47a43c0874544204afb9927707b2123547b60df797c91529) |
| biq-event-calendar ($0.03) | [0xacae9511...f5d0](https://basescan.org/tx/0xacae9511ad5570b560aaddfb65d8e3ef60aa5269bfab6bb6c86cca689348f5d0) |
| biq-macro ($0.05) | [0x65a05373...b5b4](https://basescan.org/tx/0x65a05373f21097090d3ac805243f23efa1002af4c4992659713d79e8b22eb5b4) |
| biq-pre-trade-check, /brief ($0.01) | [0xd424fc99...83ab](https://basescan.org/tx/0xd424fc9934ff59731a2fe7863d1602f41284340cedee698af2d988edd2de83ab) |
| biq-pre-trade-check, /calendar ($0.03) | [0x2bd2d66f...d224](https://basescan.org/tx/0x2bd2d66f4d99ee183dee389d547e931540ac8555ecb4f3b4b065610a0fb3d224) |

## Tests

`npm test` runs 33 offline tests (Node's built-in runner, mocked fetch): the payment selector and its cap, key validation, error mapping, SKILL.md frontmatter, that each script reports `NO_KEY` or `BAD_ARGS` before any network call, the free `--sample` path, the over-cap refusal end to end, and the pre-trade verdict rules (WAIT / REDUCE SIZE / CLEAR, horizon filtering, calendar vs brief source, EST/EDT).

Market data and analysis from Blockchain IQ, not investment advice. MIT license.
