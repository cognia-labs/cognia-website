#!/usr/bin/env node
/** Explicit product-to-website export. Never runs during install, dev, test, or build. */
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { collectInventory, INVENTORY_KEYS } from "./build-inventory.mjs"
import { parseChangeset } from "./build-evidence.mjs"

export const PRODUCT_REPOSITORY_URL = "https://github.com/cognia-labs/cognia"

export const SOURCE_FILES = [
  "components/chat/chat-view.tsx",
  "components/artifacts/artifact-workspace-dock.tsx",
  "components/chat/conversation-jump-pill.tsx",
  "cli/src/cli/args.ts",
  "integrations/browser-companion.json",
  "lib/workflow/nodes/shared/executor-support.ts",
  "plugins/web-tools/plugin.json",
]

function parsePrNumber(subject) {
  const match = /\(#(\d+)\)\s*$/.exec(subject ?? "")
  return match ? Number(match[1]) : null
}

function normalizeUtcIso(raw) {
  if (!raw) return null
  const ms = Date.parse(raw)
  return Number.isNaN(ms) ? null : new Date(ms).toISOString()
}

function collectCuratedReleaseNotes(root) {
  const dir = join(root, "releases", "notes")
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .flatMap((name) => {
      try {
        const parsed = JSON.parse(readFileSync(join(dir, name), "utf8"))
        return parsed && parsed.status === "published" ? [parsed] : []
      } catch {
        return []
      }
    })
}

export function exportProductSource(root) {
  const git = (...args) =>
    execFileSync("git", args, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
    }).trim()
  const commit = git("rev-parse", "HEAD")
  // Reject a website checkout or incomplete source tree instead of publishing zeros.
  const sourceFiles = Object.fromEntries(
    SOURCE_FILES.map((path) => [path, readFileSync(join(root, path), "utf8")])
  )
  const inventory = collectInventory(root)
  for (const key of INVENTORY_KEYS) {
    if (!Number.isInteger(inventory[key]) || inventory[key] <= 0)
      throw new Error(`Missing product inventory: ${key}`)
  }

  // W07: Record full per-changeset provenance (commit SHA, UTC addition date, PR #).
  const provenanceByFile = new Map()
  let currentMeta = null
  const logOutput = git(
    "log",
    "--diff-filter=A",
    "--format=COMMIT:%H\t%aI\t%s",
    "--name-only",
    "--",
    ".changeset"
  )
  for (const line of logOutput.split("\n")) {
    if (line.startsWith("COMMIT:")) {
      const [sha, iso, ...subjectParts] = line.slice(7).split("\t")
      currentMeta = {
        commit: sha || null,
        date: normalizeUtcIso(iso),
        pr: parsePrNumber(subjectParts.join("\t")),
      }
    } else if (line.startsWith(".changeset/") && currentMeta && !provenanceByFile.has(line)) {
      provenanceByFile.set(line, currentMeta)
    }
  }

  const changesets = []
  const changesetDiagnostics = { skipped: [] }
  for (const name of readdirSync(join(root, ".changeset")).sort()) {
    if (!name.endsWith(".md") || name.toLowerCase() === "readme.md") continue
    const id = name.replace(/\.md$/, "")
    const raw = readFileSync(join(root, ".changeset", name), "utf8")
    const parsed = parseChangeset(id, raw)
    if (!parsed) {
      changesetDiagnostics.skipped.push({ id, reason: "invalid-frontmatter-or-empty-body" })
      continue
    }
    const meta = provenanceByFile.get(`.changeset/${name}`) ?? null
    changesets.push({
      ...parsed,
      date: meta?.date ?? null,
      commit: meta?.commit ?? null,
      pr: meta?.pr ?? null,
      ...(meta ? {} : { uncommitted: true }),
    })
  }

  const connectorAdapters = readdirSync(join(root, "lib/connectors/adapters"), {
    withFileTypes: true,
  })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .map((entry) => entry.name)
    .sort()

  const curatedReleaseNotes = collectCuratedReleaseNotes(root)

  return {
    schemaVersion: 1,
    provenance: {
      repository: PRODUCT_REPOSITORY_URL,
      commit,
      capturedAt: new Date().toISOString(),
      workingTreeDirty: git("status", "--porcelain").length > 0,
      sourceSha256: Object.fromEntries(
        Object.entries(sourceFiles).map(([path, source]) => [
          path,
          createHash("sha256").update(source).digest("hex"),
        ])
      ),
    },
    inventory,
    changesets,
    changesetDiagnostics,
    curatedReleaseNotes,
    connectorAdapters,
    sourceFiles,
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const args = process.argv.slice(2)
  if (args.length !== 2 || args[0] !== "--source-root")
    throw new Error("Usage: pnpm product:export --source-root /path/to/cognia-next")
  const snapshot = exportProductSource(resolve(args[1]))
  const output = join(
    dirname(fileURLToPath(import.meta.url)),
    "../content/generated/product-source.json"
  )
  mkdirSync(dirname(output), { recursive: true })
  writeFileSync(output, `${JSON.stringify(snapshot, null, 2)}\n`)
  console.log(
    `[product-source] ${snapshot.provenance.commit}: ${snapshot.connectorAdapters.length} adapters, ${snapshot.changesets.length} changesets, ${snapshot.curatedReleaseNotes.length} curated release(s)` +
      (snapshot.changesetDiagnostics.skipped.length > 0
        ? ` (${snapshot.changesetDiagnostics.skipped.length} skipped)`
        : "") +
      (snapshot.provenance.workingTreeDirty
        ? " (working tree includes local edits; source hashes recorded)"
        : "")
  )
}
