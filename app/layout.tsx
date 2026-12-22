import type { Metadata } from "next";
import { ToastProvider } from "./components/toast";
import "@fontsource-variable/dm-sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "Job Application Tracker",
  description: "Track your job applications, interviews, and offers in one place.",
  icons: {
    icon: [{ url: "/Job-tracker-logo.svg", type: "image/svg+xml" }],
  },
};

// Run before first paint, including on the statically rendered account pages.
// All values come from a small allowlist, even when storage is edited externally.
const appearance = `
(() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  function apply() {
    let settings;
    try { settings = JSON.parse(localStorage.getItem("jt-theme")); } catch {}
    const { mode, base, color } = settings || {};
    root.dataset.mode = ["light", "dark", "custom"].includes(mode) ? mode : "system";
    root.dataset.base = base === "dark" ? "dark" : "light";
    root.dataset.color = /^#[0-9a-f]{6}$/i.test(color) ? color : "#6355e8";
    root.style.setProperty("--chosen", root.dataset.color);
    root.dataset.theme = root.dataset.mode === "custom" ? root.dataset.base :
      root.dataset.mode === "system" ? (system.matches ? "dark" : "light") : mode;
  }
  apply();
  system.addEventListener("change", () => {
    if (root.dataset.mode === "system") root.dataset.theme = system.matches ? "dark" : "light";
  });
  window.addEventListener("storage", e => { if (e.key === "jt-theme" || !e.key) apply(); });
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: appearance }} /></head>
      <body className="min-h-full flex flex-col">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
