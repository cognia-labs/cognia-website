import { useId } from "react"
import s from "./pet-studio.module.css"
type Terrain = "coast" | "grove" | "sky"

export function Habitat({ terrain }: { terrain: Terrain }) {
  return (
    <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox="0 0 112 112">
      <circle cx="56" cy="56" r="52" fill="currentColor" opacity=".15" />
      {terrain === "coast" ? (
        <>
          <path
            fill="currentColor"
            opacity=".22"
            d="M6 68Q14 61 24 68T42 68T60 68T78 68T96 68L106 68A52 52 0 0 1 6 68"
          />
          <g stroke="currentColor" strokeWidth="1.8" opacity=".65" fill="none">
            <circle cx="16" cy="35" r="4" />
            <circle cx="94" cy="25" r="2.5" />
            <path d="M18 81q4-3 8 0t8 0M82 88q3-3 6-1" strokeLinecap="round" />
          </g>
        </>
      ) : terrain === "grove" ? (
        <g fill="currentColor">
          <path opacity=".24" d="M8 76Q19 54 54 73Q88 50 105 73A52 52 0 0 1 8 76" />
          <path
            opacity=".7"
            d="M16 76Q4 74 2 62Q14 63 16 76Q14 64 22 60Q23 70 16 76M97 64Q96 53 108 50Q107 60 97 64M19 29Q8 33 6 23Q16 21 19 29"
          />
        </g>
      ) : (
        <>
          <path d="M21 14Q14 30 30 32A11 11 0 1 1 21 14" fill="#ffbd54" />
          <path
            d="M6 68Q7 60 14 62C14 48 34 51 34 64H76Q82 49 94 59Q100 56 107 66A52 52 0 0 1 6 68"
            fill="currentColor"
            opacity=".2"
          />
          <path d="M90 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor" />
        </>
      )}
      <path
        fill="#fff"
        d="M28 8Q31 17 37 17Q30 18 28 25Q27 18 20 17Q27 16 28 8M99 67l1.7 4 4.3 2-4.3 1.6L99 79l-1.8-4.4L93 73l4.2-2Z"
      />
    </svg>
  )
}

const blooms = [
  [9, 407, 1],
  [68, 390, 0.6],
  [183, 428, 0.55],
  [494, 382, 0.6],
  [607, 408, 0.95],
  [95, 450, 0.9],
  [48, 481, 1.45],
  [523, 446, 1.1],
  [620, 490, 1.5],
  [139, 502, 1.2],
  [543, 520, 1.4],
]
const trees = [
  [8, 318, 1.15],
  [46, 334, 0.82],
  [76, 334, 1],
  [100, 352, 0.55],
  [148, 357, 0.69],
  [180, 361, 0.5],
  [457, 333, 0.52],
  [488, 341, 0.69],
  [525, 340, 1],
  [568, 329, 0.7],
  [590, 322, 1.35],
  [632, 324, 1.09],
]

