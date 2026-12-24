// Blockchain IQ /calendar via x402 ($0.03 USDC on Base). Needs BIQ_PRIVATE_KEY. Prints one JSON line.
import { createBiqClient, loadPrivateKey, BiqError } from "./biq-client.mjs";

export async function run(argv = process.argv.slice(2), env = process.env, fetchImpl = globalThis.fetch) {
  try {
    if (argv.includes("--sample")) {
      const { data } = await createBiqClient({ fetchImpl }).sample();
      return { ok: true, sample: true, data };
    }
    const c = createBiqClient({ privateKey: loadPrivateKey(env), maxUsdcPerCall: 0.06, allowPayTo: String(env.BIQ_ALLOW_PAY_TO ?? "").split(",").map((a) => a.trim()).filter(Boolean), fetchImpl });
    const { data, payment } = await c.calendar();
    return { ok: true, data: data?.data ?? data, paidTx: payment?.transaction ?? null };
  } catch (e) {
    return { ok: false, code: e instanceof BiqError ? e.code : "UNKNOWN", error: String(e?.message ?? e) };
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = await run();
  console.log(JSON.stringify(out));
  if (!out.ok) process.exit(1);
}
