import type { ComponentType } from "react"
import { COLORS, PALETTE_RGB } from "../styles/palette"
import React, {
    useRef,
    useState,
    useEffect,
    useLayoutEffect,
    useMemo,
} from "react"
import {
    motion,
    useScroll,
    useTransform,
    useSpring,
    useMotionValue,
} from "framer-motion"

/* -------------------------------------------------------------------------- 
0. КОНФИГУРАЦИЯ HERO И СЕКЦИЙ
-------------------------------------------------------------------------- */
const ENABLE_DEV_SLIDERS = false
const INSTANT_REVEAL_DURATION_MS = 850
const VIEWPORT_TRIGGER_PX = 40

const CONFIG = {
    scrollHeight: "320vh",

    desktop: {
        width: 280,
        height: 64,
        textFont: "64px",
        fontSizeNum: 64,
        startY: 0,
        endY: -220,
        titleOffsetY: 0,
        endX: 0,
    },
    tablet: {
        width: 220,
        height: 56,
        textFont: "48px",
        fontSizeNum: 48,
        startY: -30,
        endY: -180,
        titleOffsetY: 0,
        endX: 0,
    },
    mobile: {
        width: 116,
        height: 42,
        textFont: "40px",
        fontSizeNum: 40,
        startY: -20,
        endY: -140,
        titleOffsetY: 0,
        endX: 0,
    },

    sectionFocusFade: {
        enabled: true,
        inactiveOpacity: 0.2,
        fadeInDurationMs: 520,
        fadeOutDurationMs: 340,
        enterStartRatio: 0.88,
        enterEndRatio: 0.3,
        exitStartRatio: 0.72,
        exitEndRatio: 0.14,
    },

    endRadius: 0,
    showSideText: true,
    leftText: "WHO AM",
    rightText: "I?",
    textColor: COLORS.inkPrimary,
    gapToAboutText: 32,
}

/* -------------------------------------------------------------------------- 
1. КОНСТАНТЫ, ТИПЫ, SSR-SAFE ХУКИ И ЗАЩИТА ЯКОРНЫХ ССЫЛОК
-------------------------------------------------------------------------- */
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*<>/\\[]{}"
const MATRIX_CHARS = "@#W$9876543210?!abc;:+=-,._ "
const MATRIX_LEN = MATRIX_CHARS.length
const BG_BASE_HEX = COLORS.bgCanvas

const SSR_VIEWPORT = { width: 1440, height: 900 }
const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect

let anchorNavActiveUntil = 0
let anchorListenersInstalled = false
const anchorNavSubscribers = new Set<() => void>()

export function markAnchorNavigation(durationMs = 1400) {
    if (typeof performance === "undefined") return
    anchorNavActiveUntil = Math.max(
        anchorNavActiveUntil,
        performance.now() + durationMs
    )
    anchorNavSubscribers.forEach((cb) => cb())
}

function isAnchorNavigating(): boolean {
    if (typeof performance === "undefined") return false
    return performance.now() < anchorNavActiveUntil
}

function subscribeAnchorNavigation(cb: () => void): () => void {
    if (typeof window === "undefined") return () => { }

    if (!anchorListenersInstalled) {
        anchorListenersInstalled = true

        const handleClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null
            const link = target?.closest?.(
                "a[href]"
            ) as HTMLAnchorElement | null
            if (!link) return
            const href = link.getAttribute("href") || ""
            if (!href.includes("#")) return
            try {
                const url = new URL(link.href, window.location.href)
                if (
                    url.origin === window.location.origin &&
                    url.pathname === window.location.pathname &&
                    url.hash
                ) {
                    markAnchorNavigation(1400)
                }
            } catch {
                markAnchorNavigation(1400)
            }
        }

        const handleHash = () => markAnchorNavigation(1400)

        document.addEventListener("click", handleClick, {
            capture: true,
            passive: true,
        })
        window.addEventListener("hashchange", handleHash, { passive: true })
        window.addEventListener("popstate", handleHash, { passive: true })
    }

    anchorNavSubscribers.add(cb)
    return () => {
        anchorNavSubscribers.delete(cb)
    }
}

export interface RGBAColor {
    r: number
    g: number
    b: number
    a: number
}

export type TargetKind = "frontier-rect" | "arbitrary-shape"

export interface FrontierTarget {
    kind: TargetKind
    rawElement: HTMLElement
    left: number
    top: number
    width: number
    height: number
    solidColor: RGBAColor | null
    fgMask: Uint8Array | null
    maskWidth: number
    maskHeight: number
}

interface PreparedTarget {
    kind: TargetKind
    rawElement: HTMLElement
    left: number
    top: number
    width: number
    height: number
    solidColor: RGBAColor | null
    cellSize: number
    fontSize: number
    cols: number
    rows: number
    cellMask: Uint8Array | null
    colorData: Uint8ClampedArray | null
}

interface GlyphAtlas {
    canvas: HTMLCanvasElement
    slotPx: number
    slotCss: number
}

interface SampledShape {
    fgMask: Uint8Array
    w: number
    h: number
    offsetX: number
    offsetY: number
    tightW: number
    tightH: number
}

const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value))

const getViewportDimensions = (container?: HTMLElement | null) => {
    if (typeof window === "undefined") {
        return SSR_VIEWPORT
    }
    const winW = window.innerWidth || 1440
    const docW = document.documentElement?.clientWidth || winW
    const vvW = window.visualViewport?.width || winW
    const containerW = container?.clientWidth || 0
    const width =
        containerW > 0
            ? Math.min(winW, docW, vvW, containerW)
            : Math.min(winW, docW, vvW)
    const height = Math.round(
        window.visualViewport?.height || window.innerHeight || 900
    )
    return {
        width: Math.max(1, Math.round(width)),
        height: Math.max(1, height),
    }
}

const getScreenType = (width: number): "desktop" | "tablet" | "mobile" => {
    if (width <= 768) return "mobile"
    if (width <= 1200) return "tablet"
    return "desktop"
}

function computeHeroMetrics(
    screen: "desktop" | "tablet" | "mobile",
    viewportWidth: number
) {
    const target = CONFIG[screen]
    const charWidthRatio = 0.62
    const baseGap = clamp(viewportWidth * 0.015, 10, 24)
    const sidePadding = screen === "mobile" ? 64 : 128
    const availableWidth = Math.max(240, viewportWidth - sidePadding)

    const rawLeftW = CONFIG.showSideText
        ? CONFIG.leftText.length * charWidthRatio * target.fontSizeNum
        : 0
    const rawRightW = CONFIG.showSideText
        ? CONFIG.rightText.length * charWidthRatio * target.fontSizeNum
        : 0
    const rawTotalW =
        rawLeftW +
        rawRightW +
        target.width +
        (CONFIG.showSideText ? baseGap * 2 : 0)

    const fitScale = rawTotalW > availableWidth ? availableWidth / rawTotalW : 1

    const width = Math.round(target.width * fitScale)
    const height = Math.round(target.height * fitScale)
    const fontSizeNum = Math.max(16, Math.round(target.fontSizeNum * fitScale))
    const gap = Math.round(baseGap * fitScale)
    const baseCompensationX =
        ((CONFIG.leftText.length - CONFIG.rightText.length) *
            charWidthRatio *
            fontSizeNum) /
        2

    return {
        ...target,
        width,
        height,
        fontSizeNum,
        textFont: `${fontSizeNum}px`,
        gap,
        baseCompensationX,
        fitScale,
    }
}

