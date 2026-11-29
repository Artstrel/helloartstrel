import * as React from "react"
import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { withBasePath, stripBasePath } from "../data/assetManifest"
import { markAnchorNavigation } from "./Override"
import { COLORS } from "../styles/palette"
/**
- INDEX NAV (100% TRANSPARENT CLOSED NAV + WCAG ADAPTIVE INVERSION)
- ASYMMETRIC MOMENTUM (OPTIMIZED FOR LOW/MID-END HARDWARE)
 *
- @framerSupportedLayoutWidth fixed
- @framerSupportedLayoutHeight fixed
- @framerIntrinsicWidth 1440
- @framerIntrinsicHeight 900
- @framerDisableUnlink
 */

type MenuItem = {
    eyebrow: string
    title: string
    href?: string
    anchor?: string
}

type FontControl = {
    fontFamily?: string
    fontWeight?: number | string
    fontStyle?: string
    letterSpacing?: number | string
}

interface Props {
    style?: React.CSSProperties
    brandMark: string
    brandName: string
    logoImage?: { src: string; alt?: string }
    logoHref?: string
    menuTitle: string
    menuItems: MenuItem[]
    // Anchor Navigation
    smoothScroll: boolean
    scrollOffset: number
    // Contrast Palette
    darkColor: string
    lightColor: string
    // Overlay System
    overlayColor: string
    headingTextColor: string
    mutedColor: string
    accentColor: string
    dividerColor: string
    itemHoverBg: string
    navPaddingX: number
    menuPaddingX: number
    itemPaddingY: number
    itemPaddingX: number
    frontierRows: number
    headingFont: FontControl
    bodyFont: FontControl
    initiallyOpen: boolean
}

const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*<>/\\[]{}"
const MATRIX_CHARS = "@#W$9876543210?!abc;:+=-,._ "
const MATRIX_CHARS_LEN = MATRIX_CHARS.length
const SCRAMBLE_GLYPHS_LEN = SCRAMBLE_GLYPHS.length

const MOMENTUM_OPEN_EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const MOMENTUM_CLOSE_EASE = "cubic-bezier(0.32, 0, 0.67, 0)"

const INV_UINT32 = 2.3283064365386963e-10 // 1 / 2^32

function easeOutMomentum(t: number): number {
    return 1 - Math.pow(1 - t, 3.5)
}

function easeInCubic(t: number): number {
    return t * t * t
}

function fastHashUint32(n: number): number {
    let x = (n | 0) ^ 0x9e3779b9
    x = Math.imul(x ^ (x >>> 16), 0x85ebca6b)
    x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35)
    return (x ^ (x >>> 16)) >>> 0
}

function normalizePathname(path: string): string {
    if (!path || path === "/") return "/"
    return path.replace(/\/+$/, "") || "/"
}

function normalizeAnchorId(raw?: string): string {
    if (!raw) return ""
    return raw.trim().replace(/^#+/, "")
}

function resolveMenuItemHref(item: MenuItem): string {
    const rawHref = (item.href || "").trim()
    const cleanAnchor = normalizeAnchorId(item.anchor)

    if (!rawHref && !cleanAnchor) return "#"
    if (!cleanAnchor) return withBasePath(rawHref)

    if (!rawHref || rawHref === "#") {
        return `#${cleanAnchor}`
    }

    const baseHref = rawHref.split("#")[0]
    return withBasePath(`${baseHref}#${cleanAnchor}`)
}

function findAnchorTarget(hashId: string): HTMLElement | null {
    if (typeof document === "undefined" || !hashId) return null

    let decoded = hashId
    try {
        decoded = decodeURIComponent(hashId)
    } catch {
        decoded = hashId
    }

    const byId =
        document.getElementById(decoded) || document.getElementById(hashId)
    if (byId) return byId

    const escapeCss =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
            ? CSS.escape
            : (s: string) => s.replace(/([^\w-])/g, "\\$1")

    const escaped = escapeCss(decoded)
    return (
        document.querySelector<HTMLElement>(`[name="${escaped}"]`) ||
        document.querySelector<HTMLElement>(`[data-framer-name="${escaped}"]`)
    )
}

interface RGBA {
    r: number
    g: number
    b: number
    a: number
}

const DEFAULT_RGBA: RGBA = { r: 17, g: 17, b: 17, a: 1 }
const CSS_COMMENT_REGEX = /\/\*[\s\S]*?\*\//g
const RGB_REGEX =
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i
const HEX_REGEX = /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
const VAR_REGEX = /^var\(\s*(--[^,\s)]+)(?:\s*,\s*([\s\S]+))?\)$/i

const colorCache = new Map<string, RGBA>()
let colorResolverCtx: CanvasRenderingContext2D | null = null

