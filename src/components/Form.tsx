import * as React from "react"
import { motion } from "framer-motion"
import AsciiText from "./AsciiText"
import { COLORS } from "../styles/palette"

/**
- Unified Responsive Design Task Form for Framer
- Editable Typography (ControlType.Font) + Split 2-Heading Auto-Fit (48px base)
- + Web3Forms + Anti-Bot/Agent Protection (hCaptcha, Honeypot, Timing, isTrusted, Cooldown)
- + Ball Morph + Chick Delivery Event Bus
 *
- @framerSupportedLayoutWidth any
- @framerSupportedLayoutHeight any
- @framerIntrinsicWidth 640
- @framerIntrinsicHeight 660
 */

export interface ChickBallEventDetail {
    ballId: string
    getRect: () => DOMRect | null
    color: string
    size: number
    onAck: () => void
}

interface HCaptchaAPI {
    render: (
        container: HTMLElement,
        params: {
            sitekey: string
            theme?: "light" | "dark"
            size?: "normal" | "compact"
            callback?: (token: string) => void
            "expired-callback"?: () => void
            "error-callback"?: () => void
        }
    ) => string | number
    reset: (widgetId?: string | number) => void
    remove?: (widgetId?: string | number) => void
}

interface DesignTaskFormProps {
    // Контент
    titleLine1: string
    titleLine2: string
    nameLabel: string
    namePlaceholder: string
    emailLabel: string
    emailPlaceholder: string
    requestLabel: string
    requestPlaceholder: string
    submitText: string
    submittingText: string
    deliveredText: string
    resetText: string
    allowReset: boolean

    // Интеграция Web3Forms
    web3formsAccessKey: string
    emailSubject: string
    emailFromName: string

    // Антибот-защита
    enableHCaptcha: boolean
    hcaptchaSiteKey: string
    hcaptchaTheme: "dark" | "light"
    minFillTimeSec: number
    cooldownSec: number

    // Типографика (Framer Extended Font Controls)
    headingFont: React.CSSProperties
    headingUppercase: boolean
    labelFont: React.CSSProperties
    inputFont: React.CSSProperties
    buttonFont: React.CSSProperties
    statusFont: React.CSSProperties

    // Цвета
    headingColor: string
    labelColor: string
    inputBg: string
    inputBorder: string
    inputFocusBorder: string
    inputErrorBorder: string
    inputTextColor: string
    placeholderColor: string
    buttonBg: string
    buttonTextColor: string

    // Размеры, выравнивание и адаптивность
    maxFormWidth: number
    matchHeadingWidth: boolean
    horizontalAlign: "left" | "center" | "right"
    verticalAlign: "top" | "center" | "bottom"
    inputRadius: number
    buttonRadius: number
    ballSize: number
    gap: number
    titleLineGap: number
    titleMarginBottom: number
    mobileBreakpoint: number
    mobileHeadingScale: number
    mobileGap: number
    mobileTitleMarginBottom: number

    style?: React.CSSProperties
    className?: string
}

type FormPhase =
    | "idle"
    | "submitting"
    | "morphing"
    | "waiting_chick"
    | "picked"
    | "delivered"

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit"
const HCAPTCHA_ONLOAD_CALLBACK = "__dtfHCaptchaOnLoad"
const HCAPTCHA_SCRIPT_SRC = `https://js.hcaptcha.com/1/api.js?render=explicit&onload=${HCAPTCHA_ONLOAD_CALLBACK}`
const HCAPTCHA_BASE_WIDTH = 303
const HCAPTCHA_BASE_HEIGHT = 78
const COOLDOWN_STORAGE_KEY = "dtf_last_submit_ts"
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const VERTICAL_ALIGN_MAP: Record<"top" | "center" | "bottom", string> = {
    top: "flex-start",
    center: "center",
    bottom: "flex-end",
}

const HORIZONTAL_ALIGN_MAP: Record<"left" | "center" | "right", string> = {
    left: "flex-start",
    center: "center",
    right: "flex-end",
}

function getHCaptcha(): HCaptchaAPI | undefined {
    if (typeof window === "undefined") return undefined
    return (window as unknown as { hcaptcha?: HCaptchaAPI }).hcaptcha
}

let hcaptchaReady = false
let hcaptchaLoadPromise: Promise<HCaptchaAPI> | null = null

