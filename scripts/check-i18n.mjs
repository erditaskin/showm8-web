import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = async (locale) =>
  JSON.parse(await readFile(new URL(`../src/lib/i18n/${locale}.json`, import.meta.url), "utf8"));

const shape = (value, path) => {
  if (typeof value === "string") {
    assert.ok(value.trim(), `Empty translation: ${path}`);
    return "string";
  }
  assert.ok(value && typeof value === "object" && !Array.isArray(value), `Invalid translation: ${path}`);
  return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, shape(entry, `${path}.${key}`)]));
};

const [turkish, english] = await Promise.all([read("tr"), read("en")]);
assert.deepEqual(shape(english, "en"), shape(turkish, "tr"), "TR and EN dictionary keys must match");
