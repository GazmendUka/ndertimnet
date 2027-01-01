#!/usr/bin/env node
// Run after npm run build. Pass --live after an approved deployment to check both hosts.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const names = ["assetlinks.json", "apple-app-site-association"];
const hosts = ["ndertimnet.com", "www.ndertimnet.com"];
const publicDir = path.join(__dirname, "..", "public", ".well-known");
const buildDir = path.join(__dirname, "..", "build", ".well-known");
const fingerprint = "6B:69:96:C0:AC:69:D1:4D:63:62:A3:B1:4B:E2:95:F2:D0:7A:9A:46:ED:A1:97:4A:BB:4F:E8:CC:A5:95:E2:8D";
const expected = new Map([
  ["assetlinks.json", [{
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: "com.ndertimnet.app",
      sha256_cert_fingerprints: [fingerprint]
    },
  }]],
  ["apple-app-site-association", {
    applinks: { apps: [], details: [{ appID: "9RHA65H8T8.com.ndertimnet.app", paths: ["*"] }] }
  }],
]);

function checkJson(name, body) {
  assert.deepEqual(JSON.parse(body), expected.get(name), `Unexpected association data in ${name}`);
}

function checkBuild() {
  for (const name of names) {
    const source = fs.readFileSync(path.join(publicDir, name));
    const built = fs.readFileSync(path.join(buildDir, name));
    checkJson(name, source);
    assert.deepEqual(built, source, `Build modified ${name}`);
    console.log(`Build passed: /.well-known/${name}`);
  }
}

async function checkLive(host, name) {
  const url = `https://${host}/.well-known/${name}`;
  const response = await fetch(url, {
    redirect: "manual",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20000),
  });
  assert.equal(response.status, 200, `${url}: HTTP ${response.status}; no redirects allowed`);
  assert.equal(response.headers.get("location"), null, `${url}: unexpected Location header`);
  assert.match(response.headers.get("content-type") || "", /^application\/json(?:\s*;|$)/i,
    `${url}: expected application/json`);
  checkJson(name, await response.text());
  console.log(`Live passed: ${url}`);
}

async function main() {
  checkBuild();
  if (process.argv.includes("--live")) {
    const results = await Promise.allSettled(hosts.flatMap(host => names.map(name => checkLive(host, name))));
    for (const result of results) {
      if (result.status === "rejected") {
        console.error(result.reason.message);
        process.exitCode = 1;
      }
    }
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