const isLowEndDevice = (): boolean => {
    if (typeof navigator === "undefined") return false
    const cores = navigator.hardwareConcurrency || 8
    const mem =
        (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
    return cores <= 4 || mem <= 4
}

const prefersReducedMotion = (): boolean => {
    if (typeof window === "undefined" || !window.matchMedia) return false
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

function pseudoRandom(n: number): number {
    const x = Math.sin((n + 1) * 12.9898) * 43758.5453
    return x - Math.floor(x)
}

function computeAdaptiveCell(
    width: number,
    height: number,
    kind: TargetKind,
    lowEnd: boolean
): { cellSize: number; fontSize: number } {
    const densityMultiplier = lowEnd ? 1.35 : 1

    if (kind === "arbitrary-shape") {
        const dim = Math.min(width, height)
        const cellSize = clamp(
            Math.round((dim / 5) * densityMultiplier),
            lowEnd ? 8 : 6,
            14
        )
        const fontSize = Math.max(6, Math.round(cellSize * 0.88))
        return { cellSize, fontSize }
    }

    const characteristicDim = Math.sqrt(Math.max(1, width * height))
    const scaleFactor = Math.pow(characteristicDim / 320, 0.4)
    const cellSize = clamp(
        Math.round(12 * scaleFactor * densityMultiplier),
        lowEnd ? 11 : 8,
        24
    )
    const fontSize = Math.max(7, Math.round(cellSize * 0.88))
    return { cellSize, fontSize }
}

function createGlyphAtlas(fontSize: number, dpr: number): GlyphAtlas {
    const slotCss = Math.ceil(fontSize * 1.35)
    const slotPx = Math.max(1, Math.ceil(slotCss * dpr))
    const canvas = document.createElement("canvas")
    canvas.width = slotPx * MATRIX_LEN
    canvas.height = slotPx * 3

    const ctx = canvas.getContext("2d")
    if (ctx) {
        ctx.scale(dpr, dpr)
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"

        ctx.fillStyle = `rgba(${PALETTE_RGB.n100}, 0.85)`
        for (let i = 0; i < MATRIX_LEN; i++) {
            const ch = MATRIX_CHARS[i]
            if (ch !== " ") {
                ctx.fillText(ch, i * slotCss + slotCss / 2, slotCss * 0.5)
            }
        }

        ctx.fillStyle = COLORS.inkPrimary
        for (let i = 0; i < MATRIX_LEN; i++) {
            const ch = MATRIX_CHARS[i]
            if (ch !== " ") {
                ctx.fillText(ch, i * slotCss + slotCss / 2, slotCss * 1.5)
            }
        }

        ctx.fillStyle = COLORS.inkSoft
        for (let i = 0; i < MATRIX_LEN; i++) {
            const ch = MATRIX_CHARS[i]
            if (ch !== " ") {
                ctx.fillText(ch, i * slotCss + slotCss / 2, slotCss * 2.5)
            }
        }
    }

    return { canvas, slotPx, slotCss }
}

function sampleMediaColors(
    root: HTMLElement,
    cols: number,
    rows: number
): Uint8ClampedArray | null {
    const media = root.querySelector<HTMLImageElement | HTMLVideoElement>(
        "img, video"
    )
    if (!media) return null

    const isReady =
        media instanceof HTMLImageElement
            ? media.complete && media.naturalWidth > 0
            : media.readyState >= 2 && media.videoWidth > 0

    if (!isReady) return null

    try {
        const sCanvas = document.createElement("canvas")
        sCanvas.width = cols
        sCanvas.height = rows
        const sCtx = sCanvas.getContext("2d", { willReadFrequently: true })
        if (!sCtx) return null
        sCtx.drawImage(media, 0, 0, cols, rows)
        return sCtx.getImageData(0, 0, cols, rows).data
    } catch {
        return null
    }
}

/* -------------------------------------------------------------------------- 
2. СЭМПЛЕР ПРОИЗВОЛЬНЫХ ФОРМ С AUTO-CROP ВИДИМЫХ ГРАНИЦ
-------------------------------------------------------------------------- */
function drawSvgDirectToCanvas(
    svg: SVGSVGElement,
    ctx: CanvasRenderingContext2D,
    targetW: number,
    targetH: number
) {
    const viewBox = svg.viewBox.baseVal
    const baseW =
        viewBox && viewBox.width > 0
            ? viewBox.width
            : svg.clientWidth || targetW
    const baseH =
        viewBox && viewBox.height > 0
            ? viewBox.height
            : svg.clientHeight || targetH

    ctx.save()
    ctx.scale(targetW / baseW, targetH / baseH)
    if (viewBox && (viewBox.x !== 0 || viewBox.y !== 0)) {
        ctx.translate(-viewBox.x, -viewBox.y)
    }

    const elements = svg.querySelectorAll<SVGGraphicsElement>(
        "path, circle, ellipse, rect, polygon"
    )
    for (let i = 0; i < elements.length; i++) {
        const node = elements[i]
        const computed = window.getComputedStyle(node)
        const fill = computed.fill
        ctx.fillStyle =
            fill && fill !== "none" && fill !== "transparent" ? fill : COLORS.inkPrimary

        const tag = node.tagName.toLowerCase()
        if (tag === "path") {
            const d = node.getAttribute("d")
            if (d) ctx.fill(new Path2D(d))
        } else if (tag === "circle") {
            const cx = parseFloat(node.getAttribute("cx") || "0")
            const cy = parseFloat(node.getAttribute("cy") || "0")
            const r = parseFloat(node.getAttribute("r") || "0")
            ctx.beginPath()
            ctx.arc(cx, cy, r, 0, Math.PI * 2)
            ctx.fill()
        } else if (tag === "ellipse") {
            const cx = parseFloat(node.getAttribute("cx") || "0")
            const cy = parseFloat(node.getAttribute("cy") || "0")
            const rx = parseFloat(node.getAttribute("rx") || "0")
            const ry = parseFloat(node.getAttribute("ry") || "0")
            ctx.beginPath()
            ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
            ctx.fill()
        } else if (tag === "rect") {
            const x = parseFloat(node.getAttribute("x") || "0")
            const y = parseFloat(node.getAttribute("y") || "0")
            const w = parseFloat(node.getAttribute("width") || "0")
            const h = parseFloat(node.getAttribute("height") || "0")
            ctx.fillRect(x, y, w, h)
        }
    }
    ctx.restore()
}

function extractTightForegroundMask(
    rgba: Uint8ClampedArray,
    sampleW: number,
    sampleH: number,
    rect: DOMRect
): SampledShape | null {
    const corners = [
        0,
        (sampleW - 1) * 4,
        (sampleH - 1) * sampleW * 4,
        (sampleH * sampleW - 1) * 4,
    ]
    let opaqueCorners = 0
    let bgR = 29
    let bgG = 27
    let bgB = 25

    let sumR = 0
    let sumG = 0
    let sumB = 0
    for (let i = 0; i < corners.length; i++) {
        const idx = corners[i]
        if (rgba[idx + 3] > 200) {
            opaqueCorners++
            sumR += rgba[idx]
            sumG += rgba[idx + 1]
            sumB += rgba[idx + 2]
        }
    }

    const hasOpaqueBg = opaqueCorners >= 3
    if (hasOpaqueBg) {
        bgR = Math.round(sumR / opaqueCorners)
        bgG = Math.round(sumG / opaqueCorners)
        bgB = Math.round(sumB / opaqueCorners)
    }

    const fullMask = new Uint8Array(sampleW * sampleH)
    let minX = sampleW
    let minY = sampleH
    let maxX = -1
    let maxY = -1

    for (let y = 0; y < sampleH; y++) {
        const rowPx = y * sampleW
        for (let x = 0; x < sampleW; x++) {
            const pIdx = (rowPx + x) * 4
            const a = rgba[pIdx + 3]
            if (a <= 20) continue

            const r = rgba[pIdx]
            const g = rgba[pIdx + 1]
            const b = rgba[pIdx + 2]

            if (hasOpaqueBg) {
                const diff =
                    Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB)
                if (diff <= 36) continue
            } else {
                const pageDiff =
                    Math.abs(r - 29) + Math.abs(g - 27) + Math.abs(b - 25)
                if (a > 240 && pageDiff <= 12) continue
            }

            fullMask[rowPx + x] = 1
            if (x < minX) minX = x
            if (x > maxX) maxX = x
            if (y < minY) minY = y
            if (y > maxY) maxY = y
        }
    }

    if (maxX < minX || maxY < minY) return null

    const cMinX = Math.max(0, minX - 1)
    const cMinY = Math.max(0, minY - 1)
    const cMaxX = Math.min(sampleW - 1, maxX + 1)
    const cMaxY = Math.min(sampleH - 1, maxY + 1)

    const cropW = cMaxX - cMinX + 1
    const cropH = cMaxY - cMinY + 1
    const fgMask = new Uint8Array(cropW * cropH)

    for (let y = 0; y < cropH; y++) {
        const srcRow = (cMinY + y) * sampleW + cMinX
        const dstRow = y * cropW
        for (let x = 0; x < cropW; x++) {
            fgMask[dstRow + x] = fullMask[srcRow + x]
        }
    }

    const scaleX = rect.width / sampleW
    const scaleY = rect.height / sampleH

    return {
        fgMask,
        w: cropW,
        h: cropH,
        offsetX: cMinX * scaleX,
        offsetY: cMinY * scaleY,
        tightW: cropW * scaleX,
        tightH: cropH * scaleY,
    }
}

function rasterizeArbitraryShape(
    el: HTMLElement,
    rect: DOMRect,
    isEye = false
): SampledShape | null {
    try {
        const sampleW = Math.min(Math.max(1, Math.round(rect.width)), 180)
        const sampleH = Math.min(Math.max(1, Math.round(rect.height)), 180)

        const canvas = document.createElement("canvas")
        canvas.width = sampleW
        canvas.height = sampleH
        const ctx = canvas.getContext("2d", { willReadFrequently: true })
        if (!ctx) return null

        const canvasEl =
            el instanceof HTMLCanvasElement ? el : el.querySelector("canvas")
        if (canvasEl) {
            try {
                ctx.clearRect(0, 0, sampleW, sampleH)
                ctx.drawImage(canvasEl, 0, 0, sampleW, sampleH)
                const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data
                const tight = extractTightForegroundMask(
                    imgData,
                    sampleW,
                    sampleH,
                    rect
                )
                if (tight) return tight
            } catch {
                // Cross-origin fallback
            }
        }

        const svgEl =
            el.tagName.toLowerCase() === "svg"
                ? (el as unknown as SVGSVGElement)
                : el.querySelector("svg")
        if (svgEl) {
            ctx.clearRect(0, 0, sampleW, sampleH)
            drawSvgDirectToCanvas(svgEl, ctx, sampleW, sampleH)
            const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data
            const tight = extractTightForegroundMask(
                imgData,
                sampleW,
                sampleH,
                rect
            )
            if (tight) return tight
        }

        ctx.clearRect(0, 0, sampleW, sampleH)
        ctx.fillStyle = COLORS.inkPrimary
        if (isEye) {
            const rX = sampleW * 0.22
            const rY = sampleH * 0.4
            ctx.beginPath()
            ctx.ellipse(
                sampleW * 0.28,
                sampleH * 0.5,
                rX,
                rY,
                0,
                0,
                Math.PI * 2
            )
            ctx.fill()
            ctx.beginPath()
            ctx.ellipse(
                sampleW * 0.72,
                sampleH * 0.5,
                rX,
                rY,
                0,
                0,
                Math.PI * 2
            )
            ctx.fill()
        } else {
            ctx.beginPath()
            ctx.ellipse(
                sampleW / 2,
                sampleH / 2,
                sampleW / 2,
                sampleH / 2,
                0,
                0,
                Math.PI * 2
            )
            ctx.fill()
        }

        const fallbackData = ctx.getImageData(0, 0, sampleW, sampleH).data
        return extractTightForegroundMask(fallbackData, sampleW, sampleH, rect)
    } catch {
        return null
    }
}

/* -------------------------------------------------------------------------- 
3. ГИБРИДНЫЙ СБОРЩИК ГРАНИЦ ЭЛЕМЕНТОВ
-------------------------------------------------------------------------- */
const CANDIDATE_SELECTOR = [
    "[data-slide-index]",
    ".bento-card",
    "[class*='bento-card']",
    "img",
    "[data-ascii-target]",
    "[data-shape='arbitrary']",
    "[data-glyph]",
    "svg",
    "canvas:not([data-ascii-canvas])",
    ".interactive-eyes",
    "[data-framer-name*='eye' i]",
    "[class*='eye' i]",
    "[aria-label*='eye' i]",
].join(",")

function collectHybridVisualTargets(
    root: HTMLElement,
    hostRect: DOMRect
): FrontierTarget[] {
    const targets: FrontierTarget[] = []

    let formNode: Element | null = root.querySelector("form")
    if (!formNode) {
        const namedNodes = root.querySelectorAll<HTMLElement>(
            "[data-framer-name*='form' i]"
        )
        for (let i = 0; i < namedNodes.length; i++) {
            if (namedNodes[i].querySelector("input, textarea")) {
                formNode = namedNodes[i]
                break
            }
        }
    }

    if (formNode) {
        const fRect = formNode.getBoundingClientRect()
        if (fRect.width > 20 && fRect.height > 20) {
            targets.push({
                kind: "frontier-rect",
                rawElement: formNode as HTMLElement,
                left: fRect.left - hostRect.left,
                top: fRect.top - hostRect.top,
                width: fRect.width,
                height: fRect.height,
                solidColor: { r: 247, g: 243, b: 239, a: 1 },
                fgMask: null,
                maskWidth: 0,
                maskHeight: 0,
            })
        }
    } else {
        const controls = root.querySelectorAll<HTMLElement>(
            "input, textarea, button, [class*='input'], [class*='field']"
        )
        if (controls.length > 0) {
            let minL = Infinity
            let minT = Infinity
            let maxR = -Infinity
            let maxB = -Infinity
            for (let i = 0; i < controls.length; i++) {
                const cr = controls[i].getBoundingClientRect()
                if (cr.width < 10 || cr.height < 10) continue
                minL = Math.min(minL, cr.left)
                minT = Math.min(minT, cr.top)
                maxR = Math.max(maxR, cr.right)
                maxB = Math.max(maxB, cr.bottom)
            }
            if (minL < maxR && minT < maxB) {
                const padTop = 32
                targets.push({
                    kind: "frontier-rect",
                    rawElement: controls[0],
                    left: Math.max(0, minL - hostRect.left),
                    top: Math.max(0, minT - hostRect.top - padTop),
                    width: maxR - minL,
                    height: maxB - minT + padTop,
                    solidColor: { r: 247, g: 243, b: 239, a: 1 },
                    fgMask: null,
                    maskWidth: 0,
                    maskHeight: 0,
                })
            }
        }
    }

    const candidates = root.querySelectorAll<HTMLElement>(CANDIDATE_SELECTOR)
    const capturedArbitrary: HTMLElement[] = []

    for (let i = 0; i < candidates.length; i++) {
        const el = candidates[i]
        if (el === root) continue
        if (
            el.hasAttribute("data-ascii-ignore") ||
            el.closest("[data-ascii-ignore]")
        ) {
            continue
        }

        const tag = el.tagName.toLowerCase()
        if (
            tag === "h1" ||
            tag === "h2" ||
            el.hasAttribute("data-ascii-header") ||
            (el.getAttribute("data-framer-name")?.includes("SectionTitle") ??
                false)
        ) {
            continue
        }

        const rect = el.getBoundingClientRect()
        if (rect.width < 12 || rect.height < 12) continue

        if (
            rect.bottom <= hostRect.top ||
            rect.top >= hostRect.bottom ||
            rect.right <= hostRect.left ||
            rect.left >= hostRect.right
        ) {
            continue
        }

        const style = window.getComputedStyle(el)
        if (
            style.display === "none" ||
            style.visibility === "hidden" ||
            style.opacity === "0"
        ) {
            continue
        }

        const left = rect.left - hostRect.left
        const top = rect.top - hostRect.top

        const nameAttr = (
            el.getAttribute("data-framer-name") || ""
        ).toLowerCase()
        const classAttr = (
            typeof el.className === "string" ? el.className : ""
        ).toLowerCase()
        const ariaAttr = (el.getAttribute("aria-label") || "").toLowerCase()

        const isEyeElement =
            nameAttr.includes("eye") ||
            classAttr.includes("eye") ||
            ariaAttr.includes("eye") ||
            el.classList.contains("interactive-eyes") ||
            el.closest(".interactive-eyes") !== null

        const isArbitrary =
            isEyeElement ||
            el.getAttribute("data-shape") === "arbitrary" ||
            el.hasAttribute("data-glyph") ||
            tag === "svg" ||
            (tag === "canvas" && !el.hasAttribute("data-ascii-canvas"))

        if (isArbitrary) {
            if (
                tag !== "canvas" &&
                tag !== "svg" &&
                el.querySelector("canvas:not([data-ascii-canvas]), svg")
            ) {
                continue
            }

            if (capturedArbitrary.some((parent) => parent.contains(el))) {
                continue
            }

            const sampled = rasterizeArbitraryShape(el, rect, isEyeElement)
            if (sampled) {
                capturedArbitrary.push(el)
                targets.push({
                    kind: "arbitrary-shape",
                    rawElement: el,
                    left: left + sampled.offsetX,
                    top: top + sampled.offsetY,
                    width: sampled.tightW,
                    height: sampled.tightH,
                    solidColor: { r: 247, g: 243, b: 239, a: 1 },
                    fgMask: sampled.fgMask,
                    maskWidth: sampled.w,
                    maskHeight: sampled.h,
                })
            }
            continue
        }

        targets.push({
            kind: "frontier-rect",
            rawElement: el,
            left,
            top,
            width: rect.width,
            height: rect.height,
            solidColor: { r: 247, g: 243, b: 239, a: 1 },
            fgMask: null,
            maskWidth: 0,
            maskHeight: 0,
        })
    }

    return targets
}

/* -------------------------------------------------------------------------- 
4. SCRAMBLE ЗАГОЛОВКОВ (ЕДИНЫЙ BATCHED RAF: READ PHASE -> WRITE PHASE)
-------------------------------------------------------------------------- */
function useScrambleHeaders(
    containerRef: React.RefObject<HTMLDivElement | null>,
    isInView: boolean
) {
    const hasScrambledRef = useRef(false)

    useEffect(() => {
        if (!isInView || !containerRef.current || hasScrambledRef.current)
            return
        if (prefersReducedMotion()) {
            hasScrambledRef.current = true
            return
        }

        const root = containerRef.current
        const headingElements = Array.from(
            root.querySelectorAll<HTMLElement>(
                "h1, h2, [data-ascii-header='true'], [data-framer-name*='SectionTitle'], [data-framer-name*='SectionBadge']"
            )
        ).filter((el) => {
            const tag = el.tagName.toLowerCase()
            if (tag === "button" || tag === "input" || el.closest("button"))
                return false
            if (
                el.hasAttribute("data-text-motion") ||
                el.closest("[data-text-motion='true']") ||
                el.querySelector("[data-text-motion='true']")
            )
                return false
            if (
                el.closest("[data-slide-index]") ||
                el.closest("[role='group']")
            )
                return false
            return true
        })

        if (headingElements.length === 0) return
        hasScrambledRef.current = true

        interface HeadingState {
            el: HTMLElement
            originalText: string
            chars: string[]
            isSpace: boolean[]
            totalNonSpace: number
            buffer: string[]
            virtualElapsed: number
            lastOutput: string
            done: boolean
            rectTop: number
            rectBottom: number
        }

        const items: HeadingState[] = []
        for (let i = 0; i < headingElements.length; i++) {
            const el = headingElements[i]
            let originalText = el.getAttribute("data-original-text")
            if (!originalText) {
                originalText = el.textContent || ""
                if (!originalText.trim()) continue
                el.setAttribute("data-original-text", originalText)
            }
            const chars = originalText.split("")
            const isSpace = chars.map((c) => /\s/.test(c))
            items.push({
                el,
                originalText,
                chars,
                isSpace,
                totalNonSpace: isSpace.filter((s) => !s).length,
                buffer: new Array<string>(chars.length),
                virtualElapsed: 0,
                lastOutput: "",
                done: false,
                rectTop: 0,
                rectBottom: 0,
            })
        }

        if (items.length === 0) return

        const duration = 0.34
        const stagger = 0.015
        let lastTime = performance.now()
        let rafId = 0

        const tick = (now: number) => {
            const dt = Math.min(0.1, (now - lastTime) / 1000)
            lastTime = now
            const vh = window.innerHeight

            for (let k = 0; k < items.length; k++) {
                const it = items[k]
                if (it.done) continue
                const rect = it.el.getBoundingClientRect()
                it.rectTop = rect.top
                it.rectBottom = rect.bottom
            }

            let activeCount = 0
            for (let k = 0; k < items.length; k++) {
                const it = items[k]
                if (it.done) continue

                if (it.rectBottom <= 0) {
                    it.el.textContent = it.originalText
                    it.done = true
                    continue
                }

                const speedBoost = it.rectTop < vh * 0.3 ? 2.6 : 1
                it.virtualElapsed += dt * speedBoost
                const stepSeed = Math.floor(it.virtualElapsed / 0.04)
                let completed = 0

                for (let i = 0; i < it.chars.length; i++) {
                    if (it.isSpace[i]) {
                        it.buffer[i] = it.chars[i]
                        continue
                    }
                    const revealAt = i * stagger
                    if (it.virtualElapsed >= revealAt + duration) {
                        completed++
                        it.buffer[i] = it.chars[i]
                    } else if (it.virtualElapsed < revealAt) {
                        it.buffer[i] = " "
                    } else {
                        const idx = Math.floor(
                            pseudoRandom(stepSeed + i) * SCRAMBLE_GLYPHS.length
                        )
                        it.buffer[i] = SCRAMBLE_GLYPHS[idx]
                    }
                }

                const result = it.buffer.join("")
                if (result !== it.lastOutput) {
                    it.el.textContent = result
                    it.lastOutput = result
                }

                if (completed >= it.totalNonSpace) {
                    if (it.lastOutput !== it.originalText) {
                        it.el.textContent = it.originalText
                    }
                    it.done = true
                } else {
                    activeCount++
                }
            }

            if (activeCount > 0) {
                rafId = requestAnimationFrame(tick)
            }
        }

        rafId = requestAnimationFrame(tick)

        return () => {
            cancelAnimationFrame(rafId)
            for (let k = 0; k < items.length; k++) {
                items[k].el.textContent = items[k].originalText
            }
        }
    }, [isInView, containerRef])
}

/* -------------------------------------------------------------------------- 
5. ГИБРИДНЫЙ OVERRIDE: withAsciiDecompile
-------------------------------------------------------------------------- */
export function withAsciiDecompile(
    Component: ComponentType<any>
): ComponentType<any> {
    return (props: any) => {
        const wrapperRef = useRef<HTMLDivElement>(null)
        const canvasRef = useRef<HTMLCanvasElement>(null)
        const [isInView, setIsInView] = useState(false)
        const isVisibleRef = useRef(false)
        const hasAnimatedRef = useRef(false)
        const resumeRenderRef = useRef<(() => void) | null>(null)

        const maxProgressRef = useRef(0)
        const currentProgressRef = useRef(0)
        const maxFrontierRef = useRef(0)
        const currentFrontierRef = useRef(0)

        useScrambleHeaders(wrapperRef, isInView)

        useEffect(() => {
            const wrapper = wrapperRef.current
            if (!wrapper) return

            if (prefersReducedMotion()) {
                hasAnimatedRef.current = true
                return
            }

            const io = new IntersectionObserver(
                (entries) => {
                    const entry = entries[0]
                    isVisibleRef.current = entry.isIntersecting
                    if (entry.isIntersecting && !hasAnimatedRef.current) {
                        setIsInView(true)
                        resumeRenderRef.current?.()
                    }
                },
                { rootMargin: "160px 0px" }
            )

            io.observe(wrapper)
            return () => io.disconnect()
        }, [])

        useEffect(() => {
            const canvas = canvasRef.current
            const wrapper = wrapperRef.current
            if (!canvas || !wrapper || !isInView || hasAnimatedRef.current)
                return

            const ctx = canvas.getContext("2d", { alpha: true })
            if (!ctx) return

            const lowEnd = isLowEndDevice()
            const frameInterval = lowEnd ? 36 : 24

            let stickyChild: HTMLElement | undefined
            const descendants =
                wrapper.querySelectorAll<HTMLElement>("div, section")
            for (let i = 0; i < descendants.length; i++) {
                const pos = window.getComputedStyle(descendants[i]).position
                if (pos === "sticky" || pos === "-webkit-sticky") {
                    stickyChild = descendants[i]
                    break
                }
            }

            const stickyTop = stickyChild
                ? Math.max(
                    0,
                    parseFloat(window.getComputedStyle(stickyChild).top) || 0
                )
                : 0

            const host = stickyChild || wrapper
            const hostRect = host.getBoundingClientRect()
            const wrapperRect = wrapper.getBoundingClientRect()

            if (hostRect.bottom <= 0) {
                hasAnimatedRef.current = true
                return
            }

            const isColorEnabled = !!(
                host.getAttribute("data-ascii-carousel") === "true" ||
                host.querySelector("[data-ascii-carousel='true']") ||
                host.getAttribute("data-ascii-color") === "true"
            )

            const leftOffset = Math.round(hostRect.left - wrapperRect.left)
            const topOffset = Math.round(hostRect.top - wrapperRect.top)
            const targetWidth = Math.max(1, Math.round(hostRect.width))
            const targetHeight = Math.max(
                1,
                Math.round(stickyChild ? window.innerHeight : hostRect.height)
            )

            const maxDpr = lowEnd || window.innerWidth <= 768 ? 1 : 1.5
            const rawDpr = Math.min(window.devicePixelRatio || 1, maxDpr)
            const maxCanvasDim = 4096
            const dpr = Math.min(
                rawDpr,
                maxCanvasDim / Math.max(1, targetWidth),
                maxCanvasDim / Math.max(1, targetHeight)
            )

            canvas.style.left = `${leftOffset}px`
            canvas.style.top = `${topOffset}px`
            canvas.style.transform = "translate3d(0, 0, 0)"
            canvas.style.width = `${targetWidth}px`
            canvas.style.height = `${targetHeight}px`
            canvas.width = Math.max(1, Math.floor(targetWidth * dpr))
            canvas.height = Math.max(1, Math.floor(targetHeight * dpr))
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

            const targets = collectHybridVisualTargets(host, hostRect)
            targets.sort((a, b) => b.width * b.height - a.width * a.height)

            const atlasCache = new Map<number, GlyphAtlas>()

            const preparedTargets: PreparedTarget[] = targets.map((t) => {
                const { cellSize, fontSize } = computeAdaptiveCell(
                    t.width,
                    t.height,
                    t.kind,
                    lowEnd
                )
                const cols = Math.ceil(t.width / cellSize)
                const rows = Math.ceil(t.height / cellSize)

                if (!atlasCache.has(fontSize)) {
                    atlasCache.set(fontSize, createGlyphAtlas(fontSize, dpr))
                }

                let cellMask: Uint8Array | null = null
                if (t.fgMask && t.maskWidth > 0 && t.maskHeight > 0) {
                    cellMask = new Uint8Array(rows * cols)
                    const mW = t.maskWidth
                    const mH = t.maskHeight
                    const pxPerCellX = mW / cols
                    const pxPerCellY = mH / rows

                    for (let r = 0; r < rows; r++) {
                        const y0 = Math.floor(r * pxPerCellY)
                        const y1 = Math.min(
                            mH - 1,
                            Math.max(y0, Math.ceil((r + 1) * pxPerCellY) - 1)
                        )
                        const rowOffset = r * cols

                        for (let c = 0; c < cols; c++) {
                            const x0 = Math.floor(c * pxPerCellX)
                            const x1 = Math.min(
                                mW - 1,
                                Math.max(
                                    x0,
                                    Math.ceil((c + 1) * pxPerCellX) - 1
                                )
                            )

                            let hit = 0
                            for (let my = y0; my <= y1 && !hit; my++) {
                                const mRow = my * mW
                                for (let mx = x0; mx <= x1; mx++) {
                                    if (t.fgMask[mRow + mx] === 1) {
                                        hit = 1
                                        break
                                    }
                                }
                            }
                            cellMask[rowOffset + c] = hit
                        }
                    }
                }

                let colorData: Uint8ClampedArray | null = null
                if (isColorEnabled) {
                    const img =
                        t.rawElement instanceof HTMLImageElement
                            ? t.rawElement
                            : t.rawElement.querySelector("img")
                    if (img && img.complete && img.naturalWidth > 0) {
                        try {
                            const sCanvas = document.createElement("canvas")
                            sCanvas.width = cols
                            sCanvas.height = rows
                            const sCtx = sCanvas.getContext("2d", {
                                willReadFrequently: true,
                            })
                            if (sCtx) {
                                sCtx.drawImage(img, 0, 0, cols, rows)
                                colorData = sCtx.getImageData(
                                    0,
                                    0,
                                    cols,
                                    rows
                                ).data
                            }
                        } catch {
                            colorData = null
                        }
                    }
                }

                return {
                    kind: t.kind,
                    rawElement: t.rawElement,
                    left: t.left,
                    top: t.top,
                    width: t.width,
                    height: t.height,
                    solidColor: t.solidColor,
                    cellSize,
                    fontSize,
                    cols,
                    rows,
                    cellMask,
                    colorData,
                }
            })

            const updateImageColors = () => {
                if (!isColorEnabled) return
                for (let i = 0; i < preparedTargets.length; i++) {
                    const pt = preparedTargets[i]
                    if (pt.colorData) continue
                    const img =
                        pt.rawElement instanceof HTMLImageElement
                            ? pt.rawElement
                            : pt.rawElement.querySelector("img")
                    if (img && img.complete && img.naturalWidth > 0) {
                        try {
                            const sCanvas = document.createElement("canvas")
                            sCanvas.width = pt.cols
                            sCanvas.height = pt.rows
                            const sCtx = sCanvas.getContext("2d", {
                                willReadFrequently: true,
                            })
                            if (sCtx) {
                                sCtx.drawImage(img, 0, 0, pt.cols, pt.rows)
                                pt.colorData = sCtx.getImageData(
                                    0,
                                    0,
                                    pt.cols,
                                    pt.rows
                                ).data
                            }
                        } catch {
                            pt.colorData = null
                        }
                    }
                }
            }

            if (isColorEnabled) {
                const imgList = host.querySelectorAll<HTMLImageElement>("img")
                imgList.forEach((img) => {
                    if (!img.complete) {
                        img.addEventListener("load", updateImageColors, {
                            once: true,
                        })
                    }
                })
            }

            let animId = 0
            const startTime = performance.now()
            let lastDrawTime = 0
            let lastDrawnFrontier = -1
            let lastChurnSeed = -1
            let lastStickyDeltaY = 0

            canvas.style.opacity = "1"
            canvas.style.display = "block"

            const frontierWaveHeight = 110
            const totalScanDistance = targetHeight + frontierWaveHeight

            const finishAnimation = () => {
                hasAnimatedRef.current = true
                resumeRenderRef.current = null
                canvas.style.opacity = "0"
                canvas.style.display = "none"
                canvas.style.transform = "translate3d(0, 0, 0)"
                ctx.clearRect(0, 0, targetWidth, targetHeight)
                canvas.width = 0
                canvas.height = 0
                atlasCache.clear()
            }

            const render = (now: number) => {
                animId = 0
                if (hasAnimatedRef.current) return

                if (!isVisibleRef.current) {
                    return
                }

                if (now - lastDrawTime < frameInterval) {
                    animId = requestAnimationFrame(render)
                    return
                }
                lastDrawTime = now

                const currentHostRect = host.getBoundingClientRect()

                if (currentHostRect.bottom <= 0) {
                    finishAnimation()
                    return
                }

                const vh = window.innerHeight
                let isFinished = false

                if (stickyChild) {
                    const currentWrapperRect = wrapper.getBoundingClientRect()
                    const deltaY = Math.round(
                        currentHostRect.top - currentWrapperRect.top - topOffset
                    )
                    if (deltaY !== lastStickyDeltaY) {
                        canvas.style.transform = `translate3d(0, ${deltaY}px, 0)`
                        lastStickyDeltaY = deltaY
                    }

                    const endOffset = Math.max(stickyTop + 24, vh * 0.12)
                    const startOffset = Math.max(endOffset + 120, vh * 0.88)
                    const scrolledDistance = startOffset - currentHostRect.top
                    const targetProgress = clamp(
                        scrolledDistance / Math.max(1, startOffset - endOffset),
                        0,
                        1
                    )

                    if (targetProgress > maxProgressRef.current) {
                        maxProgressRef.current = targetProgress
                    }

                    const diff =
                        maxProgressRef.current - currentProgressRef.current
                    if (diff > 0) {
                        const catchUpFactor = diff > 0.25 ? 0.65 : 0.36
                        currentProgressRef.current += Math.max(
                            diff * catchUpFactor,
                            0.035
                        )
                        if (
                            currentProgressRef.current > maxProgressRef.current
                        ) {
                            currentProgressRef.current = maxProgressRef.current
                        }
                    }

                    const progress = currentProgressRef.current
                    currentFrontierRef.current = progress * totalScanDistance
                    isFinished = progress >= 0.995
                } else {
                    const visiblePx = vh - currentHostRect.top
                    const targetY = clamp(
                        visiblePx + frontierWaveHeight + 24,
                        0,
                        totalScanDistance + 24
                    )

                    if (targetY > maxFrontierRef.current) {
                        maxFrontierRef.current = targetY
                    }

                    const diff =
                        maxFrontierRef.current - currentFrontierRef.current
                    if (diff > 0) {
                        const catchUpFactor = diff > vh * 0.3 ? 0.68 : 0.38
                        currentFrontierRef.current += Math.max(
                            diff * catchUpFactor,
                            10
                        )
                        if (
                            currentFrontierRef.current > maxFrontierRef.current
                        ) {
                            currentFrontierRef.current = maxFrontierRef.current
                        }
                    }

                    isFinished =
                        currentFrontierRef.current >= totalScanDistance ||
                        currentHostRect.bottom <= vh * 0.25
                }

                if (isFinished) {
                    finishAnimation()
                    return
                }

                const currentFrontierY = currentFrontierRef.current
                const elapsed = now - startTime
                const churnSeed = Math.floor(elapsed / 38)

                if (
                    Math.abs(currentFrontierY - lastDrawnFrontier) < 0.5 &&
                    churnSeed === lastChurnSeed
                ) {
                    animId = requestAnimationFrame(render)
                    return
                }
                lastDrawnFrontier = currentFrontierY
                lastChurnSeed = churnSeed

                ctx.clearRect(0, 0, targetWidth, targetHeight)

                if (isColorEnabled) {
                    ctx.textBaseline = "middle"
                    ctx.textAlign = "center"
                }

                for (let tIdx = 0; tIdx < preparedTargets.length; tIdx++) {
                    const target = preparedTargets[tIdx]
                    const targetBottom = target.top + target.height

                    if (currentFrontierY - targetBottom >= frontierWaveHeight) {
                        continue
                    }

                    if (!target.cellMask && currentFrontierY <= target.top) {
                        ctx.globalAlpha = 1
                        ctx.fillStyle = BG_BASE_HEX
                        ctx.fillRect(
                            target.left,
                            target.top,
                            target.width,
                            target.height
                        )
                        continue
                    }

                    const atlas = atlasCache.get(target.fontSize)
                    const useColorText = isColorEnabled && !!target.colorData
                    if (useColorText) {
                        ctx.font = `700 ${target.fontSize}px "JetBrains Mono", monospace`
                    }

                    for (let r = 0; r < target.rows; r++) {
                        const cellTop = target.top + r * target.cellSize
                        const cellH = Math.min(
                            target.cellSize,
                            target.height - r * target.cellSize
                        )
                        if (cellH <= 0) continue

                        const cellCenterY = cellTop + cellH * 0.5
                        const dist = currentFrontierY - cellCenterY

                        if (dist >= frontierWaveHeight) continue

                        const inWave = dist > 0

                        if (!inWave && !target.cellMask) {
                            ctx.globalAlpha = 1
                            ctx.fillStyle = BG_BASE_HEX
                            ctx.fillRect(
                                target.left,
                                cellTop,
                                target.width,
                                targetBottom - cellTop
                            )
                            break
                        }

                        const norm = inWave ? dist / frontierWaveHeight : 0
                        const curtainAlpha = inWave
                            ? Math.pow(1 - norm, 1.4)
                            : 1
                        const glyphAlpha = inWave
                            ? Math.sin(norm * Math.PI) * 0.95
                            : 0

                        if (!target.cellMask) {
                            ctx.globalAlpha = curtainAlpha
                            ctx.fillStyle = BG_BASE_HEX
                            ctx.fillRect(
                                target.left,
                                cellTop,
                                target.width,
                                cellH
                            )
                        } else {
                            ctx.globalAlpha = curtainAlpha
                            ctx.fillStyle = BG_BASE_HEX
                            const rowOffset = r * target.cols
                            for (let c = 0; c < target.cols; c++) {
                                if (target.cellMask[rowOffset + c] === 0)
                                    continue
                                const cellLeft =
                                    target.left + c * target.cellSize
                                const cellW = Math.min(
                                    target.cellSize,
                                    target.width - c * target.cellSize
                                )
                                if (cellW > 0) {
                                    ctx.fillRect(
                                        cellLeft,
                                        cellTop,
                                        cellW,
                                        cellH
                                    )
                                }
                            }
                        }

                        if (inWave && glyphAlpha > 0.05 && atlas) {
                            const rowOffset = r * target.cols
                            const baseSeed = churnSeed + tIdx * 1009 + rowOffset
                            const halfSlot = atlas.slotCss * 0.5
                            const drawY = cellCenterY - halfSlot

                            if (!useColorText) {
                                ctx.globalAlpha = glyphAlpha
                                for (let c = 0; c < target.cols; c++) {
                                    if (
                                        target.cellMask &&
                                        target.cellMask[rowOffset + c] === 0
                                    ) {
                                        continue
                                    }
                                    const seed = baseSeed + c
                                    const charIndex = Math.floor(
                                        pseudoRandom(seed) * MATRIX_LEN
                                    )
                                    if (MATRIX_CHARS[charIndex] === " ")
                                        continue

                                    const cellW = Math.min(
                                        target.cellSize,
                                        target.width - c * target.cellSize
                                    )
                                    if (cellW <= 0) continue

                                    const isGlitch =
                                        pseudoRandom(seed + 17) > 0.88
                                    const cx =
                                        target.left +
                                        c * target.cellSize +
                                        cellW * 0.5

                                    ctx.drawImage(
                                        atlas.canvas,
                                        charIndex * atlas.slotPx,
                                        isGlitch ? atlas.slotPx : 0,
                                        atlas.slotPx,
                                        atlas.slotPx,
                                        cx - halfSlot,
                                        drawY,
                                        atlas.slotCss,
                                        atlas.slotCss
                                    )
                                }
                            } else {
                                for (let c = 0; c < target.cols; c++) {
                                    if (
                                        target.cellMask &&
                                        target.cellMask[rowOffset + c] === 0
                                    ) {
                                        continue
                                    }
                                    const seed = baseSeed + c
                                    const charIndex = Math.floor(
                                        pseudoRandom(seed) * MATRIX_LEN
                                    )
                                    const ch = MATRIX_CHARS[charIndex]
                                    if (ch === " ") continue

                                    const cellW = Math.min(
                                        target.cellSize,
                                        target.width - c * target.cellSize
                                    )
                                    if (cellW <= 0) continue

                                    const cx =
                                        target.left +
                                        c * target.cellSize +
                                        cellW * 0.5
                                    const isGlitch =
                                        pseudoRandom(seed + 17) > 0.88

                                    if (isGlitch) {
                                        ctx.globalAlpha = glyphAlpha
                                        ctx.drawImage(
                                            atlas.canvas,
                                            charIndex * atlas.slotPx,
                                            atlas.slotPx * 2,
                                            atlas.slotPx,
                                            atlas.slotPx,
                                            cx - halfSlot,
                                            drawY,
                                            atlas.slotCss,
                                            atlas.slotCss
                                        )
                                    } else {
                                        const pIdx = (rowOffset + c) * 4
                                        const a = target.colorData![pIdx + 3]
                                        if (a > 20) {
                                            ctx.globalAlpha = 1
                                            ctx.fillStyle = `rgba(${target.colorData![pIdx]},${target.colorData![pIdx + 1]},${target.colorData![pIdx + 2]},${glyphAlpha * (a / 255)})`
                                            ctx.fillText(ch, cx, cellCenterY)
                                        } else {
                                            ctx.globalAlpha = glyphAlpha
                                            ctx.drawImage(
                                                atlas.canvas,
                                                charIndex * atlas.slotPx,
                                                0,
                                                atlas.slotPx,
                                                atlas.slotPx,
                                                cx - halfSlot,
                                                drawY,
                                                atlas.slotCss,
                                                atlas.slotCss
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                ctx.globalAlpha = 1
                animId = requestAnimationFrame(render)
            }

            resumeRenderRef.current = () => {
                if (!hasAnimatedRef.current && !animId && isVisibleRef.current) {
                    animId = requestAnimationFrame(render)
                }
            }

            if (isVisibleRef.current) {
                animId = requestAnimationFrame(render)
            }

            return () => {
                resumeRenderRef.current = null
                cancelAnimationFrame(animId)
                ctx.clearRect(0, 0, targetWidth, targetHeight)
                atlasCache.clear()
            }
        }, [isInView])

        return (
            <div
                ref={wrapperRef}
                style={{ position: "relative", width: "100%", height: "auto" }}
            >
                <canvas
                    ref={canvasRef}
                    data-ascii-canvas="true"
                    style={{
                        position: "absolute",
                        pointerEvents: "none",
                        zIndex: 35,
                        opacity: 0,
                        display: "none",
                        willChange: "transform",
                    }}
                />
                <Component {...props} />
            </div>
        )
    }
}

/* -------------------------------------------------------------------------- 
5.1. РАДИАЛЬНЫЙ ASCII-REVEAL OVERRIDE (С GLYPH ATLAS)
-------------------------------------------------------------------------- */
export function withInstantAsciiReveal(
    Component: ComponentType<any>
): ComponentType<any> {
    return (props: any) => {
        const wrapperRef = useRef<HTMLDivElement>(null)
        const canvasRef = useRef<HTMLCanvasElement>(null)
        const hasAnimatedRef = useRef(false)

        useEffect(() => {
            const canvas = canvasRef.current
            const wrapper = wrapperRef.current
            if (!canvas || !wrapper || hasAnimatedRef.current) return

            if (prefersReducedMotion()) {
                hasAnimatedRef.current = true
                canvas.style.opacity = "0"
                canvas.style.display = "none"
                return
            }

            const ctx = canvas.getContext("2d", { alpha: true })
            if (!ctx) return

            const lowEnd = isLowEndDevice() || window.innerWidth <= 768
            const frameInterval = lowEnd ? 36 : 24
            const maxDpr = lowEnd ? 1 : 1.5
            const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)

            let animId = 0
            let hasStarted = false
            let isInitialized = false
            let targetWidth = 0
            let targetHeight = 0
            let cellSize = 12
            let fontSize = 10
            let cols = 1
            let rows = 1
            let distMap: Float32Array | null = null
            let colorData: Uint8ClampedArray | null = null
            let atlas: GlyphAtlas | null = null
            let startTime = 0
            let lastDrawTime = 0
            let lastDrawnRadius = -1
            let lastChurnSeed = -1

            const frontierWaveRadius = 110
            let totalScanRadius = frontierWaveRadius

            const mediaElements = Array.from(
                wrapper.querySelectorAll<HTMLImageElement | HTMLVideoElement>(
                    "img, video"
                )
            )
            const hasMedia = mediaElements.length > 0

            const trySampleColors = () => {
                if (!hasMedia || colorData || !isInitialized) return
                colorData = sampleMediaColors(wrapper, cols, rows)
            }

            mediaElements.forEach((media) => {
                if (media instanceof HTMLImageElement && !media.complete) {
                    media.addEventListener("load", trySampleColors, {
                        once: true,
                    })
                } else if (
                    media instanceof HTMLVideoElement &&
                    media.readyState < 2
                ) {
                    media.addEventListener("loadeddata", trySampleColors, {
                        once: true,
                    })
                }
            })

            const finishAnimation = () => {
                hasAnimatedRef.current = true
                canvas.style.opacity = "0"
                canvas.style.display = "none"
                canvas.style.backgroundColor = "transparent"
                ctx.clearRect(0, 0, targetWidth, targetHeight)
                canvas.width = 0
                canvas.height = 0
                atlas = null
            }

            const render = (now: number) => {
                if (hasAnimatedRef.current) return

                if (!isInitialized) {
                    const rect = wrapper.getBoundingClientRect()
                    if (rect.width < 2 || rect.height < 2) {
                        animId = requestAnimationFrame(render)
                        return
                    }

                    targetWidth = Math.round(rect.width)
                    targetHeight = Math.round(rect.height)

                    const originX = targetWidth * 0.5
                    const originY = 0
                    const maxRadius = Math.hypot(originX, targetHeight)
                    totalScanRadius = maxRadius + frontierWaveRadius

                    canvas.width = Math.max(1, Math.floor(targetWidth * dpr))
                    canvas.height = Math.max(1, Math.floor(targetHeight * dpr))
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

                    const adaptive = computeAdaptiveCell(
                        targetWidth,
                        targetHeight,
                        "frontier-rect",
                        lowEnd
                    )
                    cellSize = adaptive.cellSize
                    fontSize = adaptive.fontSize
                    cols = Math.ceil(targetWidth / cellSize)
                    rows = Math.ceil(targetHeight / cellSize)

                    atlas = createGlyphAtlas(fontSize, dpr)

                    distMap = new Float32Array(rows * cols)
                    for (let r = 0; r < rows; r++) {
                        const cellTop = r * cellSize
                        const cellH = Math.min(cellSize, targetHeight - cellTop)
                        const dy = cellTop + cellH * 0.5 - originY
                        const rowOffset = r * cols
                        for (let c = 0; c < cols; c++) {
                            const cellLeft = c * cellSize
                            const cellW = Math.min(
                                cellSize,
                                targetWidth - cellLeft
                            )
                            const dx = cellLeft + cellW * 0.5 - originX
                            distMap[rowOffset + c] = Math.hypot(dx, dy)
                        }
                    }

                    isInitialized = true
                    startTime = now
                    trySampleColors()
                    canvas.style.backgroundColor = "transparent"
                }

                if (now - lastDrawTime < frameInterval) {
                    animId = requestAnimationFrame(render)
                    return
                }
                lastDrawTime = now

                if (hasMedia && !colorData) {
                    trySampleColors()
                }

                const elapsed = now - startTime
                const rawProgress = clamp(
                    elapsed / INSTANT_REVEAL_DURATION_MS,
                    0,
                    1
                )

                if (rawProgress >= 1) {
                    finishAnimation()
                    return
                }

                const easedProgress = 1 - Math.pow(1 - rawProgress, 2.2)
                const currentRadius = easedProgress * totalScanRadius
                const churnSeed = Math.floor(elapsed / 38)

                if (
                    Math.abs(currentRadius - lastDrawnRadius) < 0.5 &&
                    churnSeed === lastChurnSeed
                ) {
                    animId = requestAnimationFrame(render)
                    return
                }
                lastDrawnRadius = currentRadius
                lastChurnSeed = churnSeed

                ctx.clearRect(0, 0, targetWidth, targetHeight)

                if (colorData) {
                    ctx.textBaseline = "middle"
                    ctx.textAlign = "center"
                    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
                }

                const distances = distMap!
                const activeAtlas = atlas!
                const halfSlot = activeAtlas.slotCss * 0.5

                for (let r = 0; r < rows; r++) {
                    const cellTop = r * cellSize
                    const cellH = Math.min(cellSize, targetHeight - cellTop)
                    if (cellH <= 0) continue

                    const cellCenterY = cellTop + cellH * 0.5
                    const drawY = cellCenterY - halfSlot
                    const rowOffset = r * cols
                    const baseSeed = churnSeed + rowOffset

                    let c = 0
                    while (c < cols) {
                        const cellDist = distances[rowOffset + c]
                        const dist = currentRadius - cellDist

                        if (dist >= frontierWaveRadius) {
                            c++
                            continue
                        }

                        if (dist <= 0) {
                            const runStart = c
                            while (
                                c < cols &&
                                currentRadius - distances[rowOffset + c] <= 0
                            ) {
                                c++
                            }
                            const runLeft = runStart * cellSize
                            const runRight = Math.min(targetWidth, c * cellSize)
                            ctx.globalAlpha = 1
                            ctx.fillStyle = BG_BASE_HEX
                            ctx.fillRect(
                                runLeft,
                                cellTop,
                                runRight - runLeft + 0.5,
                                cellH + 0.5
                            )
                            continue
                        }

                        const cellLeft = c * cellSize
                        const cellW = Math.min(cellSize, targetWidth - cellLeft)
                        if (cellW > 0) {
                            const norm = dist / frontierWaveRadius
                            const curtainAlpha = Math.pow(1 - norm, 1.4)
                            const glyphAlpha = Math.sin(norm * Math.PI) * 0.95

                            ctx.globalAlpha = curtainAlpha
                            ctx.fillStyle = BG_BASE_HEX
                            ctx.fillRect(
                                cellLeft,
                                cellTop,
                                cellW + 0.5,
                                cellH + 0.5
                            )

                            if (glyphAlpha > 0.05) {
                                const seed = baseSeed + c
                                const charIndex = Math.floor(
                                    pseudoRandom(seed) * MATRIX_LEN
                                )
                                const ch = MATRIX_CHARS[charIndex]
                                if (ch !== " ") {
                                    const cx = cellLeft + cellW * 0.5
                                    const isGlitch =
                                        pseudoRandom(seed + 17) > 0.88

                                    if (isGlitch || !colorData) {
                                        ctx.globalAlpha = glyphAlpha
                                        ctx.drawImage(
                                            activeAtlas.canvas,
                                            charIndex * activeAtlas.slotPx,
                                            isGlitch
                                                ? activeAtlas.slotPx * 2
                                                : 0,
                                            activeAtlas.slotPx,
                                            activeAtlas.slotPx,
                                            cx - halfSlot,
                                            drawY,
                                            activeAtlas.slotCss,
                                            activeAtlas.slotCss
                                        )
                                    } else {
                                        const pIdx = (rowOffset + c) * 4
                                        const a = colorData[pIdx + 3]
                                        if (a > 20) {
                                            ctx.globalAlpha = 1
                                            ctx.fillStyle = `rgba(${colorData[pIdx]},${colorData[pIdx + 1]},${colorData[pIdx + 2]},${glyphAlpha * (a / 255)})`
                                            ctx.fillText(ch, cx, cellCenterY)
                                        } else {
                                            ctx.globalAlpha = glyphAlpha
                                            ctx.drawImage(
                                                activeAtlas.canvas,
                                                charIndex * activeAtlas.slotPx,
                                                0,
                                                activeAtlas.slotPx,
                                                activeAtlas.slotPx,
                                                cx - halfSlot,
                                                drawY,
                                                activeAtlas.slotCss,
                                                activeAtlas.slotCss
                                            )
                                        }
                                    }
                                }
                            }
                        }
                        c++
                    }
                }

                ctx.globalAlpha = 1
                animId = requestAnimationFrame(render)
            }

            const io = new IntersectionObserver(
                (entries) => {
                    if (
                        entries[0].isIntersecting &&
                        !hasStarted &&
                        !hasAnimatedRef.current
                    ) {
                        hasStarted = true
                        io.disconnect()
                        animId = requestAnimationFrame(render)
                    }
                },
                {
                    rootMargin: `-${VIEWPORT_TRIGGER_PX}px 0px -${VIEWPORT_TRIGGER_PX}px 0px`,
                    threshold: 0,
                }
            )

            io.observe(wrapper)

            return () => {
                io.disconnect()
                cancelAnimationFrame(animId)
                mediaElements.forEach((media) => {
                    media.removeEventListener("load", trySampleColors)
                    media.removeEventListener("loadeddata", trySampleColors)
                })
                ctx.clearRect(0, 0, targetWidth, targetHeight)
                atlas = null
            }
        }, [])

        const { style, className, ...restProps } = props
        const outerPosition =
            style?.position && style.position !== "static"
                ? style.position
                : "relative"

        return (
            <div
                ref={wrapperRef}
                className={className}
                style={{
                    ...style,
                    position: outerPosition,
                    overflow: "hidden",
                }}
            >
                <canvas
                    ref={canvasRef}
                    data-ascii-canvas="true"
                    style={{
                        position: "absolute",
                        inset: 0,
                        width: "100%",
                        height: "100%",
                        pointerEvents: "none",
                        zIndex: 35,
                        opacity: 1,
                        display: "block",
                        backgroundColor: BG_BASE_HEX,
                    }}
                />
                <Component
                    {...restProps}
                    style={{
                        width: "100%",
                        height: "100%",
                    }}
                />
            </div>
        )
    }
}

/* -------------------------------------------------------------------------- 
6. СОПУТСТВУЮЩИЕ OVERRIDE-КОМПОНЕНТЫ
-------------------------------------------------------------------------- */
export function withNegativeGapStack(
    Component: ComponentType<any>
): ComponentType<any> {
    return (props: any) => (
        <Component
            {...props}
            style={{
                ...props.style,
                backgroundColor: COLORS.bgCanvas,
                overflow: "visible",
                gap: "0px",
                margin: 0,
                padding: 0,
                border: "none",
                outline: "none",
            }}
        />
    )
}

export function withScrollCollapse(
    Component: ComponentType<any>
): ComponentType<any> {
    return (props: any) => {
        const containerRef = useRef<HTMLDivElement>(null)
        const lowEnd = useMemo(() => isLowEndDevice(), [])

        // Детерминированный SSR-state исключает hydration mismatch стилей
        const [windowSize, setWindowSize] = useState(SSR_VIEWPORT)
        const [screen, setScreen] = useState<"desktop" | "tablet" | "mobile">(
            "desktop"
        )
        const layoutTick = useMotionValue(0)

        const [desktopEndY, setDesktopEndY] = useState(CONFIG.desktop.endY)
        const [mobileEndY, setMobileEndY] = useState(CONFIG.mobile.endY)

        const { scrollYProgress } = useScroll({
            target: containerRef,
            offset: ["start start", "end end"],
        })

        const smoothProgress = useSpring(
            scrollYProgress,
            lowEnd
                ? {
                    stiffness: 420,
                    damping: 46,
                    mass: 0.05,
                    restDelta: 0.004,
                    restSpeed: 0.004,
                }
                : {
                    stiffness: 260,
                    damping: 40,
                    mass: 0.1,
                    restDelta: 0.002,
                    restSpeed: 0.002,
                }
        )

        useIsomorphicLayoutEffect(() => {
            const originalBodyBg = document.body.style.backgroundColor
            const originalHtmlBg =
                document.documentElement.style.backgroundColor

            document.body.style.backgroundColor = COLORS.bgCanvas
            document.documentElement.style.backgroundColor = COLORS.bgCanvas

            const syncViewport = () => {
                const { width, height } = getViewportDimensions(
                    containerRef.current
                )
                setWindowSize((prev) =>
                    prev.width === width && prev.height === height
                        ? prev
                        : { width, height }
                )
                const nextScreen = getScreenType(width)
                setScreen((prev) => (prev === nextScreen ? prev : nextScreen))
            }

            syncViewport()
            smoothProgress.jump(scrollYProgress.get())

            const rafSync = requestAnimationFrame(() => {
                syncViewport()
                smoothProgress.jump(scrollYProgress.get())
                layoutTick.set(layoutTick.get() + 1)
            })
            const settleTimer = window.setTimeout(() => {
                syncViewport()
                layoutTick.set(layoutTick.get() + 1)
            }, 150)

            let resizeTimer: number | undefined
            const handleResize = () => {
                window.clearTimeout(resizeTimer)
                resizeTimer = window.setTimeout(syncViewport, 60)
            }

            const handlePageShow = () => {
                syncViewport()
                smoothProgress.jump(scrollYProgress.get())
                layoutTick.set(layoutTick.get() + 1)
            }

            window.addEventListener("resize", handleResize, { passive: true })
            window.addEventListener("orientationchange", handlePageShow, {
                passive: true,
            })
            window.addEventListener("pageshow", handlePageShow, {
                passive: true,
            })
            window.visualViewport?.addEventListener("resize", handleResize, {
                passive: true,
            })

            let ro: ResizeObserver | undefined
            if (typeof ResizeObserver !== "undefined" && containerRef.current) {
                ro = new ResizeObserver(handleResize)
                ro.observe(containerRef.current)
            }

            return () => {
                cancelAnimationFrame(rafSync)
                window.clearTimeout(settleTimer)
                window.clearTimeout(resizeTimer)
                window.removeEventListener("resize", handleResize)
                window.removeEventListener("orientationchange", handlePageShow)
                window.removeEventListener("pageshow", handlePageShow)
                window.visualViewport?.removeEventListener(
                    "resize",
                    handleResize
                )
                ro?.disconnect()
                document.body.style.backgroundColor = originalBodyBg
                document.documentElement.style.backgroundColor = originalHtmlBg
            }
        }, [scrollYProgress, smoothProgress, layoutTick])

        // Мгновенная синхронизация пружины при якорном переходе или резком скачке
        useEffect(() => {
            let lastRaw = scrollYProgress.get()
            const unsubScroll = scrollYProgress.on("change", (latest) => {
                if (isAnchorNavigating() || Math.abs(latest - lastRaw) > 0.14) {
                    smoothProgress.jump(latest)
                }
                lastRaw = latest
            })

            let rafId = 0
            const unsubAnchor = subscribeAnchorNavigation(() => {
                smoothProgress.jump(scrollYProgress.get())
                cancelAnimationFrame(rafId)
                rafId = requestAnimationFrame(() => {
                    smoothProgress.jump(scrollYProgress.get())
                })
            })

            return () => {
                cancelAnimationFrame(rafId)
                unsubScroll()
                unsubAnchor()
            }
        }, [scrollYProgress, smoothProgress])

        const heroMetrics = computeHeroMetrics(screen, windowSize.width)
        const activeEndY =
            screen === "mobile"
                ? mobileEndY
                : screen === "desktop"
                    ? desktopEndY
                    : heroMetrics.endY

        const endHInset = Math.max(
            0,
            (windowSize.width - heroMetrics.width) * 0.5
        )
        const endVInset = Math.max(
            0,
            (windowSize.height - heroMetrics.height) * 0.5
        )

        const useRadius = CONFIG.endRadius > 0
        const maxShutterScaleX =
            windowSize.width > 0
                ? Math.max(0, 1 - heroMetrics.width / windowSize.width)
                : 0
        const maxShutterScaleY =
            windowSize.height > 0
                ? Math.max(0, 1 - heroMetrics.height / windowSize.height)
                : 0

        const layoutRef = useRef({
            endHInset,
            endVInset,
            maxShutterScaleX,
            maxShutterScaleY,
            startY: heroMetrics.startY,
            endY: activeEndY + heroMetrics.titleOffsetY,
            targetX: heroMetrics.baseCompensationX + (heroMetrics.endX || 0),
        })
        layoutRef.current = {
            endHInset,
            endVInset,
            maxShutterScaleX,
            maxShutterScaleY,
            startY: heroMetrics.startY,
            endY: activeEndY + heroMetrics.titleOffsetY,
            targetX: heroMetrics.baseCompensationX + (heroMetrics.endX || 0),
        }

        useIsomorphicLayoutEffect(() => {
            layoutTick.set(layoutTick.get() + 1)
        }, [
            windowSize.width,
            windowSize.height,
            screen,
            desktopEndY,
            mobileEndY,
            layoutTick,
        ])

        const shutterScaleX = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const maxX = layoutRef.current.maxShutterScaleX
                if (p <= 0.04) return 0
                if (p >= 0.35) return maxX
                return maxX * ((p - 0.04) / 0.31)
            }
        )

        const shutterScaleY = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const maxY = layoutRef.current.maxShutterScaleY
                if (p <= 0.04) return 0
                if (p >= 0.35) return maxY
                return maxY * ((p - 0.04) / 0.31)
            }
        )

        const clipPath = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                if (!useRadius) return undefined
                const p = Number(rawP)
                const { endHInset: hIn, endVInset: vIn } = layoutRef.current
                if (p <= 0.04) return "inset(0px 0px)"
                if (p >= 0.35) {
                    return `inset(${vIn.toFixed(1)}px ${hIn.toFixed(1)}px round ${CONFIG.endRadius}px)`
                }
                const t = (p - 0.04) / 0.31
                return `inset(${(vIn * t).toFixed(1)}px ${(hIn * t).toFixed(1)}px round ${(CONFIG.endRadius * t).toFixed(1)}px)`
            }
        )

        const leftTextX = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                if (p >= 0.35) return 0
                const t = p <= 0.04 ? 0 : (p - 0.04) / 0.31
                return -layoutRef.current.endHInset * (1 - t)
            }
        )

        const rightTextX = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                if (p >= 0.35) return 0
                const t = p <= 0.04 ? 0 : (p - 0.04) / 0.31
                return layoutRef.current.endHInset * (1 - t)
            }
        )

        const y = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const { startY: start, endY: end } = layoutRef.current
                if (p <= 0.04) return 0
                if (p <= 0.35) {
                    return start * ((p - 0.04) / 0.31)
                }
                if (p <= 0.92) {
                    return start + (end - start) * ((p - 0.35) / 0.57)
                }
                return end
            }
        )

        const x = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const targetX = layoutRef.current.targetX
                if (p <= 0.04) return 0
                if (p <= 0.35) {
                    return targetX * ((p - 0.04) / 0.31)
                }
                return targetX
            }
        )

        const exitOpacity = useTransform(smoothProgress, [0.88, 0.98], [1, 0])
        const heroVisibility = useTransform(smoothProgress, (p) =>
            p >= 0.99 ? "hidden" : "visible"
        )

        const sideTextOpacity = useTransform(
            smoothProgress,
            [0, 0.28, 0.38, 0.88, 0.98],
            [0, 0, 1, 1, 0]
        )
        const sideTextY = useTransform(
            smoothProgress,
            [0, 0.28, 0.38, 1],
            [10, 10, 0, 0]
        )

        return (
            <div
                ref={containerRef}
                style={{
                    height: CONFIG.scrollHeight,
                    position: "relative",
                    width: "100%",
                    maxWidth: "100%",
                    margin: 0,
                    padding: 0,
                    backgroundColor: COLORS.bgCanvas,
                    marginBottom: "-220vh",
                    border: "none",
                    outline: "none",
                    zIndex: 1,
                }}
            >
                {ENABLE_DEV_SLIDERS && (
                    <div
                        style={{
                            position: "fixed",
                            bottom: 24,
                            left: 24,
                            zIndex: 9999,
                            background: `rgba(${PALETTE_RGB.n950},0.85)`,
                            border: `1px solid ${COLORS.borderStrong}`,
                            padding: "16px",
                            borderRadius: "8px",
                            color: COLORS.inkPrimary,
                            fontFamily: "monospace",
                            fontSize: "12px",
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                        }}
                    >
                        <div>
                            <label>Desktop End Y: {desktopEndY}px</label>
                            <input
                                type="range"
                                min="-600"
                                max="100"
                                value={desktopEndY}
                                onChange={(e) =>
                                    setDesktopEndY(Number(e.target.value))
                                }
                                style={{ width: "100%" }}
                            />
                        </div>
                        <div>
                            <label>Mobile End Y: {mobileEndY}px</label>
                            <input
                                type="range"
                                min="-400"
                                max="100"
                                value={mobileEndY}
                                onChange={(e) =>
                                    setMobileEndY(Number(e.target.value))
                                }
                                style={{ width: "100%" }}
                            />
                        </div>
                    </div>
                )}

                <div
                    style={{
                        position: "sticky",
                        top: 0,
                        height: "100vh",
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        contain: "layout paint",
                        backgroundColor: COLORS.bgCanvas,
                        border: "none",
                    }}
                >
                    <motion.div
                        style={{
                            position: "relative",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: heroMetrics.width,
                            height: heroMetrics.height,
                            x,
                            y,
                            opacity: exitOpacity,
                            visibility: heroVisibility,
                            pointerEvents: "none",
                            willChange: "transform, opacity",
                        }}
                    >
                        {CONFIG.showSideText && (
                            <div
                                style={{
                                    position: "absolute",
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    right: "100%",
                                    marginRight: `${heroMetrics.gap}px`,
                                    pointerEvents: "none",
                                    zIndex: 3,
                                }}
                            >
                                <motion.div
                                    style={{
                                        whiteSpace: "nowrap",
                                        fontFamily:
                                            '"JetBrains Mono", monospace',
                                        fontWeight: 800,
                                        fontSize: heroMetrics.textFont,
                                        lineHeight: 1,
                                        color: CONFIG.textColor,
                                        opacity: sideTextOpacity,
                                        x: leftTextX,
                                        y: sideTextY,
                                        willChange: "transform, opacity",
                                    }}
                                >
                                    {CONFIG.leftText}
                                </motion.div>
                            </div>
                        )}

                        <motion.div
                            style={{
                                position: "absolute",
                                left: "50%",
                                top: "50%",
                                marginLeft: "-50vw",
                                marginTop: "-50vh",
                                width: "100vw",
                                height: "100vh",
                                clipPath: useRadius ? clipPath : undefined,
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                                alignItems: "center",
                                backgroundColor: COLORS.bgCanvas,
                                pointerEvents: "auto",
                                transform: "translateZ(0)",
                                zIndex: 1,
                            }}
                        >
                            <Component
                                {...props}
                                style={{
                                    ...props.style,
                                    width: "100%",
                                    height: "100%",
                                    maxWidth: "none",
                                    maxHeight: "none",
                                    margin: 0,
                                }}
                            />

                            {!useRadius && (
                                <>
                                    <motion.div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            top: 0,
                                            left: 0,
                                            width: "100%",
                                            height: "50%",
                                            backgroundColor: COLORS.bgCanvas,
                                            transformOrigin: "top center",
                                            scaleY: shutterScaleY,
                                            pointerEvents: "none",
                                            willChange: "transform",
                                            zIndex: 2,
                                        }}
                                    />
                                    <motion.div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            bottom: 0,
                                            left: 0,
                                            width: "100%",
                                            height: "50%",
                                            backgroundColor: COLORS.bgCanvas,
                                            transformOrigin: "bottom center",
                                            scaleY: shutterScaleY,
                                            pointerEvents: "none",
                                            willChange: "transform",
                                            zIndex: 2,
                                        }}
                                    />
                                    <motion.div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            top: 0,
                                            left: 0,
                                            width: "50%",
                                            height: "100%",
                                            backgroundColor: COLORS.bgCanvas,
                                            transformOrigin: "left center",
                                            scaleX: shutterScaleX,
                                            pointerEvents: "none",
                                            willChange: "transform",
                                            zIndex: 2,
                                        }}
                                    />
                                    <motion.div
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            top: 0,
                                            right: 0,
                                            width: "50%",
                                            height: "100%",
                                            backgroundColor: COLORS.bgCanvas,
                                            transformOrigin: "right center",
                                            scaleX: shutterScaleX,
                                            pointerEvents: "none",
                                            willChange: "transform",
                                            zIndex: 2,
                                        }}
                                    />
                                </>
                            )}
                        </motion.div>

                        {CONFIG.showSideText && (
                            <div
                                style={{
                                    position: "absolute",
                                    top: "50%",
                                    transform: "translateY(-50%)",
                                    left: "100%",
                                    marginLeft: `${heroMetrics.gap}px`,
                                    pointerEvents: "none",
                                    zIndex: 3,
                                }}
                            >
                                <motion.div
                                    style={{
                                        whiteSpace: "nowrap",
                                        fontFamily:
                                            '"JetBrains Mono", monospace',
                                        fontWeight: 800,
                                        fontSize: heroMetrics.textFont,
                                        lineHeight: 1,
                                        color: CONFIG.textColor,
                                        opacity: sideTextOpacity,
                                        x: rightTextX,
                                        y: sideTextY,
                                        willChange: "transform, opacity",
                                    }}
                                >
                                    {CONFIG.rightText}
                                </motion.div>
                            </div>
                        )}
                    </motion.div>
                </div>
            </div>
        )
    }
}

