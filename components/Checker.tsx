"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { Category, Decision, Extraction, Flag, Item, ItemRisk, Returnable, ReturnRule } from "@/lib/types";
import { analyze, mxn, readOn } from "@/lib/engine";
import { parseMoney } from "@/lib/money";
import { exceptionsSummary, findRule, resolveRule } from "@/lib/policies";
import { mergeExtractions } from "@/lib/merge";
import { track } from "@/lib/track";
import { DEMO_EXTRACTION } from "@/lib/demo";
import { supabase } from "@/lib/supabase";
import { toRow } from "@/lib/validate";
import { signIn, useUser } from "./AuthButton";
import { freeLeft, markFreeUsed, monthKey, normalizeCode } from "@/lib/quota";
import { codeStatus, describeCode, saveCode, savedCode, type CodeStatus } from "@/lib/codes";
import { FREE_LIMIT_ON } from "@/lib/pricing";

const today = () => new Date().toISOString().slice(0, 10);
const PENDING = "byp.pending.v2";
const CATS: Category[] = ["apparel", "footwear", "accessory", "other"];

async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Couldn't read that image."))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

const num = parseMoney;

const RET: Record<Returnable, [string, string]> = {
  yes: ["returnable", "bg-ok-bg text-ok"],
  no: ["final sale", "bg-risk-bg text-risk"],
  unknown: ["not confirmed", "bg-warn-bg text-warn"],
};
const Pill = ({ r }: { r: Returnable }) => (
  <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${RET[r][1]}`}>{RET[r][0]}</span>
);

/** Week 16 · every item says why it got its pill. */
function whyText(risk: ItemRisk, rule: ReturnRule): string | null {
  const r = risk.reason;
  const store = rule.store.replace(/\s*\(fictional\)/, "");
  if (r.kind === "exception") {
    const e = rule.exceptions?.find((x) => x.id === r.exception);
    if (!e) return null;
    return e.returnable === "no" ? `${store} takes no returns on ${e.label}` : `${store}: ${e.label} ${e.condition ?? "only under a condition"}`;
  }
  if (r.kind === "unclassified") return `We can't tell if this is one of ${store}'s exceptions`;
  if (r.kind === "stale") return `${store}'s rule hasn't been re-checked in 30+ days`;
  return null;
}

/** Week 16 persona fix · the short reason shown under the headline numbers, next to the item's name. */
function shortWhy(risk: ItemRisk, rule: ReturnRule): string {
  const r = risk.reason;
  const store = rule.store.replace(/\s*\(fictional\)/, "");
  if (r.kind === "exception") {
    const e = rule.exceptions?.find((x) => x.id === r.exception);
    if (e) return e.returnable === "no" ? `${e.label}: ${store} takes no returns` : `${e.label} ${e.condition ?? "only under a condition"}`;
  }
  if (r.kind === "unclassified") return "we can't tell its category";
  if (r.kind === "stale") return "rule not re-checked in 30+ days";
  if (risk.returnable === "no") return risk.discounted ? "discounted: final sale" : `${store} takes no returns`;
  return risk.discounted ? "discounted: the store doesn't say" : "the store doesn't say";
}

const FLAG_STYLE: Record<Flag["level"], string> = {
  high: "border-risk bg-risk-bg",
  medium: "border-warn bg-warn-bg",
  info: "border-navy-2 bg-white",
};

const DECISIONS: [Decision, string][] = [
  ["wait", "I'll wait"],
  ["change_size", "I'll change the size first"],
  ["buy_anyway", "Buy anyway, my call"],
];

const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <section className={`rounded-2xl border border-line bg-white p-4 sm:p-5 ${className}`}>{children}</section>
);

export default function Checker() {
  const params = useSearchParams();
  const { user } = useUser();
  const [ex, setEx] = useState<Extraction | null>(null);
  const [edited, setEdited] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pasted, setPasted] = useState("");
  const [pastedApplied, setPastedApplied] = useState<string | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMsg, setSaveMsg] = useState("");
  // Week 14 · free/paid line. These decide HOW MANY checks, never WHAT a check says (the engine never sees them).
  const [gate, setGate] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [codeInfo, setCodeInfo] = useState<CodeStatus | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [codeBusy, setCodeBusy] = useState(false);
  const [free, setFree] = useState<number>(1);
  const resultRef = useRef<HTMLDivElement>(null);
  // Persona test (Rocío): an item whose price we couldn't read gets its price box right under the amount, and the box
  // stays there after she types, so she sees the number change where she is looking.
  const [askIds, setAskIds] = useState<string[]>([]);

  function start(e: Extraction) {
    setEx(e);
    setAskIds([]);
    setEdited(new Set());
    setDecision(null);
    setPasted("");
    setPastedApplied(null);
    setSaveState("idle");
    setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  // Fictional sample from ?sample=1, or a check restored after the Google sign-in redirect.
  useEffect(() => {
    // Week 14 mechanical-pass fix: read the free counter and any saved code BEFORE the sign-in restore below returns,
    // or the status line said "1 left" after a Google sign-in even when the free check was already used.
    setFree(freeLeft());
    const c = savedCode();
    if (c) { setCode(c); codeStatus(c).then(setCodeInfo); }
    try {
      const raw = sessionStorage.getItem(PENDING);
      if (raw) {
        const p = JSON.parse(raw) as { ex: Extraction; pasted: string | null; decision: Decision | null };
        sessionStorage.removeItem(PENDING);
        setEx(p.ex);
        setPastedApplied(p.pasted);
        setPasted(p.pasted ?? "");
        setDecision(p.decision);
        return;
      }
    } catch {}
    track("page_view", { onlyOnce: true });
    if (params.get("sample") === "1") { track("sample_used"); start({ ...DEMO_EXTRACTION, checkedAt: today() }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Week 13 fix #1: one cart can take several screenshots (up to 4). Each is read, then merged into one check.
  // Reading a screenshot returns an Extraction, or an error message for the buyer.
  async function readOne(f: File): Promise<Extraction | { error: string; noKey?: boolean }> {
    if (!f.type.startsWith("image/")) return { error: "That isn't an image. Upload a PNG or JPG screenshot of your checkout." };
    if (f.size > 15 * 1024 * 1024) return { error: "That image is too large (over 15 MB)." };
    const blob = await shrink(f);
    if (blob.size > 4 * 1024 * 1024) return { error: "The image is still over 4 MB after resizing. Try a smaller screenshot." };
    const fd = new FormData();
    fd.append("image", blob, "checkout.jpg");
    const r = await fetch("/api/extract", { method: "POST", body: fd });
    const text = await r.text();
    let j: { error?: string } & Partial<Extraction> = {};
    try {
      j = JSON.parse(text);
    } catch {
      return { error: "The reader is busy or timed out. Try again in a minute, or try the fictional sample. Your free check wasn't used." };
    }
    if (r.status === 503 && j.error === "no_key") return { error: "no_key", noKey: true };
    if (!r.ok) return { error: j.error || "Something went wrong." };
    if (!j.items?.length) return { error: "We couldn't find any products on that screenshot. Use a screenshot of the cart or payment screen, with the items visible." };
    if (!previewSet) {
      setPreview(URL.createObjectURL(blob));
      previewSet = true;
    }
    return j as Extraction;
  }
  let previewSet = false;

  async function applyCode() {
    setCodeBusy(true);
    const s = await codeStatus(codeInput);
    setCodeBusy(false);
    setCodeInfo(s);
    if (s.ok) {
      const norm = normalizeCode(codeInput)!;
      setCode(norm);
      saveCode(norm);
      setGate(false);
      setCodeInput("");
      track("code_ok");
    } else track("code_bad");
  }

  /** Which allowance pays for a NEW cart: the free check, a code, or nothing (gate). Adding screenshots to the same cart is free. */
  async function allowance(): Promise<"free" | "code" | null> {
    if (!FREE_LIMIT_ON || freeLeft() > 0) return "free";
    if (code) {
      const s = await codeStatus(code);
      setCodeInfo(s);
      if (s.ok) return "code";
    }
    return null;
  }

  async function onFiles(list: FileList | null, append: boolean) {
    setError(null);
    const files = list ? Array.from(list).slice(0, 4) : [];
    if (!files.length) return;
    let paidBy: "free" | "code" | null = null;
    if (!append || !ex || ex.source !== "screenshot") {
      paidBy = await allowance();
      if (!paidBy) {
        setGate(true);
        track("gate_shown");
        return;
      }
    }
    setBusy(true);
    track("upload_started");
    previewSet = append;
    try {
      const results = await Promise.all(files.map((f) => readOne(f).catch((e) => ({ error: e instanceof Error ? e.message : "Something went wrong." }))));
      if (results.some((r) => "noKey" in r && r.noKey)) {
        setError("The screenshot reader isn't configured on this deployment, so we loaded the SIMULATED fictional sample instead.");
        setPreview(null);
        start({ ...DEMO_EXTRACTION, checkedAt: today() });
        return;
      }
      const ok = results.filter((r): r is Extraction => !("error" in r));
      const bad = results.filter((r): r is { error: string } => "error" in r);
      if (!ok.length) {
        track("read_failed");
        setError(bad[0]?.error || "Something went wrong.");
        return;
      }
      if (bad.length) setError(`We read ${ok.length} of ${files.length} screenshots. ${bad[0].error}`);
      const merged = mergeExtractions(append && ex && ex.source === "screenshot" ? [ex, ...ok] : ok);
      track("read_ok", { ruleKnown: !!findRule(merged.store) });
      // A check is used only when a screenshot was actually read.
      if (paidBy === "free") { markFreeUsed(); setFree(freeLeft()); }
      if (paidBy === "code" && code) { codeStatus(code, true).then(setCodeInfo); track("paid_check"); }
      if (append && ex) {
        setEx(merged);
        setDecision(null);
        setSaveState("idle");
      } else start(merged);
    } finally {
      setBusy(false);
    }
  }

  const touch = (k: string) => {
    if (!edited.has(k)) track("field_edited");
    setEdited((s) => new Set(s).add(k));
    setDecision(null);
    setSaveState("idle");
  };
  const setItem = (id: string, patch: Partial<Item>, key: string) => {
    if (!ex) return;
    setEx({ ...ex, items: ex.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
    touch(`${id}.${key}`);
  };

  const rule = useMemo(
    () => (ex ? resolveRule(ex.store, ex.returnTermsVisible, pastedApplied, ex.checkedAt || today()) : null),
    [ex, pastedApplied]
  );
  const result = useMemo(() => (ex && rule ? analyze(ex, rule) : null), [ex, rule]);
  // "What we read" opens by itself when a size or price is missing, and stays open while the buyer types it
  // (Week 16 check 2: it used to snap shut after the first digit, because its open state was recomputed each render).
  const needsFix = !!ex?.items.some((i) => !i.size || i.paidPrice == null);
  const [readOpen, setReadOpen] = useState(false);
  useEffect(() => {
    if (needsFix) setReadOpen(true);
  }, [needsFix]);
  useEffect(() => {
    const miss = (ex?.items ?? []).filter((i) => i.paidPrice == null).map((i) => i.id);
    if (miss.some((id) => !askIds.includes(id))) setAskIds((a) => [...new Set([...a, ...miss])]);
  }, [ex, askIds]);

  async function save() {
    if (!ex || !result || !decision) return;
    if (!supabase) {
      setSaveState("error");
      setSaveMsg("Saving isn't configured on this deployment yet.");
      return;
    }
    if (!user) {
      try {
        sessionStorage.setItem(PENDING, JSON.stringify({ ex, pasted: pastedApplied, decision }));
      } catch {}
      signIn();
      return;
    }
    setSaveState("saving");
    const { error } = await supabase.from("byp_checks").insert(toRow(ex, result, decision));
    if (error) {
      setSaveState("error");
      setSaveMsg("We couldn't save this check. Try again in a moment.");
      console.error(error.message);
    } else { setSaveState("saved"); track("saved"); }
  }

  const st = (k: string, v: unknown) =>
    edited.has(k) ? (
      <span className="text-[11px] font-semibold text-navy-2">edited by you</span>
    ) : v == null || v === "" ? (
      <span className="text-[11px] font-semibold text-warn">not visible</span>
    ) : (
      <span className="text-[11px] text-mute">{ex?.source === "simulated" ? "" : "read"}</span>
    );

  const input = "w-full rounded-lg border border-line bg-white px-2.5 py-2 text-sm focus:border-navy focus:outline-none";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-navy sm:text-3xl">Check before you pay</h1>
        <p className="mt-1 text-mute">Upload a screenshot of your cart or payment screen. We read it and never keep the image.</p>
        <p className="mt-1 text-sm font-semibold text-ok">No account needed to check. 1 full check a month is free.</p>
      </div>

      <Card>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line px-4 py-8 text-center hover:border-navy">
          <span className="text-base font-semibold text-navy">{busy ? "Reading your checkout…" : "Upload checkout screenshots"}</span>
          <span className="text-xs text-mute">The screen with your cart and the total · any store</span>
          <span className="text-xs font-semibold text-navy-2">Long cart? Select up to 4 screenshots of the same cart.</span>
          <span className="text-xs text-mute">iPhone: side button + volume up · Android: power + volume down</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              onFiles(e.target.files, false);
              e.target.value = "";
            }}
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <button onClick={() => { setPreview(null); track("sample_used"); start({ ...DEMO_EXTRACTION, checkedAt: today() }); }} className="font-semibold text-navy underline">
            No screenshot? Try the fictional sample
          </button>
          <a href="/sample-checkout.png" download className="text-xs text-mute underline">Download a fictional checkout to upload</a>
        </div>
        {error && <p className="mt-3 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn">{error}</p>}
        {FREE_LIMIT_ON && (
          <p className="mt-3 text-xs text-mute">
            {free > 0 ? "Your free check this month: 1 left on this device." : "Free check this month: used."}
            {code && codeInfo ? <b className={codeInfo.ok ? "text-ok" : "text-warn"}> {codeInfo.ok ? "Code active. " : ""}{describeCode(codeInfo)}</b> : ""}{" "}
            <Link href="/pricing" className="underline">Plans</Link> · paying never changes the answer.
          </p>
        )}
      </Card>

      {gate && (
        <Card className="border-warn">
          <h2 className="font-bold text-navy">Your free check for {new Date(monthKey() + "-01T12:00:00").toLocaleDateString("en-US", { month: "long" })} is used on this device</h2>
          <p className="mt-1 text-sm text-mute">
            A paid check gives exactly the same answer as the free one. The fictional sample is always free.
          </p>
          {/* Week 14 persona test (Rocío, 51): "¿Código? ¿De dónde lo saco?" She quit here. The gate now says how a code is obtained. */}
          <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm">
            <li><Link href="/pricing" className="font-semibold text-navy underline">Choose a plan</Link> and tap “Request”: 4 checks for MX$60, or 30 days for MX$49.</li>
            <li>Pay the founder by bank transfer or cash. Nothing is charged on this site.</li>
            <li>You get a code by message (WhatsApp or email). Enter it here.</li>
          </ol>
          <div className="mt-3 flex gap-2">
            <input
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.slice(0, 20))}
              placeholder="BYP-XXXX-XXXX"
              autoCapitalize="characters"
              className={input}
            />
            <button onClick={applyCode} disabled={codeBusy || codeInput.trim().length < 8} className="shrink-0 rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
              {codeBusy ? "Checking…" : "Use code"}
            </button>
          </div>
          {codeInfo && !codeInfo.ok && <p className="mt-2 text-sm text-warn">{describeCode(codeInfo)}</p>}
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <Link href="/pricing" className="font-semibold text-navy underline">See plans: 4 checks for MX$60 · 30 days for MX$49</Link>
            <button onClick={() => { setGate(false); setPreview(null); track("sample_used"); start({ ...DEMO_EXTRACTION, checkedAt: today() }); }} className="text-navy underline">
              Try the fictional sample
            </button>
          </div>
        </Card>
      )}


      {ex && result && rule && (
        <div ref={resultRef} className="scroll-mt-20 space-y-4">
          {ex.source === "simulated" && (
            <p className="rounded-lg bg-navy px-3 py-2 text-center text-xs font-bold uppercase tracking-wide text-white">
              Simulated: fictional store and products, not a real reading
            </p>
          )}

          {/* Summary first: the answer must be visible right after upload (Week 10 persona-test fix). */}
          <Card className={result.moneyAtRisk > 0 ? "border-risk" : result.unpriced > 0 ? "border-warn" : "border-ok"}>
            <div className="flex items-start gap-4">
              {preview && <img src={preview} alt="Your checkout screenshot" className="h-24 w-16 shrink-0 rounded-md border border-line object-cover" />}
              <div className="min-w-0 flex-1">
                <p data-headline className={`text-[length:min(2.25rem,12vw)] leading-[1.11] font-extrabold tracking-tight ${result.moneyAtRisk > 0 ? "text-risk" : result.unpriced > 0 ? "text-warn" : "text-ok"}`}>{result.moneyAtRisk === 0 && result.unpriced > 0 ? "Price not read" : `${mxn(result.moneyAtRisk)}${result.unpriced > 0 ? " +" : ""}`}</p>
                <p className="text-sm text-mute">{result.moneyAtRisk === 0 && result.unpriced > 0 ? "we need it to count what’s at risk if the size fails" : "at risk if the size fails"}</p>
                {result.unpriced > 0 && (
                  <p className="mt-1 text-sm font-semibold text-warn">
                    + {ex.items.filter((i) => i.paidPrice == null).map((i) => `“${i.name || "an item"}”`).join(", ")}: we couldn’t read{" "}
                    {result.unpriced === 1 ? "its price, so it isn’t" : "their prices, so they aren’t"} counted yet. Type it below.
                  </p>
                )}
                {result.unread > 0 && (
                  <p className="mt-1 text-sm font-semibold text-warn">So far: part of your cart wasn’t read, so the real number may be higher.</p>
                )}
              </div>
            </div>
            {askIds.some((id) => ex.items.some((i) => i.id === id)) && (
              <div className="mt-3 space-y-2 rounded-xl bg-warn-bg p-3">
                {ex.items.filter((i) => askIds.includes(i.id)).map((it) => (
                  <label key={it.id} className="block text-sm font-semibold text-ink">
                    Price you’ll pay for “{it.name || "this item"}” (MXN)
                    <input
                      inputMode="decimal"
                      value={it.paidPrice ?? ""}
                      placeholder="Type it from your cart"
                      onChange={(e) => setItem(it.id, { paidPrice: num(e.target.value) }, "paid")}
                      className={`${input} mt-1`}
                    />
                  </label>
                ))}
              </div>
            )}
            <dl className="mt-3 divide-y divide-line text-sm">
              {([["no", "Confirmed final sale", result.finalSale], ["unknown", "Return not confirmed", result.notConfirmed]] as const).map(([r, label, amt]) => {
                const hit = result.perItem.filter((p) => p.returnable === r);
                const noPrice = (id: string) => ex.items.find((i) => i.id === id)?.paidPrice == null;
                return (
                  <div key={r} className="flex flex-wrap justify-between gap-x-3 py-1.5">
                    <dt>{label}</dt>
                    <dd className="font-bold">{hit.some((p) => noPrice(p.itemId)) ? (amt > 0 ? `${mxn(amt)} +` : <span className="text-warn">price not read</span>) : mxn(amt)}</dd>
                    {hit.length > 0 && (
                      <dd className="basis-full"><ul className="mt-0.5 space-y-0.5 text-xs text-mute">
                        {hit.slice(0, 3).map((p) => (
                          <li key={p.itemId}>
                            <span className="font-semibold text-ink">{ex.items.find((i) => i.id === p.itemId)?.name || "Item"}</span> · {shortWhy(p, rule)}
                            {noPrice(p.itemId) && <span className="font-semibold text-warn"> · price not read</span>}
                          </li>
                        ))}
                        {hit.length > 3 && <li>+ {hit.length - 3} more below</li>}
                      </ul></dd>
                    )}
                  </div>
                );
              })}
              {result.unread > 0 && (
                <div className="flex flex-wrap justify-between gap-x-3 py-1.5 text-warn"><dt>Not read from your screenshot yet</dt><dd className="font-bold">{mxn(result.unread)}</dd></div>
              )}
              <div className="flex flex-wrap justify-between gap-x-3 py-1.5 text-mute">
                <dt>You’d pay {result.amountPaidSource !== "unknown" && <span className="text-xs">({result.amountPaidSource})</span>}</dt>
                <dd>{result.amountPaid != null ? mxn(result.amountPaid) : "not visible"}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded-lg bg-paper px-3 py-2 text-sm">
              <b className="text-navy">Next step:</b> {result.nextStep}
            </p>
            {ex.source === "screenshot" && (
              <label className={`mt-3 block cursor-pointer rounded-lg border border-dashed px-3 py-2 text-center text-sm font-semibold ${result.unread > 0 ? "border-warn text-warn" : "border-line text-navy"} hover:bg-paper`}>
                {busy ? "Reading…" : "+ Add another screenshot of this cart"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    onFiles(e.target.files, true);
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </Card>

          {result.flags.length > 0 && (
            <Card>
              <h2 className="font-bold text-navy">What’s pushing this purchase</h2>
              <ul className="mt-3 space-y-2">
                {result.flags.map((f) => (
                  <li key={f.id} className={`rounded-lg border-l-4 px-3 py-2 text-sm ${FLAG_STYLE[f.level]}`}>
                    <b className="block">{f.title}</b>
                    <span className="text-mute">{f.detail}</span>
                    <span className="mt-1 block font-semibold text-navy">Next step: {f.nextStep}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className="font-bold text-navy">Your call</h2>
            <p className="text-sm text-mute">We never place an order and never tell you what to buy.</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {DECISIONS.map(([d, label]) => (
                <button
                  key={d}
                  onClick={() => { setDecision(d); setSaveState("idle"); track(`decision_${d}`, { ruleKnown: rule?.status === "advertised" }); }}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold ${decision === d ? "border-navy bg-navy text-white" : "border-navy text-navy hover:bg-paper"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {decision && (
              <div className="mt-4 rounded-xl bg-paper p-3 text-sm">
                {saveState === "saved" ? (
                  <p>Saved. <Link href="/history" className="font-semibold text-navy underline">See my history</Link></p>
                ) : (
                  <>
                    <p className="text-mute">
                      {user
                        ? "Save this check to your private history. We save the item names, sizes, prices, result and your choice. Never the screenshot."
                        : "Want to keep this? Sign in with Google to save it to a private history only you can see. We never save the screenshot."}
                    </p>
                    <button
                      onClick={save}
                      disabled={saveState === "saving"}
                      className="mt-2 rounded-lg bg-navy px-4 py-2 font-semibold text-white disabled:opacity-50"
                    >
                      {saveState === "saving" ? "Saving…" : user ? "Save to my history" : "Sign in with Google to save"}
                    </button>
                    {saveState === "error" && <p className="mt-2 text-warn">{saveMsg}</p>}
                  </>
                )}
              </div>
            )}
          </Card>
          <Card>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-bold text-navy">{rule.store}: return rule</h2>
              <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${rule.status === "advertised" ? "bg-paper text-navy" : "bg-warn-bg text-warn"}`}>
                {rule.status === "advertised" ? "advertised · the store’s own words" : "unverified"}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              <div>Full-price items <Pill r={rule.regularReturnable} /></div>
              <div>Discounted items <Pill r={rule.discountedReturnable} /></div>
            </div>
            {(rule.windowDays || rule.costNote) && (
              <p className="mt-2 text-sm">{rule.windowDays ? `${rule.windowDays} days. ` : ""}{rule.costNote}</p>
            )}
            {exceptionsSummary(rule) && (
              <p className="mt-2 rounded-lg bg-risk-bg px-3 py-2 text-sm">
                <b className="text-risk">Exceptions:</b> {exceptionsSummary(rule)}
                <span className="block text-xs text-mute">Read {readOn(rule.exceptionsCheckedAt ?? rule.checkedAt)}. Items in these categories never count as protected.</span>
              </p>
            )}
            <p className="mt-2 text-sm text-mute">{rule.note}</p>
            <p className="mt-2 text-xs text-mute">
              Source:{" "}
              {rule.sourceUrl ? <a href={rule.sourceUrl} target="_blank" rel="noreferrer" onClick={() => track("policy_link_opened")} className="underline">{rule.source}</a> : rule.source} · checked {rule.checkedAt}
            </p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-semibold text-navy">Have the store’s policy text? Paste it</summary>
              <textarea
                value={pasted}
                onChange={(e) => setPasted(e.target.value.slice(0, 3000))}
                rows={3}
                maxLength={3000}
                placeholder="e.g. Los artículos en promoción no aceptan devoluciones."
                className={`${input} mt-2`}
              />
              <button
                onClick={() => { if (pasted.trim().length >= 15) track("policy_pasted"); setPastedApplied(pasted.trim().length >= 15 ? pasted.trim() : null); setDecision(null); setSaveState("idle"); }}
                className="mt-2 rounded-lg border border-navy px-3 py-1.5 text-sm font-semibold text-navy"
              >
                Read this policy
              </button>
              <p className="mt-1 text-xs text-mute">We look for explicit wording only. Read it yourself too.</p>
            </details>
          </Card>


          <Card>
            <details open={readOpen} onToggle={(e) => setReadOpen(e.currentTarget.open)}>
            <summary onClick={() => track("details_opened", { onlyOnce: true })} className="cursor-pointer font-bold text-navy">
              What we read: {ex.items.length} item{ex.items.length === 1 ? "" : "s"}{" "}
              <span className="text-sm font-normal text-mute">· tap to check or fix</span>
            </summary>
            <label className="mt-3 block text-xs text-mute">
              Store {st("store", ex.store)}
              <input
                value={ex.store ?? ""}
                maxLength={80}
                onChange={(e) => { setEx({ ...ex, store: e.target.value.slice(0, 80) || null }); touch("store"); }}
                className={input}
              />
            </label>
            <div className="mt-3 space-y-3">
              {ex.items.map((it) => {
                const risk = result.perItem.find((p) => p.itemId === it.id)!;
                return (
                  <div key={it.id} className="rounded-xl border border-line bg-paper p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-mute">{risk.discounted ? "discounted" : "full price"} · {it.paidPrice == null ? "price not read" : mxn(risk.amount)}</span>
                      <Pill r={risk.returnable} />
                    </div>
                    {whyText(risk, rule) && (
                      <p className={`mt-1 text-xs font-semibold ${risk.returnable === "no" ? "text-risk" : "text-warn"}`}>{whyText(risk, rule)}</p>
                    )}
                    <label className="mt-2 block text-xs text-mute">
                      Item {st(`${it.id}.name`, it.name)}
                      <input value={it.name} maxLength={120} onChange={(e) => setItem(it.id, { name: e.target.value.slice(0, 120) }, "name")} className={input} />
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <label className="text-xs text-mute">
                        Size {st(`${it.id}.size`, it.size)}
                        <input value={it.size} maxLength={20} onChange={(e) => setItem(it.id, { size: e.target.value.slice(0, 20) }, "size")} className={input} />
                      </label>
                      <label className="text-xs text-mute">
                        Price you pay (MXN) {st(`${it.id}.paid`, it.paidPrice)}
                        <input inputMode="decimal" value={it.paidPrice ?? ""} onChange={(e) => setItem(it.id, { paidPrice: num(e.target.value) }, "paid")} className={input} />
                      </label>
                      <label className="text-xs text-mute">
                        Before discount {st(`${it.id}.list`, it.listPrice)}
                        <input inputMode="decimal" value={it.listPrice ?? ""} onChange={(e) => setItem(it.id, { listPrice: num(e.target.value) }, "list")} className={input} />
                      </label>
                      <label className="text-xs text-mute">
                        Qty
                        <input
                          inputMode="numeric"
                          value={it.qty}
                          onChange={(e) => setItem(it.id, { qty: Math.min(50, Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1)) }, "qty")}
                          className={input}
                        />
                      </label>
                    </div>
                    <label className="mt-2 block text-xs text-mute">
                      Type
                      <select value={it.category} onChange={(e) => setItem(it.id, { category: e.target.value as Category }, "cat")} className={input}>
                        {CATS.map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </label>
                    {(rule.exceptions?.length ?? 0) > 0 && (
                      <label className="mt-2 block text-xs text-mute">
                        Store exception {edited.has(`${it.id}.exception`) && <span className="text-[11px] font-semibold text-navy-2">edited by you</span>}
                        <select
                          value={it.exception === undefined ? "" : it.exception === null ? "none" : it.exception}
                          onChange={(e) => {
                            const v = e.target.value;
                            setItem(it.id, { exception: v === "" ? undefined : v === "none" ? null : v }, "exception");
                          }}
                          className={input}
                        >
                          <option value="">
                            Auto: {risk.reason.kind === "exception" && it.exception === undefined
                              ? `${rule.exceptions!.find((x) => risk.reason.kind === "exception" && x.id === risk.reason.exception)?.label ?? "matched"} (matched by name)`
                              : "none matched"}
                          </option>
                          {rule.exceptions!.map((x) => (
                            <option key={x.id} value={x.id}>{x.label.charAt(0).toUpperCase() + x.label.slice(1)}</option>
                          ))}
                          <option value="none">None of these</option>
                        </select>
                      </label>
                    )}
                  </div>
                );
              })}
            </div>
            {ex.discountCodes.length > 0 && (
              <div className="mt-3 text-xs text-mute">
                Discount codes read {edited.has("codes") && <span className="text-[11px] font-semibold text-navy-2">edited by you</span>}
                <div className="mt-1 flex flex-wrap gap-2">
                  {ex.discountCodes.map((c) => (
                    <span key={c} className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 font-semibold text-navy">
                      {c}
                      <button
                        aria-label={`Remove code ${c}`}
                        onClick={() => { setEx({ ...ex, discountCodes: ex.discountCodes.filter((x) => x !== c) }); touch("codes"); }}
                        className="px-1 text-mute hover:text-risk"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <p className="mt-1">Remove a code only if it isn’t on your checkout.</p>
              </div>
            )}
            </details>
          </Card>

        </div>
      )}
    </div>
  );
}
