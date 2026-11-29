import React from "react"
import NRLinkSwitcher from "../components/TabsNB"
import AsciiText from "../components/AsciiText"
import PlanCompare from "../components/Table"
import KadoktorUserFlow from "../components/UserFlowDoctor"
import ConfigurableNestedDiagram from "../components/DiagramFunding"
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

const CASE1_TABLE_PROPS: any = {
  plans: [
    { id: "savana", name: "Savana", isPopular: false },
    { id: "linguamatics", name: "Linguamatics", isPopular: false },
    { id: "insights", name: "Insights AI", isPopular: false },
    { id: "codoctor", name: "CoDoctor", isPopular: true },
  ],
  features: [
    {
      id: "zero-shot",
      name: "Zero-shot domains",
      cells: [
        { id: "c1", type: "cross", text: "" },
        { id: "c2", type: "cross", text: "" },
        { id: "c3", type: "cross", text: "" },
        { id: "c4", type: "check", text: "" },
      ],
    },
    {
      id: "white-box",
      name: "White-box logic",
      cells: [
        { id: "c5", type: "cross", text: "" },
        { id: "c6", type: "check", text: "" },
        { id: "c7", type: "cross", text: "" },
        { id: "c8", type: "check", text: "" },
      ],
    },
    {
      id: "error-robustness",
      name: "Error robustness",
      cells: [
        { id: "c9", type: "check", text: "" },
        { id: "c10", type: "cross", text: "" },
        { id: "c11", type: "cross", text: "" },
        { id: "c12", type: "check", text: "" },
      ],
    },
  ],
  backgroundColor: "transparent",
  cardBackgroundColor: "transparent",
  textColor: COLORS.inkPrimary,
  mutedTextColor: COLORS.inkMuted,
  borderColor: COLORS.borderSubtle,
  highlightBackgroundColor: COLORS.bgCard,
  highlightTextColor: COLORS.inkPrimary,
  highlightCheckColor: COLORS.inkPrimary,
  highlightCrossColor: COLORS.inkSoft,
  highlightMutedColor: COLORS.inkSecondary,
  checkColor: COLORS.inkPrimary,
  crossColor: COLORS.inkSubtle,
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

export const Case1Page: React.FC = () => {
  const tabsProps: any = {
    items: CASE_TABS,
    defaultIndex: 0,
    showBackButton: true,
    backLabel: "Back",
    backLink: "/",
    theme: "dark",
    accent: COLORS.accentStrong,
  }

  const titleProps: any = {
    text: "CODOCTOR",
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
              text="CoDoctor is a white-box AI assistant for attending physicians, standardizing unstructured clinical notes and producing transparent diagnostic hypotheses with 0% generative distortion."
            />
          </div>
          <div className="case-meta-tags">
            <AsciiText role="meta" delay={0.22} text="ROLE — UI/UX & PRESENTATION DESIGNER" />
            <AsciiText role="meta" delay={0.27} text="PLATFORM — WEB / DESKTOP, CLINIC WORKSTATIONS" />
            <AsciiText role="meta" delay={0.32} text="TOOLS — FIGMA" />
          </div>
        </div>

        <div className="case-hero-media">
          <ParallaxImage
            bare
            priority
            src={assetUrl("assets/eX0g4ZViSbDYBI8kIgU5848xtCM.png")}
            alt="CoDoctor clinical workspace overview"
            mobileSrc={assetUrl("assets/nwRQjZShCuisgSKptLUTOQaKk.png")}
            mobileAlt="CoDoctor clinical workspace mobile overview"
          />
        </div>
      </header>

      <CaseSectionDecompile className="case-section case-section--stat-viewport">
        <div className="case-stat-hero">
          <div className="case-stat-callout">
            <AsciiText
              role="stat"
              className="case-stat-prefix"
              textAlign="center"
              delay={0}
              duration={0.35}
              text="UP TO"
            />
            <AsciiText
              role="stat"
              className="case-stat-number"
              textAlign="center"
              delay={0.06}
              duration={0.45}
              text="80%"
            />
          </div>
          <AsciiText
            role="body"
            className="case-stat-copy"
            textAlign="center"
            delay={0.12}
            text="Clinicians routinely miss vital patient data hidden in handwritten records, fragmented EHR fields, and non-standard terms. To fix this, the priority was accelerating both diagnosis and insight delivery, backed by the extraction accuracy and audit trails required for EHDS interoperability by 2027."
          />
        </div>
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Discovery & Research" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="General practitioners, primary-care physicians, and specialists needed ranked hypotheses and the next tests to order. Opaque answers were not an option. Every step had to stay visible and reviewable. A competitive review of Linguamatics and Savana confirmed the requirements: the system had to handle errors reliably, support domains zero-shot, and keep its reasoning open."
          />
        </div>
        <div style={{ width: "100%" }}>
          <PlanCompare {...CASE1_TABLE_PROPS} />
        </div>
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="From Case Intake to Clear Diagnosis" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Select a patient to open their profile, add medical history manually or by uploading files, and run the AI analysis. From there, confirm the extracted data, review ranked results, and schedule follow-ups. The entire process links Home, Patient Directory, Case Logs, Patient Profiles, and Diagnostic Findings into a unified workflow."
          />
        </div>
        <div style={{ width: "100%" }}>
          <KadoktorUserFlow
            accentColor={COLORS.accentStrong}
            bgCanvas={COLORS.bgCanvas}
            bgCard={COLORS.bgCard}
            bgDecision={COLORS.bgElevated}
            borderColor={COLORS.borderStrong}
            textColor={COLORS.inkPrimary}
            subtextColor={COLORS.inkSoft}
            breakpoint={768}
            enableAnimation={true}
            enableFlowPulse={true}
            animationSpeed={1}
          />
        </div>
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Simplify Complex Clinical Workflows" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="The design moved from paper wireframes to second-iteration layouts for the Home Page, Cases, Case Log, and Patient List. In parallel, A/B usability tests on the diagnostic view and Add Anamnesis modal helped fine-tune guidance so it supports clinicians without adding friction."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/fCiI6IN8jMpGpN2G3zTcDqQqk8o.png")}
          alt="CoDoctor wireframes and diagnostic view iterations"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Scalable Workspace for Clinicians" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Powered by core UI primitives including global search, profile navigation, flexible tables, accordions, and robust form validation, the interface delivers key clinical views: complete patient profiles tracking active cases, history, and vitals analytics, paired with diagnostic results stratified into Top Hits, Probable, and Unlikely categories alongside integrated ICD codes and symptom triggers."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/eZi5FASdDSxeLQSXY8vzksH9kmw.png")}
          alt="CoDoctor typography, UI primitives, and clinical views"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Scale from Beta to Hospital Integration" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="We launch our prototype and closed beta in Q1 2026. In Q2–Q3, we roll out the standalone API and begin pilot EHR integrations, tracking UX/UI metrics and gathering feedback across partner clinics. Scaling and strategic integrations follow in Q4 2026–2027. On the design side, the component states, UI kit, and full user flows are finalized in Figma and ready for engineering handoff."
          />
        </div>
        <div style={{ width: "100%" }}>
          <ConfigurableNestedDiagram
            {...({
              layoutMode: "auto",
              titleColor: COLORS.inkPrimary,
              bodyColor: COLORS.inkMuted,
              valueColorDark: COLORS.inkDark,
              valueColorLight: COLORS.inkPrimary,
              titleFont: { fontFamily: HEADING_FONT },
              bodyFont: { fontFamily: BODY_FONT },
            } as any)}
          />
        </div>
      </CaseSectionDecompile>
    </article>
  )
}