export function withAboutMeGlue(Component: ComponentType<any>): ComponentType<any> {
    return (props: any) => {
        const trackRef = useRef<HTMLDivElement>(null)
        const contentRef = useRef<HTMLDivElement>(null)
        const lowEnd = useMemo(() => isLowEndDevice(), [])

        const [viewport, setViewport] = useState(SSR_VIEWPORT)
        const [screen, setScreen] = useState<"desktop" | "tablet" | "mobile">(
            "desktop"
        )
        const [contentHeight, setContentHeight] = useState(0)
        const layoutTick = useMotionValue(0)

        const { scrollYProgress } = useScroll({
            target: trackRef,
            offset: ["start start", "end end"],
        })

        const smoothProgress = useSpring(
            scrollYProgress,
            lowEnd
                ? {
                    stiffness: 420,
                    damping: 46,
                    mass: 0.05,
                    restDelta: 0.004,
                    restSpeed: 0.004,
                }
                : {
                    stiffness: 260,
                    damping: 40,
                    mass: 0.1,
                    restDelta: 0.002,
                    restSpeed: 0.002,
                }
        )

        useIsomorphicLayoutEffect(() => {
            const syncViewport = () => {
                const { width, height } = getViewportDimensions(
                    trackRef.current
                )
                setViewport((prev) =>
                    prev.width === width && prev.height === height
                        ? prev
                        : { width, height }
                )
                const next = getScreenType(width)
                setScreen((prev) => (prev === next ? prev : next))
            }

            const syncContentHeight = () => {
                const el = contentRef.current
                if (!el) return
                const h = Math.ceil(el.getBoundingClientRect().height)
                setContentHeight((prev) => (Math.abs(prev - h) > 2 ? h : prev))
            }

            syncViewport()
            syncContentHeight()
            smoothProgress.jump(scrollYProgress.get())

            const rafSync = requestAnimationFrame(() => {
                syncViewport()
                syncContentHeight()
                smoothProgress.jump(scrollYProgress.get())
                layoutTick.set(layoutTick.get() + 1)
            })
            const settleTimer = window.setTimeout(() => {
                syncViewport()
                syncContentHeight()
                layoutTick.set(layoutTick.get() + 1)
            }, 150)

            let resizeTimer: number | undefined
            const handleResize = () => {
                window.clearTimeout(resizeTimer)
                resizeTimer = window.setTimeout(() => {
                    syncViewport()
                    syncContentHeight()
                }, 60)
            }

            const handlePageShow = () => {
                syncViewport()
                syncContentHeight()
                smoothProgress.jump(scrollYProgress.get())
                layoutTick.set(layoutTick.get() + 1)
            }

            window.addEventListener("resize", handleResize, { passive: true })
            window.addEventListener("orientationchange", handlePageShow, {
                passive: true,
            })
            window.addEventListener("pageshow", handlePageShow, {
                passive: true,
            })
            window.visualViewport?.addEventListener("resize", handleResize, {
                passive: true,
            })

            let ro: ResizeObserver | undefined
            if (typeof ResizeObserver !== "undefined") {
                ro = new ResizeObserver(() => {
                    syncContentHeight()
                    handleResize()
                })
                if (contentRef.current) ro.observe(contentRef.current)
                if (trackRef.current) ro.observe(trackRef.current)
            }

            return () => {
                cancelAnimationFrame(rafSync)
                window.clearTimeout(settleTimer)
                window.clearTimeout(resizeTimer)
                window.removeEventListener("resize", handleResize)
                window.removeEventListener("orientationchange", handlePageShow)
                window.removeEventListener("pageshow", handlePageShow)
                window.visualViewport?.removeEventListener(
                    "resize",
                    handleResize
                )
                ro?.disconnect()
            }
        }, [scrollYProgress, smoothProgress, layoutTick])

        // Мгновенная синхронизация пружины при якорном переходе или резком скачке
        useEffect(() => {
            let lastRaw = scrollYProgress.get()
            const unsubScroll = scrollYProgress.on("change", (latest) => {
                if (isAnchorNavigating() || Math.abs(latest - lastRaw) > 0.14) {
                    smoothProgress.jump(latest)
                }
                lastRaw = latest
            })

            let rafId = 0
            const unsubAnchor = subscribeAnchorNavigation(() => {
                smoothProgress.jump(scrollYProgress.get())
                cancelAnimationFrame(rafId)
                rafId = requestAnimationFrame(() => {
                    smoothProgress.jump(scrollYProgress.get())
                })
            })

            return () => {
                cancelAnimationFrame(rafId)
                unsubScroll()
                unsubAnchor()
            }
        }, [scrollYProgress, smoothProgress])

        const heroMetrics = computeHeroMetrics(screen, viewport.width)
        const baseTopPx =
            viewport.height * 0.5 +
            heroMetrics.height / 2 +
            CONFIG.gapToAboutText
        const normalEndY = heroMetrics.endY + heroMetrics.titleOffsetY
        const bottomSafePadding = screen === "mobile" ? 110 : 64
        const overflowPx = Math.max(
            0,
            Math.ceil(
                baseTopPx +
                normalEndY +
                contentHeight -
                (viewport.height - bottomSafePadding)
            )
        )

        const extraScrollPx = overflowPx > 0 ? Math.ceil(overflowPx * 1.35) : 0
        const baseScrollDist = Math.max(1, viewport.height * 1.2)
        const totalScrollDist = baseScrollDist + extraScrollPx
        const baseFraction = baseScrollDist / totalScrollDist

        const scrollConfigRef = useRef({
            startY: heroMetrics.startY,
            normalEndY,
            overflowPx,
            baseFraction,
        })
        scrollConfigRef.current = {
            startY: heroMetrics.startY,
            normalEndY,
            overflowPx,
            baseFraction,
        }

        useIsomorphicLayoutEffect(() => {
            layoutTick.set(layoutTick.get() + 1)
        }, [
            viewport.width,
            viewport.height,
            screen,
            contentHeight,
            overflowPx,
            layoutTick,
        ])

        const opacity = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const { overflowPx: ov, baseFraction: bf } =
                    scrollConfigRef.current
                if (ov <= 0) {
                    if (p <= 0.02) return 0
                    if (p < 0.12) return (p - 0.02) / 0.1
                    if (p <= 0.82) return 1
                    if (p < 0.95) return 1 - (p - 0.82) / 0.13
                    return 0
                }

                const pBase = bf > 0 ? p / bf : 1
                if (pBase <= 0.02) return 0
                if (pBase < 0.12) return (pBase - 0.02) / 0.1

                const pExtra = bf < 1 ? (p - bf) / (1 - bf) : 0
                if (pExtra <= 0.84) return 1
                if (pExtra < 0.97) return 1 - (pExtra - 0.84) / 0.13
                return 0
            }
        )

        const y = useTransform(
            [smoothProgress, layoutTick],
            ([rawP]: number[]) => {
                const p = Number(rawP)
                const {
                    startY: start,
                    normalEndY: end,
                    overflowPx: ov,
                    baseFraction: bf,
                } = scrollConfigRef.current

                if (ov <= 0) {
                    if (p <= 0.08) return start
                    if (p <= 0.88) {
                        return start + (end - start) * ((p - 0.08) / 0.8)
                    }
                    return end
                }

                const pBase = bf > 0 ? p / bf : 1
                if (pBase <= 0.08) return start
                if (pBase <= 1) {
                    const t = clamp((pBase - 0.08) / 0.8, 0, 1)
                    return start + (end - start) * t
                }

                const pExtra = bf < 1 ? clamp((p - bf) / (1 - bf), 0, 1) : 1
                const extraT = clamp(pExtra / 0.84, 0, 1)
                return end - ov * extraT
            }
        )

        const baseTopCalc = `calc(50vh + ${heroMetrics.height / 2}px + ${CONFIG.gapToAboutText}px)`
        const trackHeightStyle =
            extraScrollPx > 0 ? `calc(220vh + ${extraScrollPx}px)` : "220vh"

        const stickyMaskStyle =
            overflowPx > 0
                ? {
                    maskImage:
                        "linear-gradient(to bottom, transparent 0px, transparent 56px, black 104px, black 100%)",
                    WebkitMaskImage:
                        "linear-gradient(to bottom, transparent 0px, transparent 56px, black 104px, black 100%)",
                }
                : undefined

        const { id: anchorId, ...restProps } = props

        return (
            <div
                data-scroll-track="about-me"
                ref={trackRef}
                style={{
                    position: "relative",
                    width: "100%",
                    height: trackHeightStyle,
                    margin: 0,
                    padding: 0,
                    border: "none",
                    outline: "none",
                    backgroundColor: "transparent",
                    zIndex: 2,
                    pointerEvents: "none",
                }}
            >
                {anchorId && (
                    <div
                        id={anchorId}
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            top: "28vh",
                            left: 0,
                            width: 1,
                            height: 1,
                            pointerEvents: "none",
                        }}
                    />
                )}
                <div
                    style={{
                        position: "sticky",
                        top: 0,
                        height: "100vh",
                        width: "100%",
                        overflow: overflowPx > 0 ? "hidden" : "visible",
                        pointerEvents: "none",
                        ...stickyMaskStyle,
                    }}
                >
                    <motion.div
                        ref={contentRef}
                        style={{
                            position: "absolute",
                            top: baseTopCalc,
                            left: 0,
                            width: "100%",
                            display: "flex",
                            justifyContent: "center",
                            y,
                            opacity,
                            pointerEvents: "auto",
                            willChange: "transform, opacity",
                        }}
                    >
                        <Component
                            {...restProps}
                            style={{
                                ...restProps.style,
                                backgroundColor: "transparent",
                                paddingTop: "0px",
                                paddingBottom: "0px",
                                margin: 0,
                            }}
                        />
                    </motion.div>
                </div>
            </div>
        )
    }
}

