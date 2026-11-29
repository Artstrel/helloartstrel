import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "./styles/global.css"

if (typeof window !== "undefined") {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual"
  }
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
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
