"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Excel-style column filters: a ⏷ at the end of a column heading opens a
 * list of that column's values with tick boxes; only ticked values show.
 *
 *   const { filtered, filterBtn } = useColumnFilters(rows, { status: (r) => r.status });
 *   <th>Status {filterBtn("status")}</th>
 * Keys without a getter read row.data[key], then row[key].
 */
const BLANK = "(Blank)";
const text = (v) => (v == null || v === "" || (Array.isArray(v) && !v.length) ? BLANK : Array.isArray(v) ? v.join(", ") : String(v));

export function useColumnFilters(rows, getters = {}) {
  const [sel, setSel] = useState({});   // key → Set of shown values (absent = all)
  const get = (key) => getters[key] || ((r) => r?.data?.[key] ?? r?.[key]);
  const filtered = useMemo(() => {
    const keys = Object.keys(sel).filter((k) => sel[k]);
    if (!keys.length || !rows) return rows;
    return rows.filter((r) => keys.every((k) => sel[k].has(text(get(k)(r)))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sel]);
  const filterBtn = (key) => (
    <ColumnFilterButton key={`f-${key}`} active={!!sel[key]}
      values={() => {
        // Choices: values in the rows the other filters leave
        const others = (rows || []).filter((r) => Object.keys(sel).every((k) => k === key || !sel[k] || sel[k].has(text(get(k)(r)))));
        const counts = new Map();
        others.forEach((r) => { const v = text(get(key)(r)); counts.set(v, (counts.get(v) || 0) + 1); });
        return [...counts.entries()].sort(([a], [b]) => (a === BLANK) - (b === BLANK) || a.localeCompare(b, "en", { numeric: true }));
      }}
      selected={sel[key]}
      onChange={(set) => setSel((m) => ({ ...m, [key]: set }))} />
  );
  return { filtered, filterBtn, anyFilter: Object.values(sel).some(Boolean), clearFilters: () => setSel({}) };
}

function ColumnFilterButton({ active, values, selected, onChange }) {
  const [open, setOpen] = useState(null);   // { top, left, list }
  const [q, setQ] = useState("");
  const btn = useRef(null), pop = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!pop.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(null); };
    const shut = () => setOpen(null);
    document.addEventListener("mousedown", close);
    window.addEventListener("resize", shut);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("resize", shut); };
  }, [open]);

  const toggle = (e) => {
    e.stopPropagation();
    if (open) return setOpen(null);
    const r = btn.current.getBoundingClientRect();
    setQ("");
    setOpen({ top: r.bottom + 4, left: Math.max(8, Math.min(r.right - 250, window.innerWidth - 266)), list: values() });
  };
  const all = open ? open.list.map(([v]) => v) : [];
  const shown = (v) => !selected || selected.has(v);
  const flip = (v) => {
    const next = new Set(selected || all);
    next.has(v) ? next.delete(v) : next.add(v);
    onChange(next.size === all.length ? undefined : next);
  };
  const list = open ? open.list.filter(([v]) => !q || v.toLowerCase().includes(q.toLowerCase())) : [];

  return (
    <>
      <button ref={btn} type="button" className={`colfilter ${active ? "on" : ""}`} title="Filter this column" onClick={toggle}>⏷</button>
      {open && createPortal(
        <div ref={pop} className="colpop" style={{ top: open.top, left: open.left }} onClick={(e) => e.stopPropagation()}>
          {open.list.length > 8 && <input className="colsearch" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />}
          <div className="colacts">
            <button type="button" onClick={() => onChange(undefined)}>Select all</button>
            <button type="button" onClick={() => onChange(new Set())}>Clear</button>
          </div>
          <div className="collist">
            {list.map(([v, n]) => (
              <label key={v}>
                <input type="checkbox" checked={shown(v)} onChange={() => flip(v)} />
                <span className="cv">{v}</span><span className="cn">{n}</span>
              </label>
            ))}
            {!list.length && <div style={{ color: "var(--faint)", fontSize: 12, padding: 6 }}>No values</div>}
          </div>
        </div>, document.body)}
    </>
  );
}