function loadHCaptchaScript(): Promise<HCaptchaAPI> {
    if (hcaptchaReady) {
        const existing = getHCaptcha()
        if (existing && typeof existing.render === "function") {
            return Promise.resolve(existing)
        }
    }

    if (hcaptchaLoadPromise) return hcaptchaLoadPromise

    hcaptchaLoadPromise = new Promise<HCaptchaAPI>((resolve, reject) => {
        if (typeof document === "undefined" || typeof window === "undefined") {
            hcaptchaLoadPromise = null
            reject(new Error("Document is not available"))
            return
        }

        const win = window as unknown as Record<string, unknown>

        const cleanupCallback = () => {
            try {
                delete win[HCAPTCHA_ONLOAD_CALLBACK]
            } catch {
                win[HCAPTCHA_ONLOAD_CALLBACK] = undefined
            }
        }

        const timeoutId = window.setTimeout(() => {
            cleanupCallback()
            hcaptchaLoadPromise = null
            reject(new Error("hCaptcha initialization timeout"))
        }, 10000)

        win[HCAPTCHA_ONLOAD_CALLBACK] = () => {
            window.clearTimeout(timeoutId)
            cleanupCallback()
            const api = getHCaptcha()
            if (api && typeof api.render === "function") {
                hcaptchaReady = true
                resolve(api)
                return
            }
            hcaptchaLoadPromise = null
            reject(new Error("hCaptcha API unavailable after onload"))
        }

        const existingScript = document.querySelector<HTMLScriptElement>(
            `script[src="${HCAPTCHA_SCRIPT_SRC}"]`
        )

        if (existingScript) {
            return
        }

        const script = document.createElement("script")
        script.src = HCAPTCHA_SCRIPT_SRC
        script.async = true
        script.defer = true
        script.onerror = () => {
            window.clearTimeout(timeoutId)
            cleanupCallback()
            script.remove()
            hcaptchaLoadPromise = null
            reject(new Error("Failed to load hCaptcha script"))
        }
        document.head.appendChild(script)
    })

    return hcaptchaLoadPromise
}

function normalizeCssSize(
    val: string | number | undefined,
    fallback: string
): string {
    if (val === undefined || val === null || val === "") return fallback
    return typeof val === "number" ? `${val}px` : String(val)
}

function readCooldownTimestamp(): number {
    try {
        const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY)
        return raw ? Number(raw) || 0 : 0
    } catch {
        return 0
    }
}

function writeCooldownTimestamp(ts: number): void {
    try {
        window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(ts))
    } catch {
        // Игнорируем ограничения sandbox/private mode
    }
}