/* -------------------------------------------------------------------------- 
6.1. КООРДИНАТОР ПЛАВНОГО ЗАТУХАНИЯ И FADE-IN СЕКЦИЙ
-------------------------------------------------------------------------- */
interface SectionFocusEntry {
    el: HTMLElement
    current: number
    target: number
    initialized: boolean
}

const sectionFocusEntries = new Map<HTMLElement, SectionFocusEntry>()
let sectionFocusListenersInstalled = false
let sectionFocusMeasureRafId = 0
let sectionFocusAnimRafId = 0
let lastSectionFocusTick = 0
let lockedSnapElement: HTMLElement | null = null
let lockedSnapUntil = 0

function computeSectionFocusTarget(el: HTMLElement, vh: number): number {
    const cfg = CONFIG.sectionFocusFade
    const rect = el.getBoundingClientRect()
    if (rect.height <= 0) return cfg.inactiveOpacity

    const enterSpan = Math.max(
        1,
        (cfg.enterStartRatio - cfg.enterEndRatio) * vh
    )
    const enterProgress = clamp(
        (vh * cfg.enterStartRatio - rect.top) / enterSpan,
        0,
        1
    )

    const exitSpan = Math.max(1, (cfg.exitStartRatio - cfg.exitEndRatio) * vh)
    const exitProgress = clamp(
        (rect.bottom - vh * cfg.exitEndRatio) / exitSpan,
        0,
        1
    )

    const rawFocus = Math.min(enterProgress, exitProgress)
    const smoothFocus = rawFocus * rawFocus * (3 - 2 * rawFocus)

    return cfg.inactiveOpacity + (1 - cfg.inactiveOpacity) * smoothFocus
}

