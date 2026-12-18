"use client"

import { useId, useMemo, type ReactNode } from "react"
import type { ArtProps, Hat as PetHat, Species } from "../model"
import { Cat, Fox, Rabbit, Dragon, Capybara, Chonk } from "./woodland"
import { Duck, Penguin, Owl, Turtle, Axolotl, Octopus } from "./coast"
import { BlobPet, Cactus, Mushroom, Robot, Ghost, Snail } from "./fantasy"
import { PetEyesGroup, PetMouth } from "./pet-face"
import {
  ink,
  Joint,
  Shell,
  Movement,
  type ArtProps as DrawingProps,
  type ShadeIds,
} from "./pet-art"
import { jointTracks } from "./joint-spec"
import { poseAt } from "./pose"
import { Costume } from "./costume"
import { Accents } from "./accents"

const ART = {
  duck: Duck,
  cat: Cat,
  rabbit: Rabbit,
  owl: Owl,
  penguin: Penguin,
  turtle: Turtle,
  fox: Fox,
  dragon: Dragon,
  axolotl: Axolotl,
  blob: BlobPet,
  cactus: Cactus,
  mushroom: Mushroom,
  capybara: Capybara,
  robot: Robot,
  ghost: Ghost,
  octopus: Octopus,
  snail: Snail,
  chonk: Chonk,
} satisfies Record<Species, (props: DrawingProps) => ReactNode>

