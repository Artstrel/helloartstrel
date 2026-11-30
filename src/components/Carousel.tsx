import * as React from "react"
import { useNavigate } from "react-router-dom"
import AsciiText from "./AsciiText"
import { COLORS, PALETTE_RGB } from "../styles/palette"
import { assetUrl } from "../data/assetManifest"
type Slide = {
    image?: {
        src?: string
        srcSet?: string
        alt?: string
    }
    title: string
    category: string
    description: string
    buttonText?: string
    link?: string
    newTab: boolean
}

type Props = {
    slides: Slide[]
    startSlide: number
    background: string
    textColor: string
    accent: string
    radius: number
    gap: number
    padding: number
    paddingTop?: number
    paddingBottom?: number
    cardPadding: number
    stripWidth: number
    mobileStripHeight?: number
    overlay: number
    duration: number
    showButton: boolean
    viewportHeightPerSlide: number
    scrollHintText: string
    style?: React.CSSProperties

    // Шапка секции
    showSectionHeader?: boolean
    sectionBadge?: string
    sectionTitle?: string
    sectionSubtitle?: string
    sectionTitleFont?: any
    sectionTitleSize?: number
    sectionTitleColor?: string
    sectionHeaderSpacing?: number

    // Внутренний контент карточки
    cardTitleFont?: any
    cardTitleSize?: number
    cardTitleColor?: string
    cardDescFont?: any
    cardDescSize?: number
    cardDescColor?: string
}

const IMAGES = [
    assetUrl("assets/GfGkADagM4KEibNcIiRUWlfrR0.jpg"),
    assetUrl("assets/aNsAT3jCvt4zglbWCUoFe33Q.jpg"),
    assetUrl("assets/BYnxEV1zjYb9bhWh1IwBZ1ZoS60.jpg"),
    assetUrl("assets/2uTNEj5aTl2K3NJaEFWMbnrA.jpg"),
]

const DEFAULT_SLIDES: Slide[] = [
    {
        title: "Beyond ordinary.",
        category: "Art direction",
        description:
            "A different perspective on the shapes, colours and details around us.",
        image: { src: IMAGES[0], alt: "Beyond ordinary" },
        buttonText: "Explore project",
        link: "",
        newTab: false,
    },
    {
        title: "Soft encounters.",
        category: "Visual identity",
        description:
            "Organic forms meet a clear visual language. Made to feel a little different.",
        image: { src: IMAGES[1], alt: "Soft encounters" },
        buttonText: "View project",
        link: "",
        newTab: false,
    },
    {
        title: "New dimensions.",
        category: "Creative exploration",
        description:
            "An exploration of depth, movement and unexpected combinations.",
        image: { src: IMAGES[2], alt: "New dimensions" },
        buttonText: "Discover more",
        link: "",
        newTab: false,
    },
    {
        title: "In good shape.",
        category: "Selected work",
        description:
            "Simple ideas brought to life through thoughtful design and playful details.",
        image: { src: IMAGES[3], alt: "In good shape" },
        buttonText: "Take a look",
        link: "",
        newTab: false,
    },
]

const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value))

function cleanFont(font: any): React.CSSProperties {
    if (!font || typeof font !== "object") return {}
    const { fontSize, color, lineHeight, letterSpacing, ...rest } = font
    return rest
}

const useSafeLayoutEffect =
    typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

function usePrefersReducedMotion(): boolean {
    const [reduced, setReduced] = React.useState(false)

    React.useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
        setReduced(mq.matches)
        const onChange = (e: MediaQueryListEvent) => setReduced(e.matches)
        mq.addEventListener?.("change", onChange)
        return () => mq.removeEventListener?.("change", onChange)
    }, [])

    return reduced
}

const ArrowUpRight = React.memo(function ArrowUpRight() {
    return (
        <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <line x1="7" y1="17" x2="17" y2="7" />
            <polyline points="7 7 17 7 17 17" />
        </svg>
    )
})

