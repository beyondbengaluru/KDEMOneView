"use client";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, Settings2, Trash2, X } from "lucide-react";
import { supabase, fetchAll } from "@/lib/supabase";
import { useApp } from "@/lib/ctx";
import {
  VERTICALS, BB_CLUSTERS, CLUSTER_TABS, BB_SECTIONS, CUSTOM_COL_TYPES, GTC_SITES,
  customSection, cShort, inBB, jobsTotal, isLanded, gtcCluster, taskCategory,
} from "@/lib/schemas";
import { fmt } from "@/lib/util";
import Counters from "./Counters";
import DataTable from "./DataTable";
import PolicyHub from "./PolicyHub";
import EventsTable from "./EventsTable";
import TasksPanel from "./TasksPanel";
import ProposalsBoard from "./ProposalsBoard";
import ContactsDirectory from "./ContactsDirectory";
import AwarenessGallery from "./AwarenessGallery";
import { useSort } from "@/lib/sort";
import Modal from "./Modal";
import Attachments from "./Attachments";

const srcOf = (t) => t.sources || [{ vertical: t.home, tab: t.key }];
const matches = (sec, r) =>
  srcOf(sec.tabDef).some((s) => s.vertical === r.vertical && s.tab === r.tab && (!s.filter || s.filter(r.data || {}))) &&
  (!sec.tabDef.filter || sec.tabDef.filter(r.data || {}));
const statOf = (sec, rows) => rows.length;
// Cluster boxes and headings: in this order; jobs add up from the jobs
// entered on each new / expanded company
const GLANCE = ["new", "expansions", "jobs", "dcs", "pipeline", "awareness"];
const jobsIn = (mirror, pred) => jobsTotal((mirror || [])
  .filter((r) => r.tab === "gccs" && isLanded(r.data || {}) && pred(r.data || {})).map((r) => r.data));
const fmtJobs = (j) => `${fmt(j.n)}${j.approx ? "+" : ""}`;

