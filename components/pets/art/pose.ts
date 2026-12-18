import type { Action, Species } from "../model"
import type { PetEyes, PetMouthShape } from "./pet-face"
import { sample } from "./pet-art"

interface Body {
  scale?: number[]
  y?: number[]
  x?: number[]
  rotate?: number[]
}

interface Pose extends Body {
  eyes?: PetEyes
  mouth?: PetMouthShape
}

const idle = { scale: [1, 1.04, 1], y: [0, -2, 0] }

// Preserve the skin's key poses while keeping the full gesture within a
// single transparent sprite tile. Each stride spans two weight transfers.
const poses: Record<Exclude<Action, "walk">, Pose> = {
  idle,
  legend: idle,
  wave: { mouth: "grin", rotate: [0, -12, 12, -8, 0] },
  happy: { eyes: "wink", mouth: "grin", scale: [1, 1.06, 1], y: [0, -12, 0, -7, 0] },
  fed: { mouth: "open", scale: [1, 1.12, 0.96, 1] },
  petted: { eyes: "wink", scale: [1, 0.9, 1.04, 1], y: [0, 2, 0] },
  thinking: { mouth: "o", scale: [1, 1.02, 1], y: [0, -1, 0], rotate: [-2, 2, -2] },
  climbing: {
    eyes: "wide",
    mouth: "o",
    scale: [1, 1.04, 1],
    y: [0, -2, 0],
    x: [-1, 1, -1],
    rotate: [-5, 5, -5],
  },
  held: { eyes: "wide", mouth: "o", y: [-4], rotate: [4, -4, 4] },
  land: { eyes: "wide", mouth: "o", scale: [1, 1.13, 0.89, 1.06, 1], y: [0, 2, 3, 0, 0] },
  love: { eyes: "star", scale: [1, 1.06, 1], y: [0, -4, 0], rotate: [0, -6, 6, -4, 0] },
  sleeping: { eyes: "sleepy", mouth: "neutral", scale: [1, 1.05, 1], y: [0, 1, 0] },
  egg: { rotate: [-3, 3, -3] },
  hatch: {
    eyes: "star",
    mouth: "open",
    scale: [1, 1.1, 0.96, 1.05, 1],
    y: [0, -6, 0, -3, 0],
    rotate: [0, -8, 8, -4, 0],
  },
  levelUp: { eyes: "star", mouth: "grin", scale: [1, 1.07, 1], y: [0, -10, 0] },
  evolving: { eyes: "star", mouth: "open", scale: [1, 1.02, 0.8, 1.02, 1], rotate: [0, 360] },
  surprised: { eyes: "wide", mouth: "o", scale: [1, 1.07, 1], y: [0, -6, 0] },
  sad: { eyes: "sleepy", mouth: "frown", scale: [1, 0.98, 1], y: [0, 1, 0] },
  waiting: { eyes: "wide", mouth: "o", y: [0, -3, 0] },
  review: { eyes: "wide", mouth: "neutral", rotate: [-4, 4, -4] },
  working: { mouth: "neutral", y: [0, -1, 0, -1, 0], rotate: [-2, 2, -2] },
}

function gait(species: Species): Pose {
  switch (species) {
    case "rabbit":
    case "blob":
      return { scale: [1, 0.96, 1.03, 1.01, 1], y: [0, 1, -8, -5, 0], x: [0], rotate: [0, 3, 0] }
    case "snail":
    case "turtle":
      return { scale: [1, 1.01, 1], y: [0, -0.5, 0], x: [0, 1, 0], rotate: [0, 1, 0] }
    case "ghost":
    case "octopus":
      return { scale: [1, 1.025, 1], y: [0, -4, 0], x: [0], rotate: [0, -2, 0] }
    case "duck":
    case "penguin":
      return { scale: [1, 1.02, 1], y: [0, -2, 0], x: [0], rotate: [0, 4, 0] }
    case "robot":
      return { scale: [1], y: [0, -2, -2, 0], x: [0], rotate: [0, 1.5, 0] }
    default:
      return { scale: [1, 1.02, 1], y: [0, -2.8, 0], x: [0], rotate: [0, 1, 0] }
  }
}

export function poseAt(species: Species, action: Action, phase: number) {
  const pose = action === "walk" ? gait(species) : poses[action]
  const t = action === "walk" || action === "climbing" ? (phase * 2) % 1 : phase
  const x = pose.x ? +sample(pose.x, t).toFixed(3) : 0
  const y = pose.y ? +sample(pose.y, t).toFixed(3) : 0
  const rotate = pose.rotate ? +sample(pose.rotate, t).toFixed(3) : 0
  const scale = pose.scale ? +sample(pose.scale, t).toFixed(4) : 1
  const pivot = action === "egg" ? 92 : 50
  const blinkTime = (phase - 0.79) / 0.08
  const blinking = action === "idle" || action === "legend" || action === "working"
  return {
    eyes: pose.eyes ?? "dot",
    mouth: pose.mouth ?? "smile",
    transform: `translate(${50 + x} ${pivot + y}) rotate(${rotate}) scale(${scale}) translate(-50 ${-pivot})`,
    shadow: action === "held" ? 0.45 : 1 + Math.min(y, 0) * 0.032,
    blink:
      blinking && blinkTime > 0 && blinkTime < 1 ? +sample([1, 0.08, 1], blinkTime).toFixed(3) : 1,
  }
}