function stepSectionFocusAnimation(now: number) {
    sectionFocusAnimRafId = 0
    if (typeof window === "undefined") return

    const dt =
        lastSectionFocusTick > 0
            ? clamp(now - lastSectionFocusTick, 0, 64)
            : 16.67
    lastSectionFocusTick = now

    const cfg = CONFIG.sectionFocusFade
    const instant = prefersReducedMotion()
    let needsAnotherFrame = false

    sectionFocusEntries.forEach((entry) => {
        if (instant || !entry.initialized) {
            entry.current = entry.target
            entry.initialized = true
        } else {
            const diff = entry.target - entry.current
            if (Math.abs(diff) <= 0.002) {
                entry.current = entry.target
            } else {
                const duration =
                    diff > 0 ? cfg.fadeInDurationMs : cfg.fadeOutDurationMs
                const tau = Math.max(16, duration / 3)
                const alpha = 1 - Math.exp(-dt / tau)
                entry.current += diff * alpha
                needsAnotherFrame = true
            }
        }

        const formatted =
            entry.current >= 0.999 ? "1" : entry.current.toFixed(3)
        if (entry.el.style.opacity !== formatted) {
            entry.el.style.opacity = formatted
        }

        const isAnimating = Math.abs(entry.target - entry.current) > 0.002
        const nextWillChange = isAnimating ? "opacity" : ""
        if (entry.el.style.willChange !== nextWillChange) {
            entry.el.style.willChange = nextWillChange
        }
    })

    if (needsAnotherFrame) {
        sectionFocusAnimRafId = requestAnimationFrame(stepSectionFocusAnimation)
    } else {
        lastSectionFocusTick = 0
    }
}

