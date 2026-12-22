import { Brand, CircuitPattern } from "./brand";
import { ThemeMenu } from "./appearance";

export function AuthCard({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <CircuitPattern />
      <header><Brand /><ThemeMenu /></header>
      <main id="main" className="auth-card reveal">
        <div className="mb-6">
          <h1 className="text-[1.8rem] leading-tight font-bold tracking-[-0.045em]">{title}</h1>
          {description && <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{description}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}

export const authLinkClass = "font-semibold text-[var(--ink)] underline-offset-4 hover:underline";
