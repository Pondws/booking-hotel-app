import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "./csv";

test("toCsv writes a BOM, CRLF lines, quotes and escapes", () => {
  const csv = toCsv(["a", "b"], [
    ["plain", 1500.5],
    ['say "hi", ok', null],
    ["line\nbreak", 0],
  ]);
  assert.equal(csv, '﻿a,b\r\nplain,1500.5\r\n"say ""hi"", ok",\r\n"line\nbreak",0\r\n');
});

test("toCsv defuses cells that a spreadsheet would run as a formula", () => {
  const csv = toCsv(["x"], [["=HYPERLINK(\"http://evil\")"], ["+1"], ["-2"], ["@SUM(A1)"], ["ไทย"], [-5]]);
  const cells = csv.slice(1).trimEnd().split("\r\n").slice(1);
  assert.deepEqual(cells, ['"\'=HYPERLINK(""http://evil"")"', "'+1", "'-2", "'@SUM(A1)", "ไทย", "-5"]);
});
