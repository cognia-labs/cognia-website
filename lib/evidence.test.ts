import type { ChangesetEntry, Evidence, Release } from "./evidence"
import {
  assetPlatform,
  formatDate,
  formatMonth,
  freshness,
  bumpCounts,
  groupChangelog,
  INVENTORY_KEYS,
  inventoryFigure,
  monthAnchor,
  isInstallerAsset,
  latestRelease,
  reconcileUnreleasedChangesets,
  releaseState,
  sourceFreshness,
} from "./evidence"

const RELEASES_URL = "https://github.com/cognia-labs/cognia/releases"

function evidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    readAt: "2026-07-26T10:00:00.000Z",
    lastGoodReadAt: "2026-07-26T10:00:00.000Z",
    errors: [],
    repo: { stars: 52, license: "AGPL-3.0", description: null },
    contributors: 3,
    releases: [],
    changesets: [],
    inventory: {
      plugins: 59,
      connectors: 11,
      workflowNodeKinds: 120,
      crates: 37,
      packages: 30,
      adrs: 167,
      testFiles: 9600,
    },
    ...overrides,
  }
}

describe("inventoryFigure", () => {
  it("reports a positive count and treats zero as not counted", () => {
    const { inventory } = evidence()
    expect(inventoryFigure(inventory, "plugins")).toBe(59)
    expect(inventoryFigure({ ...inventory, crates: 0 }, "crates")).toBeNull()
  })

  it("lists every key once, in display order", () => {
    expect(INVENTORY_KEYS).toEqual([
      "plugins",
      "connectors",
      "workflowNodeKinds",
      "crates",
      "packages",
      "adrs",
      "testFiles",
    ])
  })
})

function release(overrides: Partial<Release> = {}): Release {
  return {
    tagName: "v0.2.0",
    name: "v0.2.0",
    prerelease: false,
    publishedAt: "2026-07-20T00:00:00.000Z",
    htmlUrl: "https://github.com/cognia-labs/cognia/releases/tag/v0.2.0",
    body: null,
    assets: [],
    ...overrides,
  }
}

describe("assetPlatform & isInstallerAsset (W13)", () => {
  it("recognises desktop and Android app installers", () => {
    expect(assetPlatform("Cognia_0.2.0_universal.dmg")).toBe("macos")
    expect(assetPlatform("Cognia_0.2.0_x64_en-US.msi")).toBe("windows")
    expect(assetPlatform("Cognia-setup.exe")).toBe("windows")
    expect(assetPlatform("cognia_0.2.0_amd64.AppImage")).toBe("linux")
    expect(assetPlatform("cognia_0.2.0_amd64.deb")).toBe("linux")
    expect(assetPlatform("cognia-0.2.0-release.apk")).toBe("android")
  })

  it("excludes updater-only .app.tar.gz, CLI/host archives, signatures, and metadata", () => {
    for (const nonInstaller of [
      "Cognia.app.tar.gz",
      "Cognia.app.tar.gz.sig",
      "latest.json",
      "Cognia.dmg.sha256",
      "checksums.txt",
      "cognia-agent-linux-x64.tar.gz",
      "cognia-agent-macos-arm64.tar.gz",
      "cognia-host-0.2.0-darwin-arm64.tar.gz",
      "cognia-host-0.2.0-linux-x64.tar.gz",
      "cognia-x86_64-unknown-linux-gnu.tar.gz",
      "android-mapping.txt",
      "source-code.zip",
      "cognia-nia.zip",
      "spritesheet.webp",
      "cognia-agent-windows-x64.exe",
    ]) {
      expect(isInstallerAsset(nonInstaller)).toBe(false)
      expect(assetPlatform(nonInstaller)).toBeNull()
    }
    expect(isInstallerAsset("Cognia_0.2.0_universal.dmg")).toBe(true)
  })
})

describe("latestRelease", () => {
  it("returns null when nothing has been published", () => {
    expect(latestRelease(evidence())).toBeNull()
  })

  it("ignores prereleases", () => {
    expect(latestRelease(evidence({ releases: [release({ prerelease: true })] }))).toBeNull()
  })

  it("picks the most recently published release regardless of array order", () => {
    const older = release({ tagName: "v0.1.0", publishedAt: "2026-06-01T00:00:00.000Z" })
    const newer = release({ tagName: "v0.3.0", publishedAt: "2026-07-01T00:00:00.000Z" })
    expect(latestRelease(evidence({ releases: [older, newer] }))?.tagName).toBe("v0.3.0")
  })
})

