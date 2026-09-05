import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { computeStats, formatReport, isNull, parseCsv } from "../src/stats.ts";
import { parseArgs, run } from "../src/cli.ts";

test("parseCsv keeps commas inside quoted fields", () => {
  const table = parseCsv('name,note\n"Smith, Jane",ok\n');
  assert.deepEqual(table.header, ["name", "note"]);
  assert.deepEqual(table.rows, [["Smith, Jane", "ok"]]);
});

test("parseCsv pads short rows and drops extra cells", () => {
  const table = parseCsv("a,b\n1\n2,3,4\n");
  assert.deepEqual(table.rows, [
    ["1", ""],
    ["2", "3"],
  ]);
});

test("parseCsv handles CRLF input", () => {
  const table = parseCsv("a,b\r\n1,2\r\n");
  assert.equal(table.rows.length, 1);
  assert.deepEqual(table.rows[0], ["1", "2"]);
});

test("isNull recognises empty and placeholder tokens", () => {
  assert.equal(isNull(""), true);
  assert.equal(isNull(" NA "), true);
  assert.equal(isNull("0"), false);
});

test("computeStats counts nulls and numeric bounds", () => {
  const table = parseCsv("price,qty\n10,2\n7,\n,\n");
  const stats = computeStats(table);
  assert.equal(stats[0].present, 2);
  assert.equal(stats[0].nulls, 1);
  assert.equal(stats[0].min, "7");
  assert.equal(stats[0].max, "10");
  assert.equal(stats[0].numeric, true);
  assert.equal(stats[1].nulls, 2);
});

test("computeStats compares text columns lexicographically", () => {
  const table = parseCsv("env\nprod\nbeta\n");
  const stats = computeStats(table);
  assert.equal(stats[0].numeric, false);
  assert.equal(stats[0].min, "beta");
  assert.equal(stats[0].max, "prod");
});

test("formatReport renders a header and separator", () => {
  const report = formatReport(computeStats(parseCsv("a\n1\n")));
  const lines = report.split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^column/);
  assert.match(lines[1], /^-+/);
});

test("run prints a report for a real file", () => {
  const dir = mkdtempSync(join(tmpdir(), "csvstats-"));
  const file = join(dir, "table.csv");
  writeFileSync(file, "price,qty\n10,2\n7,3\n");
  const chunks: string[] = [];
  const code = run([file], (text) => chunks.push(text));
  assert.equal(code, 0);
  assert.match(chunks.join(""), /price/);
  assert.match(chunks.join(""), /rows: 2/);
});

test("run reports unreadable files", () => {
  const chunks: string[] = [];
  const code = run(["missing.csv"], (text) => chunks.push(text));
  assert.equal(code, 1);
  assert.match(chunks.join(""), /cannot read/);
});

test("parseArgs rejects unknown flags", () => {
  assert.throws(() => parseArgs(["--nope"]), /unknown flag/);
});
