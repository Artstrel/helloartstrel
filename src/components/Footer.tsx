// build: FooterField (Scroll-Frontier Reveal, Motion Transition & WebGL Wordmark)
// @framerDisableUnlink
import * as React from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import type { CSSProperties } from "react"
import { withBasePath, stripBasePath } from "../data/assetManifest"
import { markAnchorNavigation } from "./Override"
import { COLORS, PALETTE_RGB } from "../styles/palette"

type ColorValue = string | { value?: string }
type FontStyle = CSSProperties

interface FooterColumn {
    title?: string
    heading?: string
    links?: string
}

interface FooterLinkItem {
    column?: number
    label?: string
    link?: string
    anchor?: string
}

interface SocialLinkItem {
    label?: string
    link?: string
}

type ImageValue = string | { src?: string; url?: string; alt?: string }
type Theme = "ink" | "paper" | "signal" | "custom"
type Tier = "full" | "two" | "one"
type Layout = { tier: Tier; compact: boolean }
type IntroEase = "expo" | "quintic" | "backOut" | "quartic"

type Props = {
    wordmark: string
    logo?: ImageValue
    logoLink: string
    logoHeight: number
    columns: FooterColumn[]
    linkItems: FooterLinkItem[]
    copyright: string
    socialLinks: SocialLinkItem[]
    socials: string
    socialsLabel: string
    backToTop: boolean
    backToTopLabel: string
    topTarget: string
    emptyText: string
    // Anchor Navigation
    smoothScroll: boolean
    scrollOffset: number
    twoColBelow: number
    oneColBelow: number
    wordmarkSize: "fit" | "fixed"
    wordmarkPx: number
    wordmarkWeight: 400 | 500 | 600 | 700 | 800 | 900
    align: "left" | "center"
    headingLevel: "h2" | "h3" | "h4"
    font?: FontStyle
    wordmarkFont?: FontStyle
    textSize: number
    theme: Theme
    background: ColorValue
    text: ColorValue
    muted: ColorValue
    accent: ColorValue
    divider: ColorValue
    wordmarkColor: ColorValue
    padding: number
    paddingX: number
    // Настройки Scroll-Driven перехода и ASCII Reveal
    enableAsciiReveal: boolean
    transitionDuration: number
    transitionOffsetY: number
    asciiDuration: number
    asciiCharStagger: number
    frontierTriggerLead: number
    // Настройки WebGL вордмарка
    introDuration: number
    introDelay: number
    introEase: IntroEase
    enableAsciiIntro: boolean
    asciiWaveThickness: number
    asciiCellSize: number
    particleDensity: number
    particleThreshold: number
    maxParticles: number
    particleSize: number
    impactRadius: number
    interactionType: "both" | "orbit" | "repel"
    enableOrbit: boolean
    orbitSpeed: number
    scaleOnHover: number
    repelStrength: number
    trackMode: "window" | "container"
    powerSaver: boolean
    glow: boolean
    style?: CSSProperties
}

type ParsedLink = { label: string; href: string | null; external: boolean }
type ParsedColumn = { title: string; links: ParsedLink[] }
type Palette = {
    bg: string
    text: string
    muted: string
    accent: string
    divider: string
    wm: string
}

const THEMES: Record<Exclude<Theme, "custom">, Palette> = {
    ink: {
        bg: COLORS.bgDeep,
        text: COLORS.inkPrimary,
        muted: COLORS.inkMuted,
        accent: COLORS.accent,
        divider: COLORS.borderStrong,
        wm: COLORS.inkPrimary,
    },
    paper: {
        bg: COLORS.inkPrimary,
        text: COLORS.inkDark,
        muted: COLORS.inkDarkMuted,
        accent: COLORS.bgCard,
        divider: COLORS.borderLight,
        wm: COLORS.inkDark,
    },
    signal: {
        bg: COLORS.bgCard,
        text: COLORS.inkPrimary,
        muted: COLORS.inkSecondary,
        accent: COLORS.inkPrimary,
        divider: COLORS.borderStrong,
        wm: COLORS.inkPrimary,
    },
}

const tok = (v?: ColorValue): string =>
    !v ? "" : typeof v === "string" ? v : v.value || ""

const useIsoLayoutEffect =
    typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

const MAX_COLUMNS = 5
const COMPACT_BELOW = 600
const MATRIX_CHARS = "@#W$9876543210?!abc;:+=-,._ "
const SCRAMBLE_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*<>/\\[]{}"
const INVISIBLE_CHARS_RE = /[\u200B-\u200F\u202A-\u202E\uFEFF\u00AD]/g
const DOMAIN_NO_SCHEME_RE =
    /^(?:www\.)?[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}(?:[/:?#].*)?$/i
const LOCAL_FILE_RE =
    /^[^/]+\.(?:html?|php|pdf|png|jpe?g|gif|svg|webp|ico|css|js|json|xml|txt|zip)$/i

function pseudoRandom(n: number): number {
    const x = Math.sin((n + 1) * 12.9898) * 43758.5453
    return x - Math.floor(x)
}

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value))
}

function calculateEasing(t: number, easeType: IntroEase): number {
    const p = clamp(t, 0, 1)
    if (easeType === "expo") return p === 1 ? 1 : 1 - Math.pow(2, -10 * p)
    if (easeType === "quintic") {
        const inv = 1 - p
        return 1 - inv * inv * inv * inv * inv
    }
    if (easeType === "backOut") {
        const c1 = 1.35
        const c3 = c1 + 1
        const p1 = p - 1
        return 1 + c3 * (p1 * p1 * p1) + c1 * (p1 * p1)
    }
    const inv = 1 - p
    return 1 - inv * inv * inv * inv
}

function extractLinkString(raw?: unknown): string {
    if (typeof raw === "string") return raw
    if (raw && typeof raw === "object") {
        const obj = raw as { href?: unknown; url?: unknown; value?: unknown }
        if (typeof obj.href === "string") return obj.href
        if (typeof obj.url === "string") return obj.url
        if (typeof obj.value === "string") return obj.value
    }
    return ""
}

function cleanUrlString(raw?: unknown): string {
    return extractLinkString(raw).replace(INVISIBLE_CHARS_RE, "").trim()
}

function normalizePathname(path: string): string {
    if (!path || path === "/") return "/"
    return path.replace(/\/+$/, "") || "/"
}

