// SPDX-License-Identifier: GPL-3.0-or-later

import assert from "node:assert/strict";
import test from "node:test";
import {
  BOT_COMMANDS,
  constantTimeEqual,
  escapeHtml,
  isAuthorizedChat,
  isAuthorizedUser,
  parseBuildArgs,
  parseReleaseTag,
  parseUploadArgs,
  parseSlashCommand,
} from "../src/commands.ts";

test("parseSlashCommand handles bot suffix and args", () => {
  assert.deepEqual(parseSlashCommand("/build@my_release_bot canary 0.1.6"), {
    command: "build",
    args: ["canary", "0.1.6"],
  });
  assert.equal(parseSlashCommand("hello world"), null);
  assert.equal(parseSlashCommand("/"), null);
});

test("parseBuildArgs accepts channel aliases and optional semver", () => {
  assert.deepEqual(parseBuildArgs([]), {
    ok: true,
    channel: "canary-nightly-and-stable",
    version: null,
  });
  assert.deepEqual(parseBuildArgs(["all", "v0.1.6"]), {
    ok: true,
    channel: "canary-nightly-and-stable",
    version: "0.1.6",
  });
  assert.deepEqual(parseBuildArgs(["canary"]), {
    ok: true,
    channel: "canary",
    version: null,
  });
  assert.equal(parseBuildArgs(["invalid"]).ok, false);
  assert.equal(parseBuildArgs(["stable", "bad-ver"]).ok, false);
});

test("parseReleaseTag normalizes leading v and rejects invalid tags", () => {
  assert.deepEqual(parseReleaseTag(["0.1.6"]), { ok: true, tag: "v0.1.6" });
  assert.deepEqual(parseReleaseTag(["v0.1.6"]), { ok: true, tag: "v0.1.6" });
  assert.equal(parseReleaseTag(["v0.1.6-rc.1"]).ok, false);
  assert.equal(parseReleaseTag(["v0.1.6-nightly"]).ok, false);
  assert.equal(parseReleaseTag([]).ok, false);
  assert.equal(parseReleaseTag(["main"]).ok, false);
});

test("isAuthorizedUser enforces numeric allowlist", () => {
  assert.equal(isAuthorizedUser(123456789, "111, 123456789"), true);
  assert.equal(isAuthorizedUser(999, "111, 123456789"), false);
  assert.equal(isAuthorizedUser(undefined, "123456789"), false);
  assert.equal(isAuthorizedUser(0, "0"), false);
});

test("isAuthorizedChat allows negative channel IDs", () => {
  assert.equal(isAuthorizedChat(-1001234567890, "-1001234567890"), true);
  assert.equal(isAuthorizedChat(-100999, "-1001234567890"), false);
  assert.equal(isAuthorizedChat(0, "0"), false);
  assert.equal(isAuthorizedChat(-1001234567890, undefined), false);
});

test("constantTimeEqual and escapeHtml work as expected", () => {
  assert.equal(constantTimeEqual("secret-123", "secret-123"), true);
  assert.equal(constantTimeEqual("secret-123", "secret-124"), false);
  assert.equal(constantTimeEqual("short", "longer"), false);
  assert.equal(escapeHtml('<script>"a&b"'), "&lt;script&gt;&quot;a&amp;b&quot;");
});

test("BOT_COMMANDS includes release trigger commands only", () => {
  assert.equal(BOT_COMMANDS.has("build"), true);
  assert.equal(BOT_COMMANDS.has("release"), true);
  assert.equal(BOT_COMMANDS.has("status"), true);
  assert.equal(BOT_COMMANDS.has("upstream"), true);
  assert.equal(BOT_COMMANDS.has("upload"), true);
  assert.equal(BOT_COMMANDS.has("other"), false);
});

test("parseUploadArgs defaults to latest zips and accepts tag/kind in any order", () => {
  assert.deepEqual(parseUploadArgs([]), { ok: true, tag: null, kind: "zip" });
  assert.deepEqual(parseUploadArgs(["latest"]), { ok: true, tag: null, kind: "zip" });
  assert.deepEqual(parseUploadArgs(["0.1.6"]), { ok: true, tag: "v0.1.6", kind: "zip" });
  assert.deepEqual(parseUploadArgs(["v0.1.6-nightly", "all"]), { ok: true, tag: "v0.1.6-nightly", kind: "all" });
  assert.deepEqual(parseUploadArgs(["APK", "v0.1.7"]), { ok: true, tag: "v0.1.7", kind: "apk" });
  assert.equal(parseUploadArgs(["main"]).ok, false);
  assert.equal(parseUploadArgs(["v0.1.6", "v0.1.7"]).ok, false);
  assert.equal(parseUploadArgs(["v0.1.6", "zip", "extra"]).ok, false);
});
