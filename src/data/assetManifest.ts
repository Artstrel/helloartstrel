export const FONT_DESCRIPTORS: string[] = [
  '400 16px "JetBrains Mono"',
  '700 16px "JetBrains Mono"',
  '400 16px "Mluvka"',
  '700 16px "Mluvka"',
  '400 16px "Inter"',
]

export const ROUTE_IMAGES: Record<string, string[]> = {
  "/": [
    "/assets/XqKMln7sDFTRR6qnGBFpZp8xT0.png",
    "/assets/gXeNknBt5FM6GpYC1SUe2bOFySk.png",
    "/assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png",
    "/assets/qZKVaHABSGXlOT3PJWnnK7RAcQ.png",
    "/assets/HN0ogD9p1qzSsuaN7BZk1sfDT0.png",
    "/assets/xfvR8MwedR3wunNy5O6ahTB0U.png",
    "/assets/O40FzdZbDv7rXU95PHQlQIfZur8.png",
    "/assets/archznaSOGRnLUwrfI5FT5SZPo.png",
  ],
  "/case-1": [
    "/assets/eX0g4ZViSbDYBI8kIgU5848xtCM.png",
    "/assets/nwRQjZShCuisgSKptLUTOQaKk.png",
    "/assets/fCiI6IN8jMpGpN2G3zTcDqQqk8o.png",
    "/assets/eZi5FASdDSxeLQSXY8vzksH9kmw.png",
  ],
  "/case-2": [
    "/assets/vLS9MvWGSsKSRoaiWjH2yvX0jDA.png",
    "/assets/49xjIQQFoKm9DxzMBbOkDICFK0.png",
    "/assets/l6sbuVlTgAYUiqEwtlJwpXMJ8.png",
    "/assets/riLrRlCdvlB7mBjwFtar3DlMRmE.png",
    "/assets/QLgzMXalhsKL8yWSmwaQ5l1d0.png",
    "/assets/rIpXX8kKg4zENOGZBFptYZ3g.jpg",
  ],
  "/case-3": [
    "/assets/AILQLeKxTA7lidv9GnhZDkx1Z0.png",
    "/assets/MtakPGIpHqMyWyPogVCpSvIRkc.png",
    "/assets/aF8EglNXrExuF5rHLcRVN2jJMA.jpg",
    "/assets/SEAyR6EPqdQoJl0oylOdodwC1Y.png",
    "/assets/aDzhhNyFQrRCVhWBSkIveQcp98.png",
    "/assets/cSotVekWtpG8c7coEnKFMvqfQ.jpeg",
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
