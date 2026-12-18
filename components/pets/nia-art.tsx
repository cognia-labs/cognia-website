import { useId } from "react"
import { Costume } from "./art/costume"
import { HatArt } from "./art"
import { atlasRows, portraits, type DownloadFrame } from "./model"

export const niaZip = "/pets/nia/cognia-nia.zip"
export type NiaSource = (cell: number) => string

/** Use the original pack as the single source for both the preview and the download.
 * Only extract a cell when it is used, so an exported SVG can stand on its own.
 */
export async function loadNia(signal: AbortSignal): Promise<NiaSource> {
  const [response, { unzipSync }] = await Promise.all([fetch(niaZip, { signal }), import("fflate")])
  if (!response.ok) throw new Error("Nia pack unavailable")
  const sheet = unzipSync(new Uint8Array(await response.arrayBuffer()))["spritesheet.webp"]
  const image = new Image()
  const url = URL.createObjectURL(new Blob([new Uint8Array(sheet)], { type: "image/webp" }))
  try {
    image.src = url
    await image.decode()
  } finally {
    URL.revokeObjectURL(url)
  }
  const canvas = document.createElement("canvas")
  canvas.width = 192
  canvas.height = 208
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Missing 2D canvas")
  const frames = new Map<number, string>()
  return (cell) => {
    const cached = frames.get(cell)
    if (cached) return cached
    context.clearRect(0, 0, 192, 208)
    context.drawImage(image, (cell % 8) * 192, Math.floor(cell / 8) * 208, 192, 208, 0, 0, 192, 208)
    const data = canvas.toDataURL()
    frames.set(cell, data)
    return data
  }
}

export function niaCell({ action, gaze, mirrored, phase }: DownloadFrame) {
  if (gaze !== undefined) return 72 + gaze
  if (action === "sleeping") return 6
  const row = mirrored && action === "walk" ? 2 : atlasRows.findIndex(([name]) => name === action)
  return row * 8 + Math.floor(phase * atlasRows[row][1])
}

// The side and sleeping poses have different head anchors from the front view.
function hatPosition(cell: number) {
  if (cell === 6) return "translate(62 83) rotate(-24)"
  const row = Math.floor(cell / 8)
  if (row === 1 || row === 2)
    return `translate(${row === 1 ? 116 : 76} ${[52, 56, 58, 58, 52, 54, 56, 56][cell % 8]}) rotate(${row === 1 ? 12 : -12})`
  if (row === 4) return `translate(96 ${[52, 41, 40, 40, 46][cell % 8]})`
  return "translate(96 48)"
}

export function NiaArt(props: DownloadFrame & { source: NiaSource }) {
  const id = "nia" + useId().replace(/[^a-z0-9]/gi, "")
  const cell = niaCell(props)
  const { hat, hue } = props.look
  const rotate = hue - portraits.nia[0]
  const hasHat = hat !== "none"
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="512"
      height="512"
      viewBox={hasHat ? "-24 -32 240 240" : "-8 0 208 208"}
      aria-hidden="true"
      data-species="nia"
      data-action={props.action}
    >
      {rotate !== 0 && (
        <defs>
          <filter id={id} colorInterpolationFilters="sRGB">
            {/* Use the cool channel as a mask to keep skin and the little gold star warm. */}
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -5 0 5 0 0"
              result="cool"
            />
            <feColorMatrix
              in="SourceGraphic"
              type="hueRotate"
              values={String(rotate)}
              result="tint"
            />
            <feComposite in="tint" in2="cool" operator="in" />
            <feComposite in2="SourceGraphic" operator="over" />
          </filter>
        </defs>
      )}
      <image
        href={props.source(cell)}
        width="192"
        height="208"
        filter={rotate !== 0 ? `url(#${id})` : undefined}
      />
      <Costume look={props.look} cell={cell} phase={props.phase} />
      {props.action === "sleeping" && (
        <path
          d="M0-13Q2-3 12 0Q2 2 0 13Q-2 2-12 0Q-2-3 0-13"
          fill="#ffdb73"
          stroke="#a07045"
          strokeWidth="1.25"
          transform={`translate(${153 + 11 * props.phase} ${76 - 44 * props.phase}) rotate(${45 * props.phase})`}
          opacity={Math.sin(Math.PI * props.phase)}
        />
      )}
      {hasHat && (
        <g transform={hatPosition(cell)}>
          <g transform="scale(2.38) translate(-20 -28)">
            <HatArt hat={hat} hue={hue} />
          </g>
        </g>
      )}
    </svg>
  )
}
