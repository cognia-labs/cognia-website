import { ink } from "./pet-art"
import type { DownloadFrame, Species } from "../model"

// Anchor to the neckline, not the head pivot. The turtle and snail face off-centre.
const neckline: Record<Species, [x: number, y: number, size: number]> = {
  duck: [50, 66, 1],
  cat: [50, 66, 0.94],
  rabbit: [50, 65, 0.92],
  owl: [50, 67, 1],
  penguin: [50, 64, 1.03],
  turtle: [42, 68, 0.93],
  fox: [50, 65, 0.93],
  dragon: [50, 66, 0.91],
  axolotl: [50, 66, 0.92],
  blob: [50, 70, 1.07],
  cactus: [50, 67, 1.06],
  mushroom: [50, 64, 0.88],
  capybara: [50, 67, 1.04],
  robot: [50, 64, 0.8],
  ghost: [50, 66, 1],
  octopus: [50, 67, 1],
  snail: [68, 74, 0.76],
  chonk: [50, 66, 1.01],
}

function niaNeck(cell: number) {
  const row = Math.floor(cell / 8)
  if (cell === 6) return "translate(92 151) rotate(-28) scale(.86)"
  if (row === 1 || row === 2)
    return `translate(${row === 1 ? 114 : 78} ${[114, 119, 121, 121, 114, 116, 119, 119][cell % 8]}) scale(${row === 1 ? 1.22 : -1.22} 1.22) rotate(17)`
  if (row === 4) return `translate(96 ${[133, 118, 115, 115, 121][cell % 8]}) scale(1.45)`
  if (row === 7 || row === 8) return "translate(96 130) scale(1.06)"
  return "translate(96 132) scale(1.4)"
}

export function Costume({
  look,
  cell = 0,
  phase,
}: {
  look: DownloadFrame["look"]
  cell?: number
  phase: number
}) {
  const { species, outfit } = look
  if (!outfit || outfit === "classic") return null
  const [x, y, size] = species === "nia" ? [0, 0, 1] : neckline[species]
  const fit = species === "nia" ? niaNeck(cell) : `translate(${x} ${y}) scale(${size})`
  const flutter = 6 * Math.sin(2 * Math.PI * phase)
  return (
    <g
      data-outfit={outfit}
      transform={fit}
      stroke={ink}
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {outfit === "bow" ? (
        <>
          <path d="M-19-3Q0 4 19-3L15 4Q1 12-15 4Z" fill="#fffbeb" />
          <g transform={`rotate(${flutter / 2} 0 4)`}>
            <path d="M0 4L10 15L4 14L1 18L-2 8L-6 16L-9 12L-14 13L-3 4Z" fill="#bf3865" />
            <path d="M0 2Q-19-12-15 3Q-18 18 0 7Q18 18 15 3Q19-12 0 2Z" fill="#ff6f96" />
            <path d="M-9 2L-4 4L-9 6M9 2L4 4L9 6" fill="none" stroke="#aa3758" />
            <circle cx="0" cy="4" r="4.7" fill="#ffcc55" />
            <circle cx="-1.1" cy="3" r="1.6" fill="white" stroke="none" />
          </g>
        </>
      ) : outfit === "scarf" ? (
        <>
          <g transform={`rotate(${flutter} 12 3)`}>
            <path d="M13 0Q17 13 34 9L31 15L36 17Q14 25 8 6Z" fill="#168278" />
            <path d="M22 10L24 18M26 11L28 18" stroke="#ffe4a1" strokeWidth="2" />
          </g>
          <path d="M-19-5Q0 2 19-5C27-4 26 6 20 8Q0 16-20 8C-26 6-27-4-19-5Z" fill="#36c3b0" />
          <path d="M-20 3Q-6 10 14 5" stroke="#148e89" fill="none" strokeWidth="2.4" />
          <path d="M-15-1L-9 .5M-4 1L-1 1.3" stroke="#e6fff1" strokeWidth="2" />
          <path d="M10-2Q7 4 11 10L18 8Q15 3 17-4Z" fill="#ffce67" />
        </>
      ) : (
        <>
          <path d="M-17-4Q0 4 17-4L25 14Q13 21 0 11Q-13 21-25 14Z" fill="#514596" />
          <path d="M-22 12Q-11 17 0 7Q11 17 22 12" fill="none" stroke="#ffe28e" strokeWidth="2" />
          <path d="M-18-4L0 1L18-4L22 1Q15 11 0 6Q-15 11-22 1Z" fill="#8d79e3" />
          <path d="M-13 1L-9 3M12 0L16 1" stroke="#ece2ff" />
          <path
            d="M0-3L2.5 2L8 3L4 7L5 12L0 9L-5 12L-4 7L-8 3L-2.5 2Z"
            fill="#ffcc55"
            strokeWidth="1.35"
          />
          <path d="M0 1L1 4L-2 5Z" fill="#fffbea" stroke="none" />
        </>
      )}
    </g>
  )
}