function parseCssColor(
    rawColor: string | undefined,
    fallbackHex: string = COLORS.bgCanvas,
    contextEl?: HTMLElement | null
): RGBA {
    const cleaned = rawColor
        ? rawColor.replace(CSS_COMMENT_REGEX, "").trim()
        : ""
    const target = cleaned || fallbackHex

    const isCssVar = target.startsWith("var(")
    if (!isCssVar) {
        const cached = colorCache.get(target)
        if (cached) return cached
    }

    // Fast path 1: rgb() / rgba()
    const rgbMatch = RGB_REGEX.exec(target)
    if (rgbMatch) {
        let a = 1
        if (rgbMatch[4] !== undefined) {
            a = rgbMatch[4].endsWith("%")
                ? parseFloat(rgbMatch[4]) / 100
                : parseFloat(rgbMatch[4])
        }
        const parsed: RGBA = {
            r: Math.round(parseFloat(rgbMatch[1])),
            g: Math.round(parseFloat(rgbMatch[2])),
            b: Math.round(parseFloat(rgbMatch[3])),
            a,
        }
        if (colorCache.size < 256) colorCache.set(target, parsed)
        return parsed
    }

    // Fast path 2: #hex
    const hexMatch = HEX_REGEX.exec(target)
    if (hexMatch) {
        const hex = hexMatch[1]
        let r = 17,
            g = 17,
            b = 17,
            a = 1
        if (hex.length === 3 || hex.length === 4) {
            r = parseInt(hex[0] + hex[0], 16)
            g = parseInt(hex[1] + hex[1], 16)
            b = parseInt(hex[2] + hex[2], 16)
            if (hex.length === 4) a = parseInt(hex[3] + hex[3], 16) / 255
        } else {
            r = parseInt(hex.slice(0, 2), 16)
            g = parseInt(hex.slice(2, 4), 16)
            b = parseInt(hex.slice(4, 6), 16)
            if (hex.length === 8) a = parseInt(hex.slice(6, 8), 16) / 255
        }
        const parsed: RGBA = { r, g, b, a }
        if (colorCache.size < 256) colorCache.set(target, parsed)
        return parsed
    }

    if (typeof document === "undefined") return DEFAULT_RGBA

    // Path 3: CSS Variables / Framer Color Tokens with fallback extraction
    if (isCssVar) {
        const varMatch = VAR_REGEX.exec(target)
        if (varMatch) {
            const varName = varMatch[1]
            const varFallback = varMatch[2]?.trim()
            const candidates: (Element | null)[] = [
                contextEl ?? null,
                document.body,
                document.documentElement,
            ]
            for (let i = 0; i < candidates.length; i++) {
                const node = candidates[i]
                if (!node) continue
                const val = window
                    .getComputedStyle(node)
                    .getPropertyValue(varName)
                    .trim()
                if (val) {
                    return parseCssColor(val, fallbackHex, contextEl)
                }
            }
            if (varFallback) {
                return parseCssColor(varFallback, fallbackHex, contextEl)
            }
        }
    }

    // Path 4: hsl(), named colors, etc. via detached 1x1 canvas (no DOM mutation/reflow)
    if (!colorResolverCtx) {
        const c = document.createElement("canvas")
        c.width = 1
        c.height = 1
        colorResolverCtx = c.getContext("2d", { willReadFrequently: true })
    }

    if (colorResolverCtx) {
        colorResolverCtx.clearRect(0, 0, 1, 1)
        colorResolverCtx.fillStyle = fallbackHex
        colorResolverCtx.fillStyle = target
        colorResolverCtx.fillRect(0, 0, 1, 1)
        const data = colorResolverCtx.getImageData(0, 0, 1, 1).data
        const parsed: RGBA = {
            r: data[0],
            g: data[1],
            b: data[2],
            a: data[3] / 255,
        }
        if (!isCssVar && colorCache.size < 256) colorCache.set(target, parsed)
        return parsed
    }

    return DEFAULT_RGBA
}

function getRelativeLuminance(r: number, g: number, b: number): number {
    const sr = r / 255
    const sg = g / 255
    const sb = b / 255
    const lr = sr <= 0.04045 ? sr / 12.92 : Math.pow((sr + 0.055) / 1.055, 2.4)
    const lg = sg <= 0.04045 ? sg / 12.92 : Math.pow((sg + 0.055) / 1.055, 2.4)
    const lb = sb <= 0.04045 ? sb / 12.92 : Math.pow((sb + 0.055) / 1.055, 2.4)
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb
}

function getWcagBestContrastColor(
    bgR: number,
    bgG: number,
    bgB: number,
    lightHex: string,
    lightLum: number,
    darkHex: string,
    darkLum: number
): string {
    const bgLum = getRelativeLuminance(bgR, bgG, bgB)
    const crLight =
        (Math.max(lightLum, bgLum) + 0.05) / (Math.min(lightLum, bgLum) + 0.05)
    const crDark =
        (Math.max(darkLum, bgLum) + 0.05) / (Math.min(darkLum, bgLum) + 0.05)

    return crLight >= crDark ? lightHex : darkHex
}

function sampleBackgroundAtPoint(
    x: number,
    y: number,
    excludeHost: HTMLElement | null
): RGBA {
    if (typeof document === "undefined") return DEFAULT_RGBA

    const elements = document.elementsFromPoint(x, y)
    let compR = 0
    let compG = 0
    let compB = 0
    let accumulatedAlpha = 0

    for (let i = 0; i < elements.length; i++) {
        const el = elements[i]
        if (!(el instanceof HTMLElement)) continue
        if (excludeHost && (el === excludeHost || excludeHost.contains(el))) {
            continue
        }

        const style = window.getComputedStyle(el)
        if (style.visibility === "hidden" || style.opacity === "0") continue

        const bgStr = style.backgroundColor
        if (!bgStr || bgStr === "transparent" || bgStr === "rgba(0, 0, 0, 0)") {
            continue
        }

        const parsed = parseCssColor(bgStr, COLORS.bgCanvas, el)
        if (parsed.a > 0.03) {
            const factor = parsed.a * (1 - accumulatedAlpha)
            compR += parsed.r * factor
            compG += parsed.g * factor
            compB += parsed.b * factor
            accumulatedAlpha += factor

            if (accumulatedAlpha >= 0.95) break
        }
    }

    if (accumulatedAlpha < 0.95) {
        const bodyParsed = parseCssColor(
            window.getComputedStyle(document.body).backgroundColor,
            COLORS.bgCanvas,
            document.body
        )
        const factor = 1 - accumulatedAlpha
        compR += bodyParsed.r * factor
        compG += bodyParsed.g * factor
        compB += bodyParsed.b * factor
    }

    return {
        r: Math.round(compR),
        g: Math.round(compG),
        b: Math.round(compB),
        a: 1,
    }
}

type MenuLifecycle = "closed" | "opening" | "open" | "closing"

