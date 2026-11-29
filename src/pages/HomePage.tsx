import React from "react"
import ImageParticles from "../components/ImageParticles"
import AsciiText from "../components/AsciiText"
import AsciiScrollReveal from "../components/ScrollReveal"
import CinemaCarousel from "../components/Carousel"
import AsciiBentoGrid from "../components/BentoCards"
import DesignTaskForm from "../components/Form"
import DottedFollowChick from "../components/Chcken"
import {
  withNegativeGapStack,
  withScrollCollapse,
  withAboutMeGlue,
  withStickyScrollSection,
  withViewportSlide,
  withAsciiDecompile,
} from "../components/Override"
import { SELECTED_CASES_SLIDES, SERVICES_CARDS } from "../data/siteConfig"
import { COLORS } from "../styles/palette"
import { assetUrl } from "../data/assetManifest"
import { usePreloader } from "../context/PreloaderContext"

const ABOUT_TEXT =
  "I am a Multidisciplinary Designer specializing in transforming complex, data-heavy workflows into intuitive, scalable digital interfaces. My core expertise is rooted in HealthTech, SaaS, and assistive technologies, where I design end-to-end solutions—from electronic health records (EHR) and predictive diagnostic dashboards to WCAG-compliant applications tailored for users with motor, visual, and cognitive needs. I bridge deep user research with rigorous visual execution and rapid prototyping. By building scalable design systems with structured tokens and modular components, I consistently streamline frontend handoff and reduce cross-functional engineering friction."

const HEADING_FONT = '"JetBrains Mono", ui-monospace, monospace'
const BODY_FONT = '"Mluvka", system-ui, -apple-system, sans-serif'

const HomeStack = withNegativeGapStack(({ children, style }: any) => (
  <div className="home-stack" style={style}>
    {children}
  </div>
))

const HeroCollapsible = withScrollCollapse(({ style }: any) => {
  const { mediaReady, uiReady } = usePreloader()
  const [isMobile, setIsMobile] = React.useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false
  )

  React.useEffect(() => {
    if (typeof window === "undefined") return
    const mq = window.matchMedia("(max-width: 768px)")
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    setIsMobile(mq.matches)
    mq.addEventListener("change", onChange)
    return () => mq.removeEventListener("change", onChange)
  }, [])

  const heroNameProps: any = {
    text: "Artem Strelchenko",
    textTransform: "uppercase",
    fitText: true,
    wordsDesktop: 2,
    wordsMobile: 1,
    mobileBreakpoint: 768,
    trigger: "onMount",
    replay: false,
    useCustomFont: true,
    font: {
      fontFamily: HEADING_FONT,
      fontWeight: 700,
      lineHeight: 0.95,
      letterSpacing: "0em",
    },
    textColor: COLORS.inkPrimary,
  }

  const particlesProps: any = {
    image: assetUrl("assets/XqKMln7sDFTRR6qnGBFpZp8xT0.png"),
    fit: "cover",
    padding: 0,
    backgroundColor: COLORS.bgCanvas,
    particleColor: COLORS.inkPrimary,
    colorMode: "custom",
    filterMode: "auto",
    sizeByBrightness: true,
    introReady: mediaReady,
    introDuration: 1.05,
    introDelay: 0.04,
    style: { width: "100%", height: "100%" },
  }

  return (
    <section className="hero-section" aria-label="Introduction" style={style}>
      <div className="hero-particles-stage">
        <ImageParticles {...particlesProps} />
      </div>
      <div className="hero-scrim" aria-hidden="true" />
      <div className="hero-inner">
        <div
          className="hero-bottom-block"
          style={{
            opacity: uiReady ? 1 : 0,
            transition: "opacity 220ms ease",
          }}
        >
          <div className="hero-title-wrap">
            <AsciiText role="h1" {...heroNameProps} />
          </div>
          <div className="hero-meta-row">
            <AsciiText
              role="meta"
              className="hero-meta-item"
              delay={0.18}
              asciiMonospace={false}
              text={
                isMobile
                  ? "Available for\nfull-time/freelance"
                  : "Available for full-time/freelance"
              }
            />
            <AsciiText
              role="meta"
              className="hero-meta-item"
              delay={0.24}
              asciiMonospace={false}
              text={
                isMobile
                  ? "Multidisciplinary\nDesigner"
                  : "Multidisciplinary Designer"
              }
            />
          </div>
        </div>
      </div>
    </section>
  )
})

