import { createContext, useContext, type ReactNode } from "react"
import { rotor, type JointName, type Tracks } from "./joint-spec"

export interface ShadeIds {
  shade: string
  shine: string
}

export const Movement = createContext<{ tracks: Tracks; phase: number }>({ tracks: {}, phase: 0 })

// Sample a single instant so paused previews, transparent images and packed
// animation frames never depend on the browser's animation clock.
export function sample(values: readonly number[], phase: number) {
  const t = phase * (values.length - 1)
  const i = Math.floor(t)
  const u = t - i
  const from = values[i]
  return from + ((values[i + 1] ?? from) - from) * u * u * (3 - 2 * u)
}

function pivot(track: typeof rotor, x: number, y: number, phase: number) {
  const at = (axis: keyof (typeof rotor)[number]) =>
    +sample(
      track.map((point) => point[axis]),
      phase
    ).toFixed(4)
  const angle = at("angle")
  const dx = at("x"),
    dy = at("y")
  const sx = at("sx"),
    sy = at("sy")
  if (!angle && !dx && !dy && sx === 1 && sy === 1) return
  return `translate(${x + dx} ${y + dy}) rotate(${angle}) scale(${sx} ${sy}) translate(${-x} ${-y})`
}

export const ink = "#353049"

export interface ArtProps {
  /** Primary coat, light markings and deep accent from the saved palette. */
  p: string
  s: string
  a: string
  ids: ShadeIds
  face: ReactNode
  hat: ReactNode
  dressed?: boolean
}

/** Pivots are in the drawing's 100-unit coordinate space, including for nested joints. */
export function Joint({
  part,
  x,
  y,
  children,
}: {
  part: JointName
  x: number
  y: number
  children: ReactNode
}) {
  const { tracks, phase } = useContext(Movement)
  const frames = part === "rotor" ? rotor : tracks[part]
  return (
    <g data-joint={part} transform={frames ? pivot(frames, x, y, phase) : undefined}>
      {children}
    </g>
  )
}

/** Silhouettes share the same light source without filters or per-part gradients. */
export function Shell({
  d,
  fill,
  ids,
  part,
}: {
  d: string
  fill: string
  ids: ShadeIds
  part?: string
}) {
  return (
    <>
      <path data-pet-part={part} d={d} fill={fill} />
      <path d={d} fill={`url(#${ids.shade})`} />
      <path d={d} fill={`url(#${ids.shine})`} />
      <path
        d={d}
        fill="none"
        stroke={ink}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </>
  )
}

// Mirror the paths inside the right joint so both pivots remain in world coordinates.
export function Pair({
  part,
  x,
  y,
  children,
}: {
  part: "wing" | "arm" | "foot" | "ear"
  x: number
  y: number
  children: ReactNode
}) {
  return (
    <>
      <Joint part={`${part}L`} x={x} y={y}>
        {children}
      </Joint>
      <Joint part={`${part}R`} x={100 - x} y={y}>
        <g transform="translate(100 0) scale(-1 1)">{children}</g>
      </Joint>
    </>
  )
}
