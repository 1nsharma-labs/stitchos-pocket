import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ROOT = process.cwd();
const RECIPE_PATH = path.join(ROOT, "stitch.recipe.json");
const CATALOG_PATH = path.join(ROOT, "catalog-seed-2026-12.json");
const DIST_DIR = path.join(ROOT, "dist");
const CHECK_ONLY = process.argv.includes("--check");

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9]{20,}/,
  /AIza[0-9A-Za-z_-]{35}/,
  /ghp_[A-Za-z0-9]{36}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
];

const VALID_MODES = new Set(["bundle", "optional_pack", "ci_only", "ipc_link"]);
const COMMIT_SHA_RE = /^[a-f0-9]{40}$/;

function assert(cond, msg) {
  if (!cond) {
    throw new Error(msg);
  }
}

export function validateRecipe(recipe) {
  assert(recipe && typeof recipe === "object", "Recipe must be a JSON object");
  assert(recipe.schema_version === "1.0", 'schema_version must be "1.0"');
  assert(recipe.build_policy && Array.isArray(recipe.build_policy.allow_bundle_licenses), "Missing allow_bundle_licenses");
  assert(Array.isArray(recipe.modules) && recipe.modules.length > 0, "modules must be a non-empty array");
  assert(recipe.build_policy.max_apk_mb <= 25, "max_apk_mb must be <= 25 MB for LiteMode budget");
  assert(recipe.build_policy.bundle_heavy_model_weights === false, "Heavy model weights must never be bundled inside the APK");

  const allowBundle = new Set(recipe.build_policy.allow_bundle_licenses);
  const ipcOnly = new Set(recipe.build_policy.ipc_only_licenses || []);
  const blocked = new Set(recipe.build_policy.blocked_licenses || []);
  const requirePinnedShas = recipe.build_policy.require_pinned_shas === true;
  const seenIds = new Set();

  if (requirePinnedShas && recipe.base_shell) {
    assert(
      COMMIT_SHA_RE.test(String(recipe.base_shell.ref || "")),
      `base_shell (${recipe.base_shell.repo}): ref must be a pinned 40-char commit SHA`,
    );
  }

  const serialized = JSON.stringify(recipe);
  for (const pat of SECRET_PATTERNS) {
    assert(!pat.test(serialized), "Hardcoded secret pattern detected in recipe");
  }

  for (const mod of recipe.modules) {
    assert(mod.id && !seenIds.has(mod.id), `Duplicate or missing module id: ${mod.id}`);
    seenIds.add(mod.id);
    assert(VALID_MODES.has(mod.mode), `${mod.id}: invalid mode "${mod.mode}"`);
    assert(!blocked.has(mod.license), `${mod.id}: license "${mod.license}" is blocked`);
    if (requirePinnedShas) {
      assert(
        COMMIT_SHA_RE.test(String(mod.ref || "")),
        `${mod.id}: ref must be a pinned 40-char commit SHA`,
      );
    }

    if (mod.mode === "bundle") {
      assert(!ipcOnly.has(mod.license), `${mod.id}: copyleft license "${mod.license}" cannot use bundle mode (use ipc_link)`);
      assert(allowBundle.has(mod.license), `${mod.id}: license "${mod.license}" is not in allow_bundle_licenses`);
    }
  }

  const spdxSummary = {
    spdxVersion: "SPDX-2.3",
    dataLicense: "CC0-1.0",
    name: recipe.name,
    packageId: recipe.id,
    version: recipe.version,
    license: recipe.license,
    moduleCount: recipe.modules.length,
    bundledLicenses: [...new Set(recipe.modules.filter((m) => m.mode === "bundle").map((m) => m.license))].sort(),
    ipcOnlyModules: recipe.modules.filter((m) => m.mode === "ipc_link").map((m) => ({ id: m.id, repo: m.repo, license: m.license })),
  };

  return spdxSummary;
}

export function validateCatalogSeed(catalog) {
  assert(catalog && Array.isArray(catalog.verified_permissive), "Catalog must contain verified_permissive array");
  assert(Array.isArray(catalog.license_watchlist), "Catalog must contain license_watchlist array");

  const allowed = new Set(["MIT", "Apache-2.0", "CC-BY-4.0", "BSD-3-Clause", "ISC"]);
  for (const entry of catalog.verified_permissive) {
    assert(allowed.has(entry.license), `Seed repo ${entry.repo} has non-permissive license: ${entry.license}`);
  }
}

async function main() {
  const recipe = JSON.parse(await readFile(RECIPE_PATH, "utf8"));
  const catalog = JSON.parse(await readFile(CATALOG_PATH, "utf8"));

  const spdx = validateRecipe(recipe);
  validateCatalogSeed(catalog);

  if (CHECK_ONLY) {
    console.log(`Validated stitch.recipe.json (${spdx.moduleCount} modules, bundled licenses: ${spdx.bundledLicenses.join(", ")}) and catalog-seed-2026-12.json (${catalog.verified_permissive.length} verified permissive repos, ${catalog.license_watchlist.length} watchlist items).`);
    return;
  }

  await mkdir(DIST_DIR, { recursive: true });
  await writeFile(path.join(DIST_DIR, "spdx-summary.json"), JSON.stringify(spdx, null, 2) + "\n", "utf8");
  await writeFile(
    path.join(DIST_DIR, "catalog.v1.json"),
    JSON.stringify({ ...catalog, generated_at: new Date().toISOString(), recipe_id: recipe.id }, null, 2) + "\n",
    "utf8",
  );
  console.log("Built dist/spdx-summary.json and dist/catalog.v1.json.");
}

const isEntrypoint =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"));

if (isEntrypoint) {
  main().catch((err) => {
    console.error(`StitchOS validation failed: ${err.message}`);
    process.exit(1);
  });
}