const AboutMeGlued = withAboutMeGlue(({ style }: any) => {
  const aboutRevealProps: any = {
    text: ABOUT_TEXT,
    color: COLORS.inkPrimary,
    scrambledColor: COLORS.borderStrong,
    customFontFamily: BODY_FONT,
    fontSize: 16,
    lineHeight: 1.55,
    letterSpacing: 0,
    fontWeight: "400",
    fontStyle: "normal",
    textTransform: "none",
    textAlign: "center",
    textAlignLast: "center",
    textWrap: "pretty",
    isMonospace: false,
    autoFitText: false,
  }

  return (
    <section className="about-section" aria-label="About Me" style={style}>
      <div className="about-content">
        <div style={{ maxWidth: "68ch", width: "100%", marginInline: "auto" }}>
          <AsciiScrollReveal {...aboutRevealProps} />
        </div>
      </div>
    </section>
  )
})

const CasesSticky = withStickyScrollSection(({ style }: any) => {
  const carouselProps: any = {
    slides: SELECTED_CASES_SLIDES,
    startSlide: 1,
    background: COLORS.bgCanvas,
    textColor: COLORS.inkPrimary,
    accent: COLORS.accent,
    radius: 0,
    gap: 16,
    padding: 64,
    paddingTop: 96,
    paddingBottom: 64,
    cardPadding: 32,
    stripWidth: 96,
    mobileStripHeight: 72,
    overlay: 0.92,
    duration: 0.55,
    showButton: true,
    viewportHeightPerSlide: 90,
    scrollHintText: "Scroll to explore",
    showSectionHeader: true,
    sectionBadge: "",
    sectionTitle: "SELECTED CASES",
    sectionSubtitle: "",
    sectionTitleFont: {
      fontFamily: HEADING_FONT,
      fontWeight: 700,
    },
    sectionTitleSize: 48,
    sectionTitleColor: COLORS.inkPrimary,
    cardTitleFont: {
      fontFamily: HEADING_FONT,
      fontWeight: 700,
    },
    cardTitleSize: 36,
    cardTitleColor: COLORS.inkPrimary,
    cardDescFont: {
      fontFamily: BODY_FONT,
      fontWeight: 400,
    },
    cardDescSize: 16,
    cardDescColor: COLORS.inkSecondary,
    style: { width: "100%" },
  }

  return (
    <section id="cases" className="section-dark" aria-label="Selected Cases" style={style}>
      <div id="case">
        <CinemaCarousel {...carouselProps} />
      </div>
    </section>
  )
})

const ServicesSlide = withViewportSlide(
  withAsciiDecompile(({ style }: any) => {
    const bentoProps: any = {
      images: SERVICES_CARDS,
      showSectionHeader: true,
      sectionBadge: "",
      sectionTitle: "I'M PROVIDING",
      sectionSubtitle: "",
      backgroundColor: COLORS.bgCanvas,
      customColor: COLORS.accent,
      sectionTitleFont: {
        fontFamily: HEADING_FONT,
        fontWeight: 700,
      },
      sectionTitleSize: 48,
      sectionTitleColor: COLORS.inkPrimary,
      cardTitleFont: {
        fontFamily: HEADING_FONT,
        fontWeight: 700,
      },
      cardTitleSize: 24,
      cardTitleColor: COLORS.inkPrimary,
      cardDescFont: {
        fontFamily: BODY_FONT,
        fontWeight: 400,
      },
      cardDescSize: 16,
      cardDescLineHeight: 1.55,
      cardDescColor: COLORS.inkSecondary,
      bulletColor: COLORS.inkSoft,
      cardBadgeFont: {
        fontFamily: HEADING_FONT,
        fontWeight: 400,
      },
      cardBadgeSize: 12,
      cardBadgeColor: COLORS.inkMuted,
      gap: 16,
      tileRadius: 0,
      paddingTop: 96,
      paddingBottom: 48,
      style: { width: "100%" },
    }

    return (
      <section id="services" className="section-dark" aria-label="Services" style={style}>
        <div className="section-wrap">
          <AsciiBentoGrid {...bentoProps} />
        </div>
      </section>
    )
  })
)

