const test = require("node:test");
const assert = require("node:assert/strict");
const { filterOrphanAdbScrcpyPids } = require("./profile-browser-orphan.cjs");

test("filterOrphanAdbScrcpyPids preserves adb children of live scrcpy.exe even with empty activeHubPids", () => {
  const candidates = [
    { pid: 1001, ppid: 5001 }, // child of live scrcpy.exe window
    { pid: 1002, ppid: 9999 }, // registered H.264 display hub
    { pid: 1003, ppid: 7777 }, // dead parent -> true orphan
    { pid: 1004, ppid: 0 },    // detached orphan -> true orphan
  ];
  const orphans = filterOrphanAdbScrcpyPids(candidates, {
    activeHubPids: new Set([1002]),
    liveScrcpyPids: new Set([5001]),
  });
  assert.deepEqual(orphans, [1003, 1004]);
});

test("filterOrphanAdbScrcpyPids handles empty/missing inputs cleanly", () => {
  assert.deepEqual(filterOrphanAdbScrcpyPids([]), []);
  assert.deepEqual(filterOrphanAdbScrcpyPids([{ pid: 0, ppid: 0 }]), []);
});
