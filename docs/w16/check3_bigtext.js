// Check 3 · a realistic constraint: Rocío (Persona 1) reads on her phone with big font.
// WCAG 1.4.4 (text resized to 200%) and 1.4.10 (reflow at 320 CSS px), on the three pages a buyer sees.
const puppeteer = require("/home/claude/w15/tools/node_modules/puppeteer-core");
const OUT = "/home/claude/w16/check3/";
const BASE = process.argv[2] || "http://localhost:3016";
(async () => {
  const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", args: ["--no-sandbox", "--disable-gpu", "--hide-scrollbars"] });
  const lines = [];
  for (const [w, scale] of [[390, 1], [390, 1.5], [320, 2]]) {
    for (const path of ["/product?sample=1", "/rules", "/about"]) {
      const p = await b.newPage();
      await p.setViewport({ width: w, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      await p.setRequestInterception(true);
      p.on("request", (r) => (r.url().includes("supabase.co") ? r.respond({ status: 201, body: "" }) : r.continue()));
      await p.goto(BASE + path, { waitUntil: "networkidle0" });
      await p.addStyleTag({ content: `html{font-size:${scale * 100}% !important}` });
      await new Promise((r) => setTimeout(r, 300));
      const r = await p.evaluate((w) => {
        const vw = w;
        const over = document.documentElement.scrollWidth > vw + 1 || window.innerWidth > vw + 1;
        // text cut off: any element whose content is wider than its box and hides the rest
        const clipped = [...document.querySelectorAll("body *")].filter((e) => {
          const cs = getComputedStyle(e);
          return e.clientWidth > 2 && (cs.overflowX === "hidden" || cs.textOverflow === "ellipsis") && e.scrollWidth > e.clientWidth + 1 && e.innerText.trim();
        }).map((e) => e.tagName + ":" + e.innerText.trim().slice(0, 30));
        // anything sticking out past the right edge
        const inScroller = (e) => { for (let a = e.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
        const scrollBoxes = [...document.querySelectorAll("main *")].filter((e) => ["auto", "scroll"].includes(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).length;
        const out = [...document.querySelectorAll("main *")].filter((e) => { const b = e.getBoundingClientRect(); return b.width && b.right > vw + 1 && !inScroller(e); })
          .map((e) => e.tagName + "." + (e.className || "").toString().slice(0, 30) + ":" + (e.innerText || "").trim().slice(0, 25));
        const big = document.querySelector("[data-headline]");
        return { over, clipped, scrollBoxes, out: out.slice(0, 5), headline: big ? big.textContent : null, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
      }, w);
      const ok = !r.over && !r.clipped.length && !r.out.length;
      lines.push(`${ok ? "PASS" : "FAIL"} ${w}px · text ${scale * 100}% · ${path}${r.headline ? " · headline " + r.headline : ""}${r.scrollBoxes ? " · " + r.scrollBoxes + " data table scrolls inside its own box" : ""}${ok ? "" : " · " + JSON.stringify(r)}`);
      if (path === "/product?sample=1") {
        await p.evaluate(() => document.querySelector("[data-headline]").scrollIntoView({ block: "start" }));
        await p.evaluate(() => window.scrollBy(0, -60));
        await p.screenshot({ path: `${OUT}product_${w}_${scale * 100}.png` });
      }
      await p.close();
    }
  }
  console.log(lines.join("\n"));
  await b.close();
})();