export default function IndexNav(props: Props) {
    const {
        style,
        brandMark,
        brandName,
        logoImage,
        logoHref,
        menuTitle,
        menuItems,
        smoothScroll,
        scrollOffset,
        darkColor,
        lightColor,
        overlayColor,
        headingTextColor,
        mutedColor,
        accentColor,
        dividerColor,
        itemHoverBg,
        navPaddingX,
        menuPaddingX,
        itemPaddingY,
        itemPaddingX,
        frontierRows,
        headingFont,
        bodyFont,
        initiallyOpen,
    } = props

    const safeOverlayColor =
        overlayColor && overlayColor.trim() ? overlayColor : COLORS.bgDeep
    const navigate = useNavigate()
    const resolvedLogoHref = withBasePath((logoHref || "").trim() || "/")

    const isStaticRender = false
    const isCanvas = false
    const overlayPositionStyle: React.CSSProperties = useMemo(
        () =>
            isCanvas
                ? {
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                }
                : {
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    width: "100%",
                    height: "100%",
                },
        [isCanvas]
    )

    const [lifecycle, setLifecycle] = useState<MenuLifecycle>(
        isStaticRender ? "closed" : initiallyOpen ? "open" : "closed"
    )
    const isOpen = lifecycle === "open" || lifecycle === "opening"
    const isVisible = lifecycle !== "closed"
    const isClosing = lifecycle === "closing"
    const isAnimating = lifecycle === "opening" || lifecycle === "closing"

    const idBase = useRef(
        `index-nav-${Math.random().toString(36).slice(2, 9)}`
    ).current

    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== "undefined" ? window.innerWidth <= 768 : false
    )

    const hostRef = useRef<HTMLDivElement | null>(null)
    const logoRef = useRef<HTMLAnchorElement | null>(null)
    const burgerRef = useRef<HTMLButtonElement | null>(null)
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const menuItemsContainerRef = useRef<HTMLDivElement | null>(null)
    const lifecycleTimeoutRef = useRef<number | null>(null)
    const scrollRafRef = useRef<number | null>(null)

    const [activeLogoColor, setActiveLogoColor] = useState(lightColor)
    const [activeBurgerColor, setActiveBurgerColor] = useState(lightColor)

    // Sync initiallyOpen toggle in Framer Canvas
    useEffect(() => {
        if (isStaticRender) {
            setLifecycle("closed")
            return
        }
        if (isCanvas) {
            setLifecycle(initiallyOpen ? "open" : "closed")
        }
    }, [initiallyOpen, isCanvas, isStaticRender])

    const contrastCentersRef = useRef<{
        logo: { x: number; y: number } | null
        burger: { x: number; y: number } | null
    }>({ logo: null, burger: null })

    const refreshContrastCenters = useCallback(() => {
        if (logoRef.current) {
            const rect = logoRef.current.getBoundingClientRect()
            contrastCentersRef.current.logo = {
                x: rect.left + rect.width * 0.5,
                y: rect.top + rect.height * 0.5,
            }
        }
        if (burgerRef.current) {
            const rect = burgerRef.current.getBoundingClientRect()
            contrastCentersRef.current.burger = {
                x: rect.left + rect.width * 0.5,
                y: rect.top + rect.height * 0.5,
            }
        }
    }, [])

    const updateContrast = useCallback(() => {
        if (typeof window === "undefined" || !hostRef.current) return

        const host = hostRef.current
        const lightRgb = parseCssColor(lightColor, COLORS.inkPrimary, host)
        const darkRgb = parseCssColor(darkColor, COLORS.bgCanvas, host)
        const lightLum = getRelativeLuminance(
            lightRgb.r,
            lightRgb.g,
            lightRgb.b
        )
        const darkLum = getRelativeLuminance(darkRgb.r, darkRgb.g, darkRgb.b)

        if (isOpen) {
            const overlayRgb = parseCssColor(safeOverlayColor, COLORS.bgDeep, host)
            const openContrast = getWcagBestContrastColor(
                overlayRgb.r,
                overlayRgb.g,
                overlayRgb.b,
                lightColor,
                lightLum,
                darkColor,
                darkLum
            )
            setActiveLogoColor(openContrast)
            setActiveBurgerColor(openContrast)
            return
        }

        if (!contrastCentersRef.current.logo || !contrastCentersRef.current.burger) {
            refreshContrastCenters()
        }

        const logoCenter = contrastCentersRef.current.logo
        if (logoCenter) {
            const bg = sampleBackgroundAtPoint(logoCenter.x, logoCenter.y, host)
            setActiveLogoColor(
                getWcagBestContrastColor(
                    bg.r,
                    bg.g,
                    bg.b,
                    lightColor,
                    lightLum,
                    darkColor,
                    darkLum
                )
            )
        }

        const burgerCenter = contrastCentersRef.current.burger
        if (burgerCenter) {
            const bg = sampleBackgroundAtPoint(
                burgerCenter.x,
                burgerCenter.y,
                host
            )
            setActiveBurgerColor(
                getWcagBestContrastColor(
                    bg.r,
                    bg.g,
                    bg.b,
                    lightColor,
                    lightLum,
                    darkColor,
                    darkLum
                )
            )
        }
    }, [isOpen, safeOverlayColor, lightColor, darkColor, refreshContrastCenters])

    // Throttled contrast updates on scroll/resize (disabled while menu is open)
    useEffect(() => {
        if (isStaticRender || typeof window === "undefined") return

        refreshContrastCenters()
        updateContrast()
        if (isOpen) return

        let lastRun = 0
        let trailingTimer: number | null = null
        let rafId = 0
        const THROTTLE_MS = 120

        const runSample = () => {
            lastRun = performance.now()
            rafId = window.requestAnimationFrame(updateContrast)
        }

        const onScroll = () => {
            const now = performance.now()
            const remaining = THROTTLE_MS - (now - lastRun)

            if (remaining <= 0) {
                if (trailingTimer !== null) {
                    window.clearTimeout(trailingTimer)
                    trailingTimer = null
                }
                runSample()
            } else if (trailingTimer === null) {
                trailingTimer = window.setTimeout(() => {
                    trailingTimer = null
                    runSample()
                }, remaining)
            }
        }

        const onResize = () => {
            refreshContrastCenters()
            onScroll()
        }

        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("resize", onResize, { passive: true })

        return () => {
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("resize", onResize)
            if (trailingTimer !== null) window.clearTimeout(trailingTimer)
            if (rafId) window.cancelAnimationFrame(rafId)
        }
    }, [updateContrast, refreshContrastCenters, isStaticRender, isOpen])

    // MediaQuery listener instead of continuous resize listener
    useEffect(() => {
        if (typeof window === "undefined") return
        const mq = window.matchMedia("(max-width: 768px)")
        setIsMobile(mq.matches)
        const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
        if (mq.addEventListener) {
            mq.addEventListener("change", onChange)
            return () => mq.removeEventListener("change", onChange)
        } else {
            mq.addListener(onChange)
            return () => mq.removeListener(onChange)
        }
    }, [])

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (lifecycleTimeoutRef.current !== null) {
                window.clearTimeout(lifecycleTimeoutRef.current)
            }
            if (scrollRafRef.current !== null) {
                window.cancelAnimationFrame(scrollRafRef.current)
            }
        }
    }, [])

    const closeMenu = useCallback(() => {
        if (isStaticRender || lifecycle === "closed" || lifecycle === "closing")
            return
        if (lifecycleTimeoutRef.current !== null) {
            window.clearTimeout(lifecycleTimeoutRef.current)
        }
        setLifecycle("closing")
        lifecycleTimeoutRef.current = window.setTimeout(() => {
            lifecycleTimeoutRef.current = null
            setLifecycle("closed")
        }, 340)
    }, [isStaticRender, lifecycle])

    const openMenu = useCallback(() => {
        if (isStaticRender || lifecycle === "open" || lifecycle === "opening")
            return
        if (lifecycleTimeoutRef.current !== null) {
            window.clearTimeout(lifecycleTimeoutRef.current)
        }
        setLifecycle("opening")
        lifecycleTimeoutRef.current = window.setTimeout(() => {
            lifecycleTimeoutRef.current = null
            setLifecycle("open")
        }, 520)
    }, [isStaticRender, lifecycle])

    const toggle = useCallback(() => {
        if (isOpen) {
            closeMenu()
        } else {
            openMenu()
        }
    }, [isOpen, closeMenu, openMenu])

    const handleLogoClick = useCallback(
        (e: React.MouseEvent<HTMLAnchorElement>) => {
            if (isCanvas) {
                e.preventDefault()
                return
            }

            if (typeof window === "undefined") return

            // Allow browser default for modified clicks (new tab / window)
            if (
                e.metaKey ||
                e.ctrlKey ||
                e.shiftKey ||
                e.altKey ||
                e.button !== 0
            ) {
                return
            }

            let parsedUrl: URL
            try {
                parsedUrl = new URL(resolvedLogoHref, window.location.href)
            } catch {
                closeMenu()
                return
            }

            const isSameOrigin = parsedUrl.origin === window.location.origin
            const isSamePath =
                normalizePathname(parsedUrl.pathname) ===
                normalizePathname(window.location.pathname)
            const isSameSearch = parsedUrl.search === window.location.search
            const hashId = normalizeAnchorId(parsedUrl.hash)

            if (isSameOrigin && isSamePath && isSameSearch && !hashId) {
                e.preventDefault()
                closeMenu()

                if (window.location.hash) {
                    try {
                        window.history.pushState(
                            null,
                            "",
                            parsedUrl.pathname + parsedUrl.search
                        )
                    } catch {
                        // Ignore SecurityError in sandboxed iframes
                    }
                }

                const prefersReducedMotion = window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches
                const behavior: ScrollBehavior =
                    smoothScroll && !prefersReducedMotion ? "smooth" : "auto"

                if (scrollRafRef.current !== null) {
                    window.cancelAnimationFrame(scrollRafRef.current)
                }

                scrollRafRef.current = window.requestAnimationFrame(() => {
                    scrollRafRef.current = null
                    window.scrollTo({ top: 0, behavior })
                })
                return
            }

            if (isSameOrigin) {
                e.preventDefault()
                closeMenu()
                navigate(
                    stripBasePath(parsedUrl.pathname) +
                        parsedUrl.search +
                        parsedUrl.hash
                )
                return
            }

            closeMenu()
        },
        [isCanvas, resolvedLogoHref, closeMenu, smoothScroll, navigate]
    )

    const handleLinkClick = useCallback(
        (e: React.MouseEvent<HTMLAnchorElement>, resolvedHref: string) => {
            if (isCanvas) {
                e.preventDefault()
                return
            }

            if (typeof window === "undefined") return

            // Allow browser default for modified clicks (new tab / window)
            if (
                e.metaKey ||
                e.ctrlKey ||
                e.shiftKey ||
                e.altKey ||
                e.button !== 0
            ) {
                return
            }

            if (!resolvedHref || resolvedHref === "#") {
                e.preventDefault()
                closeMenu()
                return
            }

            let parsedUrl: URL
            try {
                parsedUrl = new URL(resolvedHref, window.location.href)
            } catch {
                closeMenu()
                return
            }

            const hashId = normalizeAnchorId(parsedUrl.hash)
            const isSameOrigin = parsedUrl.origin === window.location.origin
            const isSamePath =
                normalizePathname(parsedUrl.pathname) ===
                normalizePathname(window.location.pathname)
            const isSameSearch = parsedUrl.search === window.location.search
            const isSamePageAnchor =
                Boolean(hashId) && isSameOrigin && isSamePath && isSameSearch

            if (!isSamePageAnchor) {
                if (isSameOrigin) {
                    e.preventDefault()
                    closeMenu()
                    navigate(
                        stripBasePath(parsedUrl.pathname) +
                            parsedUrl.search +
                            parsedUrl.hash
                    )
                    return
                }
                closeMenu()
                return
            }

            e.preventDefault()
            closeMenu()
            markAnchorNavigation(1400)

            const prefersReducedMotion = window.matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches
            const behavior: ScrollBehavior =
                smoothScroll && !prefersReducedMotion ? "smooth" : "auto"

            const nextHash = `#${hashId}`
            if (window.location.hash !== nextHash) {
                try {
                    window.history.pushState(null, "", nextHash)
                } catch {
                    // Ignore SecurityError in sandboxed iframes
                }
            }

            if (scrollRafRef.current !== null) {
                window.cancelAnimationFrame(scrollRafRef.current)
            }

            // Wait one frame so React commits isOpen=false and unlocks body overflow
            scrollRafRef.current = window.requestAnimationFrame(() => {
                scrollRafRef.current = null
                const target = findAnchorTarget(hashId)

                if (target) {
                    if (scrollOffset !== 0) {
                        const targetTop =
                            target.getBoundingClientRect().top +
                            window.scrollY -
                            scrollOffset
                        window.scrollTo({
                            top: Math.max(0, targetTop),
                            behavior,
                        })
                    } else {
                        target.scrollIntoView({ behavior, block: "start" })
                    }
                } else if (hashId.toLowerCase() === "top") {
                    window.scrollTo({ top: 0, behavior })
                }
            })
        },
        [isCanvas, closeMenu, smoothScroll, scrollOffset, navigate]
    )

    useEffect(() => {
        if (isStaticRender || !isVisible || typeof window === "undefined")
            return
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") closeMenu()
        }
        window.addEventListener("keydown", onKeyDown)
        return () => window.removeEventListener("keydown", onKeyDown)
    }, [isVisible, isStaticRender, closeMenu])

    // Lock body scroll only while open/opening so anchor scroll executes immediately on close
    useEffect(() => {
        if (isStaticRender || typeof document === "undefined") return
        if (!isOpen) return
        const body = document.body
        const previousOverflow = body.style.overflow
        body.style.overflow = "hidden"
        return () => {
            body.style.overflow = previousOverflow
        }
    }, [isOpen, isStaticRender])

    // Release canvas GPU backing store when idle (both closed and fully open)
    useEffect(() => {
        if (
            (lifecycle === "closed" || lifecycle === "open") &&
            canvasRef.current
        ) {
            canvasRef.current.width = 0
            canvasRef.current.height = 0
        }
    }, [lifecycle])

    // Optimized Canvas Frontier Animation (runs only during opening / closing)
    useEffect(() => {
        if (isStaticRender || !isVisible || typeof window === "undefined")
            return
        if (lifecycle !== "opening" && lifecycle !== "closing") return

        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext("2d", { alpha: true })
        if (!ctx) return

        const w = window.innerWidth
        const h = window.innerHeight
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
        const pixelW = Math.floor(w * dpr)
        const pixelH = Math.floor(h * dpr)

        canvas.width = pixelW
        canvas.height = pixelH

        const cellSize = 14
        const stepPx = Math.max(1, Math.round(cellSize * dpr))
        const cols = Math.ceil(pixelW / stepPx)
        const rows = Math.ceil(pixelH / stepPx)
        const frontierH = Math.max(4, frontierRows)

        const host = hostRef.current
        const baseColor = parseCssColor(safeOverlayColor, COLORS.bgDeep, host)
        const accentColorParsed = parseCssColor(accentColor, COLORS.inkMuted, host)
        const baseLum = getRelativeLuminance(
            baseColor.r,
            baseColor.g,
            baseColor.b
        )
        const defaultGlyphColor =
            baseLum > 0.18
                ? { r: 18, g: 18, b: 24, a: 0.85 }
                : { r: 240, g: 240, b: 245, a: 0.9 }

        const baseRgbStyle = `rgb(${baseColor.r}, ${baseColor.g}, ${baseColor.b})`
        const baseRgbaStyle = `rgba(${baseColor.r}, ${baseColor.g}, ${baseColor.b}, ${baseColor.a})`

        // Pre-render ASCII glyph sprite atlas (Row 0: default, Row 1: accent)
        const atlas = document.createElement("canvas")
        atlas.width = MATRIX_CHARS_LEN * stepPx
        atlas.height = 2 * stepPx
        const actx = atlas.getContext("2d")
        if (actx) {
            const fontSizePx = Math.max(8, Math.round(11 * dpr))
            actx.font = `700 ${fontSizePx}px "JetBrains Mono", monospace`
            actx.textBaseline = "middle"
            actx.textAlign = "center"

            const halfStep = stepPx * 0.5

            actx.fillStyle = `rgba(${defaultGlyphColor.r}, ${defaultGlyphColor.g}, ${defaultGlyphColor.b}, ${defaultGlyphColor.a})`
            for (let i = 0; i < MATRIX_CHARS_LEN; i++) {
                actx.fillText(MATRIX_CHARS[i], i * stepPx + halfStep, halfStep)
            }

            actx.fillStyle = `rgba(${accentColorParsed.r}, ${accentColorParsed.g}, ${accentColorParsed.b}, ${accentColorParsed.a})`
            for (let i = 0; i < MATRIX_CHARS_LEN; i++) {
                actx.fillText(
                    MATRIX_CHARS[i],
                    i * stepPx + halfStep,
                    stepPx + halfStep
                )
            }
        }

        let animId = 0
        const isClosingPhase = lifecycle === "closing"
        const duration = isClosingPhase ? 280 : 460
        const startTime = performance.now()
        const totalScanRows = rows + frontierH

        const render = (now: number) => {
            const elapsed = now - startTime
            const progress = Math.min(1, elapsed / duration)
            const eased = isClosingPhase
                ? easeInCubic(progress)
                : easeOutMomentum(progress)

            ctx.clearRect(0, 0, pixelW, pixelH)

            const churnSeed = Math.floor(elapsed / 35)
            const currentFrontierRow = isClosingPhase
                ? (1 - eased) * totalScanRows
                : eased * totalScanRows

            // 1. Single draw call for the solid filled region above the frontier
            const solidEndRow = Math.min(
                rows,
                Math.max(0, Math.floor(currentFrontierRow - frontierH) + 1)
            )
            if (solidEndRow > 0) {
                ctx.globalAlpha = 1
                ctx.fillStyle = baseRgbaStyle
                ctx.fillRect(0, 0, pixelW, solidEndRow * stepPx)
            }

            // 2. Iterate only through active frontier rows
            const frontierStart = Math.max(0, solidEndRow)
            const frontierEnd = Math.min(rows, Math.ceil(currentFrontierRow))

            ctx.fillStyle = baseRgbStyle

            for (let r = frontierStart; r < frontierEnd; r++) {
                const dist = currentFrontierRow - r
                if (dist <= 0 || dist >= frontierH) continue

                const norm = dist / frontierH
                const rowY = r * stepPx

                ctx.globalAlpha = Math.pow(norm, 1.4) * baseColor.a
                ctx.fillRect(0, rowY, pixelW, stepPx)

                const glyphAlpha = Math.sin(norm * Math.PI) * 0.95
                if (glyphAlpha <= 0.02) continue

                ctx.globalAlpha = glyphAlpha
                const densityThreshold = 0.15 + (1 - norm) * 0.4
                const rowSeedBase = r * cols + churnSeed

                for (let c = 0; c < cols; c++) {
                    const hVal = fastHashUint32(rowSeedBase + c)
                    const rand = hVal * INV_UINT32

                    if (rand > densityThreshold) {
                        const charIndex = (hVal >>> 8) % MATRIX_CHARS_LEN
                        const atlasY = rand > 0.86 ? stepPx : 0
                        ctx.drawImage(
                            atlas,
                            charIndex * stepPx,
                            atlasY,
                            stepPx,
                            stepPx,
                            c * stepPx,
                            rowY,
                            stepPx,
                            stepPx
                        )
                    }
                }
            }

            ctx.globalAlpha = 1

            if (progress < 1) {
                animId = requestAnimationFrame(render)
            } else if (!isClosingPhase) {
                ctx.fillStyle = baseRgbaStyle
                ctx.fillRect(0, 0, pixelW, pixelH)
            } else {
                ctx.clearRect(0, 0, pixelW, pixelH)
            }
        }

        // Paint frame 0 immediately to prevent single-frame flicker on closing
        render(startTime)

        return () => {
            cancelAnimationFrame(animId)
            if (isClosingPhase) {
                ctx.clearRect(0, 0, pixelW, pixelH)
            }
        }
    }, [
        lifecycle,
        isVisible,
        isStaticRender,
        safeOverlayColor,
        accentColor,
        frontierRows,
    ])

    // Consolidated single-rAF text scramble using textContent
    useEffect(() => {
        if (!isVisible || isStaticRender || !menuItemsContainerRef.current)
            return
        if (lifecycle !== "opening") return

        const headingElements = Array.from(
            menuItemsContainerRef.current.querySelectorAll<HTMLElement>(
                `.${idBase}-scramble-target`
            )
        )
        if (headingElements.length === 0) return

        const duration = 0.32
        const revealOffset = 0.04

        const targets = headingElements
            .map((el, index) => {
                const originalText =
                    el.getAttribute("data-original-text") ||
                    el.textContent ||
                    ""
                if (!originalText.trim()) return null
                el.setAttribute("data-original-text", originalText)

                const chars = Array.from(originalText)
                const totalChars = chars.length
                const isSpace = chars.map((ch) => /\s/.test(ch))
                const revealTimes = chars.map(
                    (_, i) =>
                        easeOutMomentum(i / totalChars) * duration +
                        revealOffset
                )

                return {
                    el,
                    originalText,
                    chars,
                    isSpace,
                    revealTimes,
                    stagger: 0.025 * index,
                    lastRendered: "",
                    done: false,
                }
            })
            .filter((t): t is NonNullable<typeof t> => t !== null)

        if (targets.length === 0) return

        const startTime = performance.now()
        let rafId = 0

        const update = (now: number) => {
            const globalElapsed = (now - startTime) * 0.001
            let allDone = true

            for (let t = 0; t < targets.length; t++) {
                const item = targets[t]
                if (item.done) continue

                const elapsed = globalElapsed - item.stagger
                if (elapsed < 0) {
                    allDone = false
                    if (item.lastRendered !== "") {
                        item.el.textContent = ""
                        item.lastRendered = ""
                    }
                    continue
                }

                const seedBase = Math.floor(elapsed / 0.035)
                let completed = 0
                let result = ""

                for (let i = 0; i < item.chars.length; i++) {
                    if (item.isSpace[i] || elapsed >= item.revealTimes[i]) {
                        completed++
                        result += item.chars[i]
                    } else {
                        const hVal = fastHashUint32(seedBase + i)
                        result += SCRAMBLE_GLYPHS[hVal % SCRAMBLE_GLYPHS_LEN]
                    }
                }

                if (completed >= item.chars.length) {
                    item.done = true
                    if (item.lastRendered !== item.originalText) {
                        item.el.textContent = item.originalText
                        item.lastRendered = item.originalText
                    }
                } else {
                    allDone = false
                    if (result !== item.lastRendered) {
                        item.el.textContent = result
                        item.lastRendered = result
                    }
                }
            }

            if (!allDone) {
                rafId = requestAnimationFrame(update)
            }
        }

        rafId = requestAnimationFrame(update)

        return () => {
            cancelAnimationFrame(rafId)
            for (let t = 0; t < targets.length; t++) {
                targets[t].el.textContent = targets[t].originalText
            }
        }
    }, [lifecycle, isVisible, isStaticRender, idBase, menuItems])

    // Static CSS sheet keyed only by idBase
    const staticCss = useMemo(
        () => `
            .${idBase}-burger {
                position: relative;
                width: 24px;
                height: 24px;
                background: transparent;
                border: none;
                cursor: pointer;
                padding: 0;
                display: flex;
                flex-direction: column;
                justify-content: center;
            }
            .${idBase}-burger span {
                position: absolute;
                left: 0;
                top: 11px;
                width: 100%;
                height: 2px;
                background: var(--nav-burger-color);
                transition: transform 0.4s ${MOMENTUM_OPEN_EASE},
                            opacity 0.25s linear,
                            background 0.2s linear;
            }
            .${idBase}-burger.closing span {
                transition: transform 0.26s ${MOMENTUM_CLOSE_EASE},
                            opacity 0.2s linear,
                            background 0.2s linear;
            }
            .${idBase}-burger span:nth-child(1) { transform: translateY(-7px); }
            .${idBase}-burger span:nth-child(2) { transform: translateY(0); }
            .${idBase}-burger span:nth-child(3) { transform: translateY(7px); }

            .${idBase}-burger.active span:nth-child(1) { transform: translateY(0) rotate(45deg); }
            .${idBase}-burger.active span:nth-child(2) { opacity: 0; }
            .${idBase}-burger.active span:nth-child(3) { transform: translateY(0) rotate(-45deg); }

            .${idBase}-item-fill {
                display: grid !important;
                width: 100% !important;
                box-sizing: border-box !important;
                text-decoration: none;
                border-radius: 4px;
            }
            .${idBase}-item-fill:hover {
                background: var(--nav-item-hover-bg) !important;
            }
            .${idBase}-item-fill:hover .${idBase}-link-title {
                color: var(--nav-accent-color) !important;
                transform: translateX(8px);
            }
            .${idBase}-link-title {
                transition: color 0.2s ${MOMENTUM_OPEN_EASE}, transform 0.2s ${MOMENTUM_OPEN_EASE};
            }
        `,
        [idBase]
    )

    const headingStyle: React.CSSProperties = useMemo(
        () => ({
            fontFamily: headingFont?.fontFamily,
            fontWeight: headingFont?.fontWeight,
            fontStyle: headingFont?.fontStyle,
            letterSpacing: headingFont?.letterSpacing,
        }),
        [headingFont]
    )

    const bodyStyle: React.CSSProperties = useMemo(
        () => ({
            fontFamily: bodyFont?.fontFamily,
            fontWeight: bodyFont?.fontWeight,
            fontStyle: bodyFont?.fontStyle,
            letterSpacing: bodyFont?.letterSpacing,
        }),
        [bodyFont]
    )

    const navHeight = isMobile ? 80 : 96

    return (
        <div
            ref={hostRef}
            style={
                {
                    position: "relative",
                    width: "100%",
                    height: "100%",
                    overflow: "hidden",
                    backgroundColor: "transparent",
                    pointerEvents: isOpen ? "auto" : "none",
                    "--nav-burger-color": activeBurgerColor,
                    "--nav-item-hover-bg": itemHoverBg,
                    "--nav-accent-color": accentColor,
                    ...style,
                } as React.CSSProperties
            }
        >
            <style>{staticCss}</style>

            {/* NAV BAR */}
            <nav
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    zIndex: 40,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    minHeight: navHeight,
                    padding: `20px ${isMobile ? Math.min(navPaddingX, 32) : navPaddingX}px`,
                    boxSizing: "border-box",
                    backgroundColor: "transparent",
                    pointerEvents: "auto",
                }}
            >
                <a
                    ref={logoRef}
                    href={resolvedLogoHref}
                    aria-label={brandName || brandMark || "Home"}
                    onClick={handleLogoClick}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        textDecoration: "none",
                        color: "inherit",
                        cursor: "pointer",
                    }}
                >
                    {logoImage?.src ? (
                        <img
                            src={logoImage.src}
                            alt={logoImage.alt || brandName}
                            style={{
                                height: isMobile ? 20 : 24,
                                width: "auto",
                                display: "block",
                            }}
                        />
                    ) : (
                        <span
                            style={{
                                ...headingStyle,
                                fontSize: 16,
                                color: activeLogoColor,
                                transition: `color ${isClosing ? "0.26s " + MOMENTUM_CLOSE_EASE : "0.35s " + MOMENTUM_OPEN_EASE}`,
                            }}
                        >
                            {brandMark}
                        </span>
                    )}
                </a>

                <button
                    ref={burgerRef}
                    className={`${idBase}-burger${isOpen ? " active" : ""}${isClosing ? " closing" : ""}`}
                    aria-label={isOpen ? "Close menu" : "Open menu"}
                    aria-expanded={isOpen}
                    onClick={toggle}
                >
                    <span />
                    <span />
                    <span />
                </button>
            </nav>

            {/* NATIVE DOM OVERLAY LAYER (single source of truth in "open" state) */}
            <div
                aria-hidden="true"
                style={{
                    ...overlayPositionStyle,
                    zIndex: 18,
                    backgroundColor: safeOverlayColor,
                    opacity: lifecycle === "open" ? 1 : 0,
                    visibility: lifecycle === "open" ? "visible" : "hidden",
                    pointerEvents: "none",
                    transition: "none",
                }}
            />

            {/* CANVAS FRONTIER LAYER (active only during "opening" and "closing") */}
            <canvas
                ref={canvasRef}
                data-ascii-canvas="true"
                style={{
                    ...overlayPositionStyle,
                    zIndex: 20,
                    pointerEvents: "none",
                    visibility: isAnimating ? "visible" : "hidden",
                    opacity: isAnimating ? 1 : 0,
                    transition: "none",
                }}
            />

            {/* OVERLAY MENU CONTENT */}
            {(!isStaticRender || isVisible) && (
                <div
                    style={{
                        ...overlayPositionStyle,
                        overflowY: "auto",
                        zIndex: 30,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "center",
                        boxSizing: "border-box",
                        opacity: isOpen ? 1 : 0,
                        visibility: isVisible ? "visible" : "hidden",
                        transition: isStaticRender
                            ? "none"
                            : `opacity ${isClosing ? "0.26s " + MOMENTUM_CLOSE_EASE : "0.35s " + MOMENTUM_OPEN_EASE}, visibility ${isClosing ? "0.26s" : "0.35s"}`,
                        pointerEvents: isOpen ? "auto" : "none",
                    }}
                >
                    <div
                        ref={menuItemsContainerRef}
                        style={{
                            width: "100%",
                            margin: "auto 0",
                            padding: isMobile
                                ? `96px ${Math.min(menuPaddingX, 32)}px 48px`
                                : `100px ${menuPaddingX}px`,
                            boxSizing: "border-box",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "stretch",
                        }}
                    >
                        <p
                            style={{
                                ...bodyStyle,
                                color: mutedColor,
                                fontSize: 14,
                                margin: isMobile ? "0 0 20px 0" : "0 0 28px 0",
                                paddingLeft: itemPaddingX,
                                opacity: isOpen ? 1 : 0,
                                willChange: isAnimating
                                    ? "transform, opacity"
                                    : "auto",
                                transform: isOpen
                                    ? "translateY(0px)"
                                    : isClosing
                                        ? "translateY(-10px)"
                                        : "translateY(16px)",
                                transition: isClosing
                                    ? `opacity 0.2s ${MOMENTUM_CLOSE_EASE}, transform 0.2s ${MOMENTUM_CLOSE_EASE}`
                                    : `opacity 0.4s ${MOMENTUM_OPEN_EASE}, transform 0.4s ${MOMENTUM_OPEN_EASE}`,
                            }}
                        >
                            {menuTitle}
                        </p>

                        <div
                            style={{
                                width: "100%",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "stretch",
                            }}
                        >
                            {menuItems.map((item, i) => {
                                const resolvedHref = resolveMenuItemHref(item)
                                const transitionDelay = isClosing
                                    ? "0ms"
                                    : `${i * 25}ms`

                                return (
                                    <a
                                        key={i}
                                        href={resolvedHref}
                                        onClick={(e) =>
                                            handleLinkClick(e, resolvedHref)
                                        }
                                        className={`${idBase}-item-fill`}
                                        style={{
                                            padding: `${itemPaddingY}px ${itemPaddingX}px`,
                                            gridTemplateColumns: isMobile
                                                ? "1fr"
                                                : "190px minmax(0, 1fr)",
                                            alignItems: "center",
                                            borderBottom: `1px solid ${dividerColor}`,
                                            columnGap: isMobile ? 12 : 32,
                                            rowGap: isMobile ? 8 : 0,
                                            opacity: isOpen ? 1 : 0,
                                            willChange: isAnimating
                                                ? "transform, opacity"
                                                : "auto",
                                            transform: isOpen
                                                ? "translateY(0px)"
                                                : isClosing
                                                    ? "translateY(-16px)"
                                                    : "translateY(36px)",
                                            transition: isClosing
                                                ? `transform 0.28s ${MOMENTUM_CLOSE_EASE}, opacity 0.24s ${MOMENTUM_CLOSE_EASE}`
                                                : `transform 0.48s ${MOMENTUM_OPEN_EASE}, opacity 0.35s ${MOMENTUM_OPEN_EASE}`,
                                            transitionDelay,
                                        }}
                                    >
                                        <span
                                            style={{
                                                ...bodyStyle,
                                                color: mutedColor,
                                                fontSize: isMobile ? 12 : 13,
                                                lineHeight: 1.2,
                                            }}
                                        >
                                            {item.eyebrow}
                                        </span>

                                        <span
                                            className={`${idBase}-link-title ${idBase}-scramble-target`}
                                            data-original-text={item.title}
                                            style={{
                                                ...headingStyle,
                                                color: headingTextColor,
                                                opacity: 1,
                                                fontSize: isMobile
                                                    ? "clamp(28px, 7.5vw, 38px)"
                                                    : "clamp(38px, 4.8vw, 70px)",
                                                lineHeight: 1,
                                                letterSpacing: "-0.04em",
                                                fontWeight: 800,
                                                whiteSpace: isMobile
                                                    ? "normal"
                                                    : "nowrap",
                                            }}
                                        >
                                            {item.title}
                                        </span>
                                    </a>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

IndexNav.defaultProps = {
    brandMark: "ModernNavbar",
    brandName: "Northfield",
    logoHref: "/",
    menuTitle: "[ index ]",
    smoothScroll: true,
    scrollOffset: 0,
    darkColor: COLORS.bgCanvas,
    lightColor: COLORS.inkPrimary,
    overlayColor: COLORS.bgDeep,
    headingTextColor: COLORS.inkPrimary,
    mutedColor: COLORS.inkMuted,
    accentColor: COLORS.accent,
    dividerColor: COLORS.borderSubtle,
    itemHoverBg: COLORS.bgItemHover,
    navPaddingX: 40,
    menuPaddingX: 40,
    itemPaddingY: 28,
    itemPaddingX: 24,
    frontierRows: 12,
    initiallyOpen: false,
    headingFont: {
        fontFamily: '"JetBrains Mono", ui-monospace, monospace',
        fontWeight: 700,
    },
    bodyFont: {
        fontFamily: '"Mluvka", system-ui, sans-serif',
        fontWeight: 400,
    },
    menuItems: [
        { eyebrow: "01", title: "Dispatches", href: "", anchor: "dispatches" },
        { eyebrow: "02", title: "Studio Notes", href: "", anchor: "notes" },
        { eyebrow: "03", title: "The Archive", href: "", anchor: "archive" },
        { eyebrow: "04", title: "About", href: "", anchor: "about" },
    ],
}


