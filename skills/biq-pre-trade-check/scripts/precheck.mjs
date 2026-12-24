// biq-pre-trade-check: /brief ($0.01) and, for horizons over 48h, /calendar ($0.03) -> CLEAR / REDUCE SIZE / WAIT.
// Usage: BIQ_PRIVATE_KEY=0x... node precheck.mjs <btc|eth|sol|xrp> [horizonHours=24]
import { createBiqClient, loadPrivateKey, BiqError } from "./biq-client.mjs";
import { verdict } from "./verdict.mjs";

export async function run(argv = process.argv.slice(2), env = process.env, fetchImpl = globalThis.fetch) {
  const asset = (argv[0] || "btc").toLowerCase();
  const horizonHours = Number(argv[1] || 24);
  try {
    if (!["btc", "eth", "sol", "xrp"].includes(asset)) return { ok: false, code: "BAD_ARGS", error: "asset must be btc, eth, sol or xrp" };
    if (!(horizonHours > 0 && horizonHours <= 24 * 90)) return { ok: false, code: "BAD_ARGS", error: "horizonHours must be 1..2160" };
    const c = createBiqClient({ privateKey: loadPrivateKey(env), maxUsdcPerCall: 0.06, allowPayTo: String(env.BIQ_ALLOW_PAY_TO ?? "").split(",").map((a) => a.trim()).filter(Boolean), fetchImpl });
    const paidTx = [];
    const b = await c.brief();
    paidTx.push(b.payment?.transaction ?? null);
    let calendar = null;
    if (horizonHours > 48) {
      const cal = await c.calendar();
      calendar = cal.data?.data ?? cal.data;
      paidTx.push(cal.payment?.transaction ?? null);
    }
    const out = verdict({ brief: b.data?.data ?? b.data, calendar, asset, horizonHours });
    return { ok: true, ...out, costUsd: horizonHours > 48 ? 0.04 : 0.01, paidTx };
  } catch (e) {
    return { ok: false, code: e instanceof BiqError ? e.code : "UNKNOWN", error: String(e?.message ?? e) };
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = await run();
  console.log(JSON.stringify(out));
  if (!out.ok) process.exit(1);
}
