import { cache, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, ArrowUp, Bookmark, ChartNoAxesCombined, ChevronDown, MousePointer2, PanelsTopLeft, PenLine, Sparkles } from "lucide-react";
import { auth } from "@/auth";
import { Alert, buttonClass } from "./components/ui";
import { ThemeMenu } from "./components/appearance";
import { Brand, CircuitPattern } from "./components/brand";
import { Demo } from "./components/demo";
import "./home.css";

const readSession = cache(async () => {
  // Wait for the request before auth() reads random values during partial prerendering.
  await connection();
  return auth();
});

async function HeroAction({ compact = false }: { compact?: boolean }) {
  const session = await readSession();
  if (compact) {
    return session?.user ? (
      <Link href="/dashboard" className={buttonClass("primary")}>Dashboard <ArrowRight size={16} /></Link>
    ) : (
      <>
        <Link className="sign-in" href="/login">Sign in</Link>
        <Link className={buttonClass("primary", "md", "nav-cta")} href="/register">Get started</Link>
      </>
    );
  }
  return (
    <Link href={session?.user ? "/dashboard" : "/register"} className={buttonClass("primary")}>
      {session?.user ? "Open applications" : "Start tracking for free"} <ArrowRight aria-hidden size={19} />
    </Link>
  );
}

async function DeletedNotice({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (deleted !== "1") return null;
  return (
    <Alert variant="success" className="mx-auto mb-6 max-w-lg">
      Your account and all of its data have been deleted.
    </Alert>
  );
}

const features = [
  { Icon: PanelsTopLeft, title: "An organized pipeline", body: "Switch between board and list views. Search by company, role, location, or even a note you left yourself." },
  { Icon: ChartNoAxesCombined, title: "Progress at a glance", body: "See how many applications you sent this week, your response rate, and a timeline for every role." },
  { Icon: Sparkles, title: "Tailored cover letters", body: "Turn your resume and a job description into a first draft with optional AI assistance. You edit the final letter." },
];

const questions = [
  ["Can I use Job Tracker for free?", "Yes. Create a free account to save your applications. You can also try the demo above without signing up."],
  ["Can I track a job before I apply?", "Yes. Choose Saved when adding a role. You can keep the posting link, salary range, and notes together, then change the status when you apply."],
  ["Do I need a resume to get started?", "No. You only need a resume for AI cover letters. To use that feature, confirm your email, import your resume in Settings, and allow AI drafting."],
  ["Can I export my applications?", "Yes. Go to Settings and select Download my data to get your applications, notes, and status history in a JSON file."],
];

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div id="top" className="home">
      <div className="hero">
        <CircuitPattern />
        <header className="home-nav">
          <Brand />
          <nav aria-label="Main">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="nav-actions">
            <ThemeMenu />
            <Suspense fallback={<span className="w-14 sm:w-44" />}><HeroAction compact /></Suspense>
          </div>
        </header>
        <section className="hero-copy" aria-labelledby="hero-heading">
          <Suspense fallback={null}><DeletedNotice searchParams={searchParams} /></Suspense>
          <h1 id="hero-heading">Your job search,<br />finally <span>organized.</span></h1>
          <p>Track applications, manage interviews, and write tailored cover letters. All in one place.</p>
          <div className="hero-actions">
            <Suspense fallback={<div className="h-13 w-56" />}><HeroAction /></Suspense>
            <a href="#demo" className={buttonClass("secondary")}>
              <MousePointer2 size={18} aria-hidden /> Try live demo
            </a>
          </div>
        </section>
      </div>
      <main id="main">
        <Demo />
        <section className="features home-section" id="features">
          <p className="overline">Features</p>
          <h2>From saved job to signed offer.</h2>
          <div className="feature-grid">
            {features.map(({ Icon, title, body }) => (
              <article key={title}>
                <span><Icon size={24} aria-hidden /></span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
        <section className="steps home-section" id="how-it-works">
          <div className="steps-art" aria-hidden="true">
            <CircuitPattern />
            <div className="steps-logo">
              <Image src="/Job-tracker-logo.svg" alt="" width={84} height={84} unoptimized />
            </div>
          </div>
          <div>
            <p className="overline">How it works</p>
            <h2>Start with one role.</h2>
            <ol>
              <li><Bookmark aria-hidden size={20} /><div><h3>Save a job</h3><p>Enter the company and role. Add a posting link to find it again later.</p></div></li>
              <li><PenLine aria-hidden size={20} /><div><h3>Prepare your application</h3><p>Collect notes, draft a cover letter, and record the date you apply.</p></div></li>
              <li><ArrowRight aria-hidden size={20} /><div><h3>Move it forward</h3><p>Update the status as you hear back. Your timeline keeps track of each step.</p></div></li>
            </ol>
            <Suspense fallback={null}><HeroAction /></Suspense>
          </div>
        </section>
        <section className="faq home-section" id="faq">
          <p className="overline">FAQ</p>
          <h2>Frequently asked questions</h2>
          {questions.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}<ChevronDown size={19} aria-hidden /></summary>
              <p>{answer}</p>
            </details>
          ))}
        </section>
      </main>
      <footer>
        <Brand />
        <Link href="/privacy">Privacy</Link>
        <a href="#top">Back to top <ArrowUp size={15} aria-hidden /></a>
      </footer>
    </div>
  );
}
