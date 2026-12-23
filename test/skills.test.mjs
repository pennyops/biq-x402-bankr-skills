import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const SKILLS = { "biq-market-brief": ["brief", 0.01], "biq-event-calendar": ["calendar", 0.03], "biq-macro": ["macro", 0.05] };
const root = new URL("../skills/", import.meta.url);

test("repo ships the three data skills plus biq-pre-trade-check", () => {
  assert.deepEqual(readdirSync(root).sort(), [...Object.keys(SKILLS), "biq-pre-trade-check"].sort());
});

test("biq-pre-trade-check: frontmatter + identical bundled client", () => {
  const md = readFileSync(new URL("biq-pre-trade-check/SKILL.md", root), "utf8");
  assert.match(md, /^---\nname: biq-pre-trade-check\ndescription: .{40,}\n/);
  assert.equal(readFileSync(new URL("biq-pre-trade-check/scripts/biq-client.mjs", root), "utf8"),
    readFileSync(new URL("biq-market-brief/scripts/biq-client.mjs", root), "utf8"));
});

for (const [name, [script, price]] of Object.entries(SKILLS)) {
  const dir = new URL(`${name}/`, root);
  const md = readFileSync(new URL("SKILL.md", dir), "utf8");

  test(`${name}: SKILL.md frontmatter has name + description`, () => {
    const fm = md.match(/^---\n([\s\S]*?)\n---\n/);
    assert.ok(fm, "frontmatter block");
    assert.match(fm[1], new RegExp(`^name: ${name}$`, "m"));
    const desc = fm[1].match(/^description: (.+)$/m);
    assert.ok(desc && desc[1].length > 40);
    assert.ok(md.includes(`scripts/${script}.mjs`), "body points at the script");
    assert.ok(md.includes(`$${price}`), "body states the price");
  });

  test(`${name}: bundled client is identical across skills`, () => {
    const a = readFileSync(new URL("scripts/biq-client.mjs", dir), "utf8");
    const b = readFileSync(new URL("biq-market-brief/scripts/biq-client.mjs", root), "utf8");
    assert.equal(a, b);
  });

  const mod = () => import(new URL(`scripts/${script}.mjs`, dir));

  test(`${name}: no key -> NO_KEY JSON, nothing fetched`, async () => {
    let called = false;
    const out = await (await mod()).run([], {}, async () => { called = true; return new Response("{}"); });
    assert.deepEqual([out.ok, out.code], [false, "NO_KEY"]);
    assert.equal(called, false);
  });

  test(`${name}: --sample uses the free endpoint without a key`, async () => {
    let url;
    const out = await (await mod()).run(["--sample"], {}, async (u) => { url = String(u); return new Response('{"x":1}'); });
    assert.equal(out.ok, true);
    assert.deepEqual(out.data, { x: 1 });
    assert.match(url, /\/sample$/);
  });

  test(`${name}: refuses to sign when quoted over its cap`, async () => {
    const USDC = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
    const req = { x402Version: 2, resource: { url: "x" }, accepts: [{ scheme: "exact", network: "eip155:8453", amount: "500000", asset: USDC, payTo: "0x617dA9383fbA67e86137BC4924b8b7E400fB7C9e", maxTimeoutSeconds: 60, extra: { name: "USD Coin", version: "2" } }] };
    const hdr = Buffer.from(JSON.stringify(req)).toString("base64");
    const fake = async () => new Response(JSON.stringify(req), { status: 402, headers: { "PAYMENT-REQUIRED": hdr } });
    const out = await (await mod()).run([], { BIQ_PRIVATE_KEY: "11".repeat(32) }, fake);
    assert.equal(out.ok, false);
    assert.equal(out.code, "OVER_CAP");
  });
}
