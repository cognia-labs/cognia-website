import { strToU8, zipSync } from "fflate"
import { atlasRows, type DownloadFrame } from "@web/components/pets/model"

const CELL_WIDTH = 192
const CELL_HEIGHT = 208
const COLUMNS = 8
const SNAPSHOT_SIZE = 1024

type RenderFrame = (pose: DownloadFrame) => string

async function makePng(frame: DownloadFrame, render: RenderFrame, atlas: boolean) {
  const width = atlas ? CELL_WIDTH : SNAPSHOT_SIZE
  const height = atlas ? CELL_HEIGHT : SNAPSHOT_SIZE
  const canvas = document.createElement("canvas")
  canvas.width = atlas ? COLUMNS * width : width
  canvas.height = atlas ? (atlasRows.length + 2) * height : height
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas is unavailable")

  const draw = async (pose: DownloadFrame, column: number, row: number) => {
    // Decoding inline SVGs can stay in a single task. Let the UI paint between rows.
    if (column === 0 && row > 0 && !document.hidden) {
      await new Promise((resolve) => window.setTimeout(resolve, 0))
    }
    const image = new Image()
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(render(pose))}`
    await image.decode()
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight)
    const w = image.naturalWidth * scale
    const h = image.naturalHeight * scale
    ctx.drawImage(image, column * width + (width - w) / 2, row * height + (height - h) / 2, w, h)
  }

  try {
    if (atlas) {
      const { look } = frame
      // The v2 importer plays rows on a fixed grid. Leave unused cells transparent.
      for (const [row, [action, count]] of atlasRows.entries()) {
        for (let col = 0; col < count; col++) {
          await draw({ look, action, phase: col / count, mirrored: row === 2 }, col, row)
        }
      }
      // Hold the body still across the two clockwise gaze rows.
      for (let gaze = 0; gaze < 16; gaze++) {
        await draw(
          { look, action: "idle", phase: 0, gaze },
          gaze % COLUMNS,
          atlasRows.length + Math.floor(gaze / COLUMNS)
        )
      }
    } else {
      await draw(frame, 0, 0)
    }

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error("PNG encoding failed"))
      }, "image/png")
    })
  } finally {
    // Release the large backing store before another mobile download.
    canvas.width = 0
  }
}

/** A snapshot captures the displayed pose. A pack always contains the full v2 action set. */
export async function createPetDownload(
  format: "zip" | "png" | "svg",
  frame: DownloadFrame,
  render: RenderFrame,
  name: string
): Promise<{ blob: Blob; filename: string }> {
  const { species, hat, hue, outfit = "classic" } = frame.look
  const style = outfit === "classic" ? hat : hat + "-" + outfit
  const id = `cognia-${species}-${style}-${Math.round(hue)}`
  if (format !== "zip") {
    const blob =
      format === "svg"
        ? new Blob([render(frame)], { type: "image/svg+xml" })
        : await makePng(frame, render, false)
    return { blob, filename: `${id}-${frame.action}.${format}` }
  }

  const sheet = await makePng(frame, render, true)
  const manifest = {
    id,
    displayName: name,
    description: `${name} · Cognia · ${hue}°`,
    spriteVersionNumber: 2,
    spritesheetPath: "spritesheet.png",
  }
  // PNG is already compressed. Store it directly to avoid a second encoding pass.
  const zip = zipSync(
    {
      "pet.json": strToU8(JSON.stringify(manifest, null, 2)),
      [manifest.spritesheetPath]: new Uint8Array(await sheet.arrayBuffer()),
    },
    { level: 0 }
  )
  return { blob: new Blob([zip], { type: "application/zip" }), filename: `${id}.zip` }
}
