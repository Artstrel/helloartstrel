import React, { useEffect } from "react"
import IndexNav from "./Navbar"
import FooterField from "./Footer"
import Preloader from "./Preloader"
import { usePreloader } from "../context/PreloaderContext"
import { markAnchorNavigation } from "./Override"
import { FOOTER_COLUMNS, FOOTER_SOCIALS, NAV_ITEMS } from "../data/siteConfig"
import { COLORS } from "../styles/palette"

interface LayoutProps {
  children: React.ReactNode
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { phase, uiReady, displayedLocation } = usePreloader()
  const { pathname, hash } = displayedLocation

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior })
    }
  }, [pathname, hash])

  useEffect(() => {
    if (!hash || phase !== "done") return
    const id = hash.replace(/^#/, "")
    let timerId: number | undefined
    const rafId = window.requestAnimationFrame(() => {
      markAnchorNavigation(1400)
      const scrollNow = () => {
        const target = document.getElementById(id)
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" })
          if (window.location.hash) {
            try {
              window.history.replaceState(
                null,
                "",
                window.location.pathname + window.location.search
              )
            } catch {
              // Ignore SecurityError in sandboxed iframes
            }
          }
          return true
        }
        return false
      }
      if (!scrollNow()) {
        timerId = window.setTimeout(scrollNow, 120)
      }
    })
    return () => {
      window.cancelAnimationFrame(rafId)
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [pathname, hash, displayedLocation.key, phase])

  const navProps: any = {
    brandName: "Artem Strelchenko",
    brandMark: "Artem Strelchenko",
    logoHref: "/",
    navPaddingX: 64,
    menuPaddingX: 64,
    menuTitle: "[ index ]",
    menuItems: NAV_ITEMS,
    darkColor: COLORS.bgCanvas,
    lightColor: COLORS.inkPrimary,
    overlayColor: COLORS.bgDeep,
    headingTextColor: COLORS.inkPrimary,
    mutedColor: COLORS.inkMuted,
    accentColor: COLORS.accent,
    dividerColor: COLORS.borderSubtle,
    itemHoverBg: COLORS.bgItemHover,
    headingFont: {
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      fontWeight: 700,
    },
    bodyFont: {
      fontFamily: '"Mluvka", system-ui, sans-serif',
      fontWeight: 400,
    },
    style: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      width: "100%",
      zIndex: 1000,
    },
  }

  const footerProps: any = {
    wordmark: "ARTEM STRELCHENKO",
    columns: FOOTER_COLUMNS,
    socialLinks: FOOTER_SOCIALS,
    copyright: "© 2026 Artem Strelchenko. All rights reserved.",
    theme: "custom",
    background: COLORS.bgDeep,
    text: COLORS.inkPrimary,
    muted: COLORS.inkMuted,
    accent: COLORS.accent,
    divider: COLORS.borderStrong,
    wordmarkColor: COLORS.inkPrimary,
    font: {
      fontFamily: '"Mluvka", system-ui, sans-serif',
      fontSize: "14px",
      lineHeight: "1.40",
    },
    wordmarkFont: {
      fontFamily: '"JetBrains Mono", ui-monospace, monospace',
      fontWeight: 700,
    },
    paddingX: 64,
    textSize: 14,
  }

  const mainClassName =
    phase === "loading"
      ? "page-main page-main--preloader-hidden"
      : phase === "revealing-media" || phase === "revealing-ui"
        ? "page-main page-main--preloader-revealing"
        : "page-main"

  const navClassName =
    phase === "done" || phase === "entering"
      ? "nav-reveal--done"
      : uiReady
        ? "nav-reveal nav-reveal--visible"
        : "nav-reveal"

  return (
    <div className="page-shell">
      <Preloader />
      <div className={navClassName}>
        <IndexNav {...navProps} />
      </div>
      <main className={mainClassName}>{children}</main>
      <FooterField {...footerProps} />
    </div>
  )
}
