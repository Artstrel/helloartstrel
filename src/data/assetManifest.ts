const BASE_PATH = (import.meta.env.BASE_URL || "/").replace(/\/+$/, "")

export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`
}

/** Prefix root-relative hrefs with Vite's BASE_URL for <a href> and URL matching. */
export function withBasePath(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || !BASE_PATH) return href
  if (
    href === BASE_PATH ||
    href.startsWith(`${BASE_PATH}/`) ||
    href.startsWith(`${BASE_PATH}#`) ||
    href.startsWith(`${BASE_PATH}?`)
  ) {
    return href
  }
  return `${BASE_PATH}${href}`
}

/** Strip Vite's BASE_URL from a pathname before passing it to React Router navigate(). */
export function stripBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname || "/"
  if (pathname === BASE_PATH || pathname === `${BASE_PATH}/`) return "/"
  if (pathname.startsWith(`${BASE_PATH}/`)) {
    return pathname.slice(BASE_PATH.length) || "/"
  }
  return pathname || "/"
}

export const FONT_DESCRIPTORS: string[] = [
  '400 16px "JetBrains Mono"',
  '700 16px "JetBrains Mono"',
  '400 16px "Mluvka"',
  '700 16px "Mluvka"',
  '400 16px "Inter"',
]

export const ROUTE_IMAGES: Record<string, string[]> = {
  "/": [
    assetUrl("assets/XqKMln7sDFTRR6qnGBFpZp8xT0.png"),
    assetUrl("assets/gXeNknBt5FM6GpYC1SUe2bOFySk.png"),
    assetUrl("assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png"),
    assetUrl("assets/qZKVaHABSGXlOT3PJWnnK7RAcQ.png"),
    assetUrl("assets/HN0ogD9p1qzSsuaN7BZk1sfDT0.png"),
    assetUrl("assets/xfvR8MwedR3wunNy5O6ahTB0U.png"),
    assetUrl("assets/O40FzdZbDv7rXU95PHQlQIfZur8.png"),
    assetUrl("assets/archznaSOGRnLUwrfI5FT5SZPo.png"),
  ],
  "/case-1": [
    assetUrl("assets/eX0g4ZViSbDYBI8kIgU5848xtCM.png"),
    assetUrl("assets/nwRQjZShCuisgSKptLUTOQaKk.png"),
    assetUrl("assets/fCiI6IN8jMpGpN2G3zTcDqQqk8o.png"),
    assetUrl("assets/eZi5FASdDSxeLQSXY8vzksH9kmw.png"),
  ],
  "/case-2": [
    assetUrl("assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png"),
    assetUrl("assets/49xjIQQFoKm9DxzMBbOkDICFK0.png"),
    assetUrl("assets/l6sbuVlTgAYUiqEwtlJwpXMJ8.png"),
    assetUrl("assets/riLrRlCdvlB7mBjwFtar3DlMRmE.png"),
    assetUrl("assets/QLgzMXalhsKL8yWSmwaQ5l1d0.png"),
    assetUrl("assets/rIpXX8kKg4zENOGZBFptYZ3g.jpg"),
  ],
  "/case-3": [
    assetUrl("assets/AILQLeKxTA7lidv9GnhZDkx1Z0.png"),
    assetUrl("assets/MtakPGIpHqMyWyPogVCpSvIRkc.png"),
    assetUrl("assets/aF8EglNXrExuF5rHLcRVN2jJMA.jpg"),
    assetUrl("assets/SEAyR6EPqdQoJl0oylOdodwC1Y.png"),
    assetUrl("assets/aDzhhNyFQrRCVhWBSkIveQcp98.png"),
    assetUrl("assets/cSotVekWtpG8c7coEnKFMvqfQ.jpeg"),
  ],
  "/privacy": [],
  "/copyright": [],
}

export function normalizeRoutePath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "") || "/"
  if (clean === "/case") return "/case-1"
  return clean in ROUTE_IMAGES ? clean : "/"
}

export function getRouteAssets(pathname: string): {
  critical: string[]
  background: string[]
} {
  const normalized = normalizeRoutePath(pathname)
  const critical = Array.from(new Set(ROUTE_IMAGES[normalized] ?? []))
  const criticalSet = new Set(critical)

  const backgroundSet = new Set<string>()
  for (const assets of Object.values(ROUTE_IMAGES)) {
    for (const url of assets) {
      if (!criticalSet.has(url)) {
        backgroundSet.add(url)
      }
    }
  }

  return {
    critical,
    background: Array.from(backgroundSet),
  }
}