function startSectionFocusAnimation() {
    if (typeof window === "undefined" || sectionFocusAnimRafId) return
    lastSectionFocusTick = 0
    sectionFocusAnimRafId = requestAnimationFrame(stepSectionFocusAnimation)
}

function updateSectionFocusTargets() {
    sectionFocusMeasureRafId = 0
    if (typeof window === "undefined") return

    const cfg = CONFIG.sectionFocusFade

    if (!cfg.enabled) {
        if (sectionFocusAnimRafId) {
            cancelAnimationFrame(sectionFocusAnimRafId)
            sectionFocusAnimRafId = 0
            lastSectionFocusTick = 0
        }
        sectionFocusEntries.forEach((entry) => {
            entry.target = 1
            entry.current = 1
            entry.initialized = true
            if (
                entry.el.style.opacity !== "1" &&
                entry.el.style.opacity !== ""
            ) {
                entry.el.style.opacity = "1"
            }
            if (entry.el.style.willChange !== "") {
                entry.el.style.willChange = ""
            }
        })
        return
    }

    const now = typeof performance !== "undefined" ? performance.now() : 0
    const vh = window.visualViewport?.height || window.innerHeight || 900
    const hasSnapLock =
        !isAnchorNavigating() &&
        lockedSnapElement !== null &&
        now < lockedSnapUntil &&
        sectionFocusEntries.has(lockedSnapElement)

    if (!hasSnapLock) {
        lockedSnapElement = null
    }

    let shouldAnimate = false

    sectionFocusEntries.forEach((entry) => {
        if (hasSnapLock) {
            entry.target =
                entry.el === lockedSnapElement ? 1 : cfg.inactiveOpacity
        } else {
            entry.target = computeSectionFocusTarget(entry.el, vh)
        }

        if (
            !entry.initialized ||
            Math.abs(entry.target - entry.current) > 0.002
        ) {
            shouldAnimate = true
        }
    })

    if (shouldAnimate) {
        startSectionFocusAnimation()
    }
}