function normalizeAnchorId(raw?: unknown): string {
    if (typeof raw !== "string") return ""
    return raw.replace(INVISIBLE_CHARS_RE, "").trim().replace(/^#+/, "")
}

function resolveHrefWithAnchor(rawLink?: unknown, rawAnchor?: unknown): string {
    const link = cleanUrlString(rawLink)
    const cleanAnchor = normalizeAnchorId(rawAnchor)

    if (!link && !cleanAnchor) return ""
    if (!cleanAnchor) return withBasePath(link)
    if (!link || link === "#") return `#${cleanAnchor}`

    const baseHref = link.split("#")[0]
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
        typeof globalThis.CSS !== "undefined" && typeof globalThis.CSS.escape === "function"
            ? globalThis.CSS.escape
            : (s: string) => s.replace(/([^\w-])/g, "\\$1")

    const escaped = escapeCss(decoded)
    return (
        document.querySelector<HTMLElement>(`[name="${escaped}"]`) ||
        document.querySelector<HTMLElement>(`[data-framer-name="${escaped}"]`)
    )
}

function handleAnchorNavigation(
    e: React.MouseEvent<HTMLAnchorElement>,
    resolvedHref: string | null,
    options: {
        isCanvas: boolean
        smoothScroll: boolean
        scrollOffset: number
        navigate?: (to: string) => void
    }
) {
    if (options.isCanvas) {
        e.preventDefault()
        return
    }

    if (typeof window === "undefined" || !resolvedHref) return

    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return
    }

    const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches
    const behavior: ScrollBehavior =
        options.smoothScroll && !prefersReducedMotion ? "smooth" : "auto"

    if (resolvedHref === "#") {
        e.preventDefault()
        window.scrollTo({ top: 0, behavior })
        return
    }

    let parsedUrl: URL
    try {
        parsedUrl = new URL(resolvedHref, window.location.href)
    } catch {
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
        if (isSameOrigin && options.navigate) {
            e.preventDefault()
            options.navigate(
                stripBasePath(parsedUrl.pathname) +
                    parsedUrl.search +
                    parsedUrl.hash
            )
        }
        return
    }

    e.preventDefault()
    markAnchorNavigation(1400)

    const nextHash = `#${hashId}`
    if (window.location.hash !== nextHash) {
        try {
            window.history.pushState(null, "", nextHash)
        } catch {
            // Ignore SecurityError in sandboxed iframes
        }
    }

    const target = findAnchorTarget(hashId)
    if (target) {
        if (options.scrollOffset !== 0) {
            const targetTop =
                target.getBoundingClientRect().top +
                window.scrollY -
                options.scrollOffset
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
}

function safeHref(raw?: unknown): { href: string | null; external: boolean } {
    const url = cleanUrlString(raw)
    if (!url) return { href: null, external: false }
    if (/^https?:\/\//i.test(url)) return { href: url, external: true }
    if (/^\/\/[a-z0-9]/i.test(url)) {
        return { href: `https:${url}`, external: true }
    }
    if (/^(mailto|tel):/i.test(url)) return { href: url, external: false }
    if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return { href: null, external: false }
    if (/^(\/|\.\.?\/|#|\?)/.test(url)) return { href: url, external: false }
    if (DOMAIN_NO_SCHEME_RE.test(url) && !LOCAL_FILE_RE.test(url)) {
        return { href: `https://${url}`, external: true }
    }
    return { href: url, external: false }
}

type LegacyLink = { label?: unknown; link?: unknown }

function toLinkText(value: unknown): string {
    if (typeof value === "string") return value
    if (!Array.isArray(value)) return ""
    return value
        .map((item: LegacyLink) => {
            const label = typeof item?.label === "string" ? item.label : ""
            const link = extractLinkString(item?.link)
            return link ? `${label} | ${link}` : label
        })
        .join("\n")
}

function parseLinkLines(text?: unknown): ParsedLink[] {
    const raw = toLinkText(text)
    return raw
        .split(/\r?\n/)
        .map((line) => {
            const bar = line.indexOf("|")
            const label = (bar >= 0 ? line.slice(0, bar) : line).trim()
            const target = safeHref(bar >= 0 ? line.slice(bar + 1) : "")
            return { label, href: target.href, external: target.external }
        })
        .filter((l) => l.label.length > 0)
}

function nameFromHref(href: string): string {
    const mail = /^mailto:([^?]+)/i.exec(href)
    if (mail) return mail[1]
    const tel = /^tel:(.+)/i.exec(href)
    if (tel) return tel[1]
    const host = /^https?:\/\/(?:www\.)?([^/?#]+)/i.exec(href)
    if (host) return host[1]
    return href
}

function parseLinkItem(item?: {
    label?: unknown
    link?: unknown
    anchor?: unknown
}): ParsedLink | null {
    const label = typeof item?.label === "string" ? item.label.trim() : ""
    const combined = resolveHrefWithAnchor(item?.link, item?.anchor)

    const target = safeHref(combined)
    if (!label && !target.href) return null
    return {
        label: label || nameFromHref(target.href || ""),
        href: target.href,
        external: target.external,
    }
}

function columnOf(item: FooterLinkItem): number {
    const n = Math.round(Number(item?.column))
    return Number.isFinite(n) ? Math.min(MAX_COLUMNS, Math.max(1, n)) : 1
}

function parseColumns(
    columns?: FooterColumn[],
    items?: FooterLinkItem[]
): ParsedColumn[] {
    const list = (Array.isArray(columns) ? columns : []).slice(0, MAX_COLUMNS)
    const rows = Array.isArray(items) ? items : []
    let count = list.length
    for (const row of rows) count = Math.max(count, columnOf(row))
    const out: ParsedColumn[] = []
    for (let i = 0; i < count; i++) {
        const col = list[i]
        const own = rows.filter((row) => columnOf(row) === i + 1)
        const links =
            own.length > 0
                ? own
                    .map(parseLinkItem)
                    .filter((l): l is ParsedLink => l !== null)
                : parseLinkLines(col?.links)
        out.push({ title: (col?.title || col?.heading || "").trim(), links })
    }
    return out.filter((col) => col.title.length > 0 || col.links.length > 0)
}

function parseSocials(
    items: SocialLinkItem[] | undefined,
    legacy: unknown
): ParsedLink[] {
    const rows = (Array.isArray(items) ? items : [])
        .map(parseLinkItem)
        .filter((l): l is ParsedLink => l !== null)
    return rows.length > 0 ? rows : parseLinkLines(legacy)
}

const imgSrc = (v?: ImageValue): string =>
    !v ? "" : typeof v === "string" ? v : v.src || v.url || ""
const imgAlt = (v?: ImageValue): string =>
    !v || typeof v === "string" ? "" : (v.alt || "").trim()

const DEMO_COLUMNS: FooterColumn[] = [
    {
        title: "Product",
        links: "Features | /features\nPricing | /pricing\nChangelog | /changelog\nRoadmap | /roadmap",
    },
    {
        title: "Company",
        links: "About | /about\nCareers | /careers\nPress | /press\nContact | /contact",
    },
    {
        title: "Resources",
        links: "Guides | /guides\nHelp centre | /help\nStatus | /status",
    },
    {
        title: "Legal",
        links: "Privacy | /privacy\nTerms | /terms\nCookies | /cookies",
    },
]

const DEMO_SOCIALS = "Newsletter | /newsletter\nJournal | /journal\nRSS | /rss"

const DEFAULTS: Props = {
    wordmark: "Fieldwork.",
    logo: undefined,
    logoLink: "",
    logoHeight: 32,
    columns: DEMO_COLUMNS,
    linkItems: [],
    copyright: "© 2026 Fieldwork. All rights reserved.",
    socialLinks: [],
    socials: DEMO_SOCIALS,
    socialsLabel: "Social links",
    backToTop: true,
    backToTopLabel: "Back to top",
    topTarget: "#",
    emptyText: "Add a wordmark or link columns in the properties panel",
    smoothScroll: true,
    scrollOffset: 0,
    twoColBelow: 760,
    oneColBelow: 360,
    wordmarkSize: "fit",
    wordmarkPx: 180,
    wordmarkWeight: 800,
    align: "left",
    headingLevel: "h2",
    textSize: 15,
    theme: "ink",
    background: COLORS.bgDeep,
    text: COLORS.inkSecondary,
    muted: COLORS.inkMuted,
    accent: COLORS.inkMuted,
    divider: COLORS.borderStrong,
    wordmarkColor: COLORS.inkSecondary,
    padding: 56,
    paddingX: 56,
    enableAsciiReveal: true,
    transitionDuration: 0.65,
    transitionOffsetY: 20,
    asciiDuration: 0.42,
    asciiCharStagger: 0.014,
    frontierTriggerLead: 30,
    introDuration: 0.85,
    introDelay: 0.05,
    introEase: "expo",
    enableAsciiIntro: true,
    asciiWaveThickness: 140,
    asciiCellSize: 14,
    particleDensity: 4,
    particleThreshold: 54,
    maxParticles: 60000,
    particleSize: 2.2,
    impactRadius: 140,
    interactionType: "both",
    enableOrbit: true,
    orbitSpeed: 1.2,
    scaleOnHover: 1.6,
    repelStrength: 25,
    trackMode: "window",
    powerSaver: true,
    glow: false,
}

function merge(props: Partial<Props> & { bottomLine?: string }): Props {
    const out: Record<string, unknown> = { ...DEFAULTS }
    for (const key of Object.keys(props) as (keyof Props)[]) {
        if (props[key] !== undefined) out[key] = props[key]
    }
    if (props.copyright === undefined && typeof props.bottomLine === "string") {
        out.copyright = props.bottomLine
    }
    return out as Props
}

function palette(p: Props): Palette {
    if (p.theme === "custom") {
        return {
            bg: tok(p.background),
            text: tok(p.text),
            muted: tok(p.muted),
            accent: tok(p.accent),
            divider: tok(p.divider),
            wm: tok(p.wordmarkColor),
        }
    }
    return THEMES[p.theme] || THEMES.ink
}

function tierFor(width: number, two: number, one: number): Tier {
    if (width < one) return "one"
    if (width < two) return "two"
    return "full"
}

function parseToRgbNorm(colorStr: string): [number, number, number, number] {
    if (!colorStr) return [1, 1, 1, 1]
    let s = String(colorStr).trim()
    const rgbMatch = s.match(
        /rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?/i
    )
    if (rgbMatch) {
        const a = rgbMatch[4] !== undefined ? parseFloat(rgbMatch[4]) : 1.0
        return [
            parseInt(rgbMatch[1], 10) / 255,
            parseInt(rgbMatch[2], 10) / 255,
            parseInt(rgbMatch[3], 10) / 255,
            isNaN(a) ? 1.0 : a,
        ]
    }
    if (/^[0-9a-fA-F]{3,8}$/.test(s)) s = `#${s}`
    let hex = s.replace("#", "").trim()
    if (hex.length === 3) {
        hex = hex
            .split("")
            .map((x) => x + x)
            .join("")
    }
    const num = parseInt(hex.slice(0, 6), 16)
    if (!isNaN(num)) {
        return [
            ((num >> 16) & 255) / 255,
            ((num >> 8) & 255) / 255,
            (num & 255) / 255,
            1.0,
        ]
    }
    return [1, 1, 1, 1]
}

function isCompactOrLowEnd(): boolean {
    if (typeof window === "undefined") return false
    const cores = navigator.hardwareConcurrency || 8
    const mem =
        (navigator as unknown as { deviceMemory?: number }).deviceMemory || 8
    return window.innerWidth <= 768 || cores <= 4 || mem <= 4
}

/* -------------------------------------------------------------------------- 
   SCROLL FRONTIER ENGINE (PROGRESSIVE SCANLINE — ON-DEMAND RAF)
-------------------------------------------------------------------------- */
function useScrollFrontier(rootRef: React.RefObject<HTMLElement | null>) {
    const [frontierY, setFrontierY] = React.useState(0)
    const maxFrontierRef = React.useRef(0)
    const currentFrontierRef = React.useRef(0)

    React.useEffect(() => {
        let animId = 0

        const tick = () => {
            animId = 0
            const diff = maxFrontierRef.current - currentFrontierRef.current
            if (diff > 0.5) {
                currentFrontierRef.current += Math.max(diff * 0.28, 2.5)
                if (currentFrontierRef.current > maxFrontierRef.current) {
                    currentFrontierRef.current = maxFrontierRef.current
                }
                setFrontierY(currentFrontierRef.current)
                if (maxFrontierRef.current - currentFrontierRef.current > 0.5) {
                    animId = requestAnimationFrame(tick)
                }
            }
        }

        const scheduleTick = () => {
            if (!animId && maxFrontierRef.current - currentFrontierRef.current > 0.5) {
                animId = requestAnimationFrame(tick)
            }
        }

        const onScrollOrResize = () => {
            if (!rootRef.current) return
            const rect = rootRef.current.getBoundingClientRect()
            const vh = window.innerHeight
            const visiblePx = vh - rect.top
            if (visiblePx > maxFrontierRef.current) {
                maxFrontierRef.current = visiblePx
                scheduleTick()
            }
        }

        window.addEventListener("scroll", onScrollOrResize, { passive: true })
        window.addEventListener("resize", onScrollOrResize, { passive: true })
        onScrollOrResize()

        return () => {
            window.removeEventListener("scroll", onScrollOrResize)
            window.removeEventListener("resize", onScrollOrResize)
            if (animId) cancelAnimationFrame(animId)
        }
    }, [rootRef])

    return frontierY
}

/* -------------------------------------------------------------------------- 
   SCROLL-DRIVEN ASCII SCRAMBLE + PHYSICAL MOTION TRANSITION
-------------------------------------------------------------------------- */
interface ScrollScrambleTextProps {
    text: string
    frontierY: number
    rootRef: React.RefObject<HTMLElement | null>
    transitionDuration?: number
    transitionOffsetY?: number
    asciiDuration?: number
    charStagger?: number
    triggerLead?: number
    forceVisible?: boolean
    enabled?: boolean
    className?: string
    style?: CSSProperties
}

function ScrollScrambleText({
    text,
    frontierY,
    rootRef,
    transitionDuration = 0.65,
    transitionOffsetY = 20,
    asciiDuration = 0.42,
    charStagger = 0.014,
    triggerLead = 30,
    forceVisible = false,
    enabled = true,
    className,
    style,
}: ScrollScrambleTextProps) {
    const spanRef = React.useRef<HTMLSpanElement>(null)
    const [relativeTop, setRelativeTop] = React.useState<number | null>(null)
    const [displayText, setDisplayText] = React.useState<string>(
        forceVisible || !enabled ? text : ""
    )
    const [isTriggered, setIsTriggered] = React.useState(
        forceVisible || !enabled
    )
    const hasTriggeredRef = React.useRef(forceVisible || !enabled)
    const isMountedRef = React.useRef(true)

    React.useEffect(() => {
        isMountedRef.current = true
        const measure = () => {
            if (!spanRef.current || !rootRef.current) return
            const spanRect = spanRef.current.getBoundingClientRect()
            const rootRect = rootRef.current.getBoundingClientRect()
            setRelativeTop(spanRect.top - rootRect.top)
        }
        measure()
        window.addEventListener("resize", measure, { passive: true })
        return () => {
            isMountedRef.current = false
            window.removeEventListener("resize", measure)
        }
    }, [rootRef])

    React.useEffect(() => {
        if (hasTriggeredRef.current || forceVisible || !enabled) return
        if (relativeTop === null) return

        if (frontierY >= relativeTop - triggerLead) {
            hasTriggeredRef.current = true
            setIsTriggered(true)

            let rafId = 0
            const startTime = performance.now()
            const totalDur = asciiDuration + text.length * charStagger

            const tick = (now: number) => {
                if (!isMountedRef.current) return
                const elapsed = (now - startTime) / 1000

                if (elapsed >= totalDur) {
                    setDisplayText(text)
                    return
                }

                let res = ""
                for (let i = 0; i < text.length; i++) {
                    const c = text[i]
                    if (/\s/.test(c)) {
                        res += c
                        continue
                    }
                    const charStart = i * charStagger
                    if (elapsed < charStart) {
                        res += "\u00A0"
                    } else if (elapsed >= charStart + asciiDuration) {
                        res += c
                    } else {
                        const seed = Math.floor(elapsed / 0.04) + i * 11
                        const pool =
                            pseudoRandom(seed + 3) > 0.4
                                ? MATRIX_CHARS
                                : SCRAMBLE_GLYPHS
                        res +=
                            pool[Math.floor(pseudoRandom(seed) * pool.length)]
                    }
                }

                setDisplayText(res)
                rafId = requestAnimationFrame(tick)
            }

            rafId = requestAnimationFrame(tick)
        }
    }, [
        frontierY,
        relativeTop,
        text,
        asciiDuration,
        charStagger,
        triggerLead,
        forceVisible,
        enabled,
    ])

    const useBlur = React.useMemo(() => !isCompactOrLowEnd(), [])
    const motionVariants = React.useMemo(
        () => ({
            hidden: {
                opacity: 0,
                y: transitionOffsetY,
                ...(useBlur ? { filter: "blur(4px)" } : {}),
            },
            visible: {
                opacity: 1,
                y: 0,
                ...(useBlur ? { filter: "blur(0px)" } : {}),
                transition: {
                    duration: transitionDuration,
                    ease: [0.22, 1, 0.36, 1],
                },
            },
        }),
        [transitionOffsetY, transitionDuration, useBlur]
    )

    return (
        <motion.span
            ref={spanRef}
            className={className}
            data-original-text={text}
            variants={motionVariants as any}
            initial={forceVisible ? "visible" : "hidden"}
            animate={forceVisible || isTriggered ? "visible" : "hidden"}
            style={{
                ...style,
                display: "inline-block",
                verticalAlign: "top",
                willChange: forceVisible || isTriggered ? undefined : "transform, opacity",
            }}
        >
            {displayText || (forceVisible ? text : "\u00A0")}
        </motion.span>
    )
}

/* -------------------------------------------------------------------------- 
   WEBGL SHADER WORDMARK WITH SCROLL ACTIVATION
-------------------------------------------------------------------------- */
const VS_SOURCE = `
precision highp float;
attribute vec2 a_origin;
attribute vec4 a_color;
attribute vec4 a_orbit;
attribute float a_brightness;

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_mouse_active;
uniform float u_impact_radius;
uniform float u_repel_strength;
uniform float u_orbit_speed;
uniform float u_enable_orbit;
uniform float u_interaction_type;
uniform float u_particle_size;
uniform float u_scale_on_hover;
uniform float u_dpr;

uniform float u_intro_eased_progress;
uniform float u_wave_thickness;

varying vec4 v_color;
varying float v_brightness;
varying float v_activation;
varying float v_intro_scale;

void main() {
    vec2 center = u_resolution * 0.5;
    float distToCenter = distance(a_origin, center);
    float maxRadius = length(center);

    float rnd = fract(sin(dot(a_origin, vec2(12.9898, 78.233))) * 43758.5453);
    float jitteredDist = distToCenter + (rnd - 0.5) * 36.0;

    float totalTravel = maxRadius + u_wave_thickness;
    float currentRadius = u_intro_eased_progress * totalTravel;
    float delta = currentRadius - jitteredDist;

    float localP = clamp(delta / max(1.0, u_wave_thickness), 0.0, 1.0);
    float introScale = clamp(localP * 1.6, 0.0, 1.0);
    v_intro_scale = introScale;

    float dist = distance(u_mouse, a_origin);
    float activation = 0.0;
    vec2 repel = vec2(0.0);

    if (u_mouse_active > 0.001 && dist < u_impact_radius) {
        float norm = 1.0 - (dist / u_impact_radius);
        activation = norm * norm * (3.0 - 2.0 * norm) * u_mouse_active;
        if (u_interaction_type > 0.5) {
            vec2 diff = a_origin - u_mouse;
            float len = length(diff);
            vec2 dir = (len > 0.001) ? normalize(diff) : vec2(0.0, 1.0);
            repel = dir * activation * u_repel_strength;
        }
    }

    vec2 orbit = vec2(0.0);
    float depth = 0.0;
    if (u_enable_orbit > 0.5 && (u_interaction_type < 0.5 || u_interaction_type > 1.5)) {
        float inc = a_orbit.x;
        float asc = a_orbit.y;
        float phase = a_orbit.z;
        float maxR = a_orbit.w;
        float theta = u_time * u_orbit_speed + phase;
        float curR = maxR * activation;
        float u = curR * cos(theta);
        float v = curR * sin(theta);
        float cosInc = cos(inc);
        float sinInc = sin(inc);
        float cosAsc = cos(asc);
        float sinAsc = sin(asc);
        float x3D = u * cosAsc - v * cosInc * sinAsc;
        float y3D = u * sinAsc + v * cosInc * cosAsc;
        float z3D = v * sinInc;
        float camDist = 320.0;
        float pers = camDist / (camDist + z3D);
        orbit = vec2(x3D * pers, y3D * pers);
        depth = z3D;
    }

    vec2 finalPos = a_origin + repel + orbit;
    vec2 clip = (finalPos / u_resolution) * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);

    float baseRadius = u_particle_size * (0.35 + 0.65 * a_brightness);
    float hoverScale = 1.0 + (u_scale_on_hover - 1.0) * activation;
    float depthScale = 1.0 - depth * 0.003;
    gl_PointSize = max(1.0, baseRadius * hoverScale * depthScale * u_dpr * 2.0 * introScale);

    v_color = a_color;
    v_brightness = a_brightness;
    v_activation = activation;
}
`

const FS_SOURCE = `
precision highp float;
varying vec4 v_color;
varying float v_brightness;
varying float v_activation;
varying float v_intro_scale;
uniform vec4 u_particle_color;

void main() {
    if (v_intro_scale <= 0.001) {
        discard;
    }
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    float edge = smoothstep(0.5, 0.35, dist);
    float alpha = v_color.a * min(1.0, 0.35 + 0.65 * v_brightness + 0.3 * v_activation);
    float introAlpha = min(1.0, v_intro_scale * 1.5);
    gl_FragColor = vec4(u_particle_color.rgb, u_particle_color.a * alpha * edge * introAlpha);
}
`

function createShader(
    gl: WebGLRenderingContext,
    type: number,
    source: string
): WebGLShader | null {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader)
        return null
    }
    return shader
}

interface AsciiNode {
    x: number
    y: number
    r: number
    g: number
    b: number
    distFromCenter: number
}

interface WordmarkLineLayout {
    text: string
    fontSize: number
    ascent: number
    descent: number
    visualHeight: number
    baselineY: number
}

interface WordmarkLayout {
    lines: WordmarkLineLayout[]
    contentHeight: number
    maxFontSize: number
    isMultiLine: boolean
}

function computeWordmarkLayout(
    text: string,
    innerW: number,
    stackWords: boolean,
    sizeMode: "fit" | "fixed",
    fixedPx: number,
    weight: number,
    fontFamily: string
): WordmarkLayout {
    const trimmed = text.trim()
    const rawWords = stackWords
        ? trimmed.split(/\s+/).filter(Boolean)
        : [trimmed]
    const words = rawWords.length > 0 ? rawWords : [trimmed]
    const isMultiLine = stackWords && words.length > 1

    const measureCanvas = document.createElement("canvas")
    const ctx = measureCanvas.getContext("2d")

    const lines: WordmarkLineLayout[] = []
    let maxFontSize = 16

    for (const word of words) {
        let measuredW = Math.max(1, word.length) * 60
        let refAscent = 72
        let refDescent = 14

        if (ctx) {
            ctx.font = `${weight} 100px ${fontFamily}`
            const m = ctx.measureText(word)
            if (m.width > 0) measuredW = m.width
            if (
                typeof m.actualBoundingBoxAscent === "number" &&
                typeof m.actualBoundingBoxDescent === "number" &&
                m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 0
            ) {
                refAscent = m.actualBoundingBoxAscent
                refDescent = m.actualBoundingBoxDescent
            }
        }

        const fitFs = Math.max(16, Math.min(800, (innerW / measuredW) * 100))
        let fs = fixedPx
        if (sizeMode === "fit") {
            fs = fitFs
        } else if (isMultiLine) {
            fs = Math.min(fixedPx, fitFs)
        }

        const scale = fs / 100
        const ascent = refAscent * scale
        const descent = refDescent * scale
        const visualHeight = Math.ceil(ascent + descent)

        if (fs > maxFontSize) maxFontSize = fs

        lines.push({
            text: word,
            fontSize: fs,
            ascent,
            descent,
            visualHeight,
            baselineY: 0,
        })
    }

    if (!isMultiLine) {
        const single = lines[0]
        const contentHeight = Math.ceil(single.fontSize * 1.2)
        single.baselineY = contentHeight / 2
        return {
            lines,
            contentHeight,
            maxFontSize,
            isMultiLine: false,
        }
    }

    const lineGap = Math.max(8, Math.round(innerW * 0.035))
    let cursorY = 0
    for (let i = 0; i < lines.length; i++) {
        lines[i].baselineY = cursorY + lines[i].ascent
        cursorY += lines[i].visualHeight
        if (i < lines.length - 1) {
            cursorY += lineGap
        }
    }

    return {
        lines,
        contentHeight: Math.max(16, Math.ceil(cursorY)),
        maxFontSize,
        isMultiLine: true,
    }
}

interface ParticleWordmarkProps {
    text: string
    color: string
    align: "left" | "center"
    sizeMode: "fit" | "fixed"
    fixedPx: number
    weight: number
    fontFamily: string
    stackWords: boolean
    isMobile: boolean
    density: number
    threshold: number
    maxParticles: number
    particleSize: number
    impactRadius: number
    interactionType: "both" | "orbit" | "repel"
    enableOrbit: boolean
    orbitSpeed: number
    scaleOnHover: number
    repelStrength: number
    trackMode: "window" | "container"
    powerSaver: boolean
    glow: boolean
    introDuration: number
    introDelay: number
    introEase: IntroEase
    enableAsciiIntro: boolean
    asciiWaveThickness: number
    asciiCellSize: number
    triggered: boolean
}

function ParticleWordmark(props: ParticleWordmarkProps) {
    const containerRef = React.useRef<HTMLDivElement>(null)
    const canvasRef = React.useRef<HTMLCanvasElement>(null)
    const asciiCanvasRef = React.useRef<HTMLCanvasElement>(null)
    const glRef = React.useRef<WebGLRenderingContext | null>(null)
    const programRef = React.useRef<WebGLProgram | null>(null)
    const buffersRef = React.useRef<{
        origin: WebGLBuffer | null
        color: WebGLBuffer | null
        orbit: WebGLBuffer | null
        brightness: WebGLBuffer | null
    }>({ origin: null, color: null, orbit: null, brightness: null })

    const attribsRef = React.useRef<{ [key: string]: number }>({})
    const uniformsRef = React.useRef<{
        [key: string]: WebGLUniformLocation | null
    }>({})
    const particleCountRef = React.useRef<number>(0)
    const asciiGridRef = React.useRef<AsciiNode[]>([])
    const animFrameIdRef = React.useRef<number | null>(null)
    const dimensionsRef = React.useRef<{
        width: number
        height: number
        padX: number
        padY: number
    }>({
        width: 0,
        height: 0,
        padX: 0,
        padY: 0,
    })
    const isInViewportRef = React.useRef<boolean>(false)
    const isTabActiveRef = React.useRef<boolean>(true)
    const isRunningRef = React.useRef<boolean>(false)
    const startTimeRef = React.useRef<number>(performance.now())
    const introStartTimeRef = React.useRef<number | null>(null)
    const introCompletedRef = React.useRef<boolean>(false)

    const mouseTargetRef = React.useRef({ x: -9999, y: -9999, active: false })
    const mouseCurrentRef = React.useRef({ x: -9999, y: -9999, activeValue: 0 })
    const tapBurstUntilRef = React.useRef<number>(0)
    const startLoopRef = React.useRef<() => void>(() => { })

    const initWebGL = React.useCallback(() => {
        const canvas = canvasRef.current
        if (!canvas) return false
        const gl = canvas.getContext("webgl", {
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
            depth: false,
        })
        if (!gl) return false
        glRef.current = gl

        const vs = createShader(gl, gl.VERTEX_SHADER, VS_SOURCE)
        const fs = createShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE)
        if (!vs || !fs) return false

        const program = gl.createProgram()
        if (!program) return false
        gl.attachShader(program, vs)
        gl.attachShader(program, fs)
        gl.linkProgram(program)
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false

        programRef.current = program
        gl.useProgram(program)

        attribsRef.current = {
            a_origin: gl.getAttribLocation(program, "a_origin"),
            a_color: gl.getAttribLocation(program, "a_color"),
            a_orbit: gl.getAttribLocation(program, "a_orbit"),
            a_brightness: gl.getAttribLocation(program, "a_brightness"),
        }

        uniformsRef.current = {
            u_resolution: gl.getUniformLocation(program, "u_resolution"),
            u_time: gl.getUniformLocation(program, "u_time"),
            u_mouse: gl.getUniformLocation(program, "u_mouse"),
            u_mouse_active: gl.getUniformLocation(program, "u_mouse_active"),
            u_impact_radius: gl.getUniformLocation(program, "u_impact_radius"),
            u_repel_strength: gl.getUniformLocation(
                program,
                "u_repel_strength"
            ),
            u_orbit_speed: gl.getUniformLocation(program, "u_orbit_speed"),
            u_enable_orbit: gl.getUniformLocation(program, "u_enable_orbit"),
            u_interaction_type: gl.getUniformLocation(
                program,
                "u_interaction_type"
            ),
            u_particle_size: gl.getUniformLocation(program, "u_particle_size"),
            u_scale_on_hover: gl.getUniformLocation(
                program,
                "u_scale_on_hover"
            ),
            u_dpr: gl.getUniformLocation(program, "u_dpr"),
            u_particle_color: gl.getUniformLocation(
                program,
                "u_particle_color"
            ),
            u_intro_eased_progress: gl.getUniformLocation(
                program,
                "u_intro_eased_progress"
            ),
            u_wave_thickness: gl.getUniformLocation(
                program,
                "u_wave_thickness"
            ),
        }

        buffersRef.current = {
            origin: gl.createBuffer(),
            color: gl.createBuffer(),
            orbit: gl.createBuffer(),
            brightness: gl.createBuffer(),
        }

        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        return true
    }, [])

    const rasterizeAndUpload = React.useCallback(
        (
            width: number,
            height: number,
            padX: number,
            padY: number,
            wmLayout: WordmarkLayout
        ) => {
            const gl = glRef.current
            if (!gl || width <= 0 || height <= 0 || !props.text) return

            const compact = isCompactOrLowEnd()
            // 4x суперсэмплинг на десктопе, 2x на low-end/mobile (с защитой от лимита площади canvas на iOS)
            let oversample = compact ? 2 : 4
            const maxCanvasArea = compact ? 2_500_000 : 8_000_000
            while (
                oversample > 1 &&
                width * oversample * height * oversample > maxCanvasArea
            ) {
                oversample = oversample === 4 ? 2 : 1
            }

            const offW = Math.round(width * oversample)
            const offH = Math.round(height * oversample)

            const offscreen = document.createElement("canvas")
            offscreen.width = offW
            offscreen.height = offH
            const offCtx = offscreen.getContext("2d", {
                willReadFrequently: true,
            })
            if (!offCtx) return

            offCtx.clearRect(0, 0, offW, offH)
            offCtx.save()
            offCtx.scale(oversample, oversample)
            offCtx.fillStyle = COLORS.inkPrimary
            offCtx.textAlign = props.align === "center" ? "center" : "left"
            const posX = props.align === "center" ? width / 2 : padX

            if (wmLayout.isMultiLine) {
                offCtx.textBaseline = "alphabetic"
                for (const line of wmLayout.lines) {
                    offCtx.font = `${props.weight} ${line.fontSize}px ${props.fontFamily}`
                    offCtx.fillText(line.text, posX, padY + line.baselineY)
                }
            } else {
                const line = wmLayout.lines[0]
                offCtx.textBaseline = "middle"
                offCtx.font = `${props.weight} ${line.fontSize}px ${props.fontFamily}`
                const posY = padY + (height - padY * 2) / 2
                offCtx.fillText(line.text, posX, posY)
            }
            offCtx.restore()

            const imageData = offCtx.getImageData(0, 0, offW, offH)
            const data = imageData.data

            const effectiveMaxParticles = compact
                ? Math.min(props.maxParticles, 18000)
                : props.maxParticles
            let step = Math.max(compact ? 3 : 2, Math.round(props.density))
            const rawEstCount = (width / step) * (height / step) * 0.35
            if (rawEstCount > effectiveMaxParticles) {
                step = Math.ceil(
                    Math.sqrt((width * height * 0.35) / effectiveMaxParticles)
                )
            }

            const cols = Math.floor(width / step)
            const rows = Math.floor(height / step)
            if (cols <= 0 || rows <= 0) return

            const cutoffNorm = clamp(
                Math.max(0.54, props.threshold / 100),
                0.54,
                0.85
            )
            const gridCov = new Float32Array(cols * rows)
            const gridMask = new Uint8Array(cols * rows)

            // 1. Box-фильтр: усреднение альфы по всей площади ячейки step × step
            for (let gy = 0; gy < rows; gy++) {
                const y0 = Math.floor(gy * step * oversample)
                const y1 = Math.min(
                    offH,
                    Math.ceil((gy + 1) * step * oversample)
                )
                const rowBase = gy * cols

                for (let gx = 0; gx < cols; gx++) {
                    const x0 = Math.floor(gx * step * oversample)
                    const x1 = Math.min(
                        offW,
                        Math.ceil((gx + 1) * step * oversample)
                    )

                    let alphaSum = 0
                    const sampleCount = (x1 - x0) * (y1 - y0)
                    if (sampleCount > 0) {
                        for (let py = y0; py < y1; py++) {
                            let rowOff = (py * offW + x0) * 4 + 3
                            for (let px = x0; px < x1; px++) {
                                alphaSum += data[rowOff]
                                rowOff += 4
                            }
                        }
                        const cov = alphaSum / (sampleCount * 255)
                        const cellIdx = rowBase + gx
                        gridCov[cellIdx] = cov
                        if (cov >= cutoffNorm) {
                            gridMask[cellIdx] = 1
                        }
                    }
                }
            }

            // 2. Симметричный морфологический фильтр: убирает изолированные точки и одиночные выступы
            const cleanMask = new Uint8Array(gridMask)
            for (let gy = 0; gy < rows; gy++) {
                const rowBase = gy * cols
                for (let gx = 0; gx < cols; gx++) {
                    const idx = rowBase + gx
                    if (!gridMask[idx]) continue

                    const up = gy > 0 ? gridMask[idx - cols] : 0
                    const down = gy < rows - 1 ? gridMask[idx + cols] : 0
                    const left = gx > 0 ? gridMask[idx - 1] : 0
                    const right = gx < cols - 1 ? gridMask[idx + 1] : 0
                    const n4 = up + down + left + right

                    const ul = gy > 0 && gx > 0 ? gridMask[idx - cols - 1] : 0
                    const ur =
                        gy > 0 && gx < cols - 1 ? gridMask[idx - cols + 1] : 0
                    const dl =
                        gy < rows - 1 && gx > 0 ? gridMask[idx + cols - 1] : 0
                    const dr =
                        gy < rows - 1 && gx < cols - 1
                            ? gridMask[idx + cols + 1]
                            : 0
                    const n8 = n4 + ul + ur + dl + dr

                    const cov = gridCov[idx]

                    // Изолированный шум (сохраняем плотные точки вроде ".")
                    if (n4 === 0 && cov < 0.85) {
                        cleanMask[idx] = 0
                        continue
                    }
                    // Одиночный выступ на краю округлых глифов (S, C, O)
                    if (n4 === 1 && n8 <= 1 && cov < 0.8) {
                        cleanMask[idx] = 0
                        continue
                    }
                    // Слабая угловая краевая точка
                    if (n4 === 1 && n8 === 2 && cov < 0.68) {
                        cleanMask[idx] = 0
                    }
                }
            }

            const originList: number[] = []
            const colorList: number[] = []
            const orbitList: number[] = []
            const brightnessList: number[] = []
            const asciiNodes: AsciiNode[] = []

            const centerX = width * 0.5
            const centerY = height * 0.5
            const aStepCells = Math.max(
                2,
                Math.round(Math.max(10, Math.round(props.asciiCellSize)) / step)
            )
            const halfStep = step * 0.5

            for (let gy = 0; gy < rows; gy++) {
                const rowBase = gy * cols
                const cy = gy * step + halfStep
                for (let gx = 0; gx < cols; gx++) {
                    if (!cleanMask[rowBase + gx]) continue
                    const cx = gx * step + halfStep

                    originList.push(cx, cy)
                    colorList.push(1.0, 1.0, 1.0, 1.0)
                    orbitList.push(
                        Math.random() * Math.PI,
                        Math.random() * Math.PI * 2,
                        Math.random() * Math.PI * 2,
                        8 + Math.random() * 24
                    )
                    brightnessList.push(1.0)

                    if (gy % aStepCells === 0 && gx % aStepCells === 0) {
                        const distFromCenter = Math.hypot(
                            cx - centerX,
                            cy - centerY
                        )
                        asciiNodes.push({
                            x: cx,
                            y: cy,
                            r: 255,
                            g: 255,
                            b: 255,
                            distFromCenter,
                        })
                    }
                }
            }

            asciiGridRef.current = asciiNodes
            const count = originList.length / 2
            particleCountRef.current = count
            if (count === 0) return

            const buffers = buffersRef.current
            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.origin)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(originList),
                gl.STATIC_DRAW
            )

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(colorList),
                gl.STATIC_DRAW
            )

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.orbit)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(orbitList),
                gl.STATIC_DRAW
            )

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.brightness)
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array(brightnessList),
                gl.STATIC_DRAW
            )
        },
        [
            props.text,
            props.align,
            props.weight,
            props.fontFamily,
            props.density,
            props.threshold,
            props.maxParticles,
            props.asciiCellSize,
        ]
    )

    const renderAsciiOverlay = React.useCallback(
        (easedProgress: number, now: number) => {
            const asciiCanvas = asciiCanvasRef.current
            if (!asciiCanvas) return
            const ctx = asciiCanvas.getContext("2d")
            if (!ctx) return
            const { width, height } = dimensionsRef.current
            if (width <= 0 || height <= 0) return

            const dpr = Math.min(
                window.devicePixelRatio || 1,
                isCompactOrLowEnd() ? 1.25 : 1.75
            )
            if (easedProgress >= 1.0 || !props.enableAsciiIntro) {
                if (asciiCanvas.style.display !== "none") {
                    ctx.save()
                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
                    ctx.clearRect(0, 0, width, height)
                    ctx.restore()
                    asciiCanvas.style.display = "none"
                }
                return
            }

            asciiCanvas.style.display = "block"
            ctx.save()
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            ctx.clearRect(0, 0, width, height)

            const maxRadius = Math.hypot(width * 0.5, height * 0.5)
            const totalTravel = maxRadius + props.asciiWaveThickness
            const currentRadius = easedProgress * totalTravel

            const fontSize = Math.max(7, Math.round(props.asciiCellSize * 0.88))
            ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
            ctx.textBaseline = "middle"
            ctx.textAlign = "center"

            const churnSeed = Math.floor(now / 32)
            const grid = asciiGridRef.current

            for (let i = 0; i < grid.length; i++) {
                const node = grid[i]
                const delta = currentRadius - node.distFromCenter
                if (delta <= 0 || delta >= props.asciiWaveThickness) continue

                const norm = delta / props.asciiWaveThickness
                const glyphAlpha = Math.sin(norm * Math.PI) * 0.95
                if (glyphAlpha < 0.05) continue

                const seed = churnSeed + i * 17
                const charIndex = Math.floor(
                    pseudoRandom(seed) * MATRIX_CHARS.length
                )
                const isGlitch = pseudoRandom(seed + 11) > 0.85

                if (isGlitch) {
                    ctx.fillStyle = `rgba(${PALETTE_RGB.n400}, ${glyphAlpha})`
                } else {
                    ctx.fillStyle = `rgba(${PALETTE_RGB.n200}, ${glyphAlpha * 0.9})`
                }
                ctx.fillText(MATRIX_CHARS[charIndex], node.x, node.y)
            }
            ctx.restore()
        },
        [props.enableAsciiIntro, props.asciiWaveThickness, props.asciiCellSize]
    )

    const renderFrameWithProgress = React.useCallback(
        (easedProgress: number, timeVal: number) => {
            const gl = glRef.current
            const program = programRef.current
            const count = particleCountRef.current
            const { width, height } = dimensionsRef.current
            if (!gl || !program || count === 0 || width <= 0 || height <= 0) {
                return
            }

            gl.useProgram(program)
            const dpr = Math.min(
                window.devicePixelRatio || 1,
                isCompactOrLowEnd() ? 1.25 : 1.75
            )
            gl.viewport(0, 0, width * dpr, height * dpr)
            gl.clearColor(0, 0, 0, 0)
            gl.clear(gl.COLOR_BUFFER_BIT)

            gl.blendFunc(
                gl.SRC_ALPHA,
                props.glow ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA
            )

            const uniforms = uniformsRef.current
            const mouseCurrent = mouseCurrentRef.current

            gl.uniform2f(uniforms.u_resolution, width, height)
            gl.uniform1f(uniforms.u_time, timeVal)
            gl.uniform2f(uniforms.u_mouse, mouseCurrent.x, mouseCurrent.y)
            gl.uniform1f(uniforms.u_mouse_active, mouseCurrent.activeValue)
            gl.uniform1f(uniforms.u_impact_radius, props.impactRadius)
            gl.uniform1f(uniforms.u_repel_strength, props.repelStrength)
            gl.uniform1f(uniforms.u_orbit_speed, props.orbitSpeed)
            gl.uniform1f(uniforms.u_enable_orbit, props.enableOrbit ? 1 : 0)

            const itype =
                props.interactionType === "orbit"
                    ? 0
                    : props.interactionType === "repel"
                        ? 1
                        : 2
            gl.uniform1f(uniforms.u_interaction_type, itype)
            gl.uniform1f(uniforms.u_particle_size, props.particleSize)
            gl.uniform1f(uniforms.u_scale_on_hover, props.scaleOnHover)
            gl.uniform1f(uniforms.u_dpr, dpr)
            gl.uniform1f(uniforms.u_intro_eased_progress, easedProgress)
            gl.uniform1f(uniforms.u_wave_thickness, props.asciiWaveThickness)

            const [pR, pG, pB, pA] = parseToRgbNorm(props.color)
            gl.uniform4f(uniforms.u_particle_color, pR, pG, pB, pA)

            const attribs = attribsRef.current
            const buffers = buffersRef.current

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.origin)
            gl.enableVertexAttribArray(attribs.a_origin)
            gl.vertexAttribPointer(attribs.a_origin, 2, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.color)
            gl.enableVertexAttribArray(attribs.a_color)
            gl.vertexAttribPointer(attribs.a_color, 4, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.orbit)
            gl.enableVertexAttribArray(attribs.a_orbit)
            gl.vertexAttribPointer(attribs.a_orbit, 4, gl.FLOAT, false, 0, 0)

            gl.bindBuffer(gl.ARRAY_BUFFER, buffers.brightness)
            gl.enableVertexAttribArray(attribs.a_brightness)
            gl.vertexAttribPointer(
                attribs.a_brightness,
                1,
                gl.FLOAT,
                false,
                0,
                0
            )

            gl.drawArrays(gl.POINTS, 0, count)
        },
        [
            props.glow,
            props.impactRadius,
            props.repelStrength,
            props.orbitSpeed,
            props.enableOrbit,
            props.interactionType,
            props.particleSize,
            props.scaleOnHover,
            props.color,
            props.asciiWaveThickness,
        ]
    )

    React.useEffect(() => {
        const initialized = initWebGL()
        if (!initialized) return

        const container = containerRef.current
        const canvas = canvasRef.current
        const asciiCanvas = asciiCanvasRef.current
        if (!container || !canvas || !asciiCanvas) return

        const maxDpr = isCompactOrLowEnd() ? 1.25 : 1.75
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
        let cancelled = false
        let isVisiblyIntersecting = false
        let cachedRect: DOMRect | null = null
        let scrollRectRaf = 0

        const refreshRect = () => {
            if (containerRef.current) {
                cachedRect = containerRef.current.getBoundingClientRect()
            }
        }

        const resize = () => {
            if (cancelled || !container || !canvas || !asciiCanvas) return
            const rect = container.getBoundingClientRect()
            const baseW = container.clientWidth || Math.round(rect.width)
            if (baseW <= 0) return

            const wmLayout = computeWordmarkLayout(
                props.text,
                baseW,
                props.stackWords,
                props.sizeMode,
                props.fixedPx,
                props.weight,
                props.fontFamily
            )

            const spreadBuf = Math.ceil(
                props.repelStrength +
                props.particleSize * props.scaleOnHover * 4 +
                32
            )
            const padX = Math.max(32, Math.min(140, spreadBuf))
            const padY = Math.max(
                24,
                Math.min(
                    120,
                    Math.ceil(wmLayout.maxFontSize * 0.22 + spreadBuf)
                )
            )

            const totalW = baseW + padX * 2
            const totalH = wmLayout.contentHeight + padY * 2

            dimensionsRef.current = {
                width: totalW,
                height: totalH,
                padX,
                padY,
            }
            canvas.width = totalW * dpr
            canvas.height = totalH * dpr
            canvas.style.width = `${totalW}px`
            canvas.style.height = `${totalH}px`
            canvas.style.left = `${-padX}px`
            canvas.style.top = `${-padY}px`

            container.style.height = `${wmLayout.contentHeight}px`

            asciiCanvas.width = totalW * dpr
            asciiCanvas.height = totalH * dpr
            asciiCanvas.style.width = `${totalW}px`
            asciiCanvas.style.height = `${totalH}px`
            asciiCanvas.style.left = `${-padX}px`
            asciiCanvas.style.top = `${-padY}px`

            rasterizeAndUpload(totalW, totalH, padX, padY, wmLayout)
            renderFrameWithProgress(props.triggered ? 1.0 : 0.0, 0)
        }

        resize()
        if (typeof document !== "undefined" && document.fonts?.ready) {
            document.fonts.ready.then(() => {
                if (!cancelled) resize()
            })
        }
        const ro = new ResizeObserver(resize)
        ro.observe(container)

        const tick = (now: number) => {
            if (!isInViewportRef.current || !isTabActiveRef.current) {
                isRunningRef.current = false
                return
            }

            const time = (now - startTimeRef.current) * 0.001
            const mouseTarget = mouseTargetRef.current
            const mouseCurrent = mouseCurrentRef.current

            let activeLerp = 0.15
            if (tapBurstUntilRef.current > 0) {
                if (now < tapBurstUntilRef.current) {
                    mouseTarget.active = true
                    activeLerp = 0.35
                } else {
                    tapBurstUntilRef.current = 0
                    mouseTarget.active = false
                }
            } else if (props.isMobile && !mouseTarget.active) {
                activeLerp = 0.09
            }

            mouseCurrent.x += (mouseTarget.x - mouseCurrent.x) * 0.28
            mouseCurrent.y += (mouseTarget.y - mouseCurrent.y) * 0.28
            const targetActive = mouseTarget.active ? 1.0 : 0.0
            mouseCurrent.activeValue +=
                (targetActive - mouseCurrent.activeValue) * activeLerp

            let rawProgress = 1.0
            let isIntroRunning = false

            if (!introCompletedRef.current) {
                if (introStartTimeRef.current === null) {
                    introStartTimeRef.current = now
                }
                const elapsedSec = (now - introStartTimeRef.current) * 0.001
                const activeTime = elapsedSec - Math.max(0, props.introDelay)

                if (activeTime <= 0) {
                    rawProgress = 0.0
                    isIntroRunning = true
                } else {
                    const dur = Math.max(0.05, props.introDuration)
                    rawProgress = Math.min(1.0, activeTime / dur)
                    if (rawProgress >= 1.0) {
                        introCompletedRef.current = true
                        rawProgress = 1.0
                    } else {
                        isIntroRunning = true
                    }
                }
            }

            const easedProgress = calculateEasing(rawProgress, props.introEase)
            renderAsciiOverlay(easedProgress, now)

            if (
                props.powerSaver &&
                !isIntroRunning &&
                !mouseTarget.active &&
                tapBurstUntilRef.current === 0 &&
                mouseCurrent.activeValue < 0.001
            ) {
                mouseCurrent.activeValue = 0
                renderFrameWithProgress(1.0, time)
                isRunningRef.current = false
                return
            }

            renderFrameWithProgress(easedProgress, time)
            animFrameIdRef.current = requestAnimationFrame(tick)
        }

        const startLoop = () => {
            if (
                isRunningRef.current ||
                !isInViewportRef.current ||
                !isTabActiveRef.current
            ) {
                return
            }
            isRunningRef.current = true
            animFrameIdRef.current = requestAnimationFrame(tick)
        }
        startLoopRef.current = startLoop

        const stopLoop = () => {
            isRunningRef.current = false
            if (animFrameIdRef.current) {
                cancelAnimationFrame(animFrameIdRef.current)
                animFrameIdRef.current = null
            }
        }

        const handleGlobalPointer = (e: PointerEvent) => {
            if (props.isMobile || e.pointerType === "touch") return
            if (!isVisiblyIntersecting || !cachedRect) return
            const rect = cachedRect
            const { padX, padY } = dimensionsRef.current
            const x = e.clientX - rect.left + padX
            const y = e.clientY - rect.top + padY
            const isInside =
                x >= -props.impactRadius &&
                x <= rect.width + padX * 2 + props.impactRadius &&
                y >= -props.impactRadius &&
                y <= rect.height + padY * 2 + props.impactRadius

            if (isInside) {
                if (mouseCurrentRef.current.activeValue < 0.05) {
                    mouseCurrentRef.current.x = x
                    mouseCurrentRef.current.y = y
                }
                mouseTargetRef.current.x = x
                mouseTargetRef.current.y = y
                mouseTargetRef.current.active = true
                startLoop()
            } else if (mouseTargetRef.current.active) {
                mouseTargetRef.current.active = false
            }
        }

        const handleGlobalLeave = () => {
            if (props.isMobile) return
            mouseTargetRef.current.active = false
        }

        const handleScrollRect = () => {
            if (!isVisiblyIntersecting || scrollRectRaf) return
            scrollRectRaf = requestAnimationFrame(() => {
                scrollRectRaf = 0
                refreshRect()
            })
        }

        const io = new IntersectionObserver(
            ([entry]) => {
                isVisiblyIntersecting = entry.isIntersecting
                if (isVisiblyIntersecting) {
                    refreshRect()
                }
                if (props.triggered && isVisiblyIntersecting) {
                    isInViewportRef.current = true
                    if (
                        !introCompletedRef.current &&
                        introStartTimeRef.current === null
                    ) {
                        introStartTimeRef.current = performance.now()
                    }
                    startLoop()
                } else {
                    isInViewportRef.current = false
                    stopLoop()
                }
            },
            { threshold: 0.01, rootMargin: "120px 0px" }
        )
        io.observe(container)

        if (props.trackMode === "window" && !props.isMobile) {
            window.addEventListener("pointermove", handleGlobalPointer, {
                passive: true,
            })
            window.addEventListener("pointerleave", handleGlobalLeave, {
                passive: true,
            })
            window.addEventListener("scroll", handleScrollRect, {
                passive: true,
            })
        }

        if (!props.triggered) {
            isInViewportRef.current = false
            stopLoop()
            renderFrameWithProgress(0.0, 0)
        }

        const handleVisibilityChange = () => {
            const active = !document.hidden
            isTabActiveRef.current = active
            if (active && isInViewportRef.current) startLoop()
            else stopLoop()
        }
        document.addEventListener("visibilitychange", handleVisibilityChange)

        return () => {
            cancelled = true
            startLoopRef.current = () => { }
            stopLoop()
            if (scrollRectRaf) cancelAnimationFrame(scrollRectRaf)
            io.disconnect()
            ro.disconnect()
            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            )
            if (props.trackMode === "window" && !props.isMobile) {
                window.removeEventListener("pointermove", handleGlobalPointer)
                window.removeEventListener("pointerleave", handleGlobalLeave)
                window.removeEventListener("scroll", handleScrollRect)
            }
            const gl = glRef.current
            if (gl) {
                const b = buffersRef.current
                if (b.origin) gl.deleteBuffer(b.origin)
                if (b.color) gl.deleteBuffer(b.color)
                if (b.orbit) gl.deleteBuffer(b.orbit)
                if (b.brightness) gl.deleteBuffer(b.brightness)
                if (programRef.current) gl.deleteProgram(programRef.current)
            }
            glRef.current = null
            programRef.current = null
        }
    }, [
        initWebGL,
        rasterizeAndUpload,
        renderFrameWithProgress,
        renderAsciiOverlay,
        props.text,
        props.stackWords,
        props.isMobile,
        props.sizeMode,
        props.fixedPx,
        props.weight,
        props.fontFamily,
        props.trackMode,
        props.powerSaver,
        props.glow,
        props.impactRadius,
        props.repelStrength,
        props.orbitSpeed,
        props.enableOrbit,
        props.interactionType,
        props.particleSize,
        props.scaleOnHover,
        props.color,
        props.introDuration,
        props.introDelay,
        props.introEase,
        props.enableAsciiIntro,
        props.asciiWaveThickness,
        props.asciiCellSize,
        props.triggered,
    ])

    const handleContainerPointerMove = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        if (props.isMobile || e.pointerType === "touch") return
        if (props.trackMode === "window") return
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const { padX, padY } = dimensionsRef.current
        const x = e.clientX - rect.left + padX
        const y = e.clientY - rect.top + padY
        mouseTargetRef.current.x = x
        mouseTargetRef.current.y = y
        mouseTargetRef.current.active = true
        startLoopRef.current()
    }

    const handleContainerPointerLeave = () => {
        if (props.isMobile) return
        if (props.trackMode === "window") return
        mouseTargetRef.current.active = false
    }

    const handleContainerPointerDown = (
        e: React.PointerEvent<HTMLDivElement>
    ) => {
        if (!props.isMobile && e.pointerType !== "touch") return
        const rect = containerRef.current?.getBoundingClientRect()
        if (!rect) return
        const { padX, padY } = dimensionsRef.current
        const x = e.clientX - rect.left + padX
        const y = e.clientY - rect.top + padY
        mouseCurrentRef.current.x = x
        mouseCurrentRef.current.y = y
        mouseTargetRef.current.x = x
        mouseTargetRef.current.y = y
        mouseTargetRef.current.active = true
        tapBurstUntilRef.current = performance.now() + 280
        startLoopRef.current()
    }

    return (
        <div
            ref={containerRef}
            data-ascii-ignore="true"
            onPointerMove={handleContainerPointerMove}
            onPointerLeave={handleContainerPointerLeave}
            onPointerDown={handleContainerPointerDown}
            style={{
                width: "100%",
                position: "relative",
                overflow: "visible",
                WebkitTapHighlightColor: "transparent",
            }}
        >
            <canvas
                ref={canvasRef}
                style={{
                    position: "absolute",
                    pointerEvents: "none",
                }}
            />
            <canvas
                ref={asciiCanvasRef}
                style={{
                    position: "absolute",
                    pointerEvents: "none",
                    zIndex: 2,
                    display: "none",
                }}
            />
        </div>
    )
}

