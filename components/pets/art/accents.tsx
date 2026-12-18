import type { Action } from "../model"
import { sample } from "./pet-art"

const gold = "#ffcf55"
const ice = "#89efff"
const outline = { stroke: "#493351", strokeWidth: 1.4, strokeLinejoin: "round" } as const
const glint = "M0 -6 q1 5 5 6 q-4 1 -5 6 q-1 -5 -5 -6 q4 -1 5 -6Z"

// Stagger each burst within the same timeline as its gesture.
function beat(phase: number, delay: number, duration: number) {
  return Math.min(1, Math.max(0, (phase - delay) / duration))
}
function fade(t: number) {
  return sample([0, 1, 1, 0], t)
}

export function Accents({ action, phase }: { action: Action; phase: number }) {
  switch (action) {
    case "legend":
      return (
        <g data-pet-vfx="aura">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="#fbbf24"
            strokeLinecap="round"
            strokeWidth="1.6"
            strokeDasharray="45 6 3 16.7"
            strokeDashoffset="22.5"
            opacity={sample([0.36, 0.78, 0.36], phase)}
          />
          <g transform={`rotate(${phase * 360} 50 50)`}>
            {Array.from({ length: 5 }, (_, i) => {
              const a = (i * Math.PI * 2) / 5 - 0.2
              return (
                <path
                  key={i}
                  data-pet-vfx="mote"
                  d={glint}
                  transform={`translate(${50 + Math.cos(a) * 45} ${50 + Math.sin(a) * 45}) scale(.68)`}
                  fill={i % 2 ? "#fff6d5" : "#fbbf24"}
                  stroke={i % 2 ? "#fbbf24" : "#72516a"}
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              )
            })}
          </g>
        </g>
      )
    case "love":
    case "petted":
      return [
        [14, 38, 0, 0.64],
        [85, 34, 0.16, 0.7],
        [27, 28, 0.4, 0.58],
      ]
        .slice(0, action === "love" ? 3 : 2)
        .map(([x, y, delay, length], i) => {
          const t = beat(phase, delay, length)
          const dir = x < 50 ? -1 : 1
          return (
            <g
              key={x}
              data-pet-vfx="heart"
              opacity={fade(t)}
              transform={`translate(${x + dir * sample([0, 3, 1, 3], t)} ${y - t * 21}) rotate(${dir * sample([0, 15, 3, 10], t)}) scale(${sample([0.4, 1.08, 1, 0.85], t) * (i === 2 ? 0.74 : 1)})`}
            >
              <path
                d="M0 7 C-16 -3 -5 -11 0 -5 c5 -6 16 2 0 12Z"
                fill={i === 2 ? "#ff997d" : "#ff5881"}
                {...outline}
              />
              <path
                d="M-5 -2q.3 -2.6 2.6 -2.2"
                fill="none"
                stroke="#fff6ef"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          )
        })
    case "sleeping":
      return [0, 0.5].map((delay) => {
        const t = (phase * 2 + delay) % 1
        return (
          <g
            key={delay}
            data-pet-vfx="zzz"
            opacity={fade(t)}
            transform={`translate(${81 + sample([0, 6, 3, 7], t)} ${35 - 27 * t}) rotate(${sample([-11, 4, -12, 2], t)}) scale(${0.6 + 0.54 * t})`}
          >
            <path d="M-5 -6H5Q8 -6 6 -3L0 3H6V6H-5Q-8 6 -6 3L0 -3H-5Z" fill={ice} {...outline} />
            <path d="M-7 -12l.9 2.3L-4 -9l-2.1.7L-7 -6l-.9-2.3L-10 -9l2.1-.7Z" fill={gold} />
          </g>
        )
      })
    case "fed":
      return [44, 52, 58].map((x, i) => {
        const t = beat(phase, i * 0.19, 0.62)
        return (
          <path
            key={x}
            data-pet-vfx="crumb"
            d="M0 -2l2.6 1.4-.6 3-3.4.3-1.2-3Z"
            fill="#ffc06a"
            stroke="#925235"
            strokeWidth="1.1"
            opacity={fade(t)}
            transform={`translate(${x + (x - 50) * 1.35 * t} ${66 + sample([0, -2, 6, 16], t)}) rotate(${125 * t})`}
          />
        )
      })
    case "surprised":
      return (
        <g
          data-pet-vfx="exclaim"
          opacity={fade(phase)}
          transform={`translate(14 23) rotate(${sample([6, -15, -9, -10], phase)}) scale(${sample([0.4, 1.15, 1, 1], phase)}) translate(-14 -23)`}
        >
          <path d="M12 26L10 16Q10 12 14 12T18 16L16 26Z" fill={gold} {...outline} />
          <circle cx={14} cy={31} r="2.8" fill={gold} {...outline} />
          <path d="M12.5 18V16" stroke="#fff8dd" strokeWidth="2" strokeLinecap="round" />
        </g>
      )
    case "land":
      return [27, 73, 34, 66].map((x, i) => {
        const t = beat(phase, i < 2 ? 0 : 0.25, i < 2 ? 0.8 : 0.7)
        const dir = x < 50 ? -1 : 1
        return (
          <path
            key={x}
            data-pet-vfx="dust"
            d="M-5 2c-5 0-5-6-1-6 0-6 9-6 10-1 6-1 6 7 1 7Z"
            fill="#ffedc4"
            stroke="#9b716c"
            strokeWidth="1.3"
            opacity={fade(t)}
            transform={`translate(${x + dir * 17 * t} ${90 + sample([0, -1, -3, -7], t)}) scale(${sample([0.5, 1, 1, 0.3], t) * (i < 2 ? 1 : 0.65)})`}
          />
        )
      })
    case "levelUp":
      return (
        <>
          {[0, 0.34].map((delay) => {
            const t = beat(phase, delay, 0.63)
            return (
              <g
                key={delay}
                data-pet-vfx="levelup-ring"
                opacity={fade(t)}
                transform={`translate(50 ${88 + sample([0, 0, -3, -5], t)}) scale(${sample([0.5, 0.9, 1.06, 1.14], t)})`}
              >
                <ellipse
                  rx="39"
                  ry="7"
                  fill="none"
                  stroke={delay ? "#ffac3c" : gold}
                  strokeWidth="2.4"
                />
                <path
                  d="M-30 0l-4 -7 -4 7m68 0 4 -7 4 7"
                  stroke="#fff6d2"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </g>
            )
          })}
          <path
            data-pet-vfx="rays"
            d="M5 71l5-6 5 6m70 0 5-6 5 6M5 80l5-6 5 6m70 0 5-6 5 6"
            fill="none"
            stroke={gold}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={3.4}
            opacity={fade(phase)}
            transform={`translate(0 ${8 - phase * 21})`}
          />
        </>
      )
    case "hatch":
    case "evolving":
      return [
        [10, 24, 0],
        [89, 17, 0.13],
        [28, 11, 0.27],
        [10, 84, 0.26],
        [90, 82, 0.15],
      ]
        .slice(0, action === "hatch" ? 3 : 5)
        .map(([x, y, delay], i) => {
          const t = beat(phase, delay, 0.7)
          return (
            <g
              key={i}
              data-pet-vfx="sparkle"
              opacity={fade(t)}
              transform={`translate(${x} ${y}) scale(${sample([0.2, 1.4, 1, 0.1], t)}) rotate(${sample([-25, 0, 12, 38], t)})`}
            >
              <path
                d={glint}
                fill={i % 2 ? ice : gold}
                stroke={i % 2 ? "#367bad" : "#ce6d21"}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <circle r={1.4} fill="white" />
            </g>
          )
        })
    default:
      return null
  }
}
