import { expect, test } from "@playwright/test"
import { en } from "../content/en"
import { zh } from "../content/zh"
import { HTML_LANG, LOCALES, ROUTES, localePath } from "../lib/locale"

for (const locale of LOCALES) {
  for (const route of ROUTES) {
    test(`${locale} ${route} renders from the static export`, async ({ page }, testInfo) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))
      const response = await page.goto(localePath(locale, route))
      expect(response?.status()).toBe(200)
      await expect(page.locator("html")).toHaveAttribute("lang", HTML_LANG[locale])
      await expect(page.locator(".site-boot")).toBeHidden()
      const portrait = page.locator("header nav img")
      await expect(portrait).toHaveAttribute("src", "/apple-icon.png")
      await portrait.evaluate((image: HTMLImageElement) => image.decode())
      await expect(page.getByRole("main")).toBeVisible()
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href")
      expect(canonical).toMatch(/^https?:\/\//)
      expect(new URL(canonical!).pathname.replace(/\/$/, "") || "/").toBe(localePath(locale, route))
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
        .toBe(true)
      expect(errors).toEqual([])
      if (route === "/pets") {
        await expect(page.locator("main [data-pet-preview] svg")).toBeVisible()
        await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
          "content",
          new RegExp(`/og/pets-${locale}\\.png$`)
        )
      } else if (route !== "/") {
        const plate = page.locator("main .page-art img")
        await plate.evaluate((element: HTMLImageElement) => element.decode())
        await expect(plate).toHaveAttribute("loading", "eager")
        await expect(plate).toHaveCSS("animation-name", "none")
        await expect(plate).toBeVisible()
        const brokenTargets = await page
          .locator("main .chapter-link")
          .evaluateAll((links) =>
            links
              .filter((link) => !document.getElementById((link as HTMLAnchorElement).hash.slice(1)))
              .map((link) => link.textContent)
          )
        expect(brokenTargets).toEqual([])
      }
      if (route === "/")
        await page.screenshot({
          path: testInfo.outputPath(`${testInfo.project.name}-${locale}.png`),
        })
    })
  }
}

test("Product and the Nia download open the gallery in the current language", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator(".site-boot")).toBeHidden()
  const menu = page.getByRole("button", { name: en.nav.openMenu, exact: true })
  if (await menu.isVisible()) await menu.click()
  else await page.getByRole("button", { name: en.nav.productMenu.label, exact: true }).click()
  await page
    .locator(".nav-panel")
    .getByRole("link", { name: /Pet gallery/ })
    .click()
  await expect(page).toHaveURL(/\/pets$/)
  await expect(page.getByRole("heading", { level: 1, name: en.pets.title })).toBeVisible()

  await page.goto("/zh/download#nia")
  await page.locator("#nia").getByRole("link", { name: zh.download.nia.gallery }).click()
  await expect(page).toHaveURL(/\/zh\/pets$/)
  await expect(page.getByRole("heading", { level: 1, name: zh.pets.title })).toBeVisible()
})

test("the guide index and download actions land below the sticky bar", async ({ page }) => {
  await page.goto("/zh/product")
  const index = page.getByRole("navigation", { name: zh.common.onThisPage })
  await index.getByRole("link", { name: zh.product.sections[1].title }).click()
  const heading = page.locator("#agents h2")
  await expect(heading).toBeInViewport()
  expect(await heading.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(64)
  await page.goto("/download")
  const action = page.getByRole("main").locator(".download-primary")
  const anchor = await action.getAttribute("href")
  expect(["#build", "#installers"]).toContain(anchor)
  await action.click()
  await expect(page.locator(anchor!)).toBeInViewport()
  await expect(page.locator("#build pre").first()).toBeAttached()
  expect(
    await page
      .locator("#build pre")
      .evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth))
  ).toBe(true)
})