const ContactSlide = withViewportSlide(
  withAsciiDecompile(({ style }: any) => {
    const formProps: any = {
      titleLine1: "GOT A TASK?",
      titleLine2: "LET’S BREAK IT DOWN!",
      web3formsAccessKey: (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string) || "",
      hcaptchaSiteKey: (import.meta.env.VITE_HCAPTCHA_SITE_KEY as string) || "",
      enableHCaptcha: true,
      hcaptchaTheme: "dark",
      headingFont: {
        fontFamily: HEADING_FONT,
        fontWeight: 700,
        fontSize: "48px",
        lineHeight: "1.10em",
        letterSpacing: "-0.025em",
      },
      labelFont: {
        fontFamily: BODY_FONT,
        fontWeight: 400,
        fontSize: "14px",
        lineHeight: "1.40em",
      },
      inputFont: {
        fontFamily: BODY_FONT,
        fontWeight: 400,
        fontSize: "16px",
        lineHeight: "1.55em",
      },
      buttonFont: {
        fontFamily: BODY_FONT,
        fontWeight: 700,
        fontSize: "14px",
        lineHeight: "1.40em",
      },
      statusFont: {
        fontFamily: HEADING_FONT,
        fontWeight: 400,
        fontSize: "12px",
        lineHeight: "1.35em",
        letterSpacing: "0.04em",
      },
      headingColor: COLORS.inkPrimary,
      labelColor: COLORS.inkMuted,
      inputBg: COLORS.bgInput,
      inputBorder: COLORS.borderStrong,
      inputFocusBorder: COLORS.inkPrimary,
      inputErrorBorder: COLORS.inkSecondary,
      inputTextColor: COLORS.inkPrimary,
      placeholderColor: COLORS.inkSubtle,
      buttonBg: COLORS.inkPrimary,
      buttonTextColor: COLORS.bgCanvas,
      buttonRadius: 0,
      matchHeadingWidth: true,
      maxFormWidth: 0,
      mobileBreakpoint: 380,
      horizontalAlign: "left",
      verticalAlign: "bottom",
      style: { width: "100%" },
    }

    const chickProps = {
      chickSize: 260,
      verticalAlign: "bottom" as const,
      horizontalAlign: "center" as const,
      outlineColor: COLORS.inkPrimary,
      fillColor: COLORS.bgCanvas,
      beakColor: COLORS.inkPrimary,
      eyeColor: COLORS.inkPrimary,
      pupilColor: COLORS.bgDeep,
      backgroundColor: "transparent",
      trackMode: "window" as const,
      mobileBreakpoint: 768,
      style: { width: "100%", height: "100%" },
    }

    return (
      <section id="contact" className="contact-section" aria-label="Contact" style={style}>
        <div className="contact-inner">
          <div className="contact-form-col">
            <DesignTaskForm {...formProps} />
          </div>
          <div className="contact-chick-col">
            <DottedFollowChick {...chickProps} />
          </div>
        </div>
      </section>
    )
  })
)

export const HomePage: React.FC = () => {
  return (
    <HomeStack>
      <HeroCollapsible />
      <AboutMeGlued id="about" />
      <CasesSticky />
      <ServicesSlide />
      <ContactSlide style={{ backgroundColor: COLORS.bgCanvas }} />
    </HomeStack>
  )
}
