import test from "node:test";
import assert from "node:assert/strict";
import { normalizeParquetRow, parquetSubjectMap } from "../lib/parquet-import.ts";

const row = (overrides = {}) => ({
  subject: "biology",
  question: "Сүтқоректілердің мойын омыртқаларының саны:",
  correct_answer: "A",
  A: "7",
  B: "8",
  C: "6",
  D: "5",
  E: "4",
  F: "None",
  G: "None",
  H: "None",
  ...overrides,
});

test("normalizes parquet row, strips placeholders and maps answer letter to option id", () => {
  const result = normalizeParquetRow(row());
  assert.ok(result);
  assert.equal(result.subjectCode, "biology");
  assert.equal(result.text, "Сүтқоректілердің мойын омыртқаларының саны:");
  assert.deepEqual(result.options, [
    { id: "a", text: "7" },
    { id: "b", text: "8" },
    { id: "c", text: "6" },
    { id: "d", text: "5" },
    { id: "e", text: "4" },
  ]);
  assert.deepEqual(result.correctOptionIds, ["a"]);
  assert.equal(result.answerText, "7");
  assert.match(result.contentHash, /^[a-f0-9]{64}$/);
});

test("deduplicates shuffled variants of the same question", () => {
  const first = normalizeParquetRow(row());
  const shuffled = normalizeParquetRow(
    row({
      correct_answer: "B",
      A: "8",
      B: "7",
      C: "6",
      D: "5",
      E: "4",
    }),
  );
  assert.ok(first);
  assert.ok(shuffled);
  assert.equal(first.contentHash, shuffled.contentHash);
  assert.deepEqual(shuffled.correctOptionIds, ["b"]);
});

test("skips rows with unknown subject, empty key option or too few options", () => {
  assert.equal(normalizeParquetRow(row({ subject: "чч" })), null);
  assert.equal(normalizeParquetRow(row({ correct_answer: "C", C: "" })), null);
  assert.equal(normalizeParquetRow(row({ B: "None", C: "<missing>", D: "", E: "" })), null);
});

test("maps source subject names to Qadam subject codes", () => {
  assert.equal(parquetSubjectMap["history-of-Kazakhstan"].code, "history_kz");
  assert.equal(parquetSubjectMap["human-society-right"].code, "law");
  assert.equal(parquetSubjectMap["world-history"].code, "world_history");
  assert.equal(parquetSubjectMap.kazakh.code, "kazakh");
  assert.equal(
    normalizeParquetRow(row({ subject: "history-of-Kazakhstan", E: "<missing>" }))?.subjectCode,
    "history_kz",
  );
});
