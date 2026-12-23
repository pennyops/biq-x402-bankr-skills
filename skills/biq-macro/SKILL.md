---
name: biq-macro
description: Fetch current US macro indicators (growth, inflation, employment, interest rates) plus oil, gold and silver from the Blockchain IQ x402 API, paying $0.05 USDC on Base per call. Use when a question depends on the macro backdrop or rates.
tags: [crypto, market-data, x402, base, usdc]
version: 1.0.0
metadata:
  clawdbot:
    emoji: "🏦"
    homepage: "https://github.com/pennyops/biq-x402-bankr-skills"
    requires:
      bins: [node]
      packages: ["@x402/fetch", "@x402/evm", "viem"]
---

# Blockchain IQ: macro

US growth, inflation, employment and interest-rate indicators plus oil, gold and silver. Source: `GET https://www.blockchainiq.co/api/x402/v1/macro`, paid per call with x402 ($0.05 USDC on Base). No API key or account.

## Run inside Bankr (recommended)

Use your built-in x402 payment to fetch `https://www.blockchainiq.co/api/x402/v1/macro` with method `GET` and a maximum payment of **$0.10** (the price is $0.05; refuse anything higher). Your Bankr wallet pays in USDC on Base, so no key or setup is needed.

Over the Wallet API the same call is:

```bash
curl -s -X POST https://api.bankr.bot/wallet/x402-pay \
  -H "X-API-Key: $BANKR_API_KEY" -H "content-type: application/json" \
  -d '{"url":"https://www.blockchainiq.co/api/x402/v1/macro","method":"GET","maxPaymentUsd":0.10}'
```

The upstream JSON comes back in `response`; the useful payload is `response.data`. Field meanings are in `references/fields.md`. A `400` with `success: false` means nothing was paid (price above the cap, spend limit, or paused wallet): report the `error`/`reason`.

## Run anywhere else (Node script)

For agents outside Bankr, the GitHub repo ships a standalone script with its own spend cap: clone https://github.com/pennyops/biq-x402-bankr-skills, `npm install`, then:

```bash
BIQ_PRIVATE_KEY=0x... node skills/biq-macro/scripts/macro.mjs
```

It prints one JSON line: `{ "ok": true, "data": {...}, "paidTx": "0x..." }` or `{ "ok": false, "code", "error" }` with codes `NO_KEY`, `BAD_KEY`, `OVER_CAP` (quoted above $0.10, nothing signed), `NO_BASE_USDC`, `PAYMENT_REJECTED`, `UNAVAILABLE` (503, not charged), `NETWORK`, `HTTP`. Use a dedicated hot wallet with a little USDC on Base (no ETH needed).

## Rules

- Give each figure with its reference period or date from the response.
- Do not extrapolate forecasts the data does not contain.
- Call at most once per conversation; these series update daily or slower.
- Each call costs $0.05. Tell the user before making repeated calls.
- Never print, log or ask for the private key in chat.
- On `UNAVAILABLE`, wait and retry once; on any other error, report the code to the user.
