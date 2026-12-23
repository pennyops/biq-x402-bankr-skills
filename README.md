# biq-x402-bankr-skills

Three [Bankr](https://bankr.bot) skills that give an agent live market data from the [Blockchain IQ x402 API](https://www.blockchainiq.co/api/x402/v1), paid per call in USDC on Base. No API key or account: the agent's wallet pays when it uses the skill.

| Skill | Endpoint | Price | What the agent gets |
|---|---|---|---|
| [`biq-market-brief`](skills/biq-market-brief) | `/brief` | $0.01 | BTC, ETH, SOL, XRP prices, 24h/7d/30d moves, events in the next 48h, risk flags |
| [`biq-event-calendar`](skills/biq-event-calendar) | `/calendar` | $0.03 | About 30 market-moving events over 90 days: rate decisions, US data, unlocks, regulatory deadlines, upgrades |
| [`biq-macro`](skills/biq-macro) | `/macro` | $0.05 | US growth, inflation, labor, rates, plus oil, gold, silver, each with prior reading |

## Install in Bankr

Tell your Bankr agent:

```text
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-market-brief
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-event-calendar
install the skill at https://github.com/pennyops/biq-x402-bankr-skills/tree/main/skills/biq-macro
```

Then ask things like "what's the market doing?", "anything big on the calendar this week?" or "how's US inflation trending?". Inside Bankr the skill tells the agent to use its built-in x402 payment with a hard maximum of twice the list price, so a changed quote is refused rather than paid. Each skill's `references/fields.md` explains every response field so the agent reports figures with their timestamps and periods.

## Use outside Bankr (any agent with Node)

Each skill folder also has a standalone script that pays with its own wallet:

```bash
git clone https://github.com/pennyops/biq-x402-bankr-skills
cd biq-x402-bankr-skills
npm install
npm test                                             # offline, no wallet, no payment
BIQ_PRIVATE_KEY=0x... node skills/biq-market-brief/scripts/brief.mjs
BIQ_PRIVATE_KEY=0x... node skills/biq-event-calendar/scripts/calendar.mjs
BIQ_PRIVATE_KEY=0x... node skills/biq-macro/scripts/macro.mjs
```

Output is one line of JSON: `{ "ok": true, "data": ..., "paidTx": "0x..." }` on success, or `{ "ok": false, "code": "...", "error": "..." }` and exit code 1.

What the script does about money:

- **Spend cap.** Each script refuses to sign if the server quotes more than 2x the list price (`OVER_CAP`).
- **Base USDC only.** The payment selector accepts only USDC (`0x8335...2913`) on Base (`eip155:8453`).
- **Receipts.** Every paid result includes the Base settlement tx hash (`paidTx`).
- **Typed failures.** `NO_KEY`, `BAD_KEY`, `OVER_CAP`, `NO_BASE_USDC`, `PAYMENT_REJECTED`, `UNAVAILABLE` (503, not charged), `NETWORK`, `HTTP`.
- **No secrets in the repo.** The key comes only from `BIQ_PRIVATE_KEY`. Use a dedicated hot wallet holding a little USDC; no ETH is needed because payments are EIP-3009 authorizations settled by the facilitator.

Payments use the official x402 client packages (`@x402/fetch`, `@x402/evm`). Each skill folder is self-contained (its own copy of `biq-client.mjs`), so a single folder can be copied on its own; a test checks the copies stay identical.

## Verified live

Paid calls made with these scripts on 2026-12-23 (Base mainnet):

| Skill | Tx |
|---|---|
| biq-market-brief ($0.01) | [0x6970b619...1529](https://basescan.org/tx/0x6970b61907cbff1a47a43c0874544204afb9927707b2123547b60df797c91529) |
| biq-event-calendar ($0.03) | [0xacae9511...f5d0](https://basescan.org/tx/0xacae9511ad5570b560aaddfb65d8e3ef60aa5269bfab6bb6c86cca689348f5d0) |
| biq-macro ($0.05) | [0x65a05373...b5b4](https://basescan.org/tx/0x65a05373f21097090d3ac805243f23efa1002af4c4992659713d79e8b22eb5b4) |

## Tests

`npm test` runs 24 offline tests (Node's built-in runner, mocked fetch): the payment selector and its cap, key validation, error mapping, SKILL.md frontmatter, that each script reports `NO_KEY` before any network call, the free `--sample` path, and the over-cap refusal.

Market data and analysis from Blockchain IQ, not investment advice. MIT license.
