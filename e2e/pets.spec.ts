import { expect, test, type Page } from "@playwright/test"
import { readFile } from "node:fs/promises"
import { unzipSync, strFromU8 } from "fflate"
import { zh } from "../content/zh"
import { en } from "../content/en"

function button(page: Page, name: string) {
  return page.getByRole("main").getByRole("button", { name, exact: true })
}

async function download(page: Page, label: string, filename: string) {
  const pending = page.waitForEvent("download")
  await button(page, label).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe(filename)
  return readFile(await file.path())
}

async function checkPack(page: Page, label: string, id: string) {
  const files = unzipSync(await download(page, label + " ZIP", id + ".zip"))
  expect(Object.keys(files).sort()).toEqual(["pet.json", "spritesheet.png"])
  expect(JSON.parse(strFromU8(files["pet.json"]))).toMatchObject({
    id,
    spriteVersionNumber: 2,
    spritesheetPath: "spritesheet.png",
  })
  const bytes = Buffer.from(files["spritesheet.png"])
  expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1536, 2288])
}

test("chooses, animates, dresses and downloads the selected animal from the gallery", async ({
  page,
}) => {
  const c = zh.pets
  await page.goto("/zh/pets")
  await expect(page.locator(".site-boot")).toBeHidden()
  await button(page, c.names.dragon).click()
  const preview = page.locator("[data-pet-preview]")
  await expect(preview).toBeInViewport()
  await expect(preview).toHaveAccessibleName("龙 · 招手")
  await button(page, c.actions.love).click()
  await button(page, c.hats.wizard).click()
  await button(page, c.outfits.cape).click()
  await button(page, c.colors.mint).click()
  await expect(preview.locator('[data-hat="wizard"]')).toBeVisible()
  const paused = await preview.getAttribute("data-phase")
  await button(page, c.play).click()
  await expect.poll(() => preview.getAttribute("data-phase")).not.toBe(paused)
  await button(page, c.pause).click()
  await page.getByRole("slider", { name: "动作 · 喜欢" }).fill("605")
  await expect(preview).toHaveAttribute("data-phase", "0.605")
  const id = "cognia-dragon-wizard-cape-170"
  const svg = await download(page, c.still + " SVG", id + "-love.svg")
  expect(svg.toString()).toContain('data-hat="wizard"')
  expect(svg.toString()).toContain('data-outfit="cape"')
  expect(svg.toString()).toContain('data-action="love"')
  expect(svg.toString()).toContain("0.13 170")
  const png = await download(page, c.still + " PNG", id + "-love.png")
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1024, 1024])
  await checkPack(page, c.download, id)
  await expect(preview).toHaveAttribute("data-phase", "0.605")
})

test("previews the official sprite, supports new looks and keeps the original available", async ({
  page,
}) => {
  const c = en.pets
  await page.goto("/pets")
  await expect(page.locator(".site-boot")).toBeHidden()
  await button(page, c.official).click()
  const preview = page.locator("[data-pet-preview]")
  await expect(preview.locator("image")).toBeVisible()
  await button(page, c.actions.review).click()
  await button(page, c.hats.crown).click()
  await button(page, c.outfits.bow).click()
  await expect(preview.locator('[data-outfit="bow"]')).toBeVisible()
  await button(page, c.colors.rose).click()
  await expect(preview).toHaveAccessibleName("Nia · Read")
  await expect(preview.locator('[data-hat="crown"]')).toBeVisible()
  await expect(preview.locator("image")).toHaveAttribute("filter", /^url/)
  await checkPack(page, c.download, "cognia-nia-crown-bow-358")
  await expect(page.getByRole("link", { name: c.niaOriginal })).toHaveAttribute(
    "href",
    "/pets/nia/cognia-nia.zip"
  )
})
