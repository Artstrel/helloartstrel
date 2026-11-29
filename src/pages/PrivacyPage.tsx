import React from "react"
import { Link } from "react-router-dom"
import AsciiText from "../components/AsciiText"

export const PrivacyPage: React.FC = () => {
  return (
    <article className="legal-page">
      <header className="legal-header">
        <Link to="/" className="legal-back">
          ← Back to Portfolio
        </Link>
        <AsciiText role="h1" className="legal-title" text="Privacy Policy" />
      </header>

      <div className="legal-sections">
        <section className="legal-block">
          <AsciiText role="h2" trigger="onMount" delay={0.08} text="Information Collected" />
          <AsciiText
            role="body"
            trigger="onMount"
            delay={0.16}
            text="When you submit the contact form on this website, we collect only the details you voluntarily provide—such as your name, email address, and project message—solely to respond to your inquiry."
          />
        </section>

        <section className="legal-block">
          <AsciiText role="h2" text="Cookies and Third-Party Services" />
          <AsciiText
            role="body"
            text="Essential cookies, local storage, and third-party form/anti-spam services (Web3Forms and hCaptcha) may be used to handle page rendering and secure form submissions. Your personal information is never sold, rented, or shared for marketing purposes."
          />
        </section>

        <section className="legal-block">
          <AsciiText role="h2" text="Data Retention and Your Rights" />
          <AsciiText
            role="body"
            text="Contact form messages are kept only as long as needed to handle your inquiry or ongoing collaboration."
          />
          <p>
            You can request access to, correction of, or deletion of your personal data at any time
            through the site&apos;s <Link to="/#contact">contact form</Link> or by emailing{" "}
            <a href="mailto:ostrom889@gmail.com">ostrom889@gmail.com</a>.
          </p>
        </section>
      </div>
    </article>
  )
}
