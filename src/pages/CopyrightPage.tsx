import React from "react"
import { Link } from "react-router-dom"
import AsciiText from "../components/AsciiText"

export const CopyrightPage: React.FC = () => {
  return (
    <article className="legal-page">
      <header className="legal-header">
        <Link to="/" className="legal-back">
          ← Back to Portfolio
        </Link>
        <AsciiText role="h1" className="legal-title" text="Disclaimer & Copyright" />
      </header>

      <div className="legal-sections">
        <section className="legal-block">
          <AsciiText role="h2" trigger="onMount" delay={0.08} text="Disclaimer" />
          <AsciiText
            role="body"
            trigger="onMount"
            delay={0.16}
            text="The content on this website is published for portfolio presentation and general information. Case studies, prototypes, and design concepts (including CoDoctor, Happy Senior, and Anime Cell) document UX/UI design work and research."
          />
          <AsciiText
            role="body"
            delay={0.1}
            text="Nothing on this website constitutes medical, legal, financial, or technical advice. In particular, healthcare workflow concepts (such as CoDoctor) are interface design studies and must not be used for clinical decisions."
          />
          <AsciiText
            role="body"
            delay={0.16}
            text="Project descriptions are kept accurate to the best of the author's knowledge, without warranties regarding completeness or current availability. External links to third-party platforms or communities are provided for reference, and Artem Strelchenko is not responsible for their content or privacy practices."
          />
        </section>

        <section className="legal-block">
          <AsciiText role="h2" text="Copyright" />
          <AsciiText
            role="body"
            text="© 2026 Artem Strelchenko. All original visual designs, interface concepts, case study texts, and custom graphics on this website are the intellectual property of Artem Strelchenko unless stated otherwise. You may view and share links to this portfolio for personal or recruitment review. Copying, redistributing, modifying, or using any design assets or text for commercial purposes without prior written permission is prohibited. Third-party names, community titles (such as Anime Cell), and project references belong to their respective owners and appear solely to document design work and case studies."
          />
        </section>
      </div>
    </article>
  )
}
