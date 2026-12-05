import Link from "next/link";
import { PERSONA_PROMPTS, READER_PROMPT } from "@/lib/prompts";
import { ROADMAP } from "@/lib/roadmap";

export const metadata = { title: "Docs — Before You Pay" };

const GH = "https://github.com/KaromBuilds/before-you-pay/blob/main/";

// Week 17 · build log, prompt library, V2 roadmap and the security floor in one place. The full record stays in the repo.
const LOG: { week: string; title: string; what: string }[] = [
  { week: "W10", title: "First build", what: "Checkout-screenshot reader with editable fields and money-at-risk warnings, from the Regret vacuum." },
  { week: "W12", title: "Rebuilt as the venture", what: "Charter first. Tested rule engine (the AI only reads), Zara's rule with source and date, Google sign-in with row-level security, saved history." },
  { week: "W13", title: "Real users", what: "Two remote sessions on real carts. A long cart was under-read, so the checker now takes several screenshots and says what it couldn't read. Anonymous event log." },
  { week: "W14", title: "Pricing", what: "One free check a month, then MX$60 for 4 checks or MX$49 for 30 days, paid by the buyer, never by a store. 10:1 memo. Hosting moved to Netlify after Vercel paused the account." },
  { week: "W15", title: "Distribution", what: "The rule desk (/rules): dated, sourced rule cards sent one-to-one on WhatsApp, with permission first. A content check blocks pressure words and promises." },
  { week: "W16", title: "Hardening", what: "The false “MX$0 at risk” closed three ways: store exceptions, unread prices and stale rules. Big-text layout fixed. Five-slide defense deck." },
  { week: "W17", title: "Demo Day", what: "This page and the dashboard. No new features: everything here organizes what was already built and tested." },
];

const SECURITY = [
  "No secrets in the code. The reader's API key lives in the host's environment settings; the database key in the page is the public one, and it can only do what row-level security allows.",
  "Row-level security on every table: saved checks and pack requests are visible only to their owner; the anonymous logs are insert-only.",
  "Every saved field is checked for type and length before it reaches the database, and uploads are checked for file type and size before the AI reader sees them.",
  "Demos use fictional carts, labeled SIMULATED. The screenshot itself is never stored.",
];

const H = ({ id, children }: { id: string; children: React.ReactNode }) => (
  <h2 id={id} className="mt-8 scroll-mt-20 text-xl font-bold text-navy">{children}</h2>
);

export default function Docs() {
  return (
    <article className="max-w-2xl text-[15px] leading-relaxed">
      <h1 className="text-3xl font-extrabold text-navy">Docs</h1>
      <p className="mt-2 text-mute">
        How Before You Pay was built, the prompts it runs on, and what comes next. Jump to:{" "}
        <a href="#log" className="underline">build log</a> · <a href="#prompts" className="underline">prompt library</a> ·{" "}
        <a href="#roadmap" className="underline">V2 roadmap</a> · <a href="#security" className="underline">security</a>.
      </p>

      <H id="log">Build log</H>
      <ol className="mt-2 space-y-2">
        {LOG.map((l) => (
          <li key={l.week} className="rounded-xl border border-line bg-white px-4 py-3">
            <p className="font-semibold text-navy"><span className="mr-2 text-xs font-bold text-warn">{l.week}</span>{l.title}</p>
            <p className="mt-1 text-sm">{l.what}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-sm text-mute">
        Every decision, with dates and commits: <a href={`${GH}docs/DECISIONS.md`} className="underline">decisions log</a> ·{" "}
        <a href={`${GH}docs/CHARTER.md`} className="underline">Charter</a> · <a href={`${GH}docs/PACKET.md`} className="underline">packet</a>.
      </p>

      <H id="prompts">Prompt library</H>
      <p className="mt-2">The product makes one AI call. This is its full prompt; the money at risk is computed afterwards by tested code.</p>
      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-white p-4 text-xs leading-relaxed">{READER_PROMPT}</pre>
      <p className="mt-4">Persona tests run these instructions in a fresh chat with the live screens. They are synthetic and never counted as users.</p>
      <ul className="mt-2 space-y-2">
        {PERSONA_PROMPTS.map((p) => (
          <li key={p.name} className="rounded-xl border border-line bg-white px-4 py-3 text-sm"><b className="text-navy">{p.name}:</b> “{p.prompt}”</li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-mute">
        The build prompt generated from the packet: <a href={`${GH}docs/IMPLEMENTATION_PROMPT.md`} className="underline">implementation prompt</a>.
      </p>

      <H id="roadmap">V2 roadmap: the next three builds</H>
      <p className="mt-2">Each one answers a pain a real person showed me. None of them is built yet.</p>
      <ol className="mt-2 space-y-3">
        {ROADMAP.map((r, i) => (
          <li key={r.build} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-warn">{i + 1} / {ROADMAP.length}</p>
            <h3 className="mt-1 font-bold text-navy">{r.build}</h3>
            <p className="mt-1 text-sm"><b>The pain:</b> {r.pain}</p>
            <p className="mt-1 text-sm"><b>What it would do:</b> {r.what}</p>
          </li>
        ))}
      </ol>

      <H id="security">Security floor</H>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {SECURITY.map((s) => <li key={s}>{s}</li>)}
      </ul>

      <p className="mt-8 text-sm text-mute">
        What real people did with it: <Link href="/dashboard" className="font-semibold text-navy underline">Dashboard</Link>. Try it with a fictional cart:{" "}
        <Link href="/product?sample=1" className="font-semibold text-navy underline">demo</Link>.
      </p>
    </article>
  );
}
