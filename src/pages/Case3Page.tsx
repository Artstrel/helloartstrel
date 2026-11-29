import React from "react"
import NRLinkSwitcher from "../components/TabsNB"
import AsciiText from "../components/AsciiText"
import ParallaxImage from "../components/ParallaxImage"
import { withAsciiDecompile } from "../components/Override"
import { CASE_TABS } from "../data/siteConfig"
import { assetUrl } from "../data/assetManifest"
import { COLORS } from "../styles/palette"

const HEADING_FONT = '"JetBrains Mono", ui-monospace, monospace'

const CaseSectionDecompile = withAsciiDecompile(({ children, className, style }: any) => (
  <section className={className} style={style}>
    {children}
  </section>
))

export const Case3Page: React.FC = () => {
  const tabsProps: any = {
    items: CASE_TABS,
    defaultIndex: 2,
    showBackButton: true,
    backLabel: "Back",
    backLink: "/",
    theme: "dark",
    accent: COLORS.accentStrong,
  }

  const titleProps: any = {
    text: "ANIME CELL",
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
              text="A visual communication project for the Anime Cell community: developing a limited-edition New Year poster collection for the club’s core contributors, alongside a series of promotional posters for recurring community events. The project focuses on tailoring the visual narrative to each member's individuality while maintaining a cohesive aesthetic for the community."
            />
          </div>
          <div className="case-meta-tags">
            <AsciiText role="meta" delay={0.22} text="ROLE — GRAPHIC DESIGNER, POSTER ARTIST" />
            <AsciiText role="meta" delay={0.27} text="TOOLS — PHOTOSHOP, MIDJOURNEY" />
          </div>
        </div>

        <div className="case-hero-media">
          <ParallaxImage
            bare
            priority
            src={assetUrl("assets/AILQLeKxTA7lidv9GnhZDkx1Z0.png")}
            alt="Anime Cell poster collection hero"
            mobileSrc={assetUrl("assets/MtakPGIpHqMyWyPogVCpSvIRkc.png")}
            mobileAlt="Anime Cell poster collection mobile hero"
          />
        </div>
      </header>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Custom Prints & Event Posters" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="For Anime Cell, a community of anime enthusiasts, I created two parallel print assets: a year-end tribute poster series for top contributors and a modular template system for future events. The tribute prints needed a shared visual language that still captured each member’s favorite titles and personality. Meanwhile, the event templates gave the club a fast, consistent format for both internal meetups and public gatherings."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/aF8EglNXrExuF5rHLcRVN2jJMA.jpg")}
          alt="Anime Cell print showcase"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Custom Art Prints for Club Members" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="We made individual art prints instead of generic branded merch. Each print centers on what mattered to that person: a signature quote, a favorite anime reference, a custom color palette, and tailored typography. Every piece keeps a shared layout grid, bold type, and a matching frame so the series feels cohesive. Together, they work as personal keepsakes recognizing each member's role in the club."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/SEAyR6EPqdQoJl0oylOdodwC1Y.png")}
          alt="Custom member art prints"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="A Three-Zone Grid Built for Instant Readability" />
          <AsciiText
            role="body"
            className="case-body-copy"
            text="Ultra-bold condensed headers dominate 25–40% of the frame, giving titles like POWERPOINT and OPEN PROJECTOR immediate shelf presence. Neutral geometric sans-serif keeps dates, timing, and entry logistics legible at a glance. Everything locks into a three-tier grid—headline, mascot or illustration slot, and technical footer—unified by high-contrast black, white, and brand magenta palettes."
          />
        </div>
        <ParallaxImage
          src={assetUrl("assets/aDzhhNyFQrRCVhWBSkIveQcp98.png")}
          alt="Three-zone poster grid system"
        />
      </CaseSectionDecompile>

      <CaseSectionDecompile className="case-section">
        <div className="case-section-header">
          <AsciiText role="h2" className="case-section-title" text="Results" />
          <div />
        </div>

        <div className="case-results-grid">
          <div className="case-result-card">
            <AsciiText role="h3" delay={0} text="Standalone Poster Series" />
            <AsciiText
              role="body"
              delay={0.08}
              duration={0.55}
              text="Designed a print collection where every poster functions as an independent piece with its own distinct narrative and visual identity."
            />
          </div>
          <div className="case-result-card">
            <AsciiText role="h3" delay={0.07} text="Organic Community Growth" />
            <AsciiText
              role="body"
              delay={0.15}
              duration={0.55}
              text="Personalized event graphics sparked active discussions across community channels and built stronger loyalty among regular attendees."
            />
          </div>
          <div className="case-result-card">
            <AsciiText role="h3" delay={0.14} text="Print-to-Social Workflow" />
            <AsciiText
              role="body"
              delay={0.22}
              duration={0.55}
              text="Built an automated workflow to adapt single announcements for print and social media, keeping visuals consistent without manual resizing."
            />
          </div>
        </div>

        <ParallaxImage
          src={assetUrl("assets/cSotVekWtpG8c7coEnKFMvqfQ.jpeg")}
          alt="Anime Cell community event photo"
        />
      </CaseSectionDecompile>
    </article>
  )
}