describe("releaseState (W13)", () => {
  it("degrades to no-release when nothing is published", () => {
    const state = releaseState(evidence(), RELEASES_URL)
    expect(state.hasRelease).toBe(false)
    expect(state.version).toBeNull()
    expect(state.htmlUrl).toBe(RELEASES_URL)
    expect(state.byPlatform).toEqual({ macos: [], windows: [], linux: [], android: [] })
  })

  it("groups installers by platform including Android and falls back per OS on partial releases", () => {
    const state = releaseState(
      evidence({
        releases: [
          release({
            tagName: "v0.3.0",
            publishedAt: "2026-08-01T00:00:00Z",
            assets: [{ name: "Cognia_0.3.0_universal.dmg", url: "u-mac-3", size: 1 }],
          }),
          release({
            tagName: "v0.2.0",
            publishedAt: "2026-07-01T00:00:00Z",
            assets: [
              { name: "Cognia_0.2.0_universal.dmg", url: "u-mac-2", size: 1 },
              { name: "Cognia_0.2.0_x64.msi", url: "u-win-2", size: 2 },
              { name: "cognia_0.2.0_amd64.AppImage", url: "u-lin-2", size: 3 },
              { name: "cognia-0.2.0.apk", url: "u-apk-2", size: 4 },
            ],
          }),
        ],
      }),
      RELEASES_URL
    )
    expect(state.hasRelease).toBe(true)
    expect(state.version).toBe("v0.3.0")
    expect(state.byPlatform.macos.map((a) => a.name)).toEqual(["Cognia_0.3.0_universal.dmg"])
    expect(state.platformVersions.macos).toBe("v0.3.0")
    expect(state.byPlatform.windows.map((a) => a.name)).toEqual(["Cognia_0.2.0_x64.msi"])
    expect(state.platformVersions.windows).toBe("v0.2.0")
    expect(state.byPlatform.android.map((a) => a.name)).toEqual(["cognia-0.2.0.apk"])
  })

  it("treats a release carrying only updater .app.tar.gz or CLI archives as having no app installer", () => {
    const state = releaseState(
      evidence({
        releases: [
          release({
            assets: [
              { name: "Cognia.app.tar.gz", url: "u1", size: 1 },
              { name: "cognia-agent-linux-x64.tar.gz", url: "u2", size: 2 },
            ],
          }),
        ],
      }),
      RELEASES_URL
    )
    expect(state.hasRelease).toBe(false)
  })
})

describe("groupChangelog & UTC consistency (W09)", () => {
  it("groups and sorts by UTC so month bucket always matches displayed UTC date", () => {
    // 2026-08-01T01:30:00+08:00 is 2026-07-31T17:30:00Z -> MUST bucket under 2026-07!
    const entries: ChangesetEntry[] = [
      { id: "tz-boundary", bump: "minor", summary: "A", date: "2026-08-01T01:30:00+08:00" },
      { id: "utc-aug", bump: "patch", summary: "B", date: "2026-08-01T00:10:00Z" },
      { id: "undated-item", bump: "patch", summary: "C", date: null },
    ]
    const groups = groupChangelog(entries)
    expect(groups.map((g) => g.key)).toEqual(["2026-08", "2026-07", "undated"])
    expect(groups[1].entries[0].id).toBe("tz-boundary")
    expect(formatDate(groups[1].entries[0].date)).toBe("2026-07-31")
  })
})

describe("reconcileUnreleasedChangesets (W04)", () => {
  it("drops changesets already recorded as shipped in a published release", () => {
    const changesets: ChangesetEntry[] = [
      { id: "shipped-one", bump: "minor", summary: "Shipped", date: "2026-07-01T00:00:00Z" },
      { id: "still-pending", bump: "patch", summary: "Pending", date: "2026-07-05T00:00:00Z" },
    ]
    const releases = [release({ tagName: "v1.0.0" })]
    const curated = [
      {
        version: "1.0.0",
        channel: "stable",
        releasedAt: "2026-07-02",
        status: "published",
        platforms: ["desktop"],
        title: { en: "1.0.0", zh: "1.0.0" },
        summary: { en: "s", zh: "s" },
        highlights: [],
        provenance: { tag: "v1.0.0", changesetIds: ["shipped-one"] },
      },
    ]
    expect(reconcileUnreleasedChangesets(changesets, releases, curated).map((e) => e.id)).toEqual([
      "still-pending",
    ])
  })
})

describe("bumpCounts", () => {
  it("counts each severity and ignores unrecognised values", () => {
    const entries = [
      { id: "a", bump: "minor", summary: "A", date: null },
      { id: "b", bump: "patch", summary: "B", date: null },
      { id: "c", bump: "major", summary: "C", date: null },
      { id: "d", bump: "nonsense", summary: "D", date: null },
    ] as unknown as ChangesetEntry[]
    expect(bumpCounts(entries)).toEqual({ major: 1, minor: 1, patch: 1 })
  })
})

describe("freshness & sourceFreshness (W05)", () => {
  it("tracks releases freshness independently of unrelated source failures", () => {
    const ev = evidence({
      errors: ["contributors: 503"],
      readAt: "2026-07-27T10:00:00.000Z",
      lastGoodReadAt: "2026-07-26T10:00:00.000Z",
      sources: {
        repo: { ok: true, lastGoodReadAt: "2026-07-27T10:00:00.000Z", error: null },
        contributors: { ok: false, lastGoodReadAt: "2026-07-26T10:00:00.000Z", error: "503" },
        releases: { ok: true, lastGoodReadAt: "2026-07-27T10:00:00.000Z", error: null },
      },
    })
    expect(freshness(ev)).toEqual({ date: "2026-07-26T10:00:00.000Z", stale: true })
    expect(sourceFreshness(ev, "releases")).toEqual({
      date: "2026-07-27T10:00:00.000Z",
      stale: false,
    })
    expect(sourceFreshness(ev, "contributors")).toEqual({
      date: "2026-07-26T10:00:00.000Z",
      stale: true,
    })
  })
})

describe("date formatting & monthAnchor", () => {
  it("formats dates and months across locales", () => {
    expect(formatDate("2026-07-26T10:00:00.000Z")).toBe("2026-07-26")
    expect(formatDate(null)).toBe("—")
    expect(formatMonth("2026-07", "en")).toBe("July 2026")
    expect(formatMonth("2026-07", "zh")).toBe("2026 年 7 月")
    expect(formatMonth("undated", "en")).toBe("Undated")
    expect(formatMonth("undated", "zh")).toBe("无日期")
    expect(monthAnchor("2026-07")).toBe("month-2026-07")
  })
})
