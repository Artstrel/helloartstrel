import React from "react"
import NRLinkSwitcher from "../components/TabsNB"
import AsciiText from "../components/AsciiText"
import DivergingBarChart from "../components/StatisticSenior"
import PlanCompare from "../components/Table"
import ParallaxImage from "../components/ParallaxImage"
import { withAsciiDecompile } from "../components/Override"
import { CASE_TABS } from "../data/siteConfig"
import { assetUrl } from "../data/assetManifest"
import { COLORS } from "../styles/palette"

const HEADING_FONT = '"JetBrains Mono", ui-monospace, monospace'
const BODY_FONT = '"Mluvka", system-ui, -apple-system, sans-serif'

const CaseSectionDecompile = withAsciiDecompile(({ children, className, style }: any) => (
  <section className={className} style={style}>
    {children}
  </section>
))

const CASE2_TABLE_PROPS: any = {
  plans: [
    { id: "big", name: "BIG Launcher", isPopular: false },
    { id: "grandpad", name: "GrandPad", isPopular: false },
    { id: "uncomplicated", name: "Uncomplicated", isPopular: false },
    { id: "baldphone", name: "BaldPhone", isPopular: false },
    { id: "samsung", name: "Samsung Easy Mode", isPopular: false },
    { id: "happysenior", name: "Happy Senior", isPopular: true },
  ],
  features: [
    {
      id: "entry",
      name: "Time to Entry & Onboarding",
      cells: [
        { id: "e1", type: "text", text: "Medium" },
        { id: "e2", type: "text", text: "Instant" },
        { id: "e3", type: "text", text: "Fast" },
        { id: "e4", type: "text", text: "Fast" },
        { id: "e5", type: "text", text: "Fast" },
        { id: "e6", type: "text", text: "Instant" },
      ],
    },
    {
      id: "touches",
      name: "Accidental Touches",
      cells: [
        { id: "t1", type: "text", text: "Low" },
        { id: "t2", type: "text", text: "Low" },
        { id: "t3", type: "text", text: "Low" },
        { id: "t4", type: "text", text: "Very Low" },
        { id: "t5", type: "text", text: "Medium" },
        { id: "t6", type: "text", text: "Very Low" },
      ],
    },
    {
      id: "freedom",
      name: "Preservation of user freedom",
      cells: [
        { id: "f1", type: "text", text: "Medium" },
        { id: "f2", type: "text", text: "Very low" },
        { id: "f3", type: "text", text: "Low" },
        { id: "f4", type: "text", text: "Low" },
        { id: "f5", type: "text", text: "Full" },
        { id: "f6", type: "text", text: "Full" },
      ],
    },
  ],
  backgroundColor: "transparent",
  cardBackgroundColor: "transparent",
  textColor: COLORS.inkPrimary,
  mutedTextColor: COLORS.inkSecondary,
  borderColor: COLORS.borderSubtle,
  highlightBackgroundColor: COLORS.bgCard,
  highlightTextColor: COLORS.inkPrimary,
  highlightMutedColor: COLORS.inkSecondary,
  font: {
    fontFamily: BODY_FONT,
    fontSize: "14px",
    fontStyle: "normal",
    fontWeight: 400,
    letterSpacing: "0em",
    lineHeight: "1.40",
  },
  planNameFontSize: 18,
  paddingTop: 0,
  paddingBottom: 0,
  paddingLeft: 0,
  paddingRight: 0,
}