export function Landscape({ terrain }: { terrain: Terrain }) {
  const uid = "scene" + useId().replace(/[^a-z0-9]/gi, "")
  const sky = terrain === "sky"
  return (
    <svg
      className={s.landscape}
      data-terrain={terrain}
      viewBox="0 0 640 520"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id={uid} x2="0" y2="1">
          <stop stopColor="var(--zenith)" />
          <stop offset=".62" stopColor="var(--horizon)" />
        </linearGradient>
        <path
          id={uid + "cloud"}
          d="M-50 0 C-42-16 -20-13 -13-11 C-12-45 17-49 31-41 C41-105 132-95 132-27Q163-31 176-8L235 0Z"
        />
        <path
          id={uid + "pine"}
          d="M0-101 Q-9-66-18-54L-10-56Q-17-38-24-28L-15-31L-29-4Q0 3 29-4L15-31L24-28Q17-38 10-56L18-54Q9-66 0-101"
        />
        <g id={uid + "daisy"}>
          <path d="M-1 0Q1 10-5 21Q-21 18-20 5Q-8 6-5 17Q6 6 14 11Q12 21-6 23" fill="#539672" />
          <path
            d="M-4-6C-6-18 5-18 5-6C17-10 19 2 7 2C16 12 5 16 0 7C-7 17-17 9-7 2C-20 1-15-11-4-6"
            fill="currentColor"
          />
          <circle r="5.5" fill="#fdb449" />
        </g>
        <path id={uid + "glint"} d="M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12" />
      </defs>
      <path fill={`url(#${uid})`} d="M0 0H640V520H0Z" />
      <g className={s.sun}>
        <circle cx="498" cy="102" r="72" opacity=".13" />
        <circle cx="498" cy="102" r="51" opacity=".27" />
        {sky ? (
          <path d="M510 67A37 37 0 1 0 535 117A36 36 0 0 1 510 67" />
        ) : (
          <circle cx="498" cy="102" r="37" />
        )}
      </g>
      <g fill="var(--cloud)" className={s.clouds}>
        <use href={"#" + uid + "cloud"} transform="translate(-27 184) scale(.84 .9)" />
        <use href={"#" + uid + "cloud"} transform="translate(494 199) scale(1.15)" />
        <use
          href={"#" + uid + "cloud"}
          transform="translate(181 93) scale(.34 .27)"
          opacity=".75"
        />
        <path
          opacity=".65"
          d="M42 194H212L89 200H2ZM409 213H583L634 218H444ZM360 47Q394 35 477 39Q401 42 360 47"
        />
      </g>
      {sky ? (
        <>
          <path d="M-10 340 Q154 245 344 300 T650 340V520H0" fill="#aaa3f9" opacity=".32" />
          <g fill="var(--cloud)">
            <path d="M0 310Q90 269 119 354Q179 305 219 378L423 380Q452 309 520 327Q560 249 640 303V520H0Z" />
          </g>
          <path
            d="M0 413Q78 347 152 397Q322 343 454 402Q525 360 559 405Q595 360 640 371V520H0Z"
            fill="#b5a2e9"
            opacity=".5"
          />
          <path
            d="M0 450Q82 381 201 431T462 442Q545 386 640 431V520H0Z"
            fill="#dbd4ff"
            opacity=".62"
          />
          <ellipse
            cx="320"
            cy="258"
            rx="313"
            ry="69"
            transform="rotate(-24 320 258)"
            stroke="#fff"
            strokeWidth="1.5"
            fill="none"
            opacity=".62"
          />
        </>
      ) : (
        <>
          <path
            d="M0 207L96 248L186 179Q200 166 211 179L315 272L440 203Q455 197 468 205L547 256L640 210V420H0Z"
            fill="var(--far)"
          />
          <path
            d="M147 209L186 179Q200 166 211 179L249 213L218 201L198 218L179 200Z"
            fill="var(--cloud)"
          />
          <path
            d="M0 242Q90 251 187 304Q372 245 471 297Q543 220 640 236V381H0Z"
            fill="var(--near)"
          />
          {terrain === "coast" ? (
            <>
              <path d="M0 308H640V520H0Z" fill="var(--sea)" />
              <path
                d="M90 325H133M168 342H207M406 319H472M456 338H550M490 366H590M68 370H93"
                stroke="var(--cloud)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M0 366Q208 320 334 373T640 364V520H0Z"
                fill="var(--sand)"
                stroke="var(--cloud)"
                strokeWidth="12"
              />
              <path
                d="M0 393Q143 357 253 385T640 398"
                fill="none"
                stroke="#d59556"
                strokeWidth="4"
                opacity=".27"
              />
              <g fill="#ff8f65">
                <path d="M75 434L63 416L82 422L96 407L94 429L110 441L89 441L76 458Z" />
                <path d="M547 464q-20-31-2-27q4-16 14-7q16-4 14 7q19 0-9 27Z" />
              </g>
            </>
          ) : (
            <>
              <g fill="var(--pine)">
                {trees.map(([x, y, k]) => (
                  <use
                    key={x}
                    href={"#" + uid + "pine"}
                    transform={`translate(${x} ${y}) scale(${k})`}
                  />
                ))}
              </g>
              <path
                d="M0 282Q67 280 190 342Q373 369 475 329Q554 283 640 288V520H0Z"
                fill="var(--hill)"
              />
              <path d="M0 392Q337 288 640 380V520H0Z" fill="var(--grass)" />
              <path
                d="M0 359Q166 370 256 454Q476 427 640 337V520H0Z"
                fill="var(--hill)"
                opacity=".47"
              />
              <path
                d="M0 438Q86 395 203 483T531 456L640 417V520H0Z"
                fill="var(--pine)"
                opacity=".45"
              />
              <g className={s.flowers}>
                {blooms.map(([x, y, k], i) => (
                  <use
                    key={x}
                    href={"#" + uid + "daisy"}
                    color={i % 3 === 2 ? "#ffbd97" : "#fffdf3"}
                    transform={`translate(${x} ${y}) rotate(${i % 2 ? 18 : -12}) scale(${k})`}
                  />
                ))}
              </g>
            </>
          )}
        </>
      )}
      <g className={s.stars} fill="#fff">
        {[
          [126, 236, 1],
          [91, 149, 0.6],
          [189, 78, 0.85],
          [415, 90, 0.5],
          [536, 224, 1.24],
          [463, 287, 0.74],
          [148, 306, 0.56],
          [576, 78, 0.57],
          [57, 322, 1],
          [413, 394, 0.6],
        ].map(([x, y, k]) => (
          <use key={x} href={"#" + uid + "glint"} transform={`translate(${x} ${y}) scale(${k})`} />
        ))}
      </g>
    </svg>
  )
}
