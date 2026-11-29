import { assetUrl } from "./assetManifest"

export const NAV_ITEMS = [
  { eyebrow: "01", title: "ABOUT ME", href: "/", anchor: "about" },
  { eyebrow: "02", title: "SELECTED CASES", href: "/", anchor: "cases" },
  { eyebrow: "03", title: "SERVICES", href: "/", anchor: "services" },
  { eyebrow: "04", title: "CONTACT", href: "/", anchor: "contact" },
]

export const FOOTER_COLUMNS = [
  {
    title: "Cases",
    links: "CoDoctor | /case-1\nHappy Senior | /case-2\nAnime Cell | /case-3",
  },
  {
    title: "Links",
    links: "About Me | /#about\nSelected Cases | /#cases\nServices | /#services\nContact | /#contact",
  },
  {
    title: "Legal",
    links: "Privacy Policy | /privacy\nCopyright | /copyright",
  },
]

export const FOOTER_SOCIALS = [
  { label: "WhatsApp", link: "https://wa.me/995579343889" },
  { label: "Telegram", link: "https://t.me/Artstrelani" },
  { label: "LinkedIn", link: "https://www.linkedin.com/in/artem-strelchenko-465952ba" },
]

export const CASE_TABS = [
  { label: "CoDoctor", link: "/case-1", meta: "01" },
  { label: "Happy Senior", link: "/case-2", meta: "02" },
  { label: "Anime Cell", link: "/case-3", meta: "03" },
]

export const SELECTED_CASES_SLIDES = [
  {
    title: "CODOCTOR",
    category: "UI/UX & Presentation Designer",
    description:
      "Designed the end-to-end web interface, patient case flows, and interactive investor deck for an emerging healthtech platform",
    link: "/case-1",
    newTab: false,
    image: {
      src: assetUrl("assets/gXeNknBt5FM6GpYC1SUe2bOFySk.png"),
      alt: "CoDoctor case study preview",
    },
  },
  {
    title: "HAPPY SENIOR",
    category: "UI/UX Designer",
    description:
      "Health, finance, and daily planning app for older adults, with tremor-friendly controls and low-effort navigation.",
    link: "/case-2",
    newTab: false,
    image: {
      src: assetUrl("assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png"),
      alt: "Happy Senior case study preview",
    },
  },
  {
    title: "ANIME CELL",
    category: "Graphic Designer",
    description:
      "Custom New Year contributor posters and event flyers for Anime Cell, tailored to each member within a unified style.",
    link: "/case-3",
    newTab: false,
    image: {
      src: assetUrl("assets/qZKVaHABSGXlOT3PJWnnK7RAcQ.png"),
      alt: "Anime Cell case study preview",
    },
  },
]

export const SERVICES_CARDS = [
  {
    title: "UI/UX DESIGN",
    image: { src: assetUrl("assets/HN0ogD9p1qzSsuaN7BZk1sfDT0.png"), alt: "UI/UX Design" },
    textFormat: "list",
    description:
      "End-to-end MVP design for startups, SaaS, and complex digital systems; User flow architecture and modular screen states; Data visualization, interactive dashboards, and translation of complex algorithms into intuitive workflows; Scalable Figma design systems (tokens, grids, component libraries) to accelerate front-end development; Rapid interactive prototyping and responsive web design; Accessible interface design compliant with WCAG/a11y standards",
  },
  {
    title: "UX RESEARCH & AUDITS",
    image: { src: assetUrl("assets/xfvR8MwedR3wunNy5O6ahTB0U.png"), alt: "UX Research & Audits" },
    textFormat: "list",
    description:
      "UX audits of existing products to identify friction points in user flows; A/B testing of interface variations to increase conversion rates and improve clarity; Usability and responsive testing across mobile and desktop devices",
  },
  {
    title: "VISUAL & AI PRODUCTION",
    image: { src: assetUrl("assets/O40FzdZbDv7rXU95PHQlQIfZur8.png"), alt: "Visual & AI Production" },
    textFormat: "list",
    description:
      "Promotional materials, print assets, and web graphics with consistent brand styling; Interactive graphic elements and motion design; AI-assisted visual content generation and production",
  },
  {
    title: "PITCH PRESENTATION",
    image: { src: assetUrl("assets/archznaSOGRnLUwrfI5FT5SZPo.png"), alt: "Pitch Presentation" },
    textFormat: "list",
    description:
      "Investor pitch decks and partner demonstration presentations; Packaging complex product logic and diagnostic algorithms into clear visual slides and interactive prototypes",
  },
]
