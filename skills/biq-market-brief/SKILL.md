---
name: biq-market-brief
description: Get a live crypto market brief (BTC, ETH, SOL, XRP prices, 24h/7d/30d moves, events in the next 48h, risk flags) from the Blockchain IQ x402 API, paying $0.01 USDC on Base per call. Use at the start of any trading, portfolio or market-research task.
tags: [crypto, market-data, x402, base, usdc]
version: 1.0.0
metadata:
  clawdbot:
    emoji: "📈"
    homepage: "https://github.com/pennyops/biq-x402-bankr-skills"
    requires:
      bins: [node]
      packages: ["@x402/fetch", "@x402/evm", "viem"]
---

# Blockchain IQ: market brief

BTC, ETH, SOL and XRP prices with 24h/7d/30d moves, market-moving events in the next 48 hours, and risk flags. Source: `GET https://www.blockchainiq.co/api/x402/v1/brief`, paid per call with x402 ($0.01 USDC on Base). No API key or account.

## Run inside Bankr (recommended)

Use your built-in x402 payment to fetch `https://www.blockchainiq.co/api/x402/v1/brief` with method `GET` and a maximum payment of **$0.02** (the price is $0.01; refuse anything higher). Your Bankr wallet pays in USDC on Base, so no key or setup is needed.

Over the Wallet API the same call is:

```bash
curl -s -X POST https://api.bankr.bot/wallet/x402-pay \
  -H "X-API-Key: $BANKR_API_KEY" -H "content-type: application/json" \
  -d '{"url":"https://www.blockchainiq.co/api/x402/v1/brief","method":"GET","maxPaymentUsd":0.02}'
```

The upstream JSON comes back in `response`; the useful payload is `response.data`. Field meanings are in `references/fields.md`. A `400` with `success: false` means nothing was paid (price above the cap, spend limit, or paused wallet): report the `error`/`reason`.

## Run anywhere else (Node script)

For agents outside Bankr, the GitHub repo ships a standalone script with its own spend cap: clone https://github.com/pennyops/biq-x402-bankr-skills, `npm install`, then:

```bash
BIQ_PRIVATE_KEY=0x... node skills/biq-market-brief/scripts/brief.mjs
```

It prints one JSON line: `{ "ok": true, "data": {...}, "paidTx": "0x..." }` or `{ "ok": false, "code", "error" }` with codes `NO_KEY`, `BAD_KEY`, `OVER_CAP` (quoted above $0.02, nothing signed), `NO_BASE_USDC`, `PAYMENT_REJECTED`, `UNAVAILABLE` (503, not charged), `NETWORK`, `HTTP`. Use a dedicated hot wallet with a little USDC on Base (no ETH needed).

## Rules

- Report prices with their `asOf` timestamp.
- If the brief lists an event in the next 48h, mention it before suggesting any trade.
- The data refreshes about once a minute: call once per task and reuse the result.
- Each call costs $0.01. Tell the user before making repeated calls.
- Never print, log or ask for the private key in chat.
- On `UNAVAILABLE`, wait and retry once; on any other error, report the code to the user.
