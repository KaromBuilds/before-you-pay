import Link from "next/link";
import { NEXT_TEST, NOT_COUNTED, REACHED, ROWS, RULES_READ, TARGET_USERS, UPDATED, W13_SESSIONS } from "@/lib/activity";
import { received, tally } from "@/lib/evidence";

export const metadata = { title: "Dashboard — Before You Pay" };

// Week 17 · the activity dashboard. Every number is computed from the evidence files (lib/activity.ts, lib/evidence.ts,
// the rule table). Nothing is typed in by hand here, and nothing simulated is counted.
const t = tally();
const TILES: { label: string; value: string; note: string }[] = [
  { label: "Real people reached", value: `${REACHED.min}–${REACHED.max}`, note: `Target ${TARGET_USERS}. A range, because the logs record roles, not names.` },
  { label: "Ran a check on a real cart", value: String(W13_SESSIONS.length), note: "Seen in the anonymous event log, not self-reported." },
  { label: "Paid", value: String(t.paid), note: `MX$${received()} in total. A signal, not recurring demand.` },
  { label: "Came back", value: "0", note: "No second visit documented yet." },
];

export default function Dashboard() {
  return (
    <article className="max-w-2xl text-[15px] leading-relaxed">
      <p className="text-xs font-semibold uppercase text-mute">Week 17 · updated {UPDATED}</p>
      <h1 className="mt-1 text-3xl font-extrabold text-navy">Dashboard</h1>
      <p className="mt-2 text-mute">
        What real people did with Before You Pay, recorded by role and never by name. Outreach, use, repeat use and payment are counted
        separately, because a message opened is not a check run, and a “yes” is not money.
      </p>

      <section aria-label="Headline numbers" className="mt-5 grid grid-cols-2 gap-3">
        {TILES.map((x) => (
          <div key={x.label} className="rounded-2xl border border-line bg-white p-4">
            <p className="text-xs font-semibold uppercase text-mute">{x.label}</p>
            <p className="mt-1 text-3xl font-extrabold text-navy">{x.value}</p>
            <p className="mt-1 text-xs text-mute">{x.note}</p>
          </div>
        ))}
      </section>

      <p className="mt-3 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn">
        <b>Below target.</b> {REACHED.min}–{REACHED.max} real people against a target of {TARGET_USERS}, and only {W13_SESSIONS.length} ran the
        checker on a real cart. Every pricing and WhatsApp contact already knew me, so politeness is a real risk. The next test is below.
      </p>

      <h2 className="mt-8 text-xl font-bold text-navy">Every recorded number</h2>
      <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-paper text-xs uppercase text-mute">
            <tr><th className="px-3 py-2">Stage</th><th className="px-3 py-2">What</th><th className="px-3 py-2">Count</th><th className="px-3 py-2">When</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {ROWS.map((r) => (
              <tr key={r.what}>
                <td className="px-3 py-2 font-semibold text-navy">{r.stage}</td>
                <td className="px-3 py-2">{r.what}<span className="block text-xs text-mute">{r.source}</span></td>
                <td className="px-3 py-2 font-semibold">{r.value}</td>
                <td className="px-3 py-2 whitespace-nowrap text-mute">{r.date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-xl font-bold text-navy">Logged, never counted</h2>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {NOT_COUNTED.map((x) => <li key={x}>{x}</li>)}
      </ul>

      <h2 className="mt-8 text-xl font-bold text-navy">Rules: when each was last read</h2>
      <ul className="mt-2 space-y-1">
        {RULES_READ.map((r) => (
          <li key={r.store} className="flex flex-wrap justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm">
            <span className="font-semibold text-navy">{r.store}</span>
            <span className="text-mute">read {r.checkedAt} · {r.status}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-mute">A rule nobody re-reads in 30 days stops counting as returnable on its own.</p>

      <section className="mt-8 rounded-2xl border border-navy bg-white p-5">
        <p className="text-xs font-semibold uppercase text-mute">The next test</p>
        <p className="mt-1">{NEXT_TEST.test}</p>
        <p className="mt-2"><b>I was wrong about the need if:</b> {NEXT_TEST.wrongIf}</p>
      </section>

      <p className="mt-6 text-sm text-mute">
        How it was built and what comes next: <Link href="/docs" className="font-semibold text-navy underline">Docs</Link>. The anonymous event log stores
        no names, screenshots, prices or store names; see <Link href="/privacy" className="underline">Privacy</Link>.
      </p>
    </article>
  );
}
