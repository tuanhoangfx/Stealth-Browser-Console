const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { ensureHealthyWorkerCatalogDb } = require("./stealth-agent-worker-daemon.cjs");

test("ensureHealthyWorkerCatalogDb re-seeds corrupt or undersized worker DB from prod known-good backup", () => {
  const tmpAppData = fs.mkdtempSync(path.join(os.tmpdir(), "p0003-worker-seed-"));
  const prodData = path.join(tmpAppData, "stealth-browser-console", "data");
  const devRoot = path.join(tmpAppData, "stealth-browser-console-dev");
  const devData = path.join(devRoot, "data");
  fs.mkdirSync(prodData, { recursive: true });
  fs.mkdirSync(devData, { recursive: true });
  try {
    const kgPath = path.join(prodData, "stealth-console.db.known-good.bak");
    const devDbPath = path.join(devData, "stealth-console.db");
    const goodBytes = Buffer.alloc(4096, 0x41);
    fs.writeFileSync(kgPath, goodBytes);

    // 1. Undersized worker DB triggers re-seed
    fs.writeFileSync(devDbPath, Buffer.alloc(512, 0x42));
    const undersizedRes = ensureHealthyWorkerCatalogDb(devRoot, { verifyFn: () => true });
    assert.deepEqual(undersizedRes, { reseeded: true, reason: "undersized" });
    assert.equal(fs.readFileSync(devDbPath).equals(goodBytes), true);

    // 2. Corrupt DB (verifyFn=false) rotates backup and re-seeds
    fs.writeFileSync(devDbPath, Buffer.alloc(4096, 0x43));
    const corruptRes = ensureHealthyWorkerCatalogDb(devRoot, { verifyFn: () => false });
    assert.deepEqual(corruptRes, { reseeded: true, reason: "corrupt" });
    assert.equal(fs.readFileSync(devDbPath).equals(goodBytes), true);
    const bakFiles = fs.readdirSync(devData).filter((f) => f.includes(".corrupt."));
    assert.equal(bakFiles.length, 1);

    // 3. Healthy DB stays untouched
    const okRes = ensureHealthyWorkerCatalogDb(devRoot, { verifyFn: () => true });
    assert.deepEqual(okRes, { reseeded: false, reason: "ok" });
  } finally {
    fs.rmSync(tmpAppData, { recursive: true, force: true });
  }
});
