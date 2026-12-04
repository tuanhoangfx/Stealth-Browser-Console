const fs = require("node:fs");
const path = require("node:path");

function readJson(file) {
  try {
    const raw = fs.readFileSync(file, "utf8");
    return JSON.parse(raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw);
  } catch {
    return null;
  }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let payloadToWrite = data;
  if (
    path.basename(file) === "Local State" &&
    data &&
    typeof data === "object" &&
    !data?.os_crypt?.encrypted_key &&
    fs.existsSync(file)
  ) {
    const existing = readJson(file);
    if (existing?.os_crypt?.encrypted_key) {
      payloadToWrite = {
        ...data,
        os_crypt: {
          ...(existing.os_crypt || {}),
          ...(data.os_crypt && typeof data.os_crypt === "object" ? data.os_crypt : {}),
          encrypted_key: existing.os_crypt.encrypted_key,
        },
      };
    }
  }
  const tmpFile = `${file}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payloadToWrite), "utf8");
  try {
    fs.renameSync(tmpFile, file);
  } catch {
    fs.copyFileSync(tmpFile, file);
    try {
      fs.unlinkSync(tmpFile);
    } catch {
      /* ignore */
    }
  }
}

module.exports = {
  readJson,
  writeJson,
};
