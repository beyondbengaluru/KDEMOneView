const FY = { start: "2026-04-01", end: "2027-03-31" };

export const clamp = (n) => Math.max(0, Math.min(1, n || 0));
export const fmt = (n) => {
  const x = Number(n) || 0;
  return x >= 1000 ? x.toLocaleString("en-IN") : String(x);
};
export const fyElapsed = () => {
  const s = +new Date(FY.start), e = +new Date(FY.end), t = Date.now();
  return clamp((t - s) / (e - s));
};
export const pctOf = (cur, target) => clamp(Number(cur) / (Number(target) || 1));

export function paceOf(progress) {
  const gap = progress - fyElapsed();
  if (gap >= 0.05) return { label: "Ahead", color: "var(--good)" };
  if (gap <= -0.12) return { label: "Catching up", color: "var(--warn)" };
  return { label: "On track", color: "var(--good)" };
}

export function verticalProgress(kpis) {
  if (!kpis?.length) return 0;
  return kpis.reduce((s, k) => s + pctOf(k.current, k.target), 0) / kpis.length;
}

export const todayISO = () => new Date().toISOString().slice(0, 10);
export const monthName = (y, m) =>
  new Date(y, m, 1).toLocaleString("en-IN", { month: "long", year: "numeric" });

// "leap_lab-GTC_facilitiesList (final).docx" → "Leap Lab GTC Facilities List (final)"
// Dashes, underscores and dots become spaces, joined words are split, and
// every word starts with a capital (the rest of the word is left alone,
// so GTC or MoM stay as typed).
export const prettyName = (name) => {
  let t = String(name || "");
  try { t = decodeURIComponent(t); } catch { /* keep as is */ }
  t = t.replace(/[_\-\u2010-\u2015\u2212.]+/g, " ")
    .replace(/([a-z\d])([A-Z][a-z])/g, "$1 $2").replace(/([A-Za-z])(\d{3,})/g, "$1 $2")
    .replace(/\s+/g, " ").trim();
  return t.replace(/(^|[\s(\["\u201c\u2018])([a-z])/g, (m, a, b) => a + b.toUpperCase());
};

// Storage keys accept only plain ASCII letters, digits and a few symbols —
// a file called "LEAP Lab + GTC – Facilities List.docx" (en dash) used to be
// refused as "Invalid key". Uploads keep a readable name (prettyName), with
// accents dropped and anything storage refuses turned into a space.
export const safeName = (name) => {
  const raw = String(name || "file");
  const ext = (raw.match(/\.([A-Za-z0-9]{1,8})$/) || [])[1];
  const base = ext ? raw.slice(0, -(ext.length + 1)) : raw;
  const s = prettyName(base.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""))
    .replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[^\w!*'() &$@=;:+,]/g, " ")
    .replace(/\s+/g, " ").trim();
  // A name in another script (e.g. Kannada) leaves nothing readable: give it a unique one
  const body = /[A-Za-z0-9]/.test(s) ? s : `File ${Date.now()}`;
  return ext ? `${body}.${ext.toLowerCase()}` : body;
};

// Financial-year quarter (Apr–Jun = Q1 … Jan–Mar = Q4)
export const fyQuarter = (d = new Date()) => `Q${Math.floor(((d.getMonth() + 9) % 12) / 3) + 1}`;