const CX = 50
const edge = {
  stroke: ink,
  strokeWidth: 1.6,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const

function paletteFromHue(hue: number) {
  return {
    primary: `oklch(0.82 0.13 ${hue})`,
    secondary: `oklch(0.93 0.06 ${hue})`,
    accent: `oklch(0.6 0.17 ${(hue + 28) % 360})`,
  }
}

/** The gradients every shaded part reuses. */
function PetShadeDefs({ ids }: { ids: ShadeIds }) {
  return (
    <defs>
      <radialGradient id={ids.shine} cx="0.32" cy="0.22" r="0.62">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
        <stop offset="1" stopColor="#ffffff" stopOpacity={0} />
      </radialGradient>
      <linearGradient id={ids.shade} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.45" stopColor="#000000" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.16} />
      </linearGradient>
    </defs>
  )
}

/** A porcelain cap, gold seam and enamel star set into the pet's own colors. */
function PetEgg({ palette, ids }: { palette: ReturnType<typeof paletteFromHue>; ids: ShadeIds }) {
  const seam = "M18 49 Q24 58 32 49 Q40 61 50 51 Q60 61 68 49 Q76 58 82 49"
  return (
    <g data-pet-part="egg">
      {["left", "right"].map((side) => (
        <g key={side} transform={side === "left" ? undefined : "translate(100 0) scale(-1 1)"}>
          <path
            d="M22 49C14 48 8 37 2 40C-1 42 2 53 7 55Q3 61 13 64Q12 71 24 70Z"
            {...edge}
            strokeWidth={2.6}
            fill="#fff8ea"
          />
          <path d="M8 47 Q11 52 18 55L16 63L10 58L16 59Z" fill="#aadcf8" />
          <path d="M7 55L11 57M13 64L16 64" {...edge} />
        </g>
      ))}
      <Shell
        ids={ids}
        d="M18 49 C21 30 34 9 50 9 C66 9 79 30 82 49 C88 75 71 91 50 91 C29 91 12 75 18 49Z"
        fill={palette.primary}
      />
      <path
        d="M18 49 C21 30 34 9 50 9 C66 9 79 30 82 49 Q76 58 68 49 Q60 61 50 51 Q40 61 32 49 Q24 58 18 49Z"
        fill={palette.secondary}
        {...edge}
        strokeWidth={2.6}
      />
      <path
        d="M30 34 Q35 23 44 19"
        stroke="white"
        strokeWidth={5}
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="27" cy="41" r="2.3" fill="white" />
      <path
        d="M63 24Q77 46 55 52Q61 55 68 49Q76 57 81 48Q77 33 63 24Z"
        fill={palette.accent}
        opacity=".22"
      />
      <path d="M54 22L57 29L63 32L57 35L54 42L51 35L45 32L51 29Z" fill={palette.accent} />
      <path d="M54 27L55 31L59 32L55 33L54 37L53 33L49 32L53 31Z" fill="#fff" />
      <path d="M30 75Q57 87 76 66Q63 98 30 75Z" fill={palette.accent} opacity=".5" />
      <path
        d="M25 61 Q26 67 31 70"
        stroke="white"
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="69" cy="64" r="3" fill={palette.secondary} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={seam} stroke={ink} strokeWidth={6} />
        <path d={seam} stroke="#ffcd65" strokeWidth={2.8} />
      </g>
      <path
        d="M50 40L55 50L66 52L58 60L60 71L50 66L40 71L42 60L34 52L45 50Z"
        fill="#ffb038"
        {...edge}
        strokeWidth={2.6}
      />
      <path d="M50 43L54 51L63 53L56 58L57 66L50 62L43 66L44 58L37 53L46 51Z" fill="#ffe78e" />
      <circle cx="50" cy="56" r="5" fill="#71eafa" {...edge} />
      <circle cx="48.5" cy="54.5" r="1.8" fill="white" />
    </g>
  )
}

function Hat({ hat, accent, top }: { hat: PetHat; accent: string; top: number }) {
  // Hats sit on the head, sunk a touch into it rather than hovering over it.
  const topY = top + 2
  switch (hat) {
    case "none":
      return null
    case "crown":
      return (
        <g>
          <path
            data-pet-part="hat"
            data-hat="crown"
            d={`M ${CX - 11} ${topY} l -2 -12 l 8 6 l 5 -10 l 5 10 l 8 -6 l -2 12 q -11 3 -22 0 z`}
            fill="#ffce50"
            {...edge}
          />
          <path d={`M40 ${topY - 2} q10 2 20 0`} fill="none" stroke="#f49035" strokeWidth="2" />
          <path d={`M50 ${topY - 8} l3 4 -3 3 -3 -3Z`} fill="#ff5f76" stroke="#fff4c5" />
        </g>
      )
    case "tophat":
      return (
        <g
          data-pet-part="hat"
          data-hat="tophat"
          transform={`translate(50 ${topY})`}
          fill="#565078"
          {...edge}
        >
          <path d="M-8 0 -10 -14 Q0 -17 10 -14 L8 0Z" />
          <path d="M-8 -6 Q0 -4 8 -6 L8 -1H-8" stroke="none" fill={accent} />
          <path d="M-6 -12v4" stroke="#ada1d6" />
          <path d="M-14 -2 Q0 -1 14 -2 Q17 3 0 3 T-14 -2Z" />
        </g>
      )
    case "propeller":
      return (
        <g data-pet-part="hat" data-hat="propeller" transform={`translate(50 ${topY})`} {...edge}>
          <path d="M-12 0 A12 10 0 0 1 12 0 Q0 3 -12 0Z" fill={accent} />
          <path d="M-4 0Q-5 -6 0 -9Q5 -6 4 0" fill="#ffd464" stroke="none" />
          <path d="M0 -10V-15" />
          <Joint part="rotor" x={0} y={-15}>
            <path d="M0 -15 C-17 -24 -17 -10 0 -15Z" fill="#62e4ee" />
            <path d="M0 -15 C17 -6 17 -20 0 -15Z" fill="#ff8469" />
          </Joint>
          <circle cy="-15" r="2.1" fill="#ffe26d" />
        </g>
      )
    case "halo":
      return (
        <g data-pet-part="hat" data-hat="halo" transform={`translate(50 ${topY - 9})`}>
          <ellipse rx={13} ry={4} fill="none" stroke="#d68538" strokeWidth={4} />
          <ellipse cy={-0.6} rx={13} ry={4} fill="none" stroke="#ffeb82" strokeWidth={2.6} />
          <path d="M9 -8L10 -5L13 -4L10 -3L9 0L8 -3L5 -4L8 -5Z" fill="#fffdeb" />
        </g>
      )
    case "wizard":
      return (
        <g data-pet-part="hat" data-hat="wizard" transform={`translate(50 ${topY})`} {...edge}>
          <path d="M-11 -1Q-5 -20 8 -17L5 -12L12 -1Z" fill="#8170e9" />
          <path d="M-14 -2Q0 -4 14 -2Q16 2 0 2T-14 -2Z" fill="#54439c" />
          <path
            d="M0 -13L1.4 -10L5 -9L2 -7L3 -4L0 -6L-3 -4L-2 -7L-5 -9L-1.4 -10Z"
            stroke="none"
            fill="#ffe26d"
          />
        </g>
      )
    case "beanie":
      return (
        <g data-pet-part="hat" data-hat="beanie" transform={`translate(50 ${topY})`} {...edge}>
          <circle cy="-13" r="3.5" fill="#fff1d8" />
          <path d="M-12 0A12 12 0 0 1 12 0Z" fill={accent} />
          <path
            d="M-4 -5Q-4 -9 -1 -11M4 -5Q4 -9 1 -11"
            stroke="white"
            strokeOpacity=".55"
            fill="none"
          />
          <rect x="-14" y="-4" width="28" height="6" rx="3" fill="#fff1d8" />
        </g>
      )
    case "tinyduck":
      return (
        <g data-pet-part="hat" data-hat="tinyduck" transform={`translate(50 ${topY})`} {...edge}>
          <path d="M-9 -7Q-4 -4 -2 -7C-2 -17 12 -16 9 -6C12 4 -12 6 -9 -7Z" fill="#ffd24a" />
          <path d="M8 -9L13 -7L8 -6Z" fill="#ff8c27" strokeWidth="1" />
          <circle cx="5" cy="-10" r="1.15" stroke="none" fill={ink} />
          <path d="M-5 -4Q-4 0 1 -3" fill="#fff2a8" stroke="#e99226" />
        </g>
      )
  }
}

export function HatArt({ hat, hue }: { hat: PetHat; hue: number }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="40"
      height="40"
      viewBox="30 2 40 40"
      aria-hidden="true"
    >
      {hat === "none" ? (
        <g fill="none" stroke="currentColor" strokeWidth={2.3}>
          <circle cx="50" cy="22" r="11" />
          <path d="M42 30L58 14" />
        </g>
      ) : (
        <Hat hat={hat} accent={paletteFromHue(hue).accent} top={28} />
      )}
    </svg>
  )
}