function scheduleSectionFocusUpdate() {
    if (typeof window === "undefined" || sectionFocusMeasureRafId) return
    sectionFocusMeasureRafId = requestAnimationFrame(updateSectionFocusTargets)
}

function lockSectionFocusOnSnap(el: HTMLElement, durationMs = 650) {
    if (typeof performance === "undefined") return
    lockedSnapElement = el
    lockedSnapUntil = performance.now() + durationMs
    scheduleSectionFocusUpdate()
}

function registerSectionFocusElement(el: HTMLElement): () => void {
    if (typeof window === "undefined") return () => { }

    sectionFocusEntries.set(el, {
        el,
        current: 1,
        target: 1,
        initialized: false,
    })

    if (!sectionFocusListenersInstalled) {
        sectionFocusListenersInstalled = true
        window.addEventListener("scroll", scheduleSectionFocusUpdate, {
            passive: true,
        })
        window.addEventListener("resize", scheduleSectionFocusUpdate, {
            passive: true,
        })
        window.addEventListener(
            "orientationchange",
            scheduleSectionFocusUpdate,
            { passive: true }
        )
        window.visualViewport?.addEventListener(
            "resize",
            scheduleSectionFocusUpdate,
            { passive: true }
        )
    }

    scheduleSectionFocusUpdate()

    return () => {
        sectionFocusEntries.delete(el)
        if (lockedSnapElement === el) {
            lockedSnapElement = null
            lockedSnapUntil = 0
        }
        el.style.opacity = ""
        el.style.willChange = ""

        if (sectionFocusEntries.size === 0 && sectionFocusListenersInstalled) {
            sectionFocusListenersInstalled = false
            window.removeEventListener("scroll", scheduleSectionFocusUpdate)
            window.removeEventListener("resize", scheduleSectionFocusUpdate)
            window.removeEventListener(
                "orientationchange",
                scheduleSectionFocusUpdate
            )
            window.visualViewport?.removeEventListener(
                "resize",
                scheduleSectionFocusUpdate
            )
            if (sectionFocusMeasureRafId) {
                cancelAnimationFrame(sectionFocusMeasureRafId)
                sectionFocusMeasureRafId = 0
            }
            if (sectionFocusAnimRafId) {
                cancelAnimationFrame(sectionFocusAnimRafId)
                sectionFocusAnimRafId = 0
            }
            lastSectionFocusTick = 0
        } else {
            scheduleSectionFocusUpdate()
        }
    }
}