export const Case2Page: React.FC = () => {
  const tabsProps: any = {
    items: CASE_TABS,
    defaultIndex: 1,
    showBackButton: true,
    backLabel: "Back",
    backLink: "/",
    theme: "dark",
    accent: COLORS.accentStrong,
  }

  const titleProps: any = {
    text: "HAPPY SENIOR",
    textTransform: "uppercase",
    useCustomFont: true,
    font: {
      fontFamily: HEADING_FONT,
      fontSize: "var(--type-h1-size)",
      fontWeight: 700,
      lineHeight: "var(--type-h1-lh)",
      letterSpacing: "-0.025em",
    },
    textColor: COLORS.inkPrimary,
  }

  return (
    <article className="case-page">
      <div className="case-tabs-bar">
        <NRLinkSwitcher {...tabsProps} />
      </div>

      <header className="case-hero">
        <div className="case-meta-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <AsciiText role="h1" {...titleProps} />
            <AsciiText
              role="lead"
              className="case-lead-copy"
              text="Happy Senior is an adaptive mobile ecosystem for older adults, combining health, finance, and planning tools with input ergonomics designed to reduce tremor-related and cognitive barriers."
            />
          </div>
          <div className="case-meta-tags">
            <AsciiText role="meta" delay={0.22} text="ROLE — UI/UX DESIGNER" />
            <AsciiText role="meta" delay={0.27} text="PLATFORM — IOS / ANDROID" />
            <AsciiText role="meta" delay={0.32} text="TOOLS — FIGMA, FIGJAM" />
          </div>
        </div>

        <div className="case-hero-media">
          <ParallaxImage
            bare
            priority
            src={assetUrl("assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png")}
            alt="Happy Senior mobile ecosystem overview"
            mobileSrc={assetUrl("assets/49xjIQQFoKm9DxzMBbOkDICFK0.png")}
            mobileAlt="Happy Senior mobile overview"
          />
        </div>
      </header>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Steady input for health and spending" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Overloaded screens, complex passwords, and SMS codes fail users dealing with physiological tremor or accidental palm and edge touches. Existing accessible launchers stop at the home screen or lock people into a restricted sandbox. Through tremor filtering, adaptive input, and simplified sign-in, the interface cuts login and onboarding time, reduces misclicks, and improves task completion in spending and health-journal modules."
          />
        </div>
        <div style={{ width: "100%" }}>
          <DivergingBarChart
            {...({
              backgroundColor: "transparent",
              textColor: COLORS.inkPrimary,
              mutedTextColor: COLORS.inkMuted,
              gridColor: COLORS.chartGrid,
              axisColor: COLORS.chartAxis,
              failureColor: COLORS.chartFailure,
              successColor: COLORS.chartSuccess,
            } as any)}
          />
        </div>
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Full phone freedom for seniors" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Other senior apps force a trade-off: BIG Launcher only covers the home screen, BaldPhone, Uncomplicated, and Apple Assistive Access restrict freedom, and Samsung Easy Mode or GrandPad sacrifice protection for complexity or closed ecosystems. Happy Senior gives you full control across your entire device using an adaptive input overlay, micro-movement filtering, on-release confirmation, delayed haptic feedback, and one-click trusted sign-in."
          />
        </div>
        <div style={{ width: "100%" }}>
          <PlanCompare {...CASE2_TABLE_PROPS} />
        </div>
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Seven Daily Tools in One Structured Flow" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="The app brings together Purchases, Health Journal, My Meds, Event Planner, Easy Notes, Health Guides, and Safety Tips under a single modular architecture. Users can log an expense in five steps — entering the amount, checking limits against the total budget, and confirming — or move from a quick mood check in the Health Hub directly to a Body Check, calendar, or care guides."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/l6sbuVlTgAYUiqEwtlJwpXMJ8.png")}
          alt="Happy Senior information architecture and user flow"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Clearer Controls and Larger Targets for Everyday Tasks" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Instead of circular scales like Apple Health or Moodly, mood and condition logging uses five plain status cards: Terrible, Poor, Fair, Good, and Great. Budget summaries were tested as compact header indicators and bold, high-emphasis touch blocks. Small abstract icons were dropped in favor of high-contrast panels, clear text labels, and large touch targets."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/riLrRlCdvlB7mBjwFtar3DlMRmE.png")}
          alt="Happy Senior control iteration and touch target testing"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Accessible UI built for aging eyes and hands" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="High-contrast surfaces, large type, and spacious controls remove small tap targets while functional color coding separates health states from spending categories. Oversized buttons with wide safe borders counter hand tremors across core modules: Purchases foregrounds balance and structured receipts, Health Journal guides step-by-step mood selection, and My Meds, Health Guides, and Safety Tips pair time-based schedules with illustrated guidance."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/QLgzMXalhsKL8yWSmwaQ5l1d0.png")}
          alt="Happy Senior UI tokens, typography, and accessible module screens"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Accessible UI for Seniors" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="All seven core modules—Purchases, My Meds, Health Journal, Event Planner, Easy Notes, Safety Tips, and Health Guides—are signed off in Figma with full specs for the mobile grid, spacing, and background tokens. With the visual system locked in, the next phase shifts to interaction engineering: building a custom tremor-filtering input layer and testing tap-delay thresholds with a 65+ focus group."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/rIpXX8kKg4zENOGZBFptYZ3g.jpg")}
          alt="Elderly woman smiling while looking at smartphone"
        />
      </CaseSectionDecompile>
    </article>
  )
}
