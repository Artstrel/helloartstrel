import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"
import fs from "node:fs"
import path from "node:path"

interface RouteMeta {
    route: string
    title: string
    description: string
}

const ROUTES: RouteMeta[] = [
    {
        route: "/case-1",
        title: "CoDoctor — Case Study | Strelchenko Artem",
        description:
            "CoDoctor: clinical decision support & AI-assisted care workflow. Product research and UX/UI design by Artem Strelchenko.",
    },
    {
        route: "/case-2",
        title: "Happy Senior — Case Study | Strelchenko Artem",
        description:
            "Happy Senior: accessible senior care platform. UX research, architecture, and product design by Artem Strelchenko.",
    },
    {
        route: "/case-3",
        title: "Anime Cell — Case Study | Strelchenko Artem",
        description:
            "Anime Cell: digital product & community experience. UX/UI design and system architecture by Artem Strelchenko.",
    },
    {
        route: "/privacy",
        title: "Privacy Policy | Strelchenko Artem",
        description: "Privacy Policy for Artem Strelchenko portfolio website.",
    },
    {
        route: "/copyright",
        title: "Copyright | Strelchenko Artem",
        description: "Copyright and usage notice for Artem Strelchenko portfolio website.",
    },
]

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
}

function githubPagesMultiRoutePlugin(): Plugin {
    let outDir = "dist"
    return {
        name: "github-pages-multi-route",
        configResolved(config) {
            outDir = config.build.outDir
        },
        closeBundle() {
            const indexPath = path.resolve(outDir, "index.html")
            if (!fs.existsSync(indexPath)) return
            const baseHtml = fs.readFileSync(indexPath, "utf-8")

            // Write 404.html fallback for unknown routes
            fs.writeFileSync(path.resolve(outDir, "404.html"), baseHtml, "utf-8")

            // Write per-route index.html with unique title & meta/OG tags
            for (const item of ROUTES) {
                const routeDir = path.resolve(outDir, item.route.replace(/^\//, ""))
                fs.mkdirSync(routeDir, { recursive: true })
                const safeTitle = escapeHtml(item.title)
                const safeDesc = escapeHtml(item.description)
                const routeHtml = baseHtml
                    .replace(/<title>.*?<\/title>/s, `<title>${safeTitle}</title>`)
                    .replace(
                        /(<meta\s+name="description"\s+content=")[^"]*(")/i,
                        `$1${safeDesc}$2`
                    )
                    .replace(
                        /(<meta\s+property="og:title"\s+content=")[^"]*(")/i,
                        `$1${safeTitle}$2`
                    )
                    .replace(
                        /(<meta\s+property="og:description"\s+content=")[^"]*(")/i,
                        `$1${safeDesc}$2`
                    )
                    .replace(
                        /(<meta\s+name="twitter:title"\s+content=")[^"]*(")/i,
                        `$1${safeTitle}$2`
                    )
                    .replace(
                        /(<meta\s+name="twitter:description"\s+content=")[^"]*(")/i,
                        `$1${safeDesc}$2`
                    )
                fs.writeFileSync(path.join(routeDir, "index.html"), routeHtml, "utf-8")
            }
        },
    }
}

export default defineConfig({
    base: "/helloartstrel/",
    plugins: [react(), githubPagesMultiRoutePlugin()],
    build: {
        outDir: "dist",
        sourcemap: false,
        rollupOptions: {
            output: {
                manualChunks: {
                    "react-vendor": ["react", "react-dom", "react-router-dom"],
                    "motion-vendor": ["framer-motion"],
                },
            },
        },
    },
})