test("changelog search, clearing and release navigation work on the static export", async ({
  page,
}) => {
  await page.goto("/zh/changelog")
  const search = page.getByRole("search", { name: zh.changelog.searchLabel })
  const query = search.getByRole("searchbox")
  await query.fill("cognia")
  await expect(search.getByRole("listitem").first()).toBeVisible()
  await search.getByRole("button", { name: zh.changelog.clearFilters }).click()
  await expect(query).toHaveValue("")
  await page.goto("/zh/changelog/v0.1.0")
  await expect(page.getByRole("article").getByRole("heading", { level: 1 })).toBeVisible()
  await page.getByRole("link", { name: zh.changelog.backToChangelog }).click()
  await expect(page).toHaveURL(/\/zh\/changelog$/)
})

test("chapter art loads in the export and respects reduced motion", async ({ page }) => {
  await page.goto("/zh")
  const art = page.locator('main img[src^="/artwork/"]')
  await expect(art).toHaveCount(8)
  for (const image of await art.all()) {
    await image.scrollIntoViewIfNeeded()
    await image.evaluate((element: HTMLImageElement) => element.decode())
    await expect(image).toBeVisible()
    expect(await image.evaluate((element) => getComputedStyle(element).animationName)).toBe("none")
  }
  const commands = page.locator("#start pre")
  expect(await commands.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  const question = page.locator("#faq summary").first()
  await question.click()
  await expect(page.locator("#faq details").first()).toHaveAttribute("open", "")
})

test("language switching preserves the route and the selected theme", async ({ page }) => {
  await page.goto("/product")
  const open = page.getByRole("button", { name: en.nav.openMenu, exact: true })
  if (await open.isVisible()) await open.click()
  await page.getByRole("button", { name: en.nav.themeToggle, exact: true }).click()
  await page.getByRole("menuitemradio", { name: en.nav.themeDark, exact: true }).click()
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.getByRole("link", { name: en.nav.switchLanguageTo, exact: true }).click()
  await expect(page).toHaveURL(/\/zh\/product$/)
  await expect(page.locator("html")).toHaveAttribute("lang", HTML_LANG.zh)
  await expect(page.locator("html")).toHaveClass(/dark/)
  const openZh = page.getByRole("button", { name: zh.nav.openMenu, exact: true })
  if (await openZh.isVisible()) await openZh.click()
  await page.getByRole("link", { name: zh.nav.switchLanguageTo, exact: true }).click()
  await expect(page).toHaveURL(/\/product$/)
})

test("production preview applies redirects, real 404s and exported metadata", async ({
  request,
}) => {
  const redirect = await request.get("/en/product?from=test", { maxRedirects: 0 })
  expect(redirect.status()).toBe(301)
  expect(redirect.headers().location).toBe("/product?from=test")
  expect((await request.get("/not-a-real-page")).status()).toBe(404)
  const sitemap = await request.get("/sitemap.xml")
  expect(sitemap.status()).toBe(200)
  const xml = await sitemap.text()
  expect(xml).toMatch(/<loc>https?:\/\/[^/]+\/pets<\/loc>/)
  expect(xml).toMatch(/<loc>https?:\/\/[^/]+\/zh\/pets<\/loc>/)
  expect((await request.get("/robots.txt")).status()).toBe(200)
})

test.describe("normal motion", () => {
  test.use({ reducedMotion: "no-preference" })

  test("keeps both orbital rings centered and releases a stalled opening image", async ({
    page,
  }) => {
    const gate = Promise.withResolvers<void>()
    await page.route("**/artwork/workbench.webp", async (route) => {
      await gate.promise
      await route.continue()
    })
    try {
      await page.goto("/zh/product", { waitUntil: "domcontentloaded" })
      const boot = page.locator(".site-boot")
      await expect(boot.getByRole("status")).toHaveText(zh.nav.loading)
      const offsets = await boot.locator(".boot-dial g").evaluateAll((rings) =>
        rings.map((ring) => {
          const origin = (ring as SVGGElement).getScreenCTM()!
          const { x, y, width, height } = ring.closest("svg")!.getBoundingClientRect()
          return Math.hypot(origin.e - x - width / 2, origin.f - y - height / 2)
        })
      )
      expect(offsets).toHaveLength(2)
      for (const offset of offsets) expect(offset).toBeLessThan(1)
      await expect(boot).toBeHidden()
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    } finally {
      gate.resolve()
    }
  })

  test("allows early dismissal and only shows a thin scan for a pending route", async ({
    page,
  }) => {
    const gate = Promise.withResolvers<void>()
    await page.route(/\.txt(\?.*)?$/, async (route) => {
      await gate.promise
      await route.continue()
    })
    try {
      await page.goto("/product")
      const boot = page.locator(".site-boot")
      await expect(boot).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(boot).toHaveCount(0)
      await page.getByRole("link", { name: en.nav.brand, exact: true }).click()
      await expect(page.locator(".route-signal")).toBeAttached()
      await expect(boot).toHaveCount(0)
    } finally {
      gate.resolve()
    }
    await expect(page).toHaveURL("/")
    await expect(page.locator(".route-signal, .site-boot")).toHaveCount(0)
  })

  test("shows the static document without a loading overlay when scripts are unavailable", async ({
    browser,
    baseURL,
  }) => {
    const page = await browser.newPage({
      baseURL,
      javaScriptEnabled: false,
      reducedMotion: "no-preference",
    })
    try {
      await page.goto("/zh")
      await expect(page.locator(".site-boot")).toBeHidden()
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    } finally {
      await page.close()
    }
  })

  test("tapping the portrait dismisses the intro without following a hidden link", async ({
    page,
  }) => {
    await page.goto("/zh/plugins")
    await expect(page.locator(".boot-portrait")).toBeVisible()
    const { width, height } = page.viewportSize()!
    await page.mouse.click(width / 2, height * 0.45)
    await expect(page.locator(".site-boot")).toHaveCount(0, { timeout: 600 })
    await expect(page).toHaveURL("/zh/plugins")
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test("wide chapter navigation tracks movement in both directions", async ({ page }) => {
    await page.setViewportSize({ width: 1760, height: 900 })
    await page.goto("/zh")
    const rail = page.getByRole("navigation", { name: zh.nav.sectionIndexLabel })
    for (const chapter of ["workbench", "hero"] as const) {
      const link = rail.getByRole("link", { name: zh.home.sectionIndex[chapter] })
      await link.click()
      await expect(link).toHaveAttribute("aria-current", "location")
      await expect(page.locator(`#${chapter} h1, #${chapter} h2`).first()).toBeInViewport()
    }
  })

  test("scrolling into the chapter and back leaves the illustration in place", async ({ page }) => {
    await page.goto("/")
    const art = page.locator("#task [data-art] img")
    await expect(page.locator("html")).toHaveAttribute("data-scroll-behavior", "smooth")
    await expect(page.locator("#hero [data-art] img")).toHaveCSS(
      "animation-name",
      "focus-workbench"
    )
    await art.scrollIntoViewIfNeeded()
    await expect(art).toHaveCSS("opacity", "1")
    await page.locator("h1").scrollIntoViewIfNeeded()
    await art.scrollIntoViewIfNeeded()
    await expect(art).toHaveCSS("opacity", "1")
    await expect(art).toBeInViewport()
  })

  for (const route of ["/", "/plugins"]) {
    test(`${route} hydrates with animations enabled`, async ({ page }) => {
      const errors: string[] = []
      page.on("pageerror", (error) => errors.push(error.message))
      await page.goto(route)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await expect(page.locator(".site-boot")).toHaveCount(0)
      await expect(page.getByRole("main")).toBeInViewport()
      await page.getByRole("main").click({ position: { x: 5, y: 5 } })
      expect(errors).toEqual([])
    })
  }
})
