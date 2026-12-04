"use client";
import { Fragment, useEffect, useMemo, useState, useCallback } from "react";
import { Plus, Trash2, Presentation, CalendarCheck, Lock, Users, ChevronRight, ChevronDown, ArrowUp, ArrowDown, CornerDownRight } from "lucide-react";
import { supabase, fetchAll } from "@/lib/supabase";
import { useApp } from "@/lib/ctx";
import {
  SCOPES, VERTICAL_KEYS, BB_CLUSTERS, CLUSTER_TABS, TASK_VISIBILITIES, TASK_CATEGORIES, GTC_SITES,
  vColor, vName, cShort, taskCategory, categoryRank, gtcCluster,
} from "@/lib/schemas";
import { todayISO } from "@/lib/util";
import Modal from "./Modal";
import Pill from "./Pill";
import Attachments from "./Attachments";
import { useSort } from "@/lib/sort";
import { useColumnFilters, useColumnPicker } from "./ColumnFilter";

/**
 * Tasks with sub-tasks. A task is an initiative or activity; its sub-tasks
 * are the actions, each with its own owner, deadline, status and notes.
 * Tasks are grouped by category (TASK_CATEGORIES first, any other name the
 * team types becomes its own group); a task can also be linked to a GTC
 * site, which lists it under that GTC as well. Sub-tasks start collapsed.
 * Rows keep one line — notes are clipped like an Excel cell (hover to read,
 * click to edit) and the table scrolls sideways. Order is manual within a
 * group (arrows or type a position) unless a column header is clicked.
 *
 * Modes:  vertical — that vertical (+ tasks shared into it)
 *         cluster  — one BB cluster      coreOnly — BB tasks with no cluster
 *         topic    — one category only (BB)   gtc — tasks linked to one GTC site
 * Row-level security decides what each person can see (private tasks only
 * reach the people they are shared with).
 */