const CSS = `
.fffp-root { position: relative; box-sizing: border-box; width: 100%; margin: 0; overflow-x: clip; container-type: inline-size; background: var(--fffp-bg); color: var(--fffp-text); font-size: var(--fffp-size); line-height: 1.5; }
.fffp-root *, .fffp-root *::before, .fffp-root *::after { box-sizing: border-box; }
.fffp-in { padding: var(--fffp-pad-y) var(--fffp-pad-x); }
.fffp-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.fffp-cols { display: grid; grid-template-columns: repeat(var(--fffp-n), minmax(0, 1fr)); gap: 32px 40px; }
.fffp-t-two .fffp-cols { grid-template-columns: repeat(var(--fffp-n2), minmax(0, 1fr)); }
.fffp-t-one .fffp-cols { grid-template-columns: minmax(0, 1fr); gap: 28px; }
.fffp-col { min-width: 0; }
.fffp-brand { display: flex; margin: 0 0 40px; min-width: 0; transition: opacity 0.4s ease; }
.fffp-center .fffp-brand { justify-content: center; }
.fffp-brand a { display: inline-flex; }
.fffp-logo { display: block; height: var(--fffp-logo-h); width: auto; max-width: 100%; object-fit: contain; }
.fffp-h { margin: 0 0 14px; font-size: calc(var(--fffp-size) * 0.8); font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--fffp-muted); }
.fffp-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.fffp-list li { margin: 0; overflow-wrap: anywhere; }
.fffp-root a { color: inherit; text-decoration: none; border-radius: 2px; }
.fffp-root a:hover { color: var(--fffp-accent); text-decoration: underline; text-underline-offset: 3px; }
.fffp-root a:focus-visible { outline: 2px solid var(--fffp-accent); outline-offset: 3px; }
.fffp-plain { color: var(--fffp-muted); }
.fffp-rule { height: 1px; border: 0; margin: 48px 0 0; background: var(--fffp-divider); transform-origin: left; transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1); }
.fffp-wm { position: relative; width: 100%; margin: 28px 0 0; overflow: visible; }
.fffp-center .fffp-wm { text-align: center; }
.fffp-bottom { position: relative; z-index: 3; display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 16px 32px; margin: 32px 0 0; padding: 20px 0 0; border-top: 1px solid var(--fffp-divider); }
.fffp-copy { margin: 0; color: var(--fffp-muted); font-size: calc(var(--fffp-size) * 0.9); }
.fffp-end { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 28px; }
.fffp-socials { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 20px; font-size: calc(var(--fffp-size) * 0.9); }
.fffp-socials li { margin: 0; }
.fffp-top { display: inline-flex; align-items: center; gap: 6px; font-size: calc(var(--fffp-size) * 0.9); font-weight: 600; padding: 6px 12px; border: 1px solid var(--fffp-divider); border-radius: 999px; }
.fffp-root a.fffp-top:hover { text-decoration: none; border-color: var(--fffp-accent); }
.fffp-center .fffp-cols { text-align: center; }
.fffp-center .fffp-list { align-items: center; }
.fffp-center .fffp-end, .fffp-center .fffp-socials { justify-content: center; }
.fffp-empty { margin: 0; color: var(--fffp-muted); }
.fffp-compact .fffp-in { padding: calc(var(--fffp-pad-y) * 0.5) calc(var(--fffp-pad-x) * 0.5); }
.fffp-compact .fffp-cols { gap: 28px 24px; }
.fffp-compact .fffp-brand { margin: 0 0 28px; }
.fffp-compact .fffp-rule { margin: 32px 0 0; }
.fffp-compact .fffp-bottom { flex-direction: column; align-items: flex-start; }
.fffp-compact.fffp-center .fffp-bottom { align-items: center; }
@container (max-width: 768px) {
.fffp-auto .fffp-in { padding-left: calc(var(--fffp-pad-x) * 0.5); padding-right: calc(var(--fffp-pad-x) * 0.5); }
}
@container (max-width: 759px) {
.fffp-auto .fffp-cols { grid-template-columns: repeat(var(--fffp-n2), minmax(0, 1fr)); }
}
@container (max-width: 599px) {
.fffp-auto .fffp-in { padding: calc(var(--fffp-pad-y) * 0.5) calc(var(--fffp-pad-x) * 0.5); }
.fffp-auto .fffp-cols { gap: 28px 24px; }
.fffp-auto .fffp-brand { margin: 0 0 28px; }
.fffp-auto .fffp-rule { margin: 32px 0 0; }
.fffp-auto .fffp-bottom { flex-direction: column; align-items: flex-start; }
.fffp-auto.fffp-center .fffp-bottom { align-items: center; }
}
@container (max-width: 359px) {
.fffp-auto .fffp-cols { grid-template-columns: minmax(0, 1fr); gap: 28px; }
}`