type SlideItemProps = {
    slide: Slide
    index: number
    count: number
    isActive: boolean
    isStatic: boolean
    instant: boolean
    mobile: boolean
    offsetX: number
    offsetY: number
    innerWidth: number
    expandedWidth: number
    collapsedWidth: number
    expandedHeight: number
    collapsedHeight: number
    cardRadius: number
    contentPadding: number
    overlay: number
    accent: string
    textColor: string
    showButton: boolean
    cardTitleStyle: React.CSSProperties
    cardTitleSize: number
    cardTitleColor?: string
    cardDescStyle: React.CSSProperties
    cardDescSize: number
    cardDescColor?: string
    onSelect: (index: number) => void
}

const SlideItem = React.memo(function SlideItem(props: SlideItemProps) {
    const navigate = useNavigate()
    const {
        slide,
        index,
        count,
        isActive,
        isStatic,
        instant,
        mobile,
        offsetX,
        offsetY,
        innerWidth,
        expandedWidth,
        collapsedWidth,
        expandedHeight,
        collapsedHeight,
        cardRadius,
        contentPadding,
        overlay,
        accent,
        textColor,
        showButton,
        cardTitleStyle,
        cardTitleSize,
        cardTitleColor,
        cardDescStyle,
        cardDescSize,
        cardDescColor,
        onSelect,
    } = props

    const rightClip = isActive ? 0 : Math.max(0, expandedWidth - collapsedWidth)
    const bottomClip = isActive
        ? 0
        : Math.max(0, expandedHeight - collapsedHeight)

    const showVerticalLabel = !isActive && !mobile && collapsedWidth >= 38
    const showHorizontalLabel = !isActive && mobile && collapsedHeight >= 30

    const imgOffsetX = isActive ? 0 : Math.round(-expandedWidth * 0.12)
    const imgOffsetY = isActive ? 0 : Math.round(-expandedHeight * 0.12)

    const formattedIndex = String(index + 1).padStart(2, "0")
    const activeHref =
        isActive && !isStatic && slide.link ? slide.link : undefined

    const clipPathValue = mobile
        ? `inset(0px 0px ${bottomClip}px 0px round ${cardRadius}px)`
        : `inset(0px ${rightClip}px 0px 0px round ${cardRadius}px)`

    const slideTransform = mobile
        ? `translate3d(0, ${offsetY}px, 0)`
        : `translate3d(${offsetX}px, 0, 0)`

    const imgTransform = isActive
        ? "translate3d(0, 0, 0) scale(1)"
        : mobile
            ? `translate3d(0, ${imgOffsetY}px, 0) scale(1.08)`
            : `translate3d(${imgOffsetX}px, 0, 0) scale(1.08)`

    return (
        <div
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}: ${slide.title}`}
            data-slide-index={index}
            data-slide-active={isActive ? "true" : "false"}
            data-target-width={Math.round(mobile ? innerWidth : expandedWidth)}
            className="cc-slide"
            style={{
                width: mobile ? "100%" : `${expandedWidth}px`,
                height: mobile ? `${expandedHeight}px` : "100%",
                transform: slideTransform,
                clipPath: clipPathValue,
                WebkitClipPath: clipPathValue,
            }}
        >
            <div
                className="cc-img-wrap"
                style={{
                    transform: imgTransform,
                }}
            >
                <img
                    crossOrigin="anonymous"
                    data-ascii-image="true"
                    src={slide.image?.src || IMAGES[index % IMAGES.length]}
                    srcSet={slide.image?.srcSet}
                    sizes={`${Math.ceil(mobile ? innerWidth : expandedWidth)}px`}
                    alt={slide.image?.alt ?? slide.title}
                    draggable={false}
                    decoding="async"
                    loading={index === 0 || isActive ? "eager" : "lazy"}
                    style={{
                        display: "block",
                        width: "100%",
                        height: "100%",
                        objectFit: "cover",
                        objectPosition: "center",
                        userSelect: "none",
                        pointerEvents: "none",
                    }}
                />
            </div>

            <div
                style={{
                    position: "absolute",
                    inset: 0,
                    background: `linear-gradient(180deg, rgba(${PALETTE_RGB.n950},${Number((overlay * 0.6).toFixed(3))}) 0%, rgba(${PALETTE_RGB.n950},0) 28%, rgba(${PALETTE_RGB.n950},0) 42%, rgba(${PALETTE_RGB.n950},${Number((overlay * 0.63).toFixed(3))}) 72%, rgba(${PALETTE_RGB.n950},${overlay}) 100%)`,
                    pointerEvents: "none",
                }}
            />

            <div
                className="cc-dim"
                style={{
                    opacity: isActive ? 0 : 0.35,
                }}
            />

            <a
                href={activeHref}
                target={slide.newTab ? "_blank" : undefined}
                rel={slide.newTab ? "noopener noreferrer" : undefined}
                tabIndex={activeHref ? 0 : -1}
                draggable={false}
                onDragStart={(e) => e.preventDefault()}
                onClick={(e) => {
                    if (
                        !activeHref ||
                        slide.newTab ||
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey ||
                        e.button !== 0
                    ) {
                        return
                    }
                    if (activeHref.startsWith("/") && !activeHref.startsWith("//")) {
                        e.preventDefault()
                        navigate(activeHref)
                    }
                }}
                aria-hidden={!isActive}
                className={
                    isActive ? "cc-content cc-content-active" : "cc-content"
                }
                    style={{
                        width: mobile ? "100%" : `${expandedWidth}px`,
                        height: mobile ? `${expandedHeight}px` : "100%",
                        padding: `${contentPadding}px`,
                        color: textColor,
                        opacity: isActive ? 1 : 0,
                        transform:
                            isActive || instant
                                ? "translate3d(0, 0, 0)"
                                : "translate3d(0, 12px, 0)",
                        pointerEvents: isActive ? "auto" : "none",
                        cursor: activeHref ? "pointer" : "default",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 12,
                        }}
                    >
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 8,
                                fontSize: 10,
                                fontWeight: 500,
                                letterSpacing: ".1em",
                                textTransform: "uppercase",
                            }}
                        >
                            <span
                                style={{
                                    width: 6,
                                    height: 6,
                                    borderRadius: "50%",
                                    background: accent,
                                    flexShrink: 0,
                                }}
                            />
                            {slide.category}
                        </span>

                        <span
                            style={{
                                fontSize: 12,
                                fontVariantNumeric: "tabular-nums",
                                opacity: 0.75,
                                flexShrink: 0,
                            }}
                        >
                            {formattedIndex}
                        </span>
                    </div>

                    <div
                        style={{
                            paddingTop: 20,
                            width: "100%",
                            display: "flex",
                            alignItems: "flex-end",
                            justifyContent: "space-between",
                            gap: mobile ? 16 : 24,
                        }}
                    >
                        <div style={{ maxWidth: 650, minWidth: 0, flex: "1 1 auto" }}>
                            <AsciiText
                                role="h3"
                                trigger="manual"
                                active={isActive}
                                delay={0.08}
                                duration={0.45}
                                text={slide.title}
                                style={{
                                    margin: 0,
                                    ...cardTitleStyle,
                                    fontSize: `${mobile ? Math.min(cardTitleSize, 32) : cardTitleSize}px`,
                                    color: cardTitleColor || textColor,
                                    fontWeight: cardTitleStyle.fontWeight || 500,
                                    lineHeight: 0.98,
                                    letterSpacing: "-.055em",
                                    textWrap: "balance",
                                    overflowWrap: "break-word",
                                }}
                            />

                            {slide.description && (
                                <AsciiText
                                    role="body"
                                    trigger="manual"
                                    active={isActive}
                                    delay={0.16}
                                    duration={0.55}
                                    text={slide.description}
                                    style={{
                                        margin: "14px 0 0",
                                        maxWidth: 380,
                                        ...cardDescStyle,
                                        fontSize: `${cardDescSize}px`,
                                        color: cardDescColor || textColor,
                                        lineHeight: 1.55,
                                        opacity: cardDescColor ? 1 : 0.78,
                                    }}
                                />
                            )}
                        </div>

                        {showButton && slide.link && (
                            <span
                                className="cc-cta"
                                style={{
                                    color: textColor,
                                }}
                            >
                                <ArrowUpRight />
                            </span>
                        )}
                    </div>
                </a>

            {mobile ? (
                <div
                    aria-hidden="true"
                    className="cc-strip-label cc-strip-label-mobile"
                    style={{
                        height: `${collapsedHeight}px`,
                        opacity: showHorizontalLabel ? 1 : 0,
                    }}
                >
                    <span
                        style={{
                            fontSize: 11,
                            opacity: 0.7,
                            fontVariantNumeric: "tabular-nums",
                            flexShrink: 0,
                        }}
                    >
                        {formattedIndex}
                    </span>

                    <span
                        style={{
                            fontSize: 14,
                            fontWeight: 500,
                            letterSpacing: "-0.02em",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            minWidth: 0,
                        }}
                    >
                        {slide.title}
                    </span>
                </div>
            ) : (
                <div
                    aria-hidden="true"
                    className="cc-strip-label"
                    style={{
                        width: `${collapsedWidth}px`,
                        opacity: showVerticalLabel ? 1 : 0,
                    }}
                >
                    <span
                        style={{
                            fontSize: 11,
                            opacity: 0.7,
                            fontVariantNumeric: "tabular-nums",
                        }}
                    >
                        {formattedIndex}
                    </span>

                    <span
                        style={{
                            writingMode: "vertical-rl",
                            transform: "rotate(180deg)",
                            fontSize: 15,
                            fontWeight: 500,
                            letterSpacing: "-.02em",
                            whiteSpace: "nowrap",
                            maxHeight: "70%",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                        }}
                    >
                        {slide.title}
                    </span>
                </div>
            )}

            {!isActive && (
                <button
                    type="button"
                    aria-label={`Show ${slide.title}`}
                    tabIndex={isStatic ? -1 : 0}
                    onClick={() => onSelect(index)}
                    style={
                        mobile
                            ? {
                                position: "absolute",
                                top: 0,
                                left: 0,
                                right: 0,
                                width: "100%",
                                height: `${collapsedHeight}px`,
                                padding: 0,
                                border: 0,
                                background: "transparent",
                                cursor: "pointer",
                            }
                            : {
                                position: "absolute",
                                top: 0,
                                bottom: 0,
                                left: 0,
                                width: `${collapsedWidth}px`,
                                height: "100%",
                                padding: 0,
                                border: 0,
                                background: "transparent",
                                cursor: "pointer",
                            }
                    }
                />
            )}
        </div>
    )
})

export default function CinemaCarousel(props: Props) {
    const {
        slides = DEFAULT_SLIDES,
        startSlide = 1,
        background = COLORS.bgCanvas,
        textColor = COLORS.inkPrimary,
        accent = COLORS.accent,
        radius = 20,
        gap = 10,
        padding = 32,
        paddingTop = 32,
        paddingBottom = 32,
        cardPadding = 36,
        stripWidth = 92,
        mobileStripHeight = 44,
        overlay = 0.92,
        duration = 0.8,
        showButton = true,
        viewportHeightPerSlide = 80,
        scrollHintText = "Scroll down",
        style,

        showSectionHeader = true,
        sectionBadge = "PORTFOLIO",
        sectionTitle = "Selected Works",
        sectionSubtitle = "Curated case studies & digital design solutions",
        sectionTitleFont,
        sectionTitleSize = 48,
        sectionTitleColor = COLORS.inkPrimary,
        sectionHeaderSpacing = 18,

        cardTitleFont,
        cardTitleSize = 36,
        cardTitleColor,
        cardDescFont,
        cardDescSize = 16,
        cardDescColor,
    } = props

    const isStatic = false
    const reducedMotion = usePrefersReducedMotion()
    const instant = isStatic || reducedMotion

    const items = slides?.length ? slides : DEFAULT_SLIDES
    const count = items.length

    const [selected, setSelected] = React.useState(
        clamp(startSlide - 1, 0, count - 1)
    )

    const active = isStatic
        ? clamp(startSlide - 1, 0, count - 1)
        : clamp(selected, 0, count - 1)

    const activeRef = React.useRef(active)
    activeRef.current = active

    const outerContainerRef = React.useRef<HTMLDivElement>(null)
    const rootRef = React.useRef<HTMLDivElement>(null)
    const stageRef = React.useRef<HTMLDivElement>(null)

    const widthRef = React.useRef(
        typeof style?.width === "number" ? style.width : 1200
    )
    const [width, setWidth] = React.useState(widthRef.current)

    const stageHeightRef = React.useRef(520)
    const [stageHeight, setStageHeight] = React.useState(stageHeightRef.current)

    const rawId = React.useId()
    const scope = React.useMemo(
        () => `cinema-${rawId.replace(/:/g, "")}`,
        [rawId]
    )

    const sectionTitleFontStyle = React.useMemo(
        () => cleanFont(sectionTitleFont),
        [sectionTitleFont]
    )
    const cardTitleFontStyle = React.useMemo(
        () => cleanFont(cardTitleFont),
        [cardTitleFont]
    )
    const cardDescFontStyle = React.useMemo(
        () => cleanFont(cardDescFont),
        [cardDescFont]
    )

    React.useEffect(() => {
        setSelected(clamp(startSlide - 1, 0, count - 1))
    }, [startSlide, count])

    // Пассивный обработчик скролла с rAF-троттлингом
    React.useEffect(() => {
        if (isStatic || count <= 1 || typeof window === "undefined") return

        let rafId = 0

        const updateFromScroll = () => {
            rafId = 0
            const el = outerContainerRef.current
            if (!el) return
            const rect = el.getBoundingClientRect()
            const viewportH =
                rootRef.current?.offsetHeight || window.innerHeight
            const scrollable = el.offsetHeight - viewportH
            if (scrollable <= 0) return

            const progress = clamp(-rect.top / scrollable, 0, 1)
            const targetIndex = clamp(
                Math.floor(progress * count),
                0,
                count - 1
            )

            if (targetIndex !== activeRef.current) {
                activeRef.current = targetIndex
                setSelected(targetIndex)
            }
        }

        const onScroll = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(updateFromScroll)
            }
        }

        updateFromScroll()
        window.addEventListener("scroll", onScroll, { passive: true })
        window.addEventListener("resize", onScroll, { passive: true })

        return () => {
            window.removeEventListener("scroll", onScroll)
            window.removeEventListener("resize", onScroll)
            if (rafId) window.cancelAnimationFrame(rafId)
        }
    }, [isStatic, count, viewportHeightPerSlide])

    // ResizeObserver для ширины контейнера и высоты трека слайдов
    useSafeLayoutEffect(() => {
        const outerEl = outerContainerRef.current
        const stageEl = stageRef.current
        if (!outerEl) return

        let rafId = 0

        const applyMetrics = (newWidth: number, newStageHeight: number) => {
            if (newWidth > 0 && Math.abs(newWidth - widthRef.current) >= 1) {
                widthRef.current = newWidth
                setWidth(newWidth)
            }
            if (
                newStageHeight > 0 &&
                Math.abs(newStageHeight - stageHeightRef.current) >= 1
            ) {
                stageHeightRef.current = newStageHeight
                setStageHeight(newStageHeight)
            }
        }

        const measure = () => {
            const w = outerEl.getBoundingClientRect().width
            const h = stageEl ? stageEl.getBoundingClientRect().height : 0
            applyMetrics(w, h)
        }

        measure()

        if (typeof ResizeObserver === "undefined") {
            const onResize = () => {
                if (!rafId) {
                    rafId = window.requestAnimationFrame(() => {
                        rafId = 0
                        measure()
                    })
                }
            }
            window.addEventListener("resize", onResize, { passive: true })
            return () => {
                window.removeEventListener("resize", onResize)
                if (rafId) window.cancelAnimationFrame(rafId)
            }
        }

        const observer = new ResizeObserver(() => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(() => {
                    rafId = 0
                    measure()
                })
            }
        })

        observer.observe(outerEl)
        if (stageEl) observer.observe(stageEl)

        return () => {
            observer.disconnect()
            if (rafId) window.cancelAnimationFrame(rafId)
        }
    }, [])

    const scrollToSlide = React.useCallback(
        (index: number) => {
            const clampedIndex = clamp(index, 0, count - 1)
            const container = outerContainerRef.current
            if (container && typeof window !== "undefined" && count > 1) {
                const rect = container.getBoundingClientRect()
                const scrollTop =
                    window.scrollY || document.documentElement.scrollTop
                const containerTop = rect.top + scrollTop
                const viewportH =
                    rootRef.current?.offsetHeight || window.innerHeight
                const totalScrollableDistance =
                    container.offsetHeight - viewportH
                if (totalScrollableDistance > 0) {
                    const targetScrollY =
                        containerTop +
                        (totalScrollableDistance * clampedIndex) / (count - 1)
                    window.scrollTo({
                        top: targetScrollY,
                        behavior: instant ? "auto" : "smooth",
                    })
                }
            }
            setSelected(clampedIndex)
        },
        [count, instant]
    )

    const mobile = width <= 768
    const insetX = mobile ? Math.min(padding, 16) : padding
    const insetTop = mobile ? Math.min(paddingTop, 64) : paddingTop
    const insetBottom = mobile ? Math.min(paddingBottom, 24) : paddingBottom
    const contentPadding = mobile ? Math.min(cardPadding, 20) : cardPadding
    const cardGap = mobile ? Math.min(gap, 6) : gap
    const cardRadius = mobile ? Math.min(radius, 14) : radius

    const innerWidth = Math.max(1, width - insetX * 2)

    // Горизонтальная геометрия (Desktop)
    const collapsedWidth =
        count <= 1
            ? 0
            : Math.max(
                0,
                Math.min(stripWidth, (innerWidth * 0.42) / (count - 1))
            )

    const actualGapX =
        count <= 1 ? 0 : Math.min(cardGap, (innerWidth * 0.08) / (count - 1))

    const expandedWidth = Math.max(
        1,
        innerWidth - (count - 1) * (collapsedWidth + actualGapX)
    )

    // Вертикальная геометрия (Mobile)
    const safeStageHeight = Math.max(1, stageHeight)
    const collapsedHeight =
        count <= 1
            ? 0
            : Math.max(
                0,
                Math.min(
                    mobileStripHeight,
                    (safeStageHeight * 0.42) / (count - 1)
                )
            )

    const actualGapY =
        count <= 1
            ? 0
            : Math.min(cardGap, (safeStageHeight * 0.08) / (count - 1))

    const expandedHeight = Math.max(
        1,
        safeStageHeight - (count - 1) * (collapsedHeight + actualGapY)
    )

    const dur = instant ? 0 : duration
    const contentDur = instant ? 0 : Number((duration * 0.55).toFixed(3))
    const contentDelay = instant ? 0 : Number((duration * 0.18).toFixed(3))
    const stripDur = instant ? 0 : Number((duration * 0.3).toFixed(3))
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)"

    const scopedCss = React.useMemo(
        () => `
            .${scope} {
                height: 100vh;
                height: 100dvh;
            }
            .${scope} button,
            .${scope} a {
                -webkit-tap-highlight-color: transparent;
            }
            .${scope} button:focus-visible,
            .${scope} a:focus-visible {
                outline: 2px solid ${accent};
                outline-offset: -5px;
            }
            .${scope} .cc-slide {
                position: absolute;
                top: 0;
                left: 0;
                background: ${COLORS.bgCard};
                contain: layout style paint;
                will-change: transform, clip-path;
                transition: transform ${dur}s ${ease}, clip-path ${dur}s ${ease}, -webkit-clip-path ${dur}s ${ease};
            }
            .${scope} .cc-img-wrap {
                position: absolute;
                inset: 0;
                width: 100%;
                height: 100%;
                will-change: transform;
                transition: transform ${dur}s ${ease};
            }
            .${scope} .cc-dim {
                position: absolute;
                inset: 0;
                background: ${COLORS.bgDeep};
                pointer-events: none;
                transition: opacity ${dur}s ${ease};
            }
            .${scope} .cc-content {
                position: absolute;
                top: 0;
                left: 0;
                box-sizing: border-box;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                overflow-y: hidden;
                text-decoration: none;
                transition: opacity ${contentDur}s ${ease} 0s, transform ${contentDur}s ${ease} 0s;
            }
            .${scope} .cc-content-active {
                overflow-y: auto;
                transition: opacity ${contentDur}s ${ease} ${contentDelay}s, transform ${contentDur}s ${ease} ${contentDelay}s;
            }
            .${scope} .cc-strip-label {
                position: absolute;
                top: 0;
                bottom: 0;
                left: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: space-between;
                padding: 24px 0;
                pointer-events: none;
                transition: opacity ${stripDur}s ${ease};
            }
            .${scope} .cc-strip-label-mobile {
                bottom: auto;
                right: 0;
                width: 100%;
                flex-direction: row;
                align-items: center;
                justify-content: flex-start;
                gap: 12px;
                padding: 0 16px;
                box-sizing: border-box;
            }
            .${scope} .cc-cta {
                flex-shrink: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                line-height: 1;
                transition: transform 0.25s ${ease};
            }
            ${instant
                ? ""
                : `.${scope} .cc-content:hover .cc-cta { transform: translate3d(3px, -3px, 0); }`
            }
            .${scope} .cc-dot {
                width: 100%;
                height: 2px;
                display: block;
                border-radius: 2px;
                transition: opacity ${dur}s ${ease}, background-color ${dur}s ${ease};
            }
        `,
        [scope, accent, dur, contentDur, contentDelay, stripDur, instant]
    )

    const {
        width: _w,
        height: _h,
        position: _pos,
        top: _top,
        ...safeOuterStyles
    } = style || {}

    return (
        <div
            ref={outerContainerRef}
            data-ascii-scroll-container="true"
            style={{
                position: "relative",
                width: style?.width ?? "100%",
                height: `${Math.max(1, count) * viewportHeightPerSlide}vh`,
                boxSizing: "border-box",
                ...safeOuterStyles,
            }}
        >
            <div
                ref={rootRef}
                className={scope}
                role="region"
                aria-roledescription="carousel"
                aria-label="Selected projects"
                data-ascii-carousel="true"
                data-active-slide={active}
                style={{
                    position: "sticky",
                    top: 0,
                    width: "100%",
                    minWidth: 0,
                    boxSizing: "border-box",
                    paddingTop: `${insetTop}px`,
                    paddingBottom: `${insetBottom}px`,
                    paddingLeft: `${insetX}px`,
                    paddingRight: `${insetX}px`,
                    background,
                    color: textColor,
                    display: "flex",
                    flexDirection: "column",
                    overflow: "hidden",
                    contain: "layout style paint",
                    fontFamily: '"Mluvka", system-ui, sans-serif',
                }}
            >
                <style>{scopedCss}</style>

                {showSectionHeader && (
                    <div
                        style={{
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "flex-end",
                            justifyContent: "space-between",
                            gap: 16,
                            paddingBottom: `${mobile ? 10 : sectionHeaderSpacing}px`,
                        }}
                    >
                        <div>
                            {sectionBadge && (
                                <div
                                    data-ascii-header="true"
                                    style={{
                                        fontSize: 11,
                                        fontWeight: 600,
                                        letterSpacing: "0.14em",
                                        textTransform: "uppercase",
                                        color: accent,
                                        marginBottom: 4,
                                        fontFamily: "monospace",
                                    }}
                                >
                                    {sectionBadge}
                                </div>
                            )}
                            <AsciiText
                                role="h2"
                                text={sectionTitle}
                                style={{
                                    margin: 0,
                                    ...sectionTitleFontStyle,
                                    fontSize: `${mobile ? Math.min(sectionTitleSize, 24) : sectionTitleSize}px`,
                                    fontWeight:
                                        sectionTitleFontStyle.fontWeight || 600,
                                    color: sectionTitleColor || textColor,
                                    letterSpacing: "-0.03em",
                                    lineHeight: 1.1,
                                }}
                            />
                        </div>
                        {sectionSubtitle && !mobile && (
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: 13,
                                    opacity: 0.65,
                                    maxWidth: 320,
                                    textAlign: "right",
                                    lineHeight: 1.4,
                                    color: textColor,
                                }}
                            >
                                {sectionSubtitle}
                            </p>
                        )}
                    </div>
                )}

                <div
                    ref={stageRef}
                    style={{
                        position: "relative",
                        flex: "1 1 0",
                        minHeight: 0,
                        width: "100%",
                        overflow: "hidden",
                        contain: "layout style paint",
                    }}
                >
                    {items.map((slide, index) => {
                        const isActive = index === active
                        const offsetX =
                            index <= active
                                ? index * (collapsedWidth + actualGapX)
                                : (index - 1) * (collapsedWidth + actualGapX) +
                                expandedWidth +
                                actualGapX

                        const offsetY =
                            index <= active
                                ? index * (collapsedHeight + actualGapY)
                                : (index - 1) * (collapsedHeight + actualGapY) +
                                expandedHeight +
                                actualGapY

                        return (
                            <SlideItem
                                key={index}
                                slide={slide}
                                index={index}
                                count={count}
                                isActive={isActive}
                                isStatic={isStatic}
                                instant={instant}
                                mobile={mobile}
                                offsetX={offsetX}
                                offsetY={offsetY}
                                innerWidth={innerWidth}
                                expandedWidth={expandedWidth}
                                collapsedWidth={collapsedWidth}
                                expandedHeight={expandedHeight}
                                collapsedHeight={collapsedHeight}
                                cardRadius={cardRadius}
                                contentPadding={contentPadding}
                                overlay={overlay}
                                accent={accent}
                                textColor={textColor}
                                showButton={showButton}
                                cardTitleStyle={cardTitleFontStyle}
                                cardTitleSize={cardTitleSize}
                                cardTitleColor={cardTitleColor}
                                cardDescStyle={cardDescFontStyle}
                                cardDescSize={cardDescSize}
                                cardDescColor={cardDescColor}
                                onSelect={scrollToSlide}
                            />
                        )
                    })}
                </div>

                <div
                    style={{
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 20,
                        paddingTop: `${mobile ? 12 : 18}px`,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: mobile ? 12 : 22,
                            flex: 1,
                            minWidth: 0,
                        }}
                    >
                        <span
                            style={{
                                fontSize: 11,
                                whiteSpace: "nowrap",
                                fontVariantNumeric: "tabular-nums",
                                letterSpacing: ".05em",
                            }}
                        >
                            {String(active + 1).padStart(2, "0")}
                            <span style={{ opacity: 0.35 }}>
                                {" / "}
                                {String(count).padStart(2, "0")}
                            </span>
                        </span>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 5,
                                width: mobile ? 100 : 180,
                                maxWidth: "100%",
                            }}
                        >
                            {items.map((slide, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    aria-label={`Go to ${slide.title}`}
                                    aria-current={
                                        index === active ? "true" : undefined
                                    }
                                    tabIndex={isStatic ? -1 : 0}
                                    onClick={() => scrollToSlide(index)}
                                    style={{
                                        flex: 1,
                                        minWidth: 0,
                                        height: 32,
                                        border: 0,
                                        padding: 0,
                                        background: "transparent",
                                        display: "flex",
                                        alignItems: "center",
                                        cursor: "pointer",
                                    }}
                                >
                                    <span
                                        className="cc-dot"
                                        style={{
                                            opacity: index === active ? 1 : 0.2,
                                            backgroundColor:
                                                index === active
                                                    ? accent
                                                    : textColor,
                                        }}
                                    />
                                </button>
                            ))}
                        </div>
                    </div>

                    {count > 1 && (
                        <div
                            style={{
                                fontSize: 11,
                                letterSpacing: ".05em",
                                textTransform: "uppercase",
                                color: textColor,
                                opacity: 0.25,
                                whiteSpace: "nowrap",
                                flexShrink: 0,
                                userSelect: "none",
                            }}
                        >
                            {scrollHintText}
                        </div>
                    )}
                </div>

                <span
                    aria-live="polite"
                    aria-atomic="true"
                    style={{
                        position: "absolute",
                        width: 1,
                        height: 1,
                        overflow: "hidden",
                        clipPath: "inset(50%)",
                        whiteSpace: "nowrap",
                    }}
                >
                    {active + 1} of {count}: {items[active].title}
                </span>
            </div>
        </div>
    )
}