export default function TasksPanel({ vertical = null, cluster = null, coreOnly = false, topic = null, gtc = null, focusId = null, title = "Tasks" }) {
  const { canWrite, notify, profile } = useApp();
  const [rows, setRows] = useState([]);
  const [team, setTeam] = useState([]);
  useEffect(() => {
    supabase.from("profiles").select("id,name").order("name").then(({ data }) =>
      setTeam((data || []).filter((p) => p.name)));
  }, []);
  const [filter, setFilter] = useState("open");
  // BB task tables: a cluster head starts on their own cluster
  const scoped = !!(topic || gtc);   // a Strategic-tab section: one category or one GTC
  const [clusterView, setClusterView] = useState(profile?.role === "cluster_head" && !scoped ? profile.cluster || "" : "");
  const [editing, setEditing] = useState(null);
  const [expanded, setExpanded] = useState(focusId ? { [focusId]: true } : {});   // sub-tasks start collapsed
  useEffect(() => { if (focusId) setExpanded((m) => ({ ...m, [focusId]: true })); }, [focusId]);

  const load = useCallback(async () => {
    const build = () => {
    let qy = supabase.from("tasks").select("*");
    if (cluster) qy = qy.eq("cluster", cluster);
    if (coreOnly) qy = qy.eq("vertical", "bb").is("cluster", null);
    else if (vertical && !cluster) qy = qy.or(`vertical.eq.${vertical},verticals.cs.{${vertical}}` +
      (vertical === "bb" && profile?.role === "cluster_head" && profile.cluster ? `,cluster.eq.${profile.cluster}` : ""));
    return qy;
    };
    const { data } = await fetchAll(build);
    setRows(data || []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vertical, cluster, coreOnly]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const ch = supabase.channel(`tasks-${vertical || "all"}-${cluster || "x"}-${coreOnly}-${topic || "t"}-${gtc || "g"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, () => load())
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [vertical, cluster, coreOnly, topic, gtc, load]);

  // Opened from an initiative card: scroll to that task once it's on screen
  useEffect(() => {
    if (!focusId || !rows.length) return;
    const tm = setTimeout(() => document.getElementById(`task-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
    return () => clearTimeout(tm);
  }, [focusId, rows.length]);

  // Completed ones go last; then manual order (sort_order), deadline, title
  const byOrder = (a, b) =>
    (a.status === "done") - (b.status === "done") ||
    (a.sort_order ?? 1e9) - (b.sort_order ?? 1e9) ||
    String(a.due_date || "9999").localeCompare(String(b.due_date || "9999")) ||
    String(a.title).localeCompare(String(b.title));
  const children = useMemo(() => {
    const m = {};
    rows.filter((t) => t.parent_id).forEach((t) => { (m[t.parent_id] = m[t.parent_id] || []).push(t); });
    Object.values(m).forEach((l) => l.sort(byOrder));
    return m;
  }, [rows]);
  const parentIds = useMemo(() => new Set(rows.map((t) => t.id)), [rows]);

  const top = useMemo(() => {
    // A sub-task whose parent isn't visible to this person shows on its own
    let out = rows.filter((t) => !t.parent_id || !parentIds.has(t.parent_id));
    if (topic) out = out.filter((t) => taskCategory(t).toLowerCase() === topic.toLowerCase());
    if (gtc) out = out.filter((t) => t.gtc === gtc);
    // One cluster = its own tasks + BB tasks for all clusters + tasks from other verticals
    if (clusterView && !cluster) out = out.filter((t) => t.cluster === clusterView || !t.cluster || t.vertical !== "bb");
    const open = (t) => t.status !== "done" || (children[t.id] || []).some((c) => c.status !== "done");
    if (filter === "open") out = out.filter(open);
    if (filter === "done") out = out.filter((t) => !open(t));
    return [...out].sort(byOrder);
  }, [rows, parentIds, children, filter, clusterView, cluster, topic, gtc]);

  const RANK = { high: 0, medium: 1, low: 2, todo: 0, inprogress: 1, done: 2 };
  const statusLabel = (t) => (t.status === "done" ? "Done" : t.status === "inprogress" ? "In progress" : "To do");
  const { filtered: topF, filterBtn } = useColumnFilters(top, {
    cluster: (t) => (t.cluster ? cShort(t.cluster) : "Core"), priority: (t) => t.priority, status: statusLabel,
    assignee: (t) => t.assignee,
    cross: (t) => [...new Set([t.vertical, ...(t.verticals || [])])].filter((v) => v !== "bb").map(vName),
    vertical: (t) => vName(t.vertical),
  });
  const { sorted, th } = useSort(topF, {
    task: (t) => t.title, priority: (t) => RANK[t.priority], status: (t) => RANK[t.status],
    cross: (t) => [...new Set([t.vertical, ...(t.verticals || [])])].filter((v) => v !== "bb").map(vName).join(", "),
    cluster: (t) => t.cluster || "Core",
    due: (t) => (t.due_date ? `${t.due_date} ${t.due_time || ""}` : ""),
  });
  const headerSorted = sorted !== topF;

  // Groups by category, in TASK_CATEGORIES order (one category view = one group)
  const groups = useMemo(() => {
    const m = new Map();
    sorted.forEach((t) => { const c = topic ? topic : taskCategory(t); if (!m.has(c)) m.set(c, []); m.get(c).push(t); });
    return [...m.entries()].sort(([a], [b]) => categoryRank(a) - categoryRank(b) || a.localeCompare(b));
  }, [sorted, topic]);
  // Manual order is kept within a group
  const orderList = useMemo(() => {
    const m = {};
    top.forEach((t) => { const c = topic ? topic : taskCategory(t); (m[c] = m[c] || []).push(t); });
    return m;
  }, [top, topic]);
  const showGroupHeads = !topic && !(groups.length === 1 && groups[0][0] === "General");
  const [shutGroups, setShutGroups] = useState({});

  // Mirrors the SQL policy
  const canEditTask = (t) =>
    t.created_by === profile.id || (t.assignee && t.assignee === profile.name) ||
    (t.shared_with || []).includes(profile.id) ||
    (t.visibility !== "private" && profile.role === "cluster_head" && t.cluster && t.cluster === profile.cluster) ||
    (t.visibility !== "private" && canWrite(t.vertical) &&
      (profile.role !== "cluster_head" || (t.cluster || "") === profile.cluster));

  async function save(f, id, stayOpen = false) {
    const payload = {
      title: f.title, vertical: f.vertical, verticals: f.verticals || [],
      cluster: f.cluster || null, assignee: f.assignee || "", topic: f.topic || "", gtc: f.gtc || null,
      priority: f.priority, status: f.status, due_date: f.due_date || null, due_time: f.due_time || "",
      visibility: f.visibility || "vertical", notes: f.notes || "",
      parent_id: f.parent_id || null, shared_with: f.shared_with || [],
    };
    if (!id) {
      // New items go to the end of their list (top-level: of their category)
      const sibs = rows.filter((t) => (t.parent_id || null) === payload.parent_id &&
        (payload.parent_id || taskCategory(t) === taskCategory(payload)));
      payload.sort_order = sibs.reduce((m, t) => Math.max(m, t.sort_order || 0), 0) + 1;
    }
    const res = id
      ? await supabase.from("tasks").update(payload).eq("id", id)
      : await supabase.from("tasks").insert([payload]).select().single();
    if (res.error) { notify(res.error.message); return null; }
    notify("Saved"); load();
    if (!stayOpen) setEditing(null);
    return res.data;
  }
  async function remove(t) {
    const n = (children[t.id] || []).length;
    if (n && !window.confirm(`Delete “${t.title}” and its ${n} sub-task${n > 1 ? "s" : ""}?`)) return;
    const { error } = await supabase.from("tasks").delete().eq("id", t.id);
    notify(error ? error.message : "Deleted"); setEditing(null); load();
  }
  async function cycleStatus(t) {
    if (!canEditTask(t)) return;
    const next = t.status === "todo" ? "inprogress" : t.status === "inprogress" ? "done" : "todo";
    await supabase.from("tasks").update({ status: next }).eq("id", t.id);
    load();
  }

  // Move an item to position `to` (1-based) in its list; the rest renumber
  async function moveTo(list, t, to) {
    const from = list.findIndex((x) => x.id === t.id);
    const target = Math.max(0, Math.min(list.length - 1, (Number(to) || 1) - 1));
    if (from < 0 || from === target) return;
    const next = [...list];
    next.splice(target, 0, next.splice(from, 1)[0]);
    setRows((rs) => rs.map((r) => { const i = next.findIndex((x) => x.id === r.id); return i >= 0 ? { ...r, sort_order: i + 1 } : r; }));
    const changed = next.map((x, i) => [x, i + 1]).filter(([x, n]) => x.sort_order !== n);
    const res = await Promise.all(changed.map(([x, n]) => supabase.from("tasks").update({ sort_order: n }).eq("id", x.id)));
    if (res.some((r) => r.error)) notify("Some items couldn't be moved — you may not have edit rights on them");
    load();
  }

  const defaults = {
    vertical: vertical || (topic || gtc ? "bb" : profile?.vertical) || VERTICAL_KEYS[0],
    cluster: gtc ? gtcCluster(gtc) : cluster || (profile?.role === "cluster_head" ? profile.cluster : clusterView || null),
    priority: "medium", status: "todo", visibility: "vertical", verticals: [],
    shared_with: [], topic: topic || (gtc ? "GTC" : ""), gtc: gtc || null,
  };
  const subDefaults = (p) => ({
    parent_id: p.id, parentTitle: p.title, vertical: p.vertical, verticals: p.verticals || [], cluster: p.cluster,
    topic: p.topic || "", gtc: p.gtc || null, visibility: p.visibility, shared_with: p.shared_with || [],
    priority: "medium", status: "todo",
  });
  const topics = useMemo(() => [...new Set([...TASK_CATEGORIES, ...rows.map((t) => t.topic).filter(Boolean)])], [rows]);
  const overdue = (t) => t.due_date && t.status !== "done" && t.due_date < todayISO();
  const showVerticalCol = !vertical && !coreOnly;
  // Beyond Bengaluru tables: cluster instead of owner, the other verticals
  // a task is shared with instead of "Beyond Bengaluru"
  const bbMode = vertical === "bb" || coreOnly;
  const crossOf = (t) => [...new Set([t.vertical, ...(t.verticals || [])])].filter((v) => v !== "bb");
  const showClusterCol = (vertical === "bb" || coreOnly || !!cluster || scoped) && !gtc;
  // Columns to show: the ⏷ at the end of the heading row (remembered per table)
  const { isShown: col, pickerTh } = useColumnPicker(`tasks-${vertical || "all"}${cluster ? "-c" : ""}${topic || gtc ? "-s" : ""}`, [
    ...(!vertical && !coreOnly ? [{ key: "vertical", label: "Vertical" }] : []),
    ...(showClusterCol && !cluster ? [{ key: "cluster", label: "Cluster" }] : []),
    ...(vertical === "bb" || coreOnly ? [{ key: "cross", label: "Cross-vertical" }] : [{ key: "assignee", label: "Owner" }]),
    { key: "priority", label: "Priority" }, { key: "status", label: "Status" },
    { key: "due", label: "Deadline" }, { key: "notes", label: "Notes" },
  ]);
  const anyKids = top.some((t) => (children[t.id] || []).length);

  const renderRow = (t, list, idx, sub = false) => {
    const kids = children[t.id] || [];
    const isOpen = !!expanded[t.id];
    const editable = canEditTask(t);
    return (
      <tr key={t.id} id={sub ? undefined : `task-${t.id}`}
        className={`${sub ? "subrow" : ""} ${t.status === "done" ? "isdone" : ""} ${!sub && focusId === t.id ? "flash" : ""}`}
        onClick={() => setEditing(sub ? { ...t, parentTitle: rows.find((r) => r.id === t.parent_id)?.title } : t)}>
        <td className="ordcell" onClick={(e) => e.stopPropagation()}>
          {!headerSorted && editable ? (
            <span className="ord">
              <input type="number" min={1} max={list.length} defaultValue={idx + 1} key={`${t.id}-${idx}`}
                onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
                onBlur={(e) => Number(e.target.value) !== idx + 1 && moveTo(list, t, e.target.value)} title="Type a position" />
              <span className="arrows">
                <button disabled={idx === 0} onClick={() => moveTo(list, t, idx)} title="Move up"><ArrowUp size={11} /></button>
                <button disabled={idx === list.length - 1} onClick={() => moveTo(list, t, idx + 2)} title="Move down"><ArrowDown size={11} /></button>
              </span>
            </span>
          ) : <span style={{ color: "var(--faint)", fontSize: 11.5 }}>{idx + 1}</span>}
        </td>
        <td className="taskcell" title={t.title}>
          <span className="tt">
            {sub ? <CornerDownRight size={12} className="subicon" /> : kids.length ? (
              <button className="caret" onClick={(e) => { e.stopPropagation(); setExpanded((c) => ({ ...c, [t.id]: !isOpen })); }}>
                {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              </button>
            ) : anyKids ? <span className="caret" /> : null}
            {t.meeting_id && <Presentation size={12} style={{ color: "var(--brand)", marginRight: 5 }} />}
            {t.event_id && <CalendarCheck size={12} style={{ color: "var(--gold)", marginRight: 5 }} />}
            {t.visibility === "private" && <Lock size={11} style={{ color: "var(--faint)", marginRight: 5 }} />}
            {t.visibility === "team" && <Users size={11} style={{ color: "var(--faint)", marginRight: 5 }} />}
            <span className={sub ? "subtitle" : "maintitle"}>{t.title}</span>
            {sub && bbMode && t.assignee && <span className="ownertag">{t.assignee}</span>}
            {!sub && t.gtc && !gtc && <span className="linktag" title={`Also listed under GTC ${t.gtc}`}>GTC · {t.gtc}</span>}
            {!sub && kids.length > 0 && (
              <span className="kidcount">{kids.filter((k) => k.status === "done").length}/{kids.length}</span>
            )}
            {!sub && editable && (
              <button className="addsub" title="Add a sub-task" onClick={(e) => { e.stopPropagation(); setEditing(subDefaults(t)); }}>
                <Plus size={11} /> Sub-task
              </button>
            )}
          </span>
        </td>
        {showVerticalCol && col("vertical") && (
          <td>{!sub && <span className="pill" style={{ color: vColor(t.vertical), background: `${vColor(t.vertical)}1c` }}>{vName(t.vertical)}</span>}</td>
        )}
        {showClusterCol && !cluster && col("cluster") && <td style={{ color: "var(--muted)", fontSize: 12.5 }}>{sub ? "" : t.cluster ? cShort(t.cluster) : "Core"}</td>}
        {bbMode && col("cross") ? (
          <td>{!sub && (crossOf(t).length ? crossOf(t).map((v) => (
            <span key={v} className="pill" style={{ color: vColor(v), background: `${vColor(v)}1c`, marginRight: 4 }}>{vName(v)}</span>
          )) : <span style={{ color: "var(--faint)" }}>—</span>)}</td>
        ) : null}
        {!bbMode && col("assignee") && <td className="clip" style={{ color: "var(--muted)", maxWidth: 160 }} title={t.assignee || ""}>{t.assignee || "—"}</td>}
        {col("priority") && <td><Pill value={t.priority} /></td>}
        {col("status") && <td onClick={(e) => { e.stopPropagation(); cycleStatus(t); }}>
          <Pill value={t.status === "done" ? "Done" : t.status === "inprogress" ? "In progress" : "todo"} />
        </td>}
        {col("due") && <td style={{ color: overdue(t) ? "var(--bad)" : "var(--muted)", fontFamily: "var(--mono)", fontSize: 12 }}>
          {t.due_date || "—"}{t.due_time ? ` ${t.due_time}` : ""}
        </td>}
        {col("notes") && <td className="clip notescell" title={t.notes || ""}>{t.notes || <span style={{ color: "var(--faint)" }}>—</span>}</td>}
        <td />
      </tr>
    );
  };

  return (
    <div className="card">
      <div className="card-head">
        <div><div className="t">{title}</div></div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 7, alignItems: "center", flexWrap: "wrap" }}>
          {(vertical === "bb" || coreOnly || scoped) && !cluster && !gtc && (
            <select className="filtersel" value={clusterView} onChange={(e) => setClusterView(e.target.value)}>
              <option value="">All clusters</option>
              {CLUSTER_TABS.map((c) => <option key={c} value={c}>{cShort(c)}</option>)}
            </select>
          )}
          {anyKids && (() => {
            const anyOpen = top.some((t) => expanded[t.id] && (children[t.id] || []).length);
            return (
              <button className="btn sm ghost" onClick={() => setExpanded(anyOpen ? {} : Object.fromEntries(top.map((t) => [t.id, true])))}>
                {anyOpen ? "Collapse all" : "Expand all"}
              </button>
            );
          })()}
          {["open", "done", "all"].map((f) => (
            <button key={f} className={`btn sm ${filter === f ? "primary" : "ghost"}`} onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
          <button className="btn sm primary" onClick={() => setEditing(defaults)}>
            <Plus size={13} /> Add task
          </button>
        </div>
      </div>

      {top.length === 0 ? (
        <div className="empty">No {filter === "all" ? "" : filter} tasks here.</div>
      ) : (
        <div className="tablewrap">
          <table className="data tasks">
            <thead>
              <tr>
                <th title="Order — use the arrows or type a position">#</th>
                <th {...th("task")}>Task</th>
                {showVerticalCol && col("vertical") && <th {...th("vertical")}>Vertical{filterBtn("vertical")}</th>}
                {showClusterCol && !cluster && col("cluster") && <th {...th("cluster")}>Cluster{filterBtn("cluster")}</th>}
                {bbMode && col("cross") && <th {...th("cross")}>Cross-vertical{filterBtn("cross")}</th>}
                {!bbMode && col("assignee") && <th {...th("assignee")}>Owner{filterBtn("assignee")}</th>}
                {col("priority") && <th {...th("priority")}>Priority{filterBtn("priority")}</th>}
                {col("status") && <th {...th("status")}>Status{filterBtn("status")}</th>}
                {col("due") && <th {...th("due")}>Deadline</th>}
                {col("notes") && <th {...th("notes")}>Notes</th>}
                {pickerTh}
              </tr>
            </thead>
            <tbody>
              {groups.map(([g, list]) => (
                <Fragment key={g}>
                  {showGroupHeads && (
                    <tr className="grouprow" onClick={() => setShutGroups((m) => ({ ...m, [g]: !m[g] }))}>
                      <td colSpan={20}>
                        {shutGroups[g] ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                        <span>{g}</span><span className="n">{list.length}</span>
                      </td>
                    </tr>
                  )}
                  {!shutGroups[g] && list.map((t, i) => (
                    <Fragment key={t.id}>
                      {renderRow(t, orderList[g] || list, headerSorted ? i : (orderList[g] || list).indexOf(t))}
                      {expanded[t.id] && (children[t.id] || []).map((c, j) => renderRow(c, children[t.id], j, true))}
                    </Fragment>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <TaskModal task={editing} editableFn={canEditTask} team={team} topics={topics}
          kids={editing.id ? children[editing.id] || [] : []}
          lockVertical={!!vertical && vertical !== "bb"} lockCluster={!!cluster}
          onSave={save} onDelete={remove} onClose={() => setEditing(null)} notify={notify}
          onAddSub={(p) => setEditing(subDefaults(p))} onOpen={(t) => setEditing(t)} />
      )}
    </div>
  );
}

function TaskModal({ task, editableFn, team, topics, kids, lockVertical, lockCluster, onSave, onDelete, onClose, notify, onAddSub, onOpen }) {
  const [f, setF] = useState({ verticals: [], shared_with: [], ...task });
  const isBB = f.vertical === "bb";
  const [savedId, setSavedId] = useState(task.id || null);
  const isSub = !!f.parent_id;
  async function ensureId() {
    if (savedId) return savedId;
    if (!f.title) return null;
    const row = await onSave(f, null, true);
    if (row?.id) setSavedId(row.id);
    return row?.id || null;
  }
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const editable = task.id ? editableFn(task) : true;
  const toggleV = (v) =>
    set("verticals", (f.verticals || []).includes(v) ? f.verticals.filter((x) => x !== v) : [...(f.verticals || []), v]);
  const toggleP = (id) =>
    set("shared_with", (f.shared_with || []).includes(id) ? f.shared_with.filter((x) => x !== id) : [...(f.shared_with || []), id]);

  return (
    <Modal title={isSub ? (task.id ? "Sub-task" : "New sub-task") : task.id ? "Task" : "New task"} onClose={onClose} wide
      footer={
        <>
          {task.id && editable && (
            <button className="btn sm danger" style={{ marginRight: "auto" }} onClick={() => onDelete(task)}>
              <Trash2 size={13} /> Delete
            </button>
          )}
          <button className="btn sm" onClick={onClose}>Cancel</button>
          {editable && <button className="btn sm primary" onClick={() => f.title && onSave(f, savedId)}>Save</button>}
        </>
      }>
      {isSub && <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Part of: <b>{f.parentTitle || "a task"}</b></div>}
      <div className="field"><label>{isSub ? "Action" : "Task / initiative"}</label>
        <input value={f.title ?? ""} onChange={(e) => set("title", e.target.value)} disabled={!editable} autoFocus /></div>
      <div className="grid2">
        {!isSub && (
          <div className="field"><label>Category (pick one or type a new one)</label>
            <input list="kdem-topics" value={f.topic ?? ""} onChange={(e) => set("topic", e.target.value)} disabled={!editable}
              placeholder="General" />
            <datalist id="kdem-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist></div>
        )}
        {!isSub && isBB && (
          <div className="field"><label>GTC (optional — also lists it under that GTC)</label>
            <select value={f.gtc ?? ""} onChange={(e) => set("gtc", e.target.value || null)} disabled={!editable}>
              <option value="">—</option>
              {GTC_SITES.map((g) => <option key={g} value={g}>{g}</option>)}
            </select></div>
        )}
        {!isSub && (
          <div className="field"><label>Vertical (owner)</label>
            <select value={f.vertical} onChange={(e) => set("vertical", e.target.value)} disabled={!editable || lockVertical}>
              {SCOPES.map((k) => <option key={k} value={k}>{vName(k)}</option>)}
            </select></div>
        )}
        {!isSub && f.vertical === "bb" && (
          <div className="field"><label>Cluster</label>
            <select value={f.cluster ?? ""} onChange={(e) => set("cluster", e.target.value || null)} disabled={!editable || lockCluster}>
              <option value="">All clusters / core team</option>
              {BB_CLUSTERS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select></div>
        )}
        <div className="field"><label>Owner</label>
          <input list="kdem-team" value={f.assignee ?? ""} onChange={(e) => set("assignee", e.target.value)} disabled={!editable} />
          <datalist id="kdem-team">{team.map((p) => <option key={p.id} value={p.name} />)}</datalist></div>
        <div className="field"><label>Priority</label>
          <select value={f.priority} onChange={(e) => set("priority", e.target.value)} disabled={!editable}>
            {["high", "medium", "low"].map((o) => <option key={o} value={o}>{o}</option>)}
          </select></div>
        <div className="field"><label>Status</label>
          <select value={f.status} onChange={(e) => set("status", e.target.value)} disabled={!editable}>
            <option value="todo">To do</option><option value="inprogress">In progress</option><option value="done">Done</option>
          </select></div>
        <div className="field"><label>Deadline</label>
          <input type="date" value={f.due_date ?? ""} onChange={(e) => set("due_date", e.target.value)} disabled={!editable} /></div>
        <div className="field"><label>Time (optional)</label>
          <input type="time" value={f.due_time ?? ""} onChange={(e) => set("due_time", e.target.value)} disabled={!editable} /></div>
        {!isSub && (
          <div className="field"><label>Visible to</label>
            <select value={f.visibility || "vertical"} onChange={(e) => set("visibility", e.target.value)} disabled={!editable}>
              {TASK_VISIBILITIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select></div>
        )}
      </div>
      {!isSub && f.visibility === "private" && (
        <div className="field"><label>Also shared with</label>
          <div className="chips">
            {team.map((p) => (
              <button key={p.id} type="button" disabled={!editable}
                className={`chip ${(f.shared_with || []).includes(p.id) ? "on" : ""}`} onClick={() => toggleP(p.id)}>{p.name}</button>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: "var(--faint)", marginTop: 5 }}>Only you and the people picked here can see it (sub-tasks too).</div>
        </div>
      )}
      {!isSub && (
        <div className="field"><label>Also visible in (cross-vertical)</label>
          <div className="chips">
            {SCOPES.filter((k) => k !== f.vertical).map((k) => (
              <button key={k} type="button" disabled={!editable}
                className={`chip ${(f.verticals || []).includes(k) ? "on" : ""}`} onClick={() => toggleV(k)}>
                {vName(k)}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="field"><label>{isSub ? "Notes" : "Background notes"}</label>
        <textarea value={f.notes ?? ""} onChange={(e) => set("notes", e.target.value)} disabled={!editable} style={{ minHeight: 90 }} /></div>

      {!isSub && task.id && (
        <>
          <div className="subhead">Sub-tasks · {kids.length}</div>
          {kids.map((k) => (
            <button key={k.id} className="docrow" style={{ border: "none", textAlign: "left", cursor: "pointer" }} onClick={() => onOpen({ ...k, parentTitle: task.title })}>
              <CornerDownRight size={13} style={{ color: "var(--faint)" }} />
              <span style={{ flex: 1 }}>{k.title}</span>
              <Pill value={k.status === "done" ? "Done" : k.status === "inprogress" ? "In progress" : "todo"} />
              <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--muted)" }}>{k.due_date || ""}</span>
            </button>
          ))}
          {editable && (
            <button className="btn sm" style={{ alignSelf: "flex-start" }} onClick={() => onAddSub(task)}>
              <Plus size={13} /> Add sub-task
            </button>
          )}
        </>
      )}
      <Attachments folder="tasks" id={savedId} ensureId={ensureId} editable={editable} notify={notify} />
    </Modal>
  );
}