/** A single self-contained frame shared by the page, still exports and sprite sheet. */
export function PetArt({ look, action, phase, gaze, mirrored }: ArtProps) {
  const { species, hue, hat } = look
  const palette = paletteFromHue(hue)
  const Art = ART[species]
  const base = `pet-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`
  const ids = { shine: `${base}-shine`, shade: `${base}-shade` }
  const tracks = useMemo(() => jointTracks(species, action), [species, action])
  const { transform, eyes, mouth, blink, shadow } = poseAt(species, action, phase)
  const angle = gaze === undefined ? 0 : (gaze * Math.PI) / 8
  const dx = gaze === undefined ? 0 : +(2.2 * Math.sin(angle)).toFixed(3)
  const dy = gaze === undefined ? 0 : +(-1.4 * Math.cos(angle)).toFixed(3)
  const face = (
    <g transform="translate(0 -4)">
      <g data-pet-part="gaze" transform={`translate(${dx} ${dy})`}>
        <g transform={`translate(50 50) scale(1 ${blink}) translate(-50 -50)`}>
          <PetEyesGroup kind={eyes} />
        </g>
        <g transform="translate(50 59) scale(.65) translate(-50 -66)">
          <PetMouth shape={mouth} />
        </g>
      </g>
    </g>
  )
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="512"
      height="512"
      viewBox="-14 -20 128 128"
      aria-hidden="true"
      data-species={species}
      data-action={action}
    >
      <PetShadeDefs ids={ids} />
      <g transform={mirrored ? "translate(100 0) scale(-1 1)" : undefined}>
        <ellipse
          data-pet-part="shadow"
          cx={50}
          cy={92}
          rx={22 * shadow}
          ry={5}
          fill="#00000022"
          opacity={shadow}
        />
        <g data-pet-part="body" transform={transform}>
          {action === "egg" ? (
            <PetEgg ids={ids} palette={palette} />
          ) : (
            <Movement value={{ tracks, phase }}>
              <Joint part="balance" x={50} y={84}>
                <Art
                  dressed={!!look.outfit && look.outfit !== "classic"}
                  ids={ids}
                  p={palette.primary}
                  s={palette.secondary}
                  a={palette.accent}
                  face={face}
                  hat={
                    hat === "none" ? null : (
                      <Hat
                        hat={hat}
                        accent={palette.accent}
                        top={species === "mushroom" ? 20 : 28}
                      />
                    )
                  }
                />
                <Costume look={look} phase={phase} />
              </Joint>
            </Movement>
          )}
        </g>
        <Accents action={action} phase={phase} />
      </g>
    </svg>
  )
}
