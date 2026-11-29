import React, { useRef, useState, useEffect, useMemo, useCallback } from "react"
import { COLORS } from "../styles/palette"
const DEFAULT_CHARSET = "!<>-_\\/[]{}—=+*^?#%&$@~░▒▓01"
const GLITCH_FRAME_MS = 45
const STYLE_TAG_ID = "asr-perf-styles-v2"

const STATE_INITIAL = 0
const STATE_GLITCH = 1
const STATE_REVEALED = 2

const ASR_CSS = `
.asr-ch {
    position: relative;
    display: inline-block;
}
.asr-mono .asr-ch {
    min-width: 1ch;
    text-align: center;
}
.asr-real {
    visibility: hidden;
    color: var(--asr-c);
}
.asr-mask {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
    white-space: nowrap;
    color: var(--asr-sc);
    opacity: 0.6;
}
.asr-ch.asr-r > .asr-real {
    visibility: visible;
}
.asr-ch.asr-r > .asr-mask {
    visibility: hidden;
}
`

function ensureStylesInjected() {
    if (typeof document === "undefined") return
    if (document.getElementById(STYLE_TAG_ID)) return
    const styleEl = document.createElement("style")
    styleEl.id = STYLE_TAG_ID
    styleEl.textContent = ASR_CSS
    document.head.appendChild(styleEl)
}

interface AsciiScrollRevealProps {
    text: string
    color: string
    scrambledColor: string
    charset: string
    font?: any
    customFontFamily?: string
    fontSize: number
    lineHeight: number
    letterSpacing: number
    fontWeight: number | string
    fontStyle: "normal" | "italic"
    textTransform: "none" | "uppercase" | "lowercase" | "capitalize"
    textAlign: "left" | "center" | "right" | "justify"
    textAlignLast: "auto" | "left" | "center" | "right" | "justify"
    textWrap: "wrap" | "nowrap" | "balance" | "pretty"
    isMonospace: boolean
    autoFitText: boolean
    minFitFontSize: number
    maxFitFontSize: number
    verticalAlign: "flex-start" | "center" | "flex-end" | "space-between"
    padding: string
    offsetStart: string
    offsetEnd: string
    glitchIntensity: number
    style?: React.CSSProperties
    className?: string
}

interface CharMeta {
    char: string
    initialChar: string
    isAnimatable: boolean
    threshold: number
}

function preventOrphans(input: string): string {
    return input
        .split("\n")
        .map((line) => {
            const match = line.match(/^(.*\S) (\S+)\s*$/)
            if (!match) return line
            const prefix = match[1]
            const lastWord = match[2]
            const prevWordMatch = prefix.match(/(\S+)$/)
            const prevWord = prevWordMatch ? prevWordMatch[1] : ""
            if (prevWord.length + 1 + lastWord.length <= 24) {
                return `${prefix}\u00A0${lastWord}`
            }
            return line
        })
        .join("\n")
}

function parseViewportRatio(offset: string, fallback: number): number {
    const match = offset?.match(/(\d+(?:\.\d+)?)\s*%/)
    if (!match) return fallback
    const val = parseFloat(match[1]) / 100
    return Number.isFinite(val) ? Math.max(0, Math.min(1, val)) : fallback
}