function useViewportSnap(
    ref: React.RefObject<HTMLDivElement | null>,
    minRatioDesktop: number,
    maxRatioDesktop: number,
    minRatioCompact: number,
    maxRatioCompact: number
) {
    const isSnappingRef = useRef(false)
    const lastScrollY = useRef(0)

    useEffect(() => {
        const el = ref.current
        if (!el) return

        const unregisterSectionFocus = registerSectionFocusElement(el)

        let isIntersecting = false
        let rafPending = false
        let snapTimer: number | undefined
        lastScrollY.current = window.scrollY

        const io = new IntersectionObserver(
            (entries) => {
                isIntersecting = entries[0].isIntersecting
            },
            { rootMargin: "100px 0px" }
        )
        io.observe(el)

        const checkSnap = () => {
            rafPending = false
            const currentY = window.scrollY
            if (!isIntersecting || isSnappingRef.current) {
                lastScrollY.current = currentY
                return
            }

            if (isAnchorNavigating()) {
                lastScrollY.current = currentY
                return
            }

            const scrollingDown = currentY > lastScrollY.current
            lastScrollY.current = currentY

            if (!scrollingDown) return

            const vw = window.innerWidth
            const vh = window.innerHeight
            const rect = el.getBoundingClientRect()

            const isCompact = vw <= 1200
            const minThreshold =
                vh * (isCompact ? minRatioCompact : minRatioDesktop)
            const maxThreshold =
                vh * (isCompact ? maxRatioCompact : maxRatioDesktop)

            if (rect.top > minThreshold && rect.top < maxThreshold) {
                isSnappingRef.current = true
                lockSectionFocusOnSnap(el, 650)
                window.scrollTo({
                    top: currentY + rect.top,
                    behavior: "smooth",
                })
                snapTimer = window.setTimeout(() => {
                    isSnappingRef.current = false
                    scheduleSectionFocusUpdate()
                }, 650)
            }
        }

        const handleScroll = () => {
            if (!isIntersecting || isSnappingRef.current || rafPending) return
            rafPending = true
            requestAnimationFrame(checkSnap)
        }

        window.addEventListener("scroll", handleScroll, { passive: true })
        return () => {
            unregisterSectionFocus()
            io.disconnect()
            window.removeEventListener("scroll", handleScroll)
            window.clearTimeout(snapTimer)
        }
    }, [
        ref,
        minRatioDesktop,
        maxRatioDesktop,
        minRatioCompact,
        maxRatioCompact,
    ])
}

export function withViewportSlide(
    Component: ComponentType<any>
): ComponentType<any> {
    return (props: any) => {
        const slideRef = useRef<HTMLDivElement>(null)
        useViewportSnap(slideRef, 0.1, 0.28, 0.08, 0.22)
        const slideBg = props.style?.backgroundColor || COLORS.bgCanvas

        return (
            <div
                ref={slideRef}
                style={{
                    width: "100%",
                    minHeight: "100vh",
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    alignItems: "center",
                    backgroundColor: slideBg,
                    marginTop: "-2px",
                    border: "none",
                }}
            >
                <Component
                    {...props}
                    style={{
                        ...props.style,
                        width: "100%",
                    }}
                />
            </div>
        )
    }
}

export function withStickyScrollSection(
    Component: ComponentType<any>
): ComponentType<any> {
    const AsciiComponent = withAsciiDecompile(Component)

    return (props: any) => {
        const trackRef = useRef<HTMLDivElement>(null)
        useViewportSnap(trackRef, 0.06, 0.26, 0.06, 0.2)

        return (
            <div
                ref={trackRef}
                style={{
                    width: "100%",
                    height: "auto",
                    position: "relative",
                    backgroundColor: props.style?.backgroundColor || COLORS.bgCanvas,
                    marginTop: "-2px",
                    border: "none",
                }}
            >
                <AsciiComponent
                    {...props}
                    style={{
                        ...props.style,
                        width: "100%",
                    }}
                />
            </div>
        )
    }
}
