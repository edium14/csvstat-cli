import test from "node:test";
import assert from "node:assert/strict";

import { computeStats, parseCsv } from "../src/stats.ts";

test("a column of only nulls reports no bounds", () => {
  const stats = computeStats(parseCsv("note,id\n,1\nNA,2\n"))[0];
  assert.equal(stats.present, 0);
  assert.equal(stats.nulls, 2);
  assert.equal(stats.min, null);
  assert.equal(stats.max, null);
  assert.equal(stats.numeric, false);
});

test("a header only file yields zero rows", () => {
  const table = parseCsv("a,b\n");
  assert.equal(table.rows.length, 0);
  assert.deepEqual(
    computeStats(table).map((column) => column.present),
    [0, 0],
  );
});

test("doubled quotes survive parsing", () => {
  const table = parseCsv('label\n"say ""hi"""\n');
  assert.deepEqual(table.rows, [['say "hi"']]);
});