function LinkItem({
    link,
    frontierY,
    rootRef,
    transitionDuration,
    transitionOffsetY,
    asciiDuration,
    charStagger,
    triggerLead,
    forceVisible,
    enabled,
    isCanvas,
    smoothScroll,
    scrollOffset,
}: {
    link: ParsedLink
    frontierY: number
    rootRef: React.RefObject<HTMLElement | null>
    transitionDuration: number
    transitionOffsetY: number
    asciiDuration: number
    charStagger: number
    triggerLead: number
    forceVisible: boolean
    enabled: boolean
    isCanvas: boolean
    smoothScroll: boolean
    scrollOffset: number
}) {
    const textNode = (
        <ScrollScrambleText
            text={link.label}
            frontierY={frontierY}
            rootRef={rootRef}
            transitionDuration={transitionDuration}
            transitionOffsetY={transitionOffsetY}
            asciiDuration={asciiDuration}
            charStagger={charStagger}
            triggerLead={triggerLead}
            forceVisible={forceVisible}
            enabled={enabled}
        />
    )

    const navigate = useNavigate()
    const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (link.external) {
            if (isCanvas) e.preventDefault()
            return
        }
        handleAnchorNavigation(e, link.href, {
            isCanvas,
            smoothScroll,
            scrollOffset,
            navigate,
        })
    }

    if (!link.href) return <span className="fffp-plain">{textNode}</span>
    if (link.external) {
        return (
            <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClick}
            >
                {textNode}
                <span className="fffp-sr"> (opens in a new tab)</span>
            </a>
        )
    }
    return (
        <a href={link.href} onClick={onClick}>
            {textNode}
        </a>
    )
}