export default function DesignTaskForm(props: DesignTaskFormProps) {
    const {
        titleLine1 = "Get a task",
        titleLine2 = "Let's break it down",
        nameLabel = "Your name",
        namePlaceholder = "John Doe",
        emailLabel = "Email",
        emailPlaceholder = "johnd@yourmailbox.com",
        requestLabel = "Request",
        requestPlaceholder = "I wanna design....",
        submitText = "Submit",
        submittingText = "Sending...",
        deliveredText = "TASK DELIVERED",
        resetText = "Send another",
        allowReset = true,

        web3formsAccessKey = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string) || "",
        emailSubject = "New Design Task Request",
        emailFromName = "Portfolio Contact Form",

        enableHCaptcha = true,
        hcaptchaSiteKey = (import.meta.env.VITE_HCAPTCHA_SITE_KEY as string) || "",
        hcaptchaTheme = "dark",
        minFillTimeSec = 3,
        cooldownSec = 60,

        headingFont = {
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontWeight: 700,
            fontSize: "48px",
            lineHeight: "1.10em",
            letterSpacing: "-0.025em",
        },
        headingUppercase = true,
        labelFont = {
            fontFamily: '"Mluvka", system-ui, -apple-system, sans-serif',
            fontWeight: 400,
            fontSize: "14px",
            lineHeight: "1.40em",
        },
        inputFont = {
            fontFamily: '"Mluvka", system-ui, -apple-system, sans-serif',
            fontWeight: 400,
            fontSize: "16px",
            lineHeight: "1.55em",
        },
        buttonFont = {
            fontFamily: '"Mluvka", system-ui, -apple-system, sans-serif',
            fontWeight: 700,
            fontSize: "14px",
            lineHeight: "1.40em",
        },
        statusFont = {
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            fontWeight: 400,
            fontSize: "12px",
            lineHeight: "1.35em",
            letterSpacing: "0.04em",
        },

        headingColor = COLORS.inkPrimary,
        labelColor = COLORS.inkMuted,
        inputBg = COLORS.bgInput,
        inputBorder = COLORS.borderStrong,
        inputFocusBorder = COLORS.inkPrimary,
        inputErrorBorder = COLORS.inkSecondary,
        inputTextColor = COLORS.inkPrimary,
        placeholderColor = COLORS.inkSubtle,
        buttonBg = COLORS.inkPrimary,
        buttonTextColor = COLORS.bgCanvas,

        maxFormWidth = 640,
        matchHeadingWidth = true,
        horizontalAlign = "left",
        verticalAlign = "bottom",
        inputRadius = 2,
        buttonRadius = 4,
        ballSize = 18,
        gap = 18,
        titleLineGap = 4,
        titleMarginBottom = 28,
        mobileBreakpoint = 480,
        mobileHeadingScale = 0.72,
        mobileGap = 14,
        mobileTitleMarginBottom = 20,

        style,
        className,
    } = props

    const [name, setName] = React.useState("")
    const [email, setEmail] = React.useState("")
    const [request, setRequest] = React.useState("")
    const [botcheck, setBotcheck] = React.useState(false)
    const [honeypotWebsite, setHoneypotWebsite] = React.useState("")
    const [captchaToken, setCaptchaToken] = React.useState("")
    const [submitError, setSubmitError] = React.useState("")
    const [errors, setErrors] = React.useState<{
        name?: boolean
        email?: boolean
        request?: boolean
    }>({})
    const [phase, setPhase] = React.useState<FormPhase>("idle")
    const [isCompact, setIsCompact] = React.useState(false)
    const [layoutMetrics, setLayoutMetrics] = React.useState<{
        headingScale: number
        headingWidth: number
        wrapperWidth: number
    }>({
        headingScale: 1,
        headingWidth: 0,
        wrapperWidth: 0,
    })
    const [captchaLayout, setCaptchaLayout] = React.useState<{
        scale: number
        width: number
        height: number
    }>({
        scale: 1,
        width: HCAPTCHA_BASE_WIDTH,
        height: HCAPTCHA_BASE_HEIGHT,
    })

    const rootRef = React.useRef<HTMLDivElement>(null)
    const measureLine1Ref = React.useRef<HTMLSpanElement>(null)
    const measureLine2Ref = React.useRef<HTMLSpanElement>(null)
    const ballRef = React.useRef<HTMLButtonElement>(null)
    const hcaptchaWrapRef = React.useRef<HTMLDivElement>(null)
    const hcaptchaContainerRef = React.useRef<HTMLDivElement>(null)
    const hcaptchaWidgetIdRef = React.useRef<string | number | null>(null)
    const activeBallIdRef = React.useRef<string>("")
    const ackedRef = React.useRef<boolean>(false)
    const timersRef = React.useRef<number[]>([])
    const isMountedRef = React.useRef<boolean>(true)
    const mountedAtRef = React.useRef<number>(Date.now())
    const hasTrustedInteractionRef = React.useRef<boolean>(false)

    const clearTimers = React.useCallback(() => {
        timersRef.current.forEach((id) => window.clearTimeout(id))
        timersRef.current = []
    }, [])

    React.useEffect(() => {
        isMountedRef.current = true
        mountedAtRef.current = Date.now()
        return () => {
            isMountedRef.current = false
        }
    }, [])

    const measureCaptcha = React.useCallback(() => {
        const wrap = hcaptchaWrapRef.current
        if (!wrap) return

        const wrapW = wrap.clientWidth
        if (wrapW <= 0) return

        const iframe = hcaptchaContainerRef.current?.querySelector("iframe")
        const baseW =
            iframe && iframe.offsetWidth > 0
                ? iframe.offsetWidth
                : HCAPTCHA_BASE_WIDTH
        const baseH =
            iframe && iframe.offsetHeight > 0
                ? iframe.offsetHeight
                : HCAPTCHA_BASE_HEIGHT

        const nextScale = wrapW / baseW

        setCaptchaLayout((prev) => {
            if (
                Math.abs(prev.scale - nextScale) < 0.002 &&
                prev.width === baseW &&
                prev.height === baseH
            ) {
                return prev
            }
            return {
                scale: nextScale,
                width: baseW,
                height: baseH,
            }
        })
    }, [])

    const resetHCaptcha = React.useCallback(() => {
        setCaptchaToken("")
        const api = getHCaptcha()
        if (api && hcaptchaWidgetIdRef.current !== null) {
            try {
                api.reset(hcaptchaWidgetIdRef.current)
            } catch {
                // Виджет мог быть уже размонтирован
            }
        }
    }, [])

    const [captchaNearView, setCaptchaNearView] = React.useState(false)
    const hasCaptchaKey = Boolean(hcaptchaSiteKey.trim())
    const showCaptcha = enableHCaptcha && hasCaptchaKey && phase !== "delivered"

    // Ленивая загрузка hCaptcha только при приближении формы к viewport
    React.useEffect(() => {
        if (!showCaptcha || captchaNearView) return
        const root = rootRef.current
        if (!root || typeof IntersectionObserver === "undefined") {
            setCaptchaNearView(true)
            return
        }
        const io = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setCaptchaNearView(true)
                    io.disconnect()
                }
            },
            { rootMargin: "400px 0px" }
        )
        io.observe(root)
        return () => io.disconnect()
    }, [showCaptcha, captchaNearView])

    // Масштабирование hCaptcha 1:1 к ширине полей формы только в мобильной версии
    React.useEffect(() => {
        if (!showCaptcha || !isCompact) return
        const wrap = hcaptchaWrapRef.current
        if (!wrap) return

        measureCaptcha()
        const ro = new ResizeObserver(measureCaptcha)
        ro.observe(wrap)

        return () => {
            ro.disconnect()
        }
    }, [showCaptcha, isCompact, measureCaptcha])

    // Инициализация виджета hCaptcha (Web3Forms)
    React.useEffect(() => {
        if (!showCaptcha) {
            if (!enableHCaptcha) setCaptchaToken("")
            hcaptchaWidgetIdRef.current = null
            return
        }
        if (!captchaNearView) return

        const container = hcaptchaContainerRef.current
        const resolvedSiteKey = hcaptchaSiteKey.trim()
        if (!container || !resolvedSiteKey) return

        let cancelled = false

        loadHCaptchaScript()
            .then((api) => {
                if (cancelled || !hcaptchaContainerRef.current) return

                hcaptchaContainerRef.current.innerHTML = ""
                const widgetId = api.render(hcaptchaContainerRef.current, {
                    sitekey: resolvedSiteKey,
                    theme: hcaptchaTheme,
                    size: "normal",
                    callback: (token: string) => {
                        if (!cancelled) {
                            setCaptchaToken(token)
                            setSubmitError("")
                        }
                    },
                    "expired-callback": () => {
                        if (!cancelled) setCaptchaToken("")
                    },
                    "error-callback": () => {
                        if (!cancelled) {
                            setCaptchaToken("")
                            setSubmitError(
                                "Captcha verification failed. Please retry."
                            )
                        }
                    },
                })
                hcaptchaWidgetIdRef.current = widgetId
                measureCaptcha()
            })
            .catch((err) => {
                console.warn("[DesignTaskForm] hCaptcha load error:", err)
            })

        return () => {
            cancelled = true
            const api = getHCaptcha()
            if (api && hcaptchaWidgetIdRef.current !== null) {
                try {
                    api.remove?.(hcaptchaWidgetIdRef.current)
                } catch {
                    // Игнорируем ошибку при размонтировании
                }
            }
            hcaptchaWidgetIdRef.current = null
        }
    }, [
        showCaptcha,
        captchaNearView,
        enableHCaptcha,
        hcaptchaSiteKey,
        hcaptchaTheme,
        measureCaptcha,
    ])

    const baseHeadingSize = normalizeCssSize(headingFont?.fontSize, "48px")
    const headingFontSignature = JSON.stringify(headingFont)

    // Измерение натуральной ширины заголовков (48px base) и привязка ширины формы к titleLine2
    React.useEffect(() => {
        const el = rootRef.current
        if (!el) return

        const measure = () => {
            const containerW = el.clientWidth
            if (containerW <= 0) return

            const compact = containerW <= mobileBreakpoint
            setIsCompact((prev) => (prev === compact ? prev : compact))

            const w1 =
                measureLine1Ref.current?.getBoundingClientRect().width ?? 0
            const w2 =
                measureLine2Ref.current?.getBoundingClientRect().width ?? 0

            const naturalMaxHeadingW = Math.ceil(Math.max(w1, w2))
            const anchorHeadingW = Math.ceil(w2 > 0 ? w2 : w1)

            const allowedW = matchHeadingWidth
                ? containerW
                : maxFormWidth > 0
                    ? Math.min(containerW, maxFormWidth)
                    : containerW

            const capScale = compact ? mobileHeadingScale : 1
            const fitScale =
                naturalMaxHeadingW > 0 && naturalMaxHeadingW > allowedW
                    ? (allowedW - 2) / naturalMaxHeadingW
                    : 1
            const nextScale = Math.max(0.35, Math.min(capScale, fitScale))

            const nextHeadingWidth =
                anchorHeadingW > 0
                    ? Math.min(allowedW, Math.ceil(anchorHeadingW * nextScale))
                    : 0
            const nextWrapperWidth =
                naturalMaxHeadingW > 0
                    ? Math.min(
                        allowedW,
                        Math.ceil(naturalMaxHeadingW * nextScale)
                    )
                    : 0

            setLayoutMetrics((prev) => {
                if (
                    Math.abs(prev.headingScale - nextScale) < 0.004 &&
                    Math.abs(prev.headingWidth - nextHeadingWidth) <= 1 &&
                    Math.abs(prev.wrapperWidth - nextWrapperWidth) <= 1
                ) {
                    return prev
                }
                return {
                    headingScale: nextScale,
                    headingWidth: nextHeadingWidth,
                    wrapperWidth: nextWrapperWidth,
                }
            })
        }

        measure()

        const ro = new ResizeObserver(measure)
        ro.observe(el)

        let cancelled = false
        if (typeof document !== "undefined" && document.fonts?.ready) {
            document.fonts.ready.then(() => {
                if (!cancelled) measure()
            })
        }

        return () => {
            cancelled = true
            ro.disconnect()
        }
    }, [
        titleLine1,
        titleLine2,
        headingFontSignature,
        headingUppercase,
        matchHeadingWidth,
        maxFormWidth,
        mobileBreakpoint,
        mobileHeadingScale,
    ])

    React.useEffect(() => {
        const handlePicked = (e: Event) => {
            const detail = (e as CustomEvent<{ ballId: string }>).detail
            if (!detail || detail.ballId !== activeBallIdRef.current) return
            setPhase("picked")
        }

        const handleDelivered = (e: Event) => {
            const detail = (e as CustomEvent<{ ballId: string }>).detail
            if (!detail || detail.ballId !== activeBallIdRef.current) return
            setPhase("delivered")
        }

        window.addEventListener("chick-form:ball-picked", handlePicked)
        window.addEventListener("chick-form:delivered", handleDelivered)

        return () => {
            clearTimers()
            window.removeEventListener("chick-form:ball-picked", handlePicked)
            window.removeEventListener("chick-form:delivered", handleDelivered)
        }
    }, [clearTimers])

    const markTrustedInteraction = React.useCallback(
        (e: React.SyntheticEvent) => {
            if (e.nativeEvent?.isTrusted) {
                hasTrustedInteractionRef.current = true
            }
        },
        []
    )

    const startDeliverySequence = React.useCallback(() => {
        setPhase("morphing")
        ackedRef.current = false

        const ballId = `ball_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        activeBallIdRef.current = ballId

        const t1 = window.setTimeout(() => {
            if (!isMountedRef.current) return
            setPhase("waiting_chick")

            const detail: ChickBallEventDetail = {
                ballId,
                getRect: () => ballRef.current?.getBoundingClientRect() ?? null,
                color: buttonBg,
                size: ballSize,
                onAck: () => {
                    ackedRef.current = true
                },
            }

            window.dispatchEvent(
                new CustomEvent<ChickBallEventDetail>("chick-form:ball-ready", {
                    detail,
                })
            )

            const t2 = window.setTimeout(() => {
                if (!isMountedRef.current) return
                if (!ackedRef.current) {
                    setPhase("delivered")
                }
            }, 650)
            timersRef.current.push(t2)
        }, 420)

        timersRef.current.push(t1)
    }, [ballSize, buttonBg])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (phase !== "idle") return

        // 1. Honeypot: тихий сброс без расхода квоты Web3Forms
        if (botcheck || honeypotWebsite.trim().length > 0) {
            console.warn("[DesignTaskForm] Blocked by honeypot.")
            startDeliverySequence()
            return
        }

        // 2. Валидация полей
        const trimmedName = name.trim()
        const trimmedEmail = email.trim()
        const trimmedRequest = request.trim()

        const nextErrors = {
            name: trimmedName.length < 2 || trimmedName.length > 120,
            email: !EMAIL_RE.test(trimmedEmail),
            request: trimmedRequest.length < 3 || trimmedRequest.length > 3000,
        }

        if (nextErrors.name || nextErrors.email || nextErrors.request) {
            setErrors(nextErrors)
            const missing: string[] = []
            if (nextErrors.name) missing.push("name (min 2 chars)")
            if (nextErrors.email) missing.push("valid email")
            if (nextErrors.request) missing.push("request (min 3 chars)")
            setSubmitError(`Please enter: ${missing.join(", ")}.`)
            return
        }

        setErrors({})
        setSubmitError("")

        // 3. Проверка скорости заполнения и нативного взаимодействия
        const elapsedMs = Date.now() - mountedAtRef.current
        if (
            (minFillTimeSec > 0 && elapsedMs < minFillTimeSec * 1000) ||
            (!hasTrustedInteractionRef.current && !e.nativeEvent?.isTrusted)
        ) {
            setSubmitError(
                "Automated submission detected. Please wait a moment and try again."
            )
            return
        }

        // 4. Клиентский Cooldown (Rate Limit)
        if (cooldownSec > 0) {
            const lastSubmit = readCooldownTimestamp()
            const diffSec = Math.floor((Date.now() - lastSubmit) / 1000)
            if (lastSubmit > 0 && diffSec < cooldownSec) {
                const waitLeft = cooldownSec - diffSec
                setSubmitError(
                    `Please wait ${waitLeft}s before sending another request.`
                )
                return
            }
        }

        // 5. Проверка hCaptcha токена
        if (enableHCaptcha && hasCaptchaKey && !captchaToken) {
            setSubmitError("Please complete the human verification check.")
            return
        }

        const trimmedKey = web3formsAccessKey.trim()
        if (!trimmedKey) {
            console.warn(
                "[DesignTaskForm] Web3Forms Access Key is not set. Running animation in preview mode."
            )
            writeCooldownTimestamp(Date.now())
            startDeliverySequence()
            return
        }

        setPhase("submitting")

        try {
            const payload: Record<string, unknown> = {
                access_key: trimmedKey,
                subject: emailSubject.trim() || "New Design Task Request",
                from_name: emailFromName.trim() || "Design Task Form",
                name: trimmedName,
                email: trimmedEmail,
                message: trimmedRequest,
                botcheck: false,
            }

            if (enableHCaptcha && hasCaptchaKey && captchaToken) {
                payload["h-captcha-response"] = captchaToken
            }

            const response = await fetch(WEB3FORMS_ENDPOINT, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(payload),
            })

            const data = await response.json().catch(() => null)

            if (!isMountedRef.current) return

            if (!response.ok || !data?.success) {
                throw new Error(
                    data?.message || `Web3Forms error (${response.status})`
                )
            }

            writeCooldownTimestamp(Date.now())
            startDeliverySequence()
        } catch (err) {
            if (!isMountedRef.current) return
            const message =
                err instanceof Error
                    ? err.message
                    : "Failed to send request. Try again."
            console.error("[DesignTaskForm] Web3Forms submission failed:", err)
            setSubmitError(message)
            if (enableHCaptcha && hasCaptchaKey) resetHCaptcha()
            setPhase("idle")
        }
    }

    const handleReset = () => {
        clearTimers()
        activeBallIdRef.current = ""
        mountedAtRef.current = Date.now()
        setName("")
        setEmail("")
        setRequest("")
        setHoneypotWebsite("")
        setBotcheck(false)
        setSubmitError("")
        setErrors({})
        if (enableHCaptcha) resetHCaptcha()
        setPhase("idle")
    }

    const isLocked = phase !== "idle"
    const isBall =
        phase === "morphing" || phase === "waiting_chick" || phase === "picked"
    const scopeId = React.useId().replace(/:/g, "")

    const activeGap = isCompact ? mobileGap : gap
    const activeTitleMargin = isCompact
        ? mobileTitleMarginBottom
        : titleMarginBottom
    const activeInputHeight = isCompact ? 48 : 46
    const activeTextareaMinHeight = isCompact ? 116 : 132
    const activeButtonHeight = isCompact ? 48 : 46

    const resolvedHeadingSize =
        layoutMetrics.headingScale < 0.999
            ? `calc(${baseHeadingSize} * ${layoutMetrics.headingScale.toFixed(4)})`
            : baseHeadingSize

    const baseInputSize = normalizeCssSize(inputFont?.fontSize, "15px")
    const resolvedInputSize = isCompact
        ? `max(16px, ${baseInputSize})`
        : baseInputSize

    const resolvedFormMaxWidth =
        matchHeadingWidth && layoutMetrics.headingWidth > 0
            ? Math.max(260, layoutMetrics.headingWidth)
            : maxFormWidth > 0
                ? maxFormWidth
                : "100%"

    const resolvedWrapperMaxWidth =
        matchHeadingWidth && layoutMetrics.wrapperWidth > 0
            ? Math.max(260, layoutMetrics.wrapperWidth)
            : maxFormWidth > 0
                ? maxFormWidth
                : "100%"

    const headingBaseStyle: React.CSSProperties = {
        ...headingFont,
        fontSize: resolvedHeadingSize,
        margin: 0,
        color: headingColor,
        textTransform: headingUppercase ? "uppercase" : "none",
        whiteSpace: "nowrap",
    }

    const inputBaseStyle: React.CSSProperties = {
        ...inputFont,
        fontSize: resolvedInputSize,
        width: "100%",
        maxWidth: "100%",
        boxSizing: "border-box",
        backgroundColor: inputBg,
        color: inputTextColor,
        border: `1px solid ${inputBorder}`,
        borderRadius: inputRadius,
        padding: isCompact ? "12px 12px" : "12px 14px",
        outline: "none",
        WebkitAppearance: "none",
        appearance: "none",
        transition: "border-color 0.2s ease, opacity 0.25s ease",
        opacity: isLocked ? 0.55 : 1,
    }

    const labelStyle: React.CSSProperties = {
        ...labelFont,
        display: "block",
        color: labelColor,
        marginBottom: isCompact ? 6 : 8,
        userSelect: "none",
    }

    const measureSpanStyle: React.CSSProperties = {
        ...headingFont,
        fontSize: baseHeadingSize,
        textTransform: headingUppercase ? "uppercase" : "none",
        whiteSpace: "nowrap",
        position: "absolute",
        visibility: "hidden",
        pointerEvents: "none",
        top: 0,
        left: 0,
        zIndex: -1,
    }

    return (
        <div
            ref={rootRef}
            className={`dtf-root-${scopeId} ${className || ""}`}
            style={{
                width: "100%",
                height: "100%",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                justifyContent: VERTICAL_ALIGN_MAP[verticalAlign],
                alignItems: HORIZONTAL_ALIGN_MAP[horizontalAlign],
                boxSizing: "border-box",
                ...style,
                minWidth: 0,
                minHeight: "fit-content",
                flexShrink: 0,
            }}
        >
            <style>{`
                .dtf-root-${scopeId} .dtf-input::placeholder {
                    color: ${placeholderColor};
                    opacity: 1;
                }
                .dtf-root-${scopeId} .dtf-input:focus {
                    border-color: ${inputFocusBorder} !important;
                }
            `}</style>

            {/* Скрытые измерители натуральной ширины заголовков */}
            <div
                aria-hidden="true"
                style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: 0,
                    height: 0,
                    overflow: "hidden",
                    visibility: "hidden",
                    pointerEvents: "none",
                    zIndex: -1,
                }}
            >
                <span ref={measureLine1Ref} style={measureSpanStyle}>
                    {titleLine1}
                </span>
                <span ref={measureLine2Ref} style={measureSpanStyle}>
                    {titleLine2}
                </span>
            </div>

            <div
                style={{
                    width: "100%",
                    maxWidth: resolvedWrapperMaxWidth,
                    minWidth: 0,
                    flexShrink: 0,
                    display: "flex",
                    flexDirection: "column",
                    boxSizing: "border-box",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: titleLineGap,
                        marginBottom: activeTitleMargin,
                    }}
                >
                    {titleLine1 ? (
                        <AsciiText
                            role="h2"
                            delay={0}
                            text={titleLine1}
                            style={headingBaseStyle}
                        />
                    ) : null}
                    {titleLine2 ? (
                        <AsciiText
                            role="h2"
                            delay={0.1}
                            text={titleLine2}
                            style={headingBaseStyle}
                        />
                    ) : null}
                </div>

                <form
                    onSubmit={handleSubmit}
                    onPointerDown={markTrustedInteraction}
                    onKeyDown={markTrustedInteraction}
                    onTouchStart={markTrustedInteraction}
                    noValidate
                    style={{
                        width: "100%",
                        maxWidth: resolvedFormMaxWidth,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        gap: activeGap,
                    }}
                >
                    {/* Web3Forms checkbox honeypot */}
                    <input
                        type="checkbox"
                        name="botcheck"
                        checked={botcheck}
                        onChange={(e) => setBotcheck(e.target.checked)}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                        style={{ display: "none" }}
                    />

                    {/* Дополнительный текстовый honeypot против DOM-агентов */}
                    <div
                        aria-hidden="true"
                        style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: 1,
                            height: 1,
                            overflow: "hidden",
                            clipPath: "inset(50%)",
                            opacity: 0,
                            pointerEvents: "none",
                        }}
                    >
                        <label htmlFor={`dtf-website-${scopeId}`}>
                            Company Website
                        </label>
                        <input
                            id={`dtf-website-${scopeId}`}
                            type="text"
                            name="website"
                            value={honeypotWebsite}
                            onChange={(e) => setHoneypotWebsite(e.target.value)}
                            tabIndex={-1}
                            autoComplete="off"
                        />
                    </div>

                    <div style={{ minWidth: 0 }}>
                        <label style={labelStyle}>{nameLabel}</label>
                        <input
                            className="dtf-input"
                            type="text"
                            autoComplete="name"
                            value={name}
                            disabled={isLocked}
                            onChange={(e) => {
                                setName(e.target.value)
                                if (errors.name)
                                    setErrors((prev) => ({
                                        ...prev,
                                        name: false,
                                    }))
                            }}
                            placeholder={namePlaceholder}
                            style={{
                                ...inputBaseStyle,
                                height: activeInputHeight,
                                borderColor: errors.name
                                    ? inputErrorBorder
                                    : inputBorder,
                            }}
                        />
                    </div>

                    <div style={{ minWidth: 0 }}>
                        <label style={labelStyle}>{emailLabel}</label>
                        <input
                            className="dtf-input"
                            type="email"
                            autoComplete="email"
                            inputMode="email"
                            value={email}
                            disabled={isLocked}
                            onChange={(e) => {
                                setEmail(e.target.value)
                                if (errors.email)
                                    setErrors((prev) => ({
                                        ...prev,
                                        email: false,
                                    }))
                            }}
                            placeholder={emailPlaceholder}
                            style={{
                                ...inputBaseStyle,
                                height: activeInputHeight,
                                borderColor: errors.email
                                    ? inputErrorBorder
                                    : inputBorder,
                            }}
                        />
                    </div>

                    <div style={{ minWidth: 0 }}>
                        <label style={labelStyle}>{requestLabel}</label>
                        <textarea
                            className="dtf-input"
                            value={request}
                            disabled={isLocked}
                            onChange={(e) => {
                                setRequest(e.target.value)
                                if (errors.request)
                                    setErrors((prev) => ({
                                        ...prev,
                                        request: false,
                                    }))
                            }}
                            placeholder={requestPlaceholder}
                            style={{
                                ...inputBaseStyle,
                                minHeight: activeTextareaMinHeight,
                                resize: "vertical",
                                borderColor: errors.request
                                    ? inputErrorBorder
                                    : inputBorder,
                            }}
                        />
                    </div>

                    {showCaptcha ? (
                        <div
                            ref={hcaptchaWrapRef}
                            style={{
                                width: "100%",
                                height: isCompact
                                    ? Math.ceil(
                                        captchaLayout.height *
                                        captchaLayout.scale
                                    )
                                    : "auto",
                                minWidth: 0,
                                position: "relative",
                                overflow: isCompact ? "hidden" : "visible",
                                opacity: isLocked ? 0.55 : 1,
                                pointerEvents: isLocked ? "none" : "auto",
                                transition: "opacity 0.25s ease",
                            }}
                        >
                            <div
                                ref={hcaptchaContainerRef}
                                style={
                                    isCompact
                                        ? {
                                            width: captchaLayout.width,
                                            height: captchaLayout.height,
                                            transform: `scale(${captchaLayout.scale})`,
                                            transformOrigin: "top left",
                                        }
                                        : undefined
                                }
                            />
                        </div>
                    ) : null}

                    <div
                        style={{
                            marginTop: 6,
                            minHeight: activeButtonHeight,
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            position: "relative",
                        }}
                    >
                        {phase !== "delivered" ? (
                            <motion.button
                                ref={ballRef}
                                type="submit"
                                disabled={isLocked}
                                initial={false}
                                animate={{
                                    width: isBall ? ballSize : "100%",
                                    height: isBall
                                        ? ballSize
                                        : activeButtonHeight,
                                    borderRadius: isBall
                                        ? ballSize / 2
                                        : buttonRadius,
                                    opacity: phase === "picked" ? 0 : 1,
                                }}
                                transition={{
                                    width: {
                                        duration: 0.36,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                    height: {
                                        duration: 0.36,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                    borderRadius: {
                                        duration: 0.32,
                                        ease: [0.22, 1, 0.36, 1],
                                    },
                                    opacity: { duration: 0.08 },
                                }}
                                style={{
                                    ...buttonFont,
                                    backgroundColor: buttonBg,
                                    color: buttonTextColor,
                                    border: "none",
                                    padding: 0,
                                    cursor: isLocked ? "default" : "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    overflow: "hidden",
                                    touchAction: "manipulation",
                                    WebkitTapHighlightColor: "transparent",
                                    willChange: "width, height, border-radius",
                                }}
                            >
                                <motion.span
                                    animate={{
                                        opacity: isBall ? 0 : 1,
                                        scale: isBall ? 0.6 : 1,
                                    }}
                                    transition={{ duration: 0.16 }}
                                    style={{ whiteSpace: "nowrap" }}
                                >
                                    {phase === "submitting"
                                        ? submittingText
                                        : submitText}
                                </motion.span>
                            </motion.button>
                        ) : (
                            <motion.div
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.3 }}
                                style={{
                                    ...statusFont,
                                    width: "100%",
                                    minHeight: activeButtonHeight,
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 8,
                                    padding: isCompact ? "10px 12px" : "0 14px",
                                    border: `1px solid ${inputBorder}`,
                                    borderRadius: buttonRadius,
                                    boxSizing: "border-box",
                                    color: headingColor,
                                }}
                            >
                                <span>{deliveredText}</span>
                                {allowReset && (
                                    <button
                                        type="button"
                                        onClick={handleReset}
                                        style={{
                                            ...statusFont,
                                            background: "transparent",
                                            border: "none",
                                            color: labelColor,
                                            cursor: "pointer",
                                            textDecoration: "underline",
                                            padding: 0,
                                            touchAction: "manipulation",
                                        }}
                                    >
                                        {resetText}
                                    </button>
                                )}
                            </motion.div>
                        )}
                    </div>

                    {submitError ? (
                        <div
                            role="alert"
                            style={{
                                ...statusFont,
                                color: inputErrorBorder,
                                marginTop: -6,
                            }}
                        >
                            {submitError}
                        </div>
                    ) : null}
                </form>
            </div>
        </div>
    )
}


