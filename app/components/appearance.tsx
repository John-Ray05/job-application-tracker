"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Monitor, Moon, Palette, Pipette, Sun } from "lucide-react";

const modes = [
  { mode: "light", label: "Light", Icon: Sun },
  { mode: "dark", label: "Dark", Icon: Moon },
  { mode: "custom", label: "Custom", Icon: Palette },
  { mode: "system", label: "System", Icon: Monitor },
] as const;
const accents = {
  Iris: "#6355e8", Ocean: "#1672dc", Lagoon: "#008472",
  Rose: "#d42e72", Sunset: "#db5a14", Graphite: "#505369",
};

function watchTheme(notify: () => void) {
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, {
    attributeFilter: ["data-mode", "data-theme", "data-color", "data-base"],
  });
  return () => observer.disconnect();
}

function currentTheme() {
  const { mode, base, color, theme } = document.documentElement.dataset;
  return [mode, base, color, theme].join(" ");
}

export function AppearanceControls() {
  const snapshot = useSyncExternalStore(watchTheme, currentTheme, () => "system light #6355e8 light");
  const [mode, base, color, theme] = snapshot.split(" ");

  function change(next: { mode?: string; base?: string; color?: string }) {
    const choice = { mode, base, color, ...next };
    const root = document.documentElement;
    const resolved = choice.mode === "custom" ? choice.base :
      choice.mode === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : choice.mode;

    function apply() {
      Object.assign(root.dataset, choice, { theme: resolved });
      root.style.setProperty("--chosen", choice.color);
      try {
        localStorage.setItem("jt-theme", JSON.stringify(choice));
      } catch {
        // Keep the choice for this visit if browser storage is disabled.
      }
    }

    if (resolved !== theme && document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(apply);
    } else {
      apply();
    }
  }

  return (
    <div className="appearance-controls">
      <div role="group" aria-label="Color mode" className="grid grid-cols-4 gap-1.5">
        {modes.map(({ mode: value, label, Icon }) => (
          <button type="button" key={value} aria-pressed={mode === value}
            onClick={() => change({ mode: value, base: value === "custom" && mode !== "custom" ? theme : base })}>
            <Icon size={18} aria-hidden />
            {label}
          </button>
        ))}
      </div>
      {mode === "custom" && (
        <div className="reveal mt-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">Background</span>
            <div className="segmented" role="group" aria-label="Custom background">
              <button type="button" aria-pressed={base === "light"} onClick={() => change({ base: "light" })}>Light</button>
              <button type="button" aria-pressed={base === "dark"} onClick={() => change({ base: "dark" })}>Dark</button>
            </div>
          </div>
          <p className="text-sm font-medium">Accent color</p>
          <div className="flex items-center justify-between" role="group" aria-label="Accent color">
            {Object.entries(accents).map(([name, hex]) => (
              <button type="button" key={name} className="swatch" aria-label={name} title={name}
                style={{ background: hex }} aria-pressed={color === hex} onClick={() => change({ color: hex })}>
                {color === hex && <Check size={16} strokeWidth={3} aria-hidden />}
              </button>
            ))}
            <label className="swatch relative overflow-hidden" title="Choose another color"
              style={{ boxShadow: `inset 0 0 0 2px ${color}` }}>
              <Pipette size={16} aria-hidden />
              <input type="color" aria-label="Custom accent color" value={color}
                onChange={event => change({ color: event.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

export function ThemeMenu() {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    function outside(event: Event) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={menu} className="relative">
      <button type="button" ref={trigger} aria-label="Appearance" title="Appearance" aria-expanded={open}
        aria-controls={open ? id : undefined} onClick={() => setOpen(!open)} className="theme-toggle">
        <Sun size={19} className="dark:hidden" aria-hidden />
        <Moon size={18} className="hidden dark:block" aria-hidden />
        <ChevronDown size={13} className="hidden sm:block" aria-hidden />
      </button>
      {open && (
        <section aria-label="Appearance" id={id} className="theme-menu reveal">
          <h2 className="mb-3 text-sm font-semibold">Appearance</h2>
          <AppearanceControls />
        </section>
      )}
    </div>
  );
}
