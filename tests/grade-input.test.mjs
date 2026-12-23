import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const { outputFiles } = await build({
  entryPoints: [
    fileURLToPath(new URL("../src/lib/grade-input.ts", import.meta.url)),
  ],
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const { parseGradeInput } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
);

function validGradeInput(overrides = {}) {
  return {
    curriculum_type: "old",
    olevel_json: { English: "D1", Mathematics: "C3" },
    alevel_json: { Mathematics: "A", Physics: "B" },
    subsidiary_json: { "General Paper": "C4" },
    alevel_year: new Date().getFullYear(),
    gender: "female",
    ...overrides,
  };
}

test("accepts valid old- and new-curriculum draft grades", () => {
  assert.equal(parseGradeInput(validGradeInput())?.curriculum_type, "old");
  assert.equal(
    parseGradeInput(
      validGradeInput({
        curriculum_type: "new",
        olevel_json: { English: "A" },
      }),
    )?.olevel_json.English,
    "A",
  );
});

test("rejects unknown subjects and grade codes", () => {
  assert.equal(
    parseGradeInput(
      validGradeInput({ olevel_json: { Unknown: "D1" } }),
    ),
    null,
  );
  assert.equal(
    parseGradeInput(
      validGradeInput({ alevel_json: { Mathematics: "D1" } }),
    ),
    null,
  );
});

test("rejects invalid gender, year, and non-object grade maps", () => {
  assert.equal(parseGradeInput(validGradeInput({ gender: "other" })), null);
  assert.equal(parseGradeInput(validGradeInput({ alevel_year: 1800 })), null);
  assert.equal(parseGradeInput(validGradeInput({ olevel_json: [] })), null);
});
