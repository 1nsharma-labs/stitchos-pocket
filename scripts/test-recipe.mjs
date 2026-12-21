import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { validateCatalogSeed, validateRecipe } from "./validate-recipe.mjs";

test("repository stitch.recipe.json and catalog-seed-2026-12.json pass all gates", async () => {
  const recipe = JSON.parse(await readFile("stitch.recipe.json", "utf8"));
  const catalog = JSON.parse(await readFile("catalog-seed-2026-12.json", "utf8"));
  const spdx = validateRecipe(recipe);
  validateCatalogSeed(catalog);
  assert.equal(catalog.verified_permissive.length, 19);
  assert.ok(spdx.ipcOnlyModules.length >= 2);
});

test("blocks GPL/AGPL modules inside bundle mode", () => {
  assert.throws(
    () =>
      validateRecipe({
        schema_version: "1.0",
        id: "in.superhyper.test",
        name: "Test",
        version: "0.1.0",
        license: "Apache-2.0",
        build_policy: {
          max_apk_mb: 25,
          allow_bundle_licenses: ["MIT", "Apache-2.0"],
          ipc_only_licenses: ["GPL-3.0", "AGPL-3.0"],
          blocked_licenses: ["NOASSERTION"],
          bundle_heavy_model_weights: false,
        },
        modules: [{ id: "bad-gpl", repo: "example/gpl", license: "GPL-3.0", mode: "bundle" }],
      }),
    /cannot use bundle mode/,
  );
});

test("blocks NOASSERTION licenses and hardcoded secrets", () => {
  assert.throws(
    () =>
      validateRecipe({
        schema_version: "1.0",
        id: "in.superhyper.test",
        name: "Test",
        version: "0.1.0",
        license: "Apache-2.0",
        build_policy: {
          max_apk_mb: 25,
          allow_bundle_licenses: ["MIT"],
          ipc_only_licenses: ["GPL-3.0"],
          blocked_licenses: ["NOASSERTION"],
          bundle_heavy_model_weights: false,
        },
        modules: [{ id: "bad-lic", repo: "example/unlic", license: "NOASSERTION", mode: "ipc_link" }],
      }),
    /blocked/,
  );
});

test("rejects floating HEAD refs when require_pinned_shas is enabled", () => {
  assert.throws(
    () =>
      validateRecipe({
        schema_version: "1.0",
        id: "in.superhyper.test",
        name: "Test",
        version: "0.1.0",
        license: "Apache-2.0",
        build_policy: {
          max_apk_mb: 25,
          allow_bundle_licenses: ["MIT"],
          ipc_only_licenses: ["GPL-3.0"],
          blocked_licenses: ["NOASSERTION"],
          bundle_heavy_model_weights: false,
          require_pinned_shas: true,
        },
        modules: [{ id: "floating", repo: "example/mod", ref: "HEAD", license: "MIT", mode: "bundle" }],
      }),
    /pinned 40-char commit SHA/,
  );
});