export default function BBView() {
  const v = VERTICALS.bb;
  const { fy, canWrite, profile } = useApp();
  // A cluster head lands on their own cluster; the other tabs stay one click away
  const homeTab = profile?.role === "cluster_head" && CLUSTER_TABS.includes(profile.cluster) ? profile.cluster : "overview";
  const searchParams = useSearchParams();
  const urlTab = searchParams.get("tab");
  const urlSec = searchParams.get("sec");
  // Proposals now sit at the top of "All clusters"; keep old links working
  const [tab, setTab] = useState(urlTab === "proposals" ? "all" : urlTab || homeTab);
  const [focus, setFocus] = useState(urlSec || null);
  // Strategic tab: section (gtc / dcs / initiatives / tasks), GTC site, task to open
  const [strat, setStrat] = useState({ sub: "gtc", site: GTC_SITES[0], task: null });
  useEffect(() => { if (urlTab) setTab(urlTab === "proposals" ? "all" : urlTab); if (urlSec) setFocus(urlSec); }, [urlTab, urlSec]);

  const [mirror, setMirror] = useState(null);
  const [defs, setDefs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [revealed, setRevealed] = useState({});   // scope → section keys shown while empty
  const [editDef, setEditDef] = useState(null);   // custom section being created / edited

  const load = useCallback(async () => {
    const tabs = [...new Set(BB_SECTIONS.flatMap((s) => srcOf(s.tabDef).map((x) => x.tab)))];
    const [r, d, t] = await Promise.all([
      fetchAll(() => supabase.from("records").select("id,vertical,tab,data").eq("fy", fy)
        .or(`tab.in.(${tabs.join(",")}),tab.like.cs_*`)),
      supabase.from("records").select("id,vertical,data,created_at")
        .eq("vertical", "bb").eq("tab", "bb_sections").order("created_at"),
      fetchAll(() => supabase.from("tasks").select("id,title,topic,cluster,gtc,status,parent_id,sort_order,visibility").eq("vertical", "bb")),
    ]);
    setMirror(r.data || []); setDefs(d.data || []); setTasks(t.data || []);
  }, [fy]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const ch = supabase.channel("bb-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "records" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, load)
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [load]);

  const sections = useMemo(() => [...BB_SECTIONS, ...defs.map(customSection)], [defs]);
  const statFor = useCallback((sec, pred) =>
    statOf(sec, (mirror || []).filter((r) => matches(sec, r) && pred(r.data || {}))), [mirror]);

  const reveal = (scope, key) => setRevealed((m) => ({ ...m, [scope]: [...new Set([...(m[scope] || []), key])] }));
  const jumpTo = (scope, key) => { setTab(scope); setFocus(key); };

  const glance = useMemo(() => {
    const byKey = Object.fromEntries(sections.map((s) => [s.key, s]));
    const out = {};
    CLUSTER_TABS.forEach((c) => {
      out[c] = {
        stats: GLANCE.map((k) => {
          if (k === "jobs") { const j = jobsIn(mirror, (d) => d.cluster === c); return ["Jobs", j.n, "new", fmtJobs(j)]; }
          return [byKey[k].label, statFor(byKey[k], (d) => d.cluster === c), k];
        }),
        companies: ["new", "expansions", "pipeline"].reduce((a, k) => a + statFor(byKey[k], (d) => d.cluster === c), 0),
        openTasks: tasks.filter((t) => !t.parent_id && t.cluster === c && t.status !== "done").length,
      };
    });
    return out;
  }, [sections, statFor, tasks, mirror]);

  const canManage = canWrite("bb");
  const STRAT_SUB = { GTC: "gtc", "Data centres": "dcs", "New initiatives": "initiatives", Strategic: "tasks" };
  const openInitiative = (t) => {
    const sub = STRAT_SUB[taskCategory(t)] || "tasks";
    setStrat({ sub, site: t.gtc || (sub === "gtc" ? GTC_SITES.find((g) => gtcCluster(g) === t.cluster) || GTC_SITES[0] : strat.site), task: t.id });
    setTab("strategic");
    window.scrollTo({ top: 0 });
  };
  const sectionProps = {
    sections, mirror, revealed, reveal, focus, clearFocus: () => setFocus(null),
    color: v.color, canManage, statFor, onNewSection: () => setEditDef({}), onEditSection: setEditDef,
  };

  return (
    <>
      <div className="card pad" style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", borderLeft: `4px solid ${v.color}` }}>
        <div style={{ fontFamily: "var(--display)", fontSize: 21, fontWeight: 700 }}>{v.name}</div>
      </div>

      <div className="tabbar">
        <button className={`tab ${tab === "overview" ? "on" : ""}`} onClick={() => setTab("overview")}>Overview</button>
        <button className={`tab ${tab === "all" ? "on" : ""}`} onClick={() => setTab("all")}>All clusters</button>
        {CLUSTER_TABS.map((c) => (
          <button key={c} className={`tab ${tab === c ? "on" : ""}`} onClick={() => setTab(c)}>
            {cShort(c)} {glance[c]?.companies ? <span className="count">{glance[c].companies}</span> : null}
          </button>
        ))}
        <button className={`tab ${tab === "policies" ? "on" : ""}`} onClick={() => setTab("policies")}>Policies</button>
        <button className={`tab ${tab === "database" ? "on" : ""}`} onClick={() => setTab("database")}>Database</button>
        <button className={`tab ${tab === "strategic" ? "on" : ""}`} onClick={() => setTab("strategic")}>Strategic</button>
      </div>

      {tab === "overview" && (
        <>
          <Counters vertical="bb" color={v.color} onJump={(n) => jumpTo("all", n.sec)} />
          <div className="section-title">Clusters</div>
          <div className="vgrid">
            {CLUSTER_TABS.map((c) => {
              const g = glance[c];
              return (
                <div key={c} className="card kpi" style={{ borderTop: `3px solid ${v.color}` }} onClick={() => setTab(c)}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{c}</div>
                  {/* Same six numbers, same 3 × 2 layout, for every cluster */}
                  <div className="glance">
                    {g.stats.filter(([, n]) => n).map(([l, n, k, shown]) => (
                      <button key={l} onClick={(e) => { e.stopPropagation(); jumpTo(c, k); }}>
                        <div className="gn">{shown || fmt(n)}</div>
                        <div className="gl">{l}</div>
                      </button>
                    ))}
                  </div>
                  {g.openTasks > 0 && <div style={{ fontSize: 11.5, color: "var(--faint)" }}>{g.openTasks} open tasks</div>}
                </div>
              );
            })}
          </div>
          <TasksPanel vertical="bb" title="Tasks" />
        </>
      )}

      {tab === "all" && (
        <>
          <SectionHead title="All clusters" {...sectionProps} scope="all" pred={inBB} />
          <ProposalsBoard vertical="bb" accentColor={v.color} includeMirrors initiatives={tasks} onOpenInitiative={openInitiative} />
          <Sections {...sectionProps} scope="all" />
        </>
      )}

      {CLUSTER_TABS.includes(tab) && (
        <>
          <SectionHead title={tab} {...sectionProps} scope={tab} pred={(d) => d.cluster === tab} facts />
          <ProposalsBoard key={`p-${tab}`} vertical="bb" accentColor={v.color} clusterFilter={tab} includeMirrors
            initiatives={tasks} onOpenInitiative={openInitiative} />
          <Sections key={`s-${tab}`} {...sectionProps} scope={tab} cluster={tab} />
          <EventsTable vertical="mkt" clusterFilter={tab} title={`${cShort(tab)} events`} />
          <TasksPanel vertical="bb" cluster={tab} title={`${cShort(tab)} tasks`} />
        </>
      )}

      {tab === "policies" && (
        <PolicyHub vertical="bb" hub={v.tabs[0]} accentColor={v.color}
          extraFilter={(d) => !d.cluster || BB_CLUSTERS.includes(d.cluster)}
          registrationsExtra={<KitsRegistered mirror={mirror} onOpen={(r) =>
            jumpTo(CLUSTER_TABS.includes(r.data.cluster) ? r.data.cluster : "all", r.data.kind === "Expansion" ? "expansions" : "new")} />} />
      )}

      {tab === "database" && <ContactsDirectory vertical="bb" accentColor={v.color} />}

      {tab === "strategic" && (
        <Strategic strat={strat} setStrat={setStrat} sections={sections} tasks={tasks} color={v.color} mirror={mirror} />
      )}

      {editDef && (
        <CustomSectionModal row={editDef.id ? editDef : null} cluster={CLUSTER_TABS.includes(tab) ? tab : null}
          onClose={() => setEditDef(null)}
          onSaved={(key) => { setEditDef(null); load(); if (key) reveal(CLUSTER_TABS.includes(tab) ? tab : "all", key); }} />
      )}
    </>
  );
}

/** Title row: cluster name, a few headline numbers, and the "Add section" menu. */
function SectionHead({ title, scope, pred, facts, sections, statFor, revealed, reveal, canManage, onNewSection, mirror }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);
  const shown = (s) => statFor(s, pred) > 0 || (revealed[scope] || []).includes(s.key);
  const hidden = sections.filter((s) => !shown(s));
  const headline = facts
    ? GLANCE.map((k) => {
        if (k === "jobs") { const j = jobsIn(mirror, pred); return ["Jobs", j.n, fmtJobs(j)]; }
        const s = sections.find((x) => x.key === k); return [s.label, statFor(s, pred)];
      }).filter(([, n]) => n)
    : [];

  return (
    <div className="sechead">
      <h2>{title}</h2>
      {headline.length > 0 && (
        <div className="facts">
          {headline.map(([l, n, shown]) => <span key={l}><b>{shown || fmt(n)}</b> {l.toLowerCase()}</span>)}
        </div>
      )}
      {canManage && (
        <div className="dropwrap" ref={ref}>
          <button className="btn sm" onClick={() => setOpen((o) => !o)}><Plus size={13} /> Add section</button>
          {open && (
            <div className="dropmenu">
              {hidden.length > 0 && <div className="dlabel">Show a section</div>}
              {hidden.map((s) => (
                <button key={s.key} className="menuitem" onClick={() => { reveal(scope, s.key); setOpen(false); }}>
                  {s.label}{s.custom && <span className="n">custom</span>}
                </button>
              ))}
              {hidden.length > 0 && <div style={{ borderTop: "1px solid var(--line)", margin: "6px 0" }} />}
              <button className="menuitem" onClick={() => { setOpen(false); onNewSection(); }}>
                <Plus size={14} /> New section with your own columns…
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** The sections, in order. Empty ones stay hidden unless picked from "Add section". */
function Sections({ scope, cluster, sections, mirror, revealed, focus, clearFocus, reveal, color, canManage, statFor, onEditSection }) {
  const pred = cluster ? (d) => d.cluster === cluster : inBB;

  // Jumped here from a tile: make sure the section is visible, then scroll to it.
  useEffect(() => {
    if (!focus || !mirror) return;
    const target = sections.find((s) => s.key === focus);
    if (target && statFor(target, pred) === 0) reveal(scope, focus);
    // Tables above the target keep loading and push it down, so keep it in view
    // until the page settles — unless the person starts scrolling themselves.
    let stop = false;
    const cancel = () => { stop = true; };
    const go = (smooth) => !stop && document.getElementById(`bbsec-${focus}`)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    const timers = [150, 600, 1100, 1700, 2400].map((ms, i) => setTimeout(() => go(i === 0), ms));
    timers.push(setTimeout(clearFocus, 2600));
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    window.addEventListener("keydown", cancel);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("wheel", cancel); window.removeEventListener("touchmove", cancel); window.removeEventListener("keydown", cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, mirror === null]);

  if (!mirror) return <div className="loadingrow">Loading…</div>;
  const visible = sections.filter((s) => statFor(s, pred) > 0 || (revealed[scope] || []).includes(s.key) || focus === s.key);
  if (!visible.length)
    return <div className="card empty">Nothing tracked here yet. Use “Add section” to start one.</div>;

  return visible.map((s) => s.key === "awareness" ? (
    <AwarenessGallery key={`${scope}-aw`} id="bbsec-awareness" className={focus === s.key ? "flash" : ""}
      rows={mirror.filter((r) => r.vertical === "bb" && r.tab === "awareness" && pred(r.data || {}))}
      cluster={cluster} color={color} />
  ) : (
    <DataTable key={`${scope}-${s.key}`} id={`bbsec-${s.key}`} className={focus === s.key ? "flash" : ""}
      pageVertical="bb" tabDef={s.tabDef} accentColor={color} title={s.label}
      defaults={{ ...(s.defaults || {}), ...(cluster ? { cluster } : {}) }}
      hideCols={cluster ? ["cluster"] : []}
      extraFilter={pred}
      headExtra={s.custom && canManage ? (
        <button className="btn sm ghost" title="Edit section" onClick={() => onEditSection({ id: s.defId, data: s.def })}>
          <Settings2 size={13} />
        </button>
      ) : null} />
  ));
}

const slug = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30) || "col";

/** Create or edit a custom section: its name and the columns it needs. */
function CustomSectionModal({ row, cluster, onClose, onSaved }) {
  const { notify, profile } = useApp();
  const init = row?.data || {};
  const [name, setName] = useState(init.name || "");
  const [hasContact, setHasContact] = useState(!!init.hasContact);
  const [cols, setCols] = useState(() => (init.columns?.length ? init.columns : [
    { key: "", label: "Name", type: "text" },
    { key: "", label: "Notes", type: "textarea" },
  ]).map((c) => ({ ...c, options: Array.isArray(c.options) ? c.options.join(", ") : c.options || "" })));
  const [busy, setBusy] = useState(false);
  const set = (i, k, val) => setCols((cs) => cs.map((c, j) => (j === i ? { ...c, [k]: val } : c)));

  async function save() {
    if (!name.trim()) return notify("Give the section a name");
    const named = cols.filter((c) => c.label.trim());
    if (!named.length) return notify("Add at least one column");
    const used = new Set(["cluster"]);
    const columns = named.map((c) => {
      let key = c.key || slug(c.label);
      while (used.has(key)) key = `${key}_2`;
      used.add(key);
      return {
        key, label: c.label.trim(), type: c.type,
        ...(c.type === "select" ? { options: String(c.options).split(",").map((o) => o.trim()).filter(Boolean) } : {}),
      };
    });
    const key = init.key || `cs_${slug(name)}_${Math.random().toString(36).slice(2, 6)}`;
    const data = {
      ...init, name: name.trim(), key, columns, hasContact,
      cluster: init.cluster || (profile?.role === "cluster_head" ? profile.cluster : cluster) || null,
    };
    setBusy(true);
    const res = row
      ? await supabase.from("records").update({ data }).eq("id", row.id)
      : await supabase.from("records").insert([{ vertical: "bb", tab: "bb_sections", data }]);
    setBusy(false);
    if (res.error) return notify(res.error.message);
    notify(row ? "Section updated" : "Section added");
    onSaved(key);
  }

  async function remove() {
    const { count } = await supabase.from("records").select("id", { count: "exact", head: true }).eq("tab", init.key);
    if (!window.confirm(`Delete “${init.name}”${count ? ` and its ${count} entries` : ""}? This can't be undone.`)) return;
    if (count) {
      const { error } = await supabase.from("records").delete().eq("tab", init.key);
      if (error) return notify(error.message);
    }
    const { error } = await supabase.from("records").delete().eq("id", row.id);
    if (error) return notify(error.message);
    notify("Section deleted");
    onSaved(null);
  }

  return (
    <Modal title={row ? "Edit section" : "New section"} onClose={onClose} wide
      footer={<>
        {row && <button className="btn sm danger" style={{ marginRight: "auto" }} onClick={remove}><Trash2 size={13} /> Delete section</button>}
        <button className="btn sm" onClick={onClose}>Cancel</button>
        <button className="btn sm primary" disabled={busy} onClick={save}>{row ? "Save" : "Add section"}</button>
      </>}>
      <div className="field">
        <label>Section name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Land parcels, Colleges, Incubators" autoFocus />
      </div>
      <div className="subhead">Columns</div>
      <div style={{ fontSize: 12, color: "var(--faint)", marginTop: -8 }}>
        The first column is the entry's name and is required. Cluster is added automatically.
      </div>
      {cols.map((c, i) => (
        <div key={i} className="colrow">
          <input style={{ padding: "8px 10px", border: "1px solid var(--line2)", borderRadius: 9, background: "var(--inset)" }}
            value={c.label} placeholder={i === 0 ? "Name column (required)" : "Column name"} onChange={(e) => set(i, "label", e.target.value)} />
          <select style={{ padding: "8px 10px", border: "1px solid var(--line2)", borderRadius: 9, background: "var(--inset)" }}
            value={c.type} onChange={(e) => set(i, "type", e.target.value)}>
            {CUSTOM_COL_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          {c.type === "select" ? (
            <input style={{ padding: "8px 10px", border: "1px solid var(--line2)", borderRadius: 9, background: "var(--inset)" }}
              value={c.options} placeholder="Options, comma-separated" onChange={(e) => set(i, "options", e.target.value)} />
          ) : <span />}
          <button className="btn sm ghost" disabled={i === 0} title="Remove column"
            onClick={() => setCols((cs) => cs.filter((_, j) => j !== i))}><X size={13} /></button>
        </div>
      ))}
      <button className="btn sm" style={{ alignSelf: "flex-start" }}
        onClick={() => setCols((cs) => [...cs, { key: "", label: "", type: "text", options: "" }])}>
        <Plus size={13} /> Add column
      </button>
      <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
        <input type="checkbox" checked={hasContact} onChange={(e) => setHasContact(e.target.checked)} />
        Include contact person fields (name, designation, phone, email, LinkedIn)
      </label>
    </Modal>
  );
}

/**
 * Companies marked "KITS registered: Yes" in New companies / Expansions,
 * listed under Policies → Registrations. Linked, not copied: the company
 * row stays the one record; clicking opens it in its cluster.
 */
function KitsRegistered({ mirror, onOpen }) {
  const rows = (mirror || []).filter((r) => r.tab === "gccs" && isLanded(r.data || {}) && inBB(r.data || {}) && r.data?.kits === "Yes");
  const { sorted, th } = useSort(rows, { kind: (r) => r.data?.kind });
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="card-head">
        <div>
          <div className="t">Registered with KITS · from company trackers · {rows.length}</div>
          <div className="s">New companies and expansions marked “KITS registered: Yes”. Update them in their cluster section.</div>
        </div>
      </div>
      {rows.length === 0 ? <div className="empty">No companies marked as KITS registered yet.</div> : (
        <div className="tablewrap">
          <table className="data">
            <thead><tr>
              <th {...th("name")}>Company</th><th {...th("cluster")}>Cluster</th><th {...th("kind")}>New / Expansion</th>
              <th {...th("sector")}>Sector</th><th {...th("incentive")}>Incentives applied</th><th {...th("incentives")}>Incentives</th>
            </tr></thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.id} onClick={() => onOpen(r)} title="Open in its cluster">
                  <td style={{ fontWeight: 600 }}>{r.data.name}</td>
                  <td style={{ color: "var(--muted)" }}>{cShort(r.data.cluster)}</td>
                  <td><span className="pill" style={{ color: "var(--muted)", background: "var(--inset)" }}>{r.data.kind || "New"}</span></td>
                  <td style={{ color: "var(--muted)" }}>{r.data.sector || "—"}</td>
                  <td style={{ color: "var(--muted)" }}>{r.data.incentive || "—"}</td>
                  <td style={{ color: "var(--muted)" }}>{r.data.incentives || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * Strategic: GTCs (a tab per site with its pipeline, documents and tasks),
 * data centres (leads + tasks), new initiatives and strategic tasks. Every
 * table here is a view over the same rows as the cluster tabs — a company or
 * task edited here changes there too.
 */
function Strategic({ strat, setStrat, sections, tasks, color, mirror }) {
  const { notify, canWrite } = useApp();
  const byKey = Object.fromEntries(sections.map((x) => [x.key, x]));
  const pipe = byKey.pipeline, dcs = byKey.dcs;
  const go = (patch) => setStrat((x) => ({ ...x, task: null, ...patch }));
  const top = (pred) => tasks.filter((t) => !t.parent_id && pred(t)).length;
  const subs = [
    ["gtc", "GTC", top((t) => t.gtc || taskCategory(t) === "GTC")],
    ["dcs", "Data centres", top((t) => taskCategory(t) === "Data centres")],
    ["initiatives", "New initiatives", top((t) => taskCategory(t) === "New initiatives")],
    ["tasks", "Strategic tasks", top((t) => taskCategory(t) === "Strategic")],
  ];
  const pipeFor = (site) => (mirror || []).filter((r) =>
    ["gccs", "datacentres"].includes(r.tab) && r.data?.gtc === site && !isLanded(r.data || {}) && r.data?.stage !== "Dropped").length;
  const site = strat.site;

  return (
    <>
      <div className="card" style={{ paddingBottom: 12 }}>
        <div className="subtabs">
          {subs.map(([k, l, n]) => (
            <button key={k} className={`stab ${strat.sub === k ? "on" : ""}`} onClick={() => go({ sub: k })}>
              {l}{n ? ` · ${n}` : ""}
            </button>
          ))}
        </div>
      </div>

      {strat.sub === "gtc" && (
        <>
          <div className="tabbar">
            {GTC_SITES.map((g) => {
              const n = pipeFor(g) + top((t) => t.gtc === g);
              return (
                <button key={g} className={`tab ${site === g ? "on" : ""}`} onClick={() => go({ site: g })}>
                  {g} {n ? <span className="count">{n}</span> : null}
                </button>
              );
            })}
          </div>
          <div className="gtchead">
            <h2>GTC {site}</h2>
            <span className="s">{gtcCluster(site) !== site ? `${cShort(gtcCluster(site))} cluster · ` : ""}Pipeline companies and data-centre leads with GTC = {site}, its documents and tasks</span>
          </div>
          <DataTable key={`gtc-p-${site}`} pageVertical="bb" tabDef={{ ...pipe.tabDef, viewKey: `bb-gtc-${site}` }} accentColor={color}
            title={`GTC ${site} — pipeline`} extraFilter={(d) => d.gtc === site}
            defaults={{ ...(pipe.defaults || {}), gtc: site, cluster: gtcCluster(site) }} hideCols={["gtc"]} />
          <div className="card pad" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Attachments key={`gtc-d-${site}`} folder="gtc" id={site.toLowerCase().replace(/[^a-z]+/g, "-")} editable={canWrite("bb")} notify={notify} />
          </div>
          <TasksPanel key={`gtc-t-${site}`} vertical="bb" gtc={site} focusId={strat.task} title={`GTC ${site} — tasks`} />
        </>
      )}

      {strat.sub === "dcs" && (
        <>
          <DataTable key="strat-dcs" pageVertical="bb" tabDef={{ ...dcs.tabDef, viewKey: "bb-strat-dcs" }} accentColor={color}
            title="Data-centre leads" extraFilter={inBB} defaults={dcs.defaults || {}} />
          <TasksPanel key="strat-dc-t" vertical="bb" topic="Data centres" focusId={strat.task} title="Data centres — tasks" />
        </>
      )}
      {strat.sub === "initiatives" && (
        <TasksPanel key="strat-ini" vertical="bb" topic="New initiatives" focusId={strat.task} title="New initiatives" />
      )}
      {strat.sub === "tasks" && (
        <TasksPanel key="strat-tasks" vertical="bb" topic="Strategic" focusId={strat.task} title="Strategic tasks" />
      )}
    </>
  );
}
