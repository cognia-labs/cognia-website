import assert from "node:assert/strict"
import test from "node:test"

import {
  collectNetworkSources,
  collectReleases,
  extractLocalizedReleaseBody,
  parseChangeset,
} from "./build-evidence.mjs"

test("parseChangeset reads the highest bump across multiple packages and returns packages list (W08)", () => {
  const parsed = parseChangeset(
    "artifact-dock",
    [
      "---",
      '"@cognia/agent": patch',
      '"cognia-next": minor',
      "---",
      "",
      "Polish the chat artifact dock.",
      "",
    ].join("\n")
  )
  assert.deepEqual(parsed, {
    id: "artifact-dock",
    bump: "minor",
    packages: ["@cognia/agent", "cognia-next"],
    summary: "Polish the chat artifact dock.",
  })

  const majorWins = parseChangeset(
    "breaking",
    '---\n"a": patch\n"b": major\n"c": minor\n---\n\nBreaking change.\n'
  )
  assert.equal(majorWins.bump, "major")
  assert.deepEqual(majorWins.packages, ["a", "b", "c"])
})

test("parseChangeset handles every bump level and CRLF line endings", () => {
  for (const bump of ["major", "minor", "patch"]) {
    const parsed = parseChangeset("x", `---\r\n"cognia-next": ${bump}\r\n---\r\n\r\nBody.\r\n`)
    assert.equal(parsed.bump, bump)
    assert.equal(parsed.summary, "Body.")
  }
})

test("parseChangeset rejects missing/invalid bump instead of fabricating patch (W08)", () => {
  assert.equal(parseChangeset("x", '---\n"cognia-next":\n---\n\nBody.\n'), null)
  assert.equal(parseChangeset("x", '---\n"cognia-next": bogus\n---\n\nBody.\n'), null)
  assert.equal(parseChangeset("x", "---\n---\n\nBody.\n"), null)
  assert.equal(parseChangeset("x", "Just prose, no frontmatter.\n"), null)
  assert.equal(parseChangeset("x", '---\n"cognia-next": patch\n---\n\n   \n'), null)
})

test("collectReleases paginates past the first 10 releases and rejects non-array 200 payloads (W03, W05)", async () => {
  const pages = new Map([
    [
      "https://api.github.com/repos/cognia-labs/cognia/releases?per_page=100",
      {
        ok: true,
        headers: new Headers({
          link: '<https://api.github.com/repos/cognia-labs/cognia/releases?per_page=100&page=2>; rel="next"',
        }),
        json: async () =>
          Array.from({ length: 12 }, (_, i) => ({
            tag_name: `v1.0.0-beta.${i}`,
            name: `Beta ${i}`,
            prerelease: true,
            draft: false,
            published_at: "2026-10-01T00:00:00Z",
            html_url: `https://github.com/cognia-labs/cognia/releases/tag/v1.0.0-beta.${i}`,
            body: "Beta notes",
            assets: [],
          })),
      },
    ],
    [
      "https://api.github.com/repos/cognia-labs/cognia/releases?per_page=100&page=2",
      {
        ok: true,
        headers: new Headers(),
        json: async () => [
          {
            tag_name: "v1.0.0",
            name: "Cognia 1.0.0",
            prerelease: false,
            draft: false,
            published_at: "2026-09-01T00:00:00Z",
            html_url: "https://github.com/cognia-labs/cognia/releases/tag/v1.0.0",
            body: "English body.\n\n<details><summary>中文更新说明</summary>\n<!-- cognia-notes:zh:start -->\n中文正文。\n<!-- cognia-notes:zh:end -->\n</details>",
            assets: [],
          },
        ],
      },
    ],
  ])

  const releases = await collectReleases(async (url) => pages.get(url))
  assert.equal(releases.length, 13)
  const stable = releases.find((r) => r.tagName === "v1.0.0")
  assert.ok(stable)
  assert.equal(stable.bodyLocalized.en, "English body.")
  assert.equal(stable.bodyLocalized.zh, "中文正文。")

  // Non-array HTTP 200 payload must throw so previous releases are NOT silently wiped.
  await assert.rejects(
    collectReleases(async () => ({
      ok: true,
      headers: new Headers(),
      json: async () => ({ message: "unexpected object" }),
    })),
    /non-array releases payload/
  )
})

test("collectNetworkSources runs concurrently and tracks per-source freshness independently (W05, P03)", async () => {
  const order = []
  const previous = {
    lastGoodReadAt: "2026-09-01T00:00:00.000Z",
    repo: { stars: 10, license: "AGPL-3.0", description: null },
    contributors: 5,
    releases: [
      {
        tagName: "v0.9.0",
        name: "v0.9.0",
        prerelease: false,
        publishedAt: null,
        htmlUrl: "",
        body: null,
        assets: [],
      },
    ],
  }
  const result = await collectNetworkSources({
    previous,
    readAt: "2026-10-01T00:00:00.000Z",
    collectors: {
      repo: async () => {
        order.push("repo-start")
        await new Promise((r) => setTimeout(r, 15))
        return { stars: 99, license: "AGPL-3.0", description: "Fresh" }
      },
      contributors: async () => {
        order.push("contributors-start")
        throw new Error("503 Service Unavailable")
      },
      releases: async () => {
        order.push("releases-start")
        return [
          {
            tagName: "v1.0.0",
            name: "v1.0.0",
            prerelease: false,
            publishedAt: "2026-10-01T00:00:00Z",
            htmlUrl: "",
            body: "ok",
            assets: [],
          },
        ]
      },
    },
  })

  // All 3 started concurrently without waiting sequentially.
  assert.deepEqual(order, ["repo-start", "contributors-start", "releases-start"])
  // Contributors kept previous value & old timestamp, while releases advanced its own timestamp.
  assert.equal(result.contributors, 5)
  assert.equal(result.sources.contributors.ok, false)
  assert.equal(result.sources.contributors.lastGoodReadAt, "2026-09-01T00:00:00.000Z")
  assert.equal(result.sources.releases.ok, true)
  assert.equal(result.sources.releases.lastGoodReadAt, "2026-10-01T00:00:00.000Z")
  assert.equal(result.releases[0].tagName, "v1.0.0")
})

test("extractLocalizedReleaseBody splits structured zh section from English body (W10)", () => {
  const out = extractLocalizedReleaseBody(
    "Hello\n<details><summary>中文更新说明</summary><!-- cognia-notes:zh:start -->你好<!-- cognia-notes:zh:end --></details>"
  )
  assert.deepEqual(out, { en: "Hello", zh: "你好" })
})

test("fetchWithTimeout gives up instead of hanging when the source never answers", async () => {
  const { fetchWithTimeout } = await import("./build-evidence.mjs")
  const original = globalThis.fetch
  globalThis.fetch = (_url, init) =>
    new Promise((_, reject) => {
      init.signal.addEventListener("abort", () => reject(init.signal.reason))
    })
  try {
    await assert.rejects(
      fetchWithTimeout("https://example.invalid", {}, 20),
      (error) => error.name === "TimeoutError" || error.name === "AbortError"
    )
  } finally {
    globalThis.fetch = original
  }
})