export default function AsciiScrollReveal({
    text = "We engineer thoughtful digital experiences that bridge the gap between design and computational art.",
    color = COLORS.inkPrimary,
    scrambledColor = COLORS.borderStrong,
    charset = DEFAULT_CHARSET,
    font,
    customFontFamily = "",
    fontSize = 36,
    lineHeight = 1.3,
    letterSpacing = -0.5,
    fontWeight = "500",
    fontStyle = "normal",
    textTransform = "none",
    textAlign = "justify",
    textAlignLast = "center",
    textWrap = "wrap",
    isMonospace = false,
    autoFitText = false,
    minFitFontSize = 16,
    maxFitFontSize = 140,
    verticalAlign = "center",
    padding = "0px",
    offsetStart = "start 85%",
    offsetEnd = "end 35%",
    glitchIntensity = 0.12,
    style,
    className,
}: AsciiScrollRevealProps) {
    const containerRef = useRef<HTMLDivElement>(null)
    const textWrapperRef = useRef<HTMLDivElement>(null)

    const wrapNodesRef = useRef<(HTMLSpanElement | null)[]>([])
    const maskNodesRef = useRef<(HTMLSpanElement | null)[]>([])
    const charStatesRef = useRef<Uint8Array>(new Uint8Array(0))
    const lastProgressRef = useRef<number>(-1)
    const lastGlitchTimeRef = useRef<number>(0)
    const rafIdRef = useRef<number | null>(null)

    const [fluidFontSize, setFluidFontSize] = useState<number | null>(null)
    const currentFontSizeRef = useRef<number>(
        typeof fontSize === "number" ? fontSize : 36
    )
    const lastMeasuredWidthRef = useRef<number>(0)

    const safeCharset =
        charset && charset.length > 0 ? charset : DEFAULT_CHARSET

    const runtimeConfigRef = useRef({
        safeCharset,
        glitchIntensity,
        startRatio: 0.85,
        endRatio: 0.25,
    })

    runtimeConfigRef.current.safeCharset = safeCharset
    runtimeConfigRef.current.glitchIntensity = glitchIntensity
    runtimeConfigRef.current.startRatio = parseViewportRatio(offsetStart, 0.85)
    runtimeConfigRef.current.endRatio = parseViewportRatio(offsetEnd, 0.25)

    useEffect(() => {
        ensureStylesInjected()
    }, [])

    const { tokenTree, flatChars } = useMemo(() => {
        const prepared = textWrap === "nowrap" ? text : preventOrphans(text)
        const tokens = prepared.split(/([ \t\r\n]+)/)
        const totalChars = prepared.length
        const denom = totalChars > 1 ? totalChars : 1
        const charsList: CharMeta[] = new Array(totalChars)
        let runningIndex = 0

        const tree = tokens.map((token) => {
            const isWhitespace = /^[ \t\r\n]+$/.test(token)
            const chars = token.split("").map((char) => {
                const idx = runningIndex++
                const isAnimatable = !isWhitespace && char !== "\u00A0"
                const charCode = char.charCodeAt(0) + idx * 19
                const initialChar = isAnimatable
                    ? safeCharset[charCode % safeCharset.length]
                    : char

                charsList[idx] = {
                    char,
                    initialChar,
                    isAnimatable,
                    threshold: totalChars > 1 ? idx / denom : 0,
                }

                return { char, initialChar, index: idx }
            })

            return { isWhitespace, chars }
        })

        return { tokenTree: tree, flatChars: charsList }
    }, [text, textWrap, safeCharset])

    const applyProgress = useCallback(
        (progress: number, forceAll = false) => {
            const wraps = wrapNodesRef.current
            const masks = maskNodesRef.current
            const states = charStatesRef.current
            const len = flatChars.length

            if (states.length !== len) return

            const { safeCharset: cs, glitchIntensity: glitchSpan } =
                runtimeConfigRef.current

            const now = performance.now()
            const canFlicker =
                forceAll || now - lastGlitchTimeRef.current >= GLITCH_FRAME_MS
            let didFlicker = false

            const prevProgress = lastProgressRef.current
            const progressChanged =
                forceAll || Math.abs(progress - prevProgress) > 1e-4

            if (!progressChanged && !canFlicker) return
            lastProgressRef.current = progress

            const csLen = cs.length

            // Ограничиваем цикл только затронутым диапазоном индексов
            let startIdx = 0
            let endIdx = len - 1
            if (!forceAll && prevProgress >= 0) {
                const minP = Math.min(prevProgress, progress)
                const maxP = Math.max(prevProgress, progress)
                startIdx = Math.max(
                    0,
                    Math.floor((minP - glitchSpan) * len) - 1
                )
                endIdx = Math.min(
                    len - 1,
                    Math.ceil((maxP + glitchSpan) * len) + 1
                )
            }

            for (let i = startIdx; i <= endIdx; i++) {
                const meta = flatChars[i]
                if (!meta.isAnimatable) continue

                const wrap = wraps[i]
                const mask = masks[i]
                if (!wrap || !mask) continue

                const threshold = meta.threshold
                let nextState: number

                if (progress >= threshold) {
                    nextState = STATE_REVEALED
                } else if (progress >= threshold - glitchSpan) {
                    nextState = STATE_GLITCH
                } else {
                    nextState = STATE_INITIAL
                }

                const prevState = states[i]

                if (!forceAll && nextState === prevState) {
                    if (nextState === STATE_GLITCH && canFlicker) {
                        mask.textContent = cs[Math.floor(Math.random() * csLen)]
                        didFlicker = true
                    }
                    continue
                }

                states[i] = nextState

                if (nextState === STATE_REVEALED) {
                    wrap.className = "asr-ch asr-r"
                } else if (nextState === STATE_GLITCH) {
                    wrap.className = "asr-ch"
                    mask.textContent = cs[Math.floor(Math.random() * csLen)]
                    didFlicker = true
                } else {
                    wrap.className = "asr-ch"
                    mask.textContent = meta.initialChar
                }
            }

            if (didFlicker) {
                lastGlitchTimeRef.current = now
            }
        },
        [flatChars]
    )

    useEffect(() => {
        charStatesRef.current = new Uint8Array(flatChars.length)
        charStatesRef.current.fill(255)
        wrapNodesRef.current.length = flatChars.length
        maskNodesRef.current.length = flatChars.length
    }, [flatChars])

    useEffect(() => {
        const el = containerRef.current
        if (!el) return

        const stickyTrack = el.closest(
            '[data-scroll-track="about-me"]'
        ) as HTMLElement | null
        const observedTarget = stickyTrack || el

        const computeAndApply = (forceAll = false) => {
            const vh = window.innerHeight
            let nextProgress = 0

            if (stickyTrack) {
                const rect = stickyTrack.getBoundingClientRect()
                const totalScrollable = Math.max(1, rect.height - vh)
                const scrolled = -rect.top
                const raw = scrolled / totalScrollable
                const normalized = (raw - 0.08) / (0.78 - 0.08)
                nextProgress = Math.max(0, Math.min(1, normalized))
            } else {
                const rect = el.getBoundingClientRect()
                const { startRatio, endRatio } = runtimeConfigRef.current
                const startY = vh * startRatio
                const endY = vh * endRatio
                const denom = Math.max(1, startY - endY)
                const raw = (startY - rect.top) / denom
                nextProgress = Math.max(0, Math.min(1, raw))
            }

            applyProgress(nextProgress, forceAll)
        }

        const scheduleUpdate = () => {
            if (rafIdRef.current !== null) return
            rafIdRef.current = requestAnimationFrame(() => {
                rafIdRef.current = null
                computeAndApply(false)
            })
        }

        let listening = false

        const startListening = () => {
            if (listening) return
            listening = true
            window.addEventListener("scroll", scheduleUpdate, { passive: true })
            window.addEventListener("resize", scheduleUpdate, { passive: true })
        }

        const stopListening = () => {
            if (!listening) return
            listening = false
            window.removeEventListener("scroll", scheduleUpdate)
            window.removeEventListener("resize", scheduleUpdate)
            if (rafIdRef.current !== null) {
                cancelAnimationFrame(rafIdRef.current)
                rafIdRef.current = null
            }
        }

        computeAndApply(true)

        const io = new IntersectionObserver(
            (entries) => {
                const isVisible = entries[0]?.isIntersecting ?? false
                if (isVisible) {
                    startListening()
                    scheduleUpdate()
                } else {
                    stopListening()
                    computeAndApply(false)
                }
            },
            { rootMargin: "200px 0px" }
        )

        io.observe(observedTarget)

        return () => {
            io.disconnect()
            stopListening()
        }
    }, [applyProgress])

    useEffect(() => {
        if (lastProgressRef.current >= 0) {
            applyProgress(lastProgressRef.current, true)
        }
    }, [glitchIntensity, offsetStart, offsetEnd, applyProgress])

    useEffect(() => {
        if (!autoFitText || !containerRef.current || !textWrapperRef.current) {
            setFluidFontSize(null)
            lastMeasuredWidthRef.current = 0
            return
        }

        currentFontSizeRef.current =
            typeof fontSize === "number" ? fontSize : 36
        let fitRafId: number | null = null

        const measureAndFit = () => {
            const container = containerRef.current
            const textEl = textWrapperRef.current
            if (!container || !textEl) return

            const availableWidth = container.clientWidth
            if (
                availableWidth <= 0 ||
                Math.abs(availableWidth - lastMeasuredWidthRef.current) < 1
            ) {
                return
            }

            const currentScrollWidth = textEl.scrollWidth
            if (currentScrollWidth <= 0) return

            const currentPx = currentFontSizeRef.current
            const targetSize = (availableWidth / currentScrollWidth) * currentPx
            const clamped = Math.max(
                minFitFontSize,
                Math.min(maxFitFontSize, Math.floor(targetSize * 0.96))
            )

            lastMeasuredWidthRef.current = availableWidth

            if (Math.abs(clamped - currentFontSizeRef.current) >= 1) {
                currentFontSizeRef.current = clamped
                setFluidFontSize(clamped)
            }
        }

        const scheduleFit = () => {
            if (fitRafId !== null) cancelAnimationFrame(fitRafId)
            fitRafId = requestAnimationFrame(() => {
                fitRafId = null
                measureAndFit()
            })
        }

        measureAndFit()
        const observer = new ResizeObserver(scheduleFit)
        observer.observe(containerRef.current)

        return () => {
            observer.disconnect()
            if (fitRafId !== null) cancelAnimationFrame(fitRafId)
        }
    }, [autoFitText, text, minFitFontSize, maxFitFontSize, fontSize])

    const resolvedFontFamily = useMemo(() => {
        if (customFontFamily && customFontFamily.trim() !== "") {
            return customFontFamily
        }
        if (isMonospace) {
            return 'ui-monospace, "SF Mono", Menlo, Monaco, Consolas, monospace'
        }
        return font?.fontFamily || "inherit"
    }, [customFontFamily, isMonospace, font])

    const activeFontSize = autoFitText
        ? `${fluidFontSize ?? fontSize}px`
        : font?.fontSize
            ? typeof font.fontSize === "number"
                ? `${font.fontSize}px`
                : font.fontSize
            : `${fontSize}px`

    const resolvedLineHeight = font?.lineHeight || lineHeight
    const resolvedLetterSpacing =
        font?.letterSpacing !== undefined
            ? typeof font.letterSpacing === "number"
                ? `${font.letterSpacing}px`
                : font.letterSpacing
            : `${letterSpacing}px`
    const resolvedFontWeight = font?.fontWeight || fontWeight
    const resolvedFontStyle = font?.fontStyle || fontStyle
    const resolvedTextAlign = font?.textAlign || textAlign

    const renderedTokens = useMemo(() => {
        return tokenTree.map((item, tIdx) => {
            if (item.isWhitespace) {
                return item.chars.map(({ char, index }) => {
                    if (char === "\n") return <br key={index} />
                    return <React.Fragment key={index}>{char}</React.Fragment>
                })
            }

            return (
                <span
                    key={tIdx}
                    style={{
                        display: "inline-block",
                        whiteSpace: "nowrap",
                    }}
                >
                    {item.chars.map(({ char, initialChar, index }) => (
                        <span
                            key={index}
                            className="asr-ch"
                            ref={(node) => {
                                wrapNodesRef.current[index] = node
                            }}
                        >
                            <span className="asr-real">{char}</span>
                            <span
                                className="asr-mask"
                                aria-hidden="true"
                                ref={(node) => {
                                    maskNodesRef.current[index] = node
                                }}
                            >
                                {initialChar}
                            </span>
                        </span>
                    ))}
                </span>
            )
        })
    }, [tokenTree])

    return (
        <div
            ref={containerRef}
            className={className}
            style={
                {
                    width: "100%",
                    height: "100%",
                    minWidth: "100%",
                    minHeight: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: verticalAlign,
                    alignItems: "stretch",
                    boxSizing: "border-box",
                    padding: padding,
                    overflow: "hidden",
                    contain: "layout style paint",
                    "--asr-c": color,
                    "--asr-sc": scrambledColor,
                    ...style,
                } as React.CSSProperties
            }
        >
            <div
                ref={textWrapperRef}
                className={isMonospace ? "asr-mono" : undefined}
                style={{
                    width: "100%",
                    display: "block",
                    color: scrambledColor,
                    textAlign: resolvedTextAlign as any,
                    textAlignLast:
                        resolvedTextAlign === "justify"
                            ? textAlignLast
                            : "auto",
                    fontFamily: resolvedFontFamily,
                    fontSize: activeFontSize,
                    lineHeight: resolvedLineHeight,
                    letterSpacing: resolvedLetterSpacing,
                    fontWeight: resolvedFontWeight,
                    fontStyle: resolvedFontStyle,
                    textTransform: textTransform,
                    textWrap: textWrap as any,
                    whiteSpace: textWrap === "nowrap" ? "nowrap" : "normal",
                    wordBreak: "normal",
                    overflowWrap: "break-word",
                    hyphens: "auto",
                    WebkitHyphens: "auto",
                    userSelect: "none",
                }}
            >
                {renderedTokens}
            </div>
        </div>
    )
}


