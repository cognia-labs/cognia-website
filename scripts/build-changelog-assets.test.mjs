import assert from "node:assert/strict"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"

import { buildChangelogData, PAGE_SIZE } from "./build-changelog-assets.mjs"
import { checkChangelogExportBudgets } from "./check-changelog-budget.mjs"

test("buildChangelogData embeds only the newest month's first page in the manifest and emits chunks & RSS (P01, W09, W11)", () => {
  const entries = [
    ...Array.from({ length: PAGE_SIZE + 5 }, (_, i) => ({
      id: `aug-${i}`,
      bump: i === 0 ? "major" : "minor",
      packages: ["cognia-next"],
      summary: `August feature ${i}`,
      date: `2026-08-${String(Math.min(28, 1 + i)).padStart(2, "0")}T12:00:00Z`,
    })),
    {
      id: "tz-july",
      bump: "patch",
      packages: ["@cognia/agent"],
      summary: "Cross-timezone entry",
      date: "2026-08-01T01:00:00+08:00",
    },
  ]

  const out = buildChangelogData(
    {
      releases: [],
      curatedReleaseNotes: [],
      changesets: entries,
    },
    { origin: "https://cognia.cn" }
  )

  assert.equal(out.manifest.totalEntries, PAGE_SIZE + 6)
  assert.equal(out.manifest.months.length, 2)
  assert.equal(out.manifest.months[0].key, "2026-08")
  assert.equal(out.manifest.months[0].initialEntries.length, PAGE_SIZE)
  assert.equal(out.manifest.months[1].key, "2026-07")
  assert.equal(out.manifest.months[1].initialEntries.length, 0)
  assert.equal(out.monthChunks["2026-07"][0].id, "tz-july")
  assert.equal(out.searchIndex.length, PAGE_SIZE + 6)
  assert.match(out.rssEn, /<rss version="2\.0"/)
  assert.match(out.rssEn, /https:\/\/cognia\.cn\/changelog\/rss\.xml/)
  assert.match(out.rssZh, /https:\/\/cognia\.cn\/zh\/changelog\/rss\.xml/)
})

test("checkChangelogExportBudgets fails when HTML or RSC payloads exceed byte ceilings (P01, P06)", () => {
  const dir = mkdtempSync(join(tmpdir(), "cognia-budget-"))
  try {
    mkdirSync(join(dir, "zh", "changelog"), { recursive: true })
    mkdirSync(join(dir, "changelog"), { recursive: true })
    writeFileSync(join(dir, "changelog.html"), "<html>ok</html>")
    writeFileSync(join(dir, "zh/changelog.html"), "<html>ok</html>")
    writeFileSync(join(dir, "changelog.txt"), "small rsc")
    writeFileSync(join(dir, "zh/changelog.txt"), "small rsc")
    writeFileSync(join(dir, "changelog/rss.xml"), "<rss/>")
    writeFileSync(join(dir, "zh/changelog/rss.xml"), "<rss/>")

    assert.equal(checkChangelogExportBudgets(dir).ok, true)

    // Oversized HTML trips the budget gate.
    writeFileSync(join(dir, "changelog.html"), "x".repeat(300 * 1024))
    const over = checkChangelogExportBudgets(dir)
    assert.equal(over.ok, false)
    assert.ok(over.failures.some((f) => /changelog\.html raw size/.test(f)))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