export default function FooterField(props: Partial<Props>) {
    const isStatic = false
    const isCanvas = false
    const forceVisible = isStatic || isCanvas

    const p = merge(props)
    const columns = parseColumns(p.columns, p.linkItems)
    const socials = parseSocials(p.socialLinks, p.socials)
    const wordmark = (p.wordmark || "").trim()
    const logoSrc = imgSrc(p.logo)
    const logoHref = safeHref(p.logoLink)
    const logoAlt = imgAlt(p.logo) || wordmark || "Logo"
    const socialsName = (p.socialsLabel || "").trim() || "Social links"
    const top = safeHref(p.topTarget)
    const topLabel = (p.backToTopLabel || "").trim()
    const showTop = p.backToTop && topLabel.length > 0 && top.href !== null
    const Heading =
        p.headingLevel === "h3" ? "h3" : p.headingLevel === "h4" ? "h4" : "h2"
    const pal = palette(p)
    const n = Math.max(1, columns.length)

    const [layout, setLayout] = React.useState<Layout | null>(null)
    const rootRef = React.useRef<HTMLElement | null>(null)
    const wmRef = React.useRef<HTMLDivElement>(null)
    const ruleRef = React.useRef<HTMLDivElement>(null)

    const frontierY = useScrollFrontier(rootRef)

    const [wmTop, setWmTop] = React.useState<number | null>(null)
    const [ruleTop, setRuleTop] = React.useState<number | null>(null)

    const isCompact = Boolean(layout?.compact)

    React.useEffect(() => {
        const measure = () => {
            if (!rootRef.current) return
            const rootRect = rootRef.current.getBoundingClientRect()
            if (wmRef.current) {
                setWmTop(
                    wmRef.current.getBoundingClientRect().top - rootRect.top
                )
            }
            if (ruleRef.current) {
                setRuleTop(
                    ruleRef.current.getBoundingClientRect().top - rootRect.top
                )
            }
        }
        measure()
        window.addEventListener("resize", measure, { passive: true })
        return () => window.removeEventListener("resize", measure)
    }, [isCompact])

    const two = Math.max(p.twoColBelow, p.oneColBelow)
    const one = Math.min(p.twoColBelow, p.oneColBelow)

    useIsoLayoutEffect(() => {
        const root = rootRef.current
        if (!root) return
        const syncLayout = () => {
            const w = root.clientWidth
            const next: Layout = {
                tier: tierFor(w, two, one),
                compact: w < COMPACT_BELOW,
            }
            setLayout((cur) =>
                cur && cur.tier === next.tier && cur.compact === next.compact
                    ? cur
                    : next
            )
        }
        syncLayout()
        const ro = new ResizeObserver(syncLayout)
        ro.observe(root)
        return () => ro.disconnect()
    }, [two, one])

    const vars: Record<string, string> = {
        "--fffp-bg": pal.bg,
        "--fffp-text": pal.text,
        "--fffp-muted": pal.muted,
        "--fffp-accent": pal.accent,
        "--fffp-divider": pal.divider,
        "--fffp-wm": pal.wm,
        "--fffp-pad-y": `${Math.max(0, p.padding)}px`,
        "--fffp-pad-x": `${Math.max(0, p.paddingX)}px`,
        "--fffp-size": `${p.textSize}px`,
        "--fffp-n": String(n),
        "--fffp-n2": String(Math.min(2, n)),
        "--fffp-logo-h": `${Math.max(12, p.logoHeight || 32)}px`,
    }

    const rootStyle: CSSProperties = {
        fontFamily: "Inter, system-ui, sans-serif",
        ...p.font,
        ...(vars as CSSProperties),
        ...p.style,
    }

    const className = `fffp-root ${p.align === "center" ? "fffp-center" : "fffp-left"} ${layout
            ? `fffp-t-${layout.tier}${layout.compact ? " fffp-compact" : ""}`
            : "fffp-auto"
        }`

    const copyright = (p.copyright || "").trim()
    const hasBottom = copyright.length > 0 || socials.length > 0 || showTop

    if (!wordmark && columns.length === 0 && !logoSrc && !hasBottom) {
        return (
            <footer ref={rootRef} className={className} style={rootStyle}>
                <style>{CSS}</style>
                <div className="fffp-in">
                    <p className="fffp-empty">{p.emptyText}</p>
                </div>
            </footer>
        )
    }

    const logoImg = logoSrc ? (
        <img className="fffp-logo" src={logoSrc} alt={logoAlt} />
    ) : null
    const fontFamily =
        (p.wordmarkFont?.fontFamily as string) || '"JetBrains Mono", monospace'

    const isWmTriggered =
        forceVisible || (wmTop !== null && frontierY >= wmTop - 60)
    const isRuleTriggered =
        forceVisible || (ruleTop !== null && frontierY >= ruleTop - 20)

    const navigate = useNavigate()
    const anchorOptions = {
        isCanvas,
        smoothScroll: p.smoothScroll,
        scrollOffset: p.scrollOffset,
        navigate,
    }

    const staticWords = isCompact
        ? wordmark.split(/\s+/).filter(Boolean)
        : [wordmark]

    return (
        <footer ref={rootRef} className={className} style={rootStyle}>
            <style>{CSS}</style>
            <div className="fffp-in">
                {logoImg && (
                    <div
                        className="fffp-brand"
                        style={{
                            opacity: forceVisible || frontierY >= 15 ? 1 : 0,
                        }}
                    >
                        {logoHref.href ? (
                            logoHref.external ? (
                                <a
                                    href={logoHref.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => {
                                        if (isCanvas) e.preventDefault()
                                    }}
                                >
                                    {logoImg}
                                    <span className="fffp-sr">
                                        {" "}
                                        (opens in a new tab)
                                    </span>
                                </a>
                            ) : (
                                <a
                                    href={logoHref.href}
                                    onClick={(e) =>
                                        handleAnchorNavigation(
                                            e,
                                            logoHref.href,
                                            anchorOptions
                                        )
                                    }
                                >
                                    {logoImg}
                                </a>
                            )
                        ) : (
                            logoImg
                        )}
                    </div>
                )}

                {columns.length > 0 && (
                    <div className="fffp-cols">
                        {columns.map((col, ci) => (
                            <nav
                                className="fffp-col"
                                key={ci}
                                aria-label={
                                    col.title || `Footer links ${ci + 1}`
                                }
                            >
                                {col.title && (
                                    <Heading
                                        className="fffp-h"
                                        data-ascii-header="true"
                                    >
                                        <ScrollScrambleText
                                            text={col.title}
                                            frontierY={frontierY}
                                            rootRef={rootRef}
                                            transitionDuration={
                                                p.transitionDuration
                                            }
                                            transitionOffsetY={
                                                p.transitionOffsetY
                                            }
                                            asciiDuration={p.asciiDuration}
                                            charStagger={p.asciiCharStagger}
                                            triggerLead={p.frontierTriggerLead}
                                            forceVisible={forceVisible}
                                            enabled={p.enableAsciiReveal}
                                        />
                                    </Heading>
                                )}
                                {col.links.length > 0 && (
                                    <ul className="fffp-list">
                                        {col.links.map((link, li) => (
                                            <li key={li}>
                                                <LinkItem
                                                    link={link}
                                                    frontierY={frontierY}
                                                    rootRef={rootRef}
                                                    transitionDuration={
                                                        p.transitionDuration
                                                    }
                                                    transitionOffsetY={
                                                        p.transitionOffsetY
                                                    }
                                                    asciiDuration={
                                                        p.asciiDuration
                                                    }
                                                    charStagger={
                                                        p.asciiCharStagger
                                                    }
                                                    triggerLead={
                                                        p.frontierTriggerLead
                                                    }
                                                    forceVisible={forceVisible}
                                                    enabled={
                                                        p.enableAsciiReveal
                                                    }
                                                    isCanvas={isCanvas}
                                                    smoothScroll={
                                                        p.smoothScroll
                                                    }
                                                    scrollOffset={
                                                        p.scrollOffset
                                                    }
                                                />
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </nav>
                        ))}
                    </div>
                )}

                {columns.length > 0 && wordmark && (
                    <div
                        ref={ruleRef}
                        className="fffp-rule"
                        aria-hidden="true"
                        style={{
                            transform: isRuleTriggered
                                ? "scaleX(1)"
                                : "scaleX(0)",
                        }}
                    />
                )}

                {wordmark && (
                    <div ref={wmRef} className="fffp-wm">
                        <span className="fffp-sr">{wordmark}</span>
                        {isStatic ? (
                            <div
                                style={{
                                    fontSize:
                                        p.wordmarkSize === "fixed"
                                            ? `${p.wordmarkPx}px`
                                            : "12vw",
                                    fontWeight: p.wordmarkWeight,
                                    color: pal.wm,
                                    lineHeight: 1,
                                    textAlign:
                                        p.align === "center"
                                            ? "center"
                                            : "left",
                                    fontFamily,
                                }}
                            >
                                {staticWords.map((word, idx) => (
                                    <div key={idx}>{word}</div>
                                ))}
                            </div>
                        ) : (
                            <ParticleWordmark
                                text={wordmark}
                                color={pal.wm}
                                align={p.align}
                                sizeMode={p.wordmarkSize}
                                fixedPx={p.wordmarkPx}
                                weight={p.wordmarkWeight}
                                fontFamily={fontFamily}
                                stackWords={isCompact}
                                isMobile={isCompact}
                                density={p.particleDensity}
                                threshold={p.particleThreshold}
                                maxParticles={p.maxParticles}
                                particleSize={p.particleSize}
                                impactRadius={p.impactRadius}
                                interactionType={p.interactionType}
                                enableOrbit={p.enableOrbit}
                                orbitSpeed={p.orbitSpeed}
                                scaleOnHover={p.scaleOnHover}
                                repelStrength={p.repelStrength}
                                trackMode={p.trackMode}
                                powerSaver={p.powerSaver}
                                glow={p.glow}
                                introDuration={p.introDuration}
                                introDelay={p.introDelay}
                                introEase={p.introEase}
                                enableAsciiIntro={p.enableAsciiIntro}
                                asciiWaveThickness={p.asciiWaveThickness}
                                asciiCellSize={p.asciiCellSize}
                                triggered={isWmTriggered}
                            />
                        )}
                    </div>
                )}

                {hasBottom && (
                    <div className="fffp-bottom">
                        {copyright ? (
                            <p className="fffp-copy">
                                <ScrollScrambleText
                                    text={copyright}
                                    frontierY={frontierY}
                                    rootRef={rootRef}
                                    transitionDuration={p.transitionDuration}
                                    transitionOffsetY={p.transitionOffsetY}
                                    asciiDuration={p.asciiDuration}
                                    charStagger={p.asciiCharStagger}
                                    triggerLead={p.frontierTriggerLead}
                                    forceVisible={forceVisible}
                                    enabled={p.enableAsciiReveal}
                                />
                            </p>
                        ) : (
                            <span />
                        )}
                        {(socials.length > 0 || showTop) && (
                            <div className="fffp-end">
                                {socials.length > 0 && (
                                    <nav aria-label={socialsName}>
                                        <ul className="fffp-socials">
                                            {socials.map((s, si) => (
                                                <li key={si}>
                                                    <LinkItem
                                                        link={s}
                                                        frontierY={frontierY}
                                                        rootRef={rootRef}
                                                        transitionDuration={
                                                            p.transitionDuration
                                                        }
                                                        transitionOffsetY={
                                                            p.transitionOffsetY
                                                        }
                                                        asciiDuration={
                                                            p.asciiDuration
                                                        }
                                                        charStagger={
                                                            p.asciiCharStagger
                                                        }
                                                        triggerLead={
                                                            p.frontierTriggerLead
                                                        }
                                                        forceVisible={
                                                            forceVisible
                                                        }
                                                        enabled={
                                                            p.enableAsciiReveal
                                                        }
                                                        isCanvas={isCanvas}
                                                        smoothScroll={
                                                            p.smoothScroll
                                                        }
                                                        scrollOffset={
                                                            p.scrollOffset
                                                        }
                                                    />
                                                </li>
                                            ))}
                                        </ul>
                                    </nav>
                                )}
                                {showTop && top.href !== null && (
                                    <a
                                        className="fffp-top"
                                        href={top.href}
                                        onClick={(e) =>
                                            handleAnchorNavigation(
                                                e,
                                                top.href,
                                                anchorOptions
                                            )
                                        }
                                    >
                                        <ScrollScrambleText
                                            text={topLabel}
                                            frontierY={frontierY}
                                            rootRef={rootRef}
                                            transitionDuration={
                                                p.transitionDuration
                                            }
                                            transitionOffsetY={
                                                p.transitionOffsetY
                                            }
                                            asciiDuration={p.asciiDuration}
                                            charStagger={p.asciiCharStagger}
                                            triggerLead={p.frontierTriggerLead}
                                            forceVisible={forceVisible}
                                            enabled={p.enableAsciiReveal}
                                        />
                                        <span aria-hidden="true">↑</span>
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </footer>
    )
}

const isNotCustom = (props: Partial<Props>) => props.theme !== "custom"


