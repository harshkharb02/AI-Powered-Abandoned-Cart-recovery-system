// Runs without external services: node --experimental-vm-modules --test scripts/test-vercel-compat.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { timingSafeEqual } from "node:crypto";

async function load(path, env, mocks) {
  const context = vm.createContext({ process: { env }, Buffer, URL, console: { log() {}, warn() {}, error() {} } });
  const source = await readFile(new URL("../" + path, import.meta.url), "utf8");
  const module = new vm.SourceTextModule(source, { context });
  await module.link(specifier => {
    const values = mocks[specifier];
    if (!values) throw new Error("Unexpected import: " + specifier);
    return new vm.SyntheticModule(Object.keys(values), function () {
      for (const [name, value] of Object.entries(values)) this.setExport(name, value);
    }, { context });
  });
  await module.evaluate();
  return module.namespace;
}

const NextResponse = {
  next: () => ({ status: 200 }),
  redirect: (url) => ({ status: 307, location: url.href }),
  json: (body, { status = 200 } = {}) => ({ status, body }),
};

test("middleware stays on Vercel and protects dashboard routes", async () => {
  const { default: middleware } = await load("src/middleware.js", {}, {
    "next/server": { NextResponse },
    "@/auth": { auth: callback => callback },
  });
  const request = (path, auth = null) => {
    const url = new URL(path, "https://demo.vercel.app");
    return { url: url.href, nextUrl: url, auth, headers: new Headers({ host: url.host }) };
  };
  assert.equal(middleware(request("/")).status, 200);
  assert.equal(middleware(request("/dashboard")).location, "https://demo.vercel.app/auth");
  assert.equal(middleware(request("/dashboard", { user: { role: "user", onboardingCompleted: true } })).status, 200);
  assert.equal(middleware(request("/admin/dashboard", { user: { role: "user", onboardingCompleted: true } })).location, "https://demo.vercel.app/dashboard");
});

test("cron authentication fails closed and checks bearer token", async () => {
  const request = token => ({ headers: new Headers(token ? { authorization: token } : {}) });
  const mocks = { "node:crypto": { timingSafeEqual }, "next/server": { NextResponse } };
  const missing = await load("src/lib/cronAuth.js", {}, mocks);
  assert.equal(missing.requireCronAuth(request()).status, 503);
  const configured = await load("src/lib/cronAuth.js", { CRON_SECRET: "test-secret" }, mocks);
  assert.equal(configured.requireCronAuth(request()).status, 401);
  assert.equal(configured.requireCronAuth(request("Bearer wrong")).status, 401);
  assert.equal(configured.requireCronAuth(request("Bearer test-secret")), null);
});

test("AI clients are not constructed during import without credentials", async () => {
  class Client { constructor() { throw new Error("Unexpected client construction"); } }
  const { default: service } = await load("src/services/callAnalysisService.js", {}, {
    "groq-sdk": { default: Client },
    "openai": { default: Client },
    "@/constants/callConstants": { CALL_OUTCOMES_PICKED: {}, FINAL_ACTIONS: {} },
  });
  assert.equal(service.groq, null);
  assert.equal(service.openai, null);
});
