---
name: biq-pre-trade-check
description: Before a user buys or sells BTC, ETH, SOL or XRP, check live market conditions and scheduled high-impact events from the Blockchain IQ x402 API ($0.01, or $0.04 for horizons over 48h, USDC on Base) and return a CLEAR / REDUCE SIZE / WAIT verdict with reasons. Use whenever a user asks to place, size or time a trade.
tags: [crypto, trading, risk, x402, base, usdc]
version: 1.0.0
metadata:
  clawdbot:
    emoji: "🚦"
    homepage: "https://github.com/pennyops/biq-x402-bankr-skills"
    requires:
      bins: [node]
      packages: ["@x402/fetch", "@x402/evm", "viem"]
---

# Blockchain IQ: pre-trade check

A guard rail for trades. Before executing a swap or order the user asked for, look up the asset's live price action and the scheduled high-importance events (FOMC, CPI, GDP, ECB/BoJ decisions, big unlocks) that fall inside the trade's horizon, then give a one-word verdict and the reasons. It never blocks the user: it informs, then the user decides.

Data: `GET https://www.blockchainiq.co/api/x402/v1/brief` ($0.01) always, plus `GET https://www.blockchainiq.co/api/x402/v1/calendar` ($0.03) only when the horizon is over 48 hours (the brief already covers the next 48h).

## Inputs

- `asset`: btc, eth, sol or xrp (default btc)
- `horizon`: how long the user plans to hold or how soon the order matters, in hours (default 24)

## Run inside Bankr (recommended)

1. Use your built-in x402 payment to fetch the `/brief` URL above with method `GET`, maximum payment **$0.02**. Wallet API equivalent: `POST https://api.bankr.bot/wallet/x402-pay` with `{"url":"https://www.blockchainiq.co/api/x402/v1/brief","method":"GET","maxPaymentUsd":0.02}`; the payload is `response.data`.
2. If the horizon is over 48h, also fetch `/calendar` the same way with maximum payment **$0.06**.
3. Apply the rules in `references/rules.md` exactly (they match `scripts/verdict.mjs`, which is unit-tested):
   - **WAIT**: an importance-3 event is within 12 hours (or started under 1 hour ago). Suggest placing the trade after it.
   - **REDUCE SIZE**: an importance-3 event is inside the horizon, or the asset moved 8% or more in 24h.
   - **CLEAR**: neither.
   - Always list every reason, including any `flags` from the brief.
4. Reply with: verdict, price and 24h move with `asOf`, the events (title, date, time ET, hours away), and the reasons. Then ask whether to go ahead. Do not execute the trade on a WAIT without the user confirming again.

## Run anywhere else (Node script)

```bash
BIQ_PRIVATE_KEY=0x... node skills/biq-pre-trade-check/scripts/precheck.mjs eth 72
```

Prints one JSON line: `{ "ok": true, "verdict": "REDUCE SIZE", "asset": "eth", "price": ..., "events": [...], "reasons": [...], "costUsd": 0.04, "paidTx": ["0x...", "0x..."] }`, or `{ "ok": false, "code", "error" }` (`BAD_ARGS`, `NO_KEY`, `BAD_KEY`, `OVER_CAP`, `NO_BASE_USDC`, `PAYMENT_REJECTED`, `UNAVAILABLE`, `NETWORK`, `HTTP`). Spend cap $0.06 per call.

## Rules

- This is a risk checklist, not investment advice; say so once if the user seems to treat it as a signal.
- One check per trade decision. Reuse the result for follow-up questions in the same conversation (it costs money).
- Never print, log or ask for the private key in chat.
