import { Blob as NodeBlob } from "node:buffer"
import { strFromU8, unzipSync } from "fflate"
import type { DownloadFrame } from "@web/components/pets/model"
import { createPetDownload } from "./download"

const frame: DownloadFrame = {
  look: { species: "cat", hat: "wizard", hue: 207 },
  action: "wave",
  phase: 0.37,
}
const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#cdf" d="M0 0h20v20Z"/></svg>'
const render = jest.fn((_pose: DownloadFrame) => svg)
const drawImage = jest.fn()
const rasterBytes = Uint8Array.of(137, 80, 78, 71)
const originalBlob = window.Blob

beforeEach(() => {
  // jsdom's Blob doesn't implement arrayBuffer() or text().
  Object.assign(window, { Blob: NodeBlob })
})
afterEach(() => {
  Object.assign(window, { Blob: originalBlob })
  jest.restoreAllMocks()
})

function stubRasterizer(width = 100, height = 100) {
  const decode = jest.fn(async () => {})
  jest
    .spyOn(window, "Image")
    .mockImplementation(
      () => ({ naturalWidth: width, naturalHeight: height, decode }) as unknown as HTMLImageElement
    )
  jest
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D)
  const dimensions: number[] = []
  jest.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (
    this: HTMLCanvasElement,
    done,
    type
  ) {
    dimensions.push(this.width, this.height)
    done(new Blob([rasterBytes], { type }))
  })
  return { dimensions, decode }
}

it("keeps the exact displayed pose as a standalone SVG without rasterizing", async () => {
  const { filename, blob } = await createPetDownload("svg", frame, render, "猫")
  expect(filename).toBe("cognia-cat-wizard-207-wave.svg")
  expect(blob.type).toBe("image/svg+xml")
  expect(await blob.text()).toBe(svg)
  expect(render.mock.calls).toEqual([[frame]])
})

it("contains a taller portrait in a transparent square PNG without stretching", async () => {
  const { dimensions } = stubRasterizer(96, 128)
  const nia = { ...frame, look: { ...frame.look, species: "nia" as const } }
  const { filename, blob } = await createPetDownload("png", nia, render, "Nia")
  expect(filename).toBe("cognia-nia-wizard-207-wave.png")
  expect(blob.type).toBe("image/png")
  expect(dimensions).toEqual([1024, 1024])
  expect(render.mock.calls).toEqual([[nia]])
  expect(drawImage).toHaveBeenCalledWith(
    expect.objectContaining({ src: expect.stringContaining(encodeURIComponent(svg)) }),
    128,
    0,
    768,
    1024
  )
})

it("builds a v2 ZIP with two root files, all nine action rows and sixteen stationary gaze directions", async () => {
  const { dimensions } = stubRasterizer()
  const { filename, blob } = await createPetDownload("zip", frame, render, "星空猫")
  expect(filename).toBe("cognia-cat-wizard-207.zip")
  expect(blob.type).toBe("application/zip")
  const entries = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  expect(Object.keys(entries).sort()).toEqual(["pet.json", "spritesheet.png"])
  expect(JSON.parse(strFromU8(entries["pet.json"]))).toEqual({
    id: "cognia-cat-wizard-207",
    displayName: "星空猫",
    description: expect.stringContaining("星空猫"),
    spriteVersionNumber: 2,
    spritesheetPath: "spritesheet.png",
  })
  expect(entries["spritesheet.png"]).toEqual(rasterBytes)
  expect(dimensions).toEqual([1536, 2288])
  expect(drawImage).toHaveBeenCalledTimes(73)
  const rows = ["idle", "walk", "walk", "wave", "happy", "sad", "waiting", "working", "review"]
  const counts = [6, 8, 8, 4, 5, 8, 6, 6, 6, 8, 8]
  const poses = render.mock.calls.map(([pose]) => pose)
  let index = 0
  counts.forEach((count, row) => {
    for (let column = 0; column < count; column++) {
      const pose = poses[index]
      expect(pose.look).toEqual(frame.look)
      expect(pose.action).toBe(rows[row] ?? "idle")
      expect(pose.phase).toBe(row < 9 ? column / count : 0)
      expect(Boolean(pose.mirrored)).toBe(row === 2)
      expect(pose.gaze).toBe(row < 9 ? undefined : (row - 9) * 8 + column)
      expect(drawImage.mock.calls[index].slice(1)).toEqual([column * 192, row * 208 + 8, 192, 192])
      index++
    }
  })
})

it("aborts without writing an incomplete pack when a frame cannot decode", async () => {
  const { decode, dimensions } = stubRasterizer()
  decode.mockRejectedValueOnce(new Error("Invalid SVG"))
  await expect(createPetDownload("zip", frame, render, "Cat")).rejects.toThrow("Invalid SVG")
  expect(dimensions).toEqual([])
  expect(drawImage).not.toHaveBeenCalled()
})

it("rejects when the browser cannot allocate a canvas or encode a PNG", async () => {
  stubRasterizer()
  jest.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValueOnce(null)
  await expect(createPetDownload("png", frame, render, "Cat")).rejects.toThrow(/canvas/i)
  jest.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementationOnce((done) => done(null))
  await expect(createPetDownload("png", frame, render, "Cat")).rejects.toThrow(/png/i)
})

it("distinguishes outfits with identical hats and palettes when installed together", async () => {
  stubRasterizer()
  const variant = { ...frame, look: { ...frame.look, outfit: "cape" as const } }
  const { filename, blob } = await createPetDownload("zip", variant, render, "猫")
  expect(filename).toBe("cognia-cat-wizard-cape-207.zip")
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()))
  expect(JSON.parse(strFromU8(files["pet.json"])).id).toBe("cognia-cat-wizard-cape-207")
  expect(render.mock.calls.every(([pose]) => pose.look.outfit === "cape")).toBe(true)
})
