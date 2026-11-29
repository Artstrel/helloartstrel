import React, { useMemo } from "react"
import { usePreloader, usePreloaderProgress } from "../context/PreloaderContext"

// High-density 11x17 dot-matrix glyphs (2-dot stroke weight) for 0-9 and %
const GLYPHS: Record<string, string[]> = {
  "0": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000111",
    "11000001111",
    "11000011011",
    "11000110011",
    "11001100011",
    "11011000011",
    "11110000011",
    "11100000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "1": [
    "00001110000",
    "00011110000",
    "00111110000",
    "01110110000",
    "01100110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "00000110000",
    "01111111110",
    "01111111110",
  ],
  "2": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "00000000011",
    "00000000111",
    "00000001110",
    "00000111100",
    "00011110000",
    "00111000000",
    "01110000000",
    "11100000000",
    "11000000000",
    "11000000000",
    "11111111111",
    "11111111111",
  ],
  "3": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "00000000011",
    "00000000011",
    "00000000111",
    "00011111110",
    "00011111110",
    "00000000111",
    "00000000011",
    "00000000011",
    "00000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "4": [
    "00000011100",
    "00000111100",
    "00001111100",
    "00011101100",
    "00111001100",
    "01110001100",
    "11100001100",
    "11000001100",
    "11000001100",
    "11000001100",
    "11111111111",
    "11111111111",
    "00000001100",
    "00000001100",
    "00000001100",
    "00000001100",
    "00000001100",
  ],
  "5": [
    "11111111111",
    "11111111111",
    "11000000000",
    "11000000000",
    "11000000000",
    "11000000000",
    "11111111100",
    "11111111110",
    "00000000111",
    "00000000011",
    "00000000011",
    "00000000011",
    "00000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "6": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000000",
    "11000000000",
    "11011111100",
    "11111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "7": [
    "11111111111",
    "11111111111",
    "00000000011",
    "00000000111",
    "00000001110",
    "00000011100",
    "00000011000",
    "00000111000",
    "00000110000",
    "00001110000",
    "00001100000",
    "00011100000",
    "00011000000",
    "00011000000",
    "00011000000",
    "00011000000",
    "00011000000",
  ],
  "8": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "9": [
    "00111111100",
    "01111111110",
    "11100000111",
    "11000000011",
    "11000000011",
    "11000000011",
    "11000000011",
    "11100000111",
    "01111111111",
    "00111111011",
    "00000000011",
    "00000000011",
    "00000000011",
    "11000000011",
    "11100000111",
    "01111111110",
    "00111111100",
  ],
  "%": [
    "01110000011",
    "11011000110",
    "11011000110",
    "11011001100",
    "01110001100",
    "00000011000",
    "00000011000",
    "00000110000",
    "00000110000",
    "00001100000",
    "00001100000",
    "00011000000",
    "00011001110",
    "00110011011",
    "00110011011",
    "01100011011",
    "11000001110",
  ],
}

const COLS = 11
const ROWS = 17
const MAX_CHARS = 4 // Constant 4-char viewBox ("000%"–"100%") so characters never shift horizontally
const DOT_STEP = 5.5
const DOT_RADIUS = 2.0
const CHAR_GAP = 11

interface DotCell {
  key: string
  cx: number
  cy: number
  delayMs: number
}

export const Preloader: React.FC = () => {
  const { phase, reducedMotion } = usePreloader()
  const progress = usePreloaderProgress()

  const clampedProgress = Math.max(0, Math.min(100, progress))
  const label = `${String(clampedProgress).padStart(3, "0")}%`
  const isEntering = phase === "entering"
  const isExiting = phase === "revealing-media" || phase === "revealing-ui" || (phase === "loading" && clampedProgress >= 100)

  const { dots, width, height } = useMemo(() => {
    const chars = label.split("")
    const charWidth = (COLS - 1) * DOT_STEP
    const fixedW = MAX_CHARS * charWidth + (MAX_CHARS - 1) * CHAR_GAP + DOT_STEP
    const totalH = (ROWS - 1) * DOT_STEP + DOT_STEP
    const cells: DotCell[] = []

    chars.forEach((ch, ci) => {
      const glyph = GLYPHS[ch] ?? GLYPHS["0"]
      const originX = DOT_STEP * 0.5 + ci * (charWidth + CHAR_GAP)
      for (let r = 0; r < ROWS; r++) {
        const row = glyph[r]
        for (let c = 0; c < COLS; c++) {
          if (row[c] !== "1") continue
          // Deterministic scatter stagger for dot dissolve at 100%
          const hash = ((ci * 31 + r * 17 + c * 13) % 8) * 20
          cells.push({
            key: `${ci}-${r}-${c}`,
            cx: originX + c * DOT_STEP,
            cy: DOT_STEP * 0.5 + r * DOT_STEP,
            delayMs: hash,
          })
        }
      }
    })

    return { dots: cells, width: fixedW, height: totalH }
  }, [label])

  if (phase === "done" || reducedMotion) {
    return null
  }

  const overlayClass = isEntering
    ? "preloader-overlay preloader-overlay--entering"
    : isExiting
      ? "preloader-overlay preloader-overlay--exiting"
      : "preloader-overlay"

  return (
    <div
      className={overlayClass}
      role="status"
      aria-live="polite"
      aria-label={`Loading ${clampedProgress}%`}
    >
      {!isEntering && (
        <div className="preloader-counter">
          <svg
            className="preloader-matrix"
            viewBox={`0 0 ${width} ${height}`}
            width={width}
            height={height}
            aria-hidden="true"
          >
            {dots.map((dot) => (
              <circle
                key={dot.key}
                cx={dot.cx}
                cy={dot.cy}
                r={DOT_RADIUS}
                className="preloader-dot"
                style={
                  isExiting
                    ? { transitionDelay: `${dot.delayMs}ms` }
                    : undefined
                }
              />
            ))}
          </svg>
        </div>
      )}
    </div>
  )
}

export default Preloader
