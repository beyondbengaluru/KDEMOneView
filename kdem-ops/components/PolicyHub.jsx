"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase, fetchAll } from "@/lib/supabase";
import { useApp } from "@/lib/ctx";
import DataTable from "./DataTable";
import AwarenessGallery from "./AwarenessGallery";

// Policies = Registrations | Incentives Awareness Drive | Strategy.
// In Beyond Bengaluru the awareness sessions show as photos.
export default function PolicyHub({ vertical, hub, accentColor, clusterFilter, extraFilter, registrationsExtra }) {
  const [sub, setSub] = useState("registrations");
  const subs = [
    ["registrations", hub.registrations.label],
    ["awareness", hub.awareness.label],
    ["strategy", hub.strategy.label],
  ];
  const tabDef = hub[sub];
  const cf = clusterFilter ? (d) => d.cluster === clusterFilter : extraFilter;
  const photos = vertical === "bb" && sub === "awareness";
  return (
    <div>
      <div className="subtabs" style={{ padding: "0 0 10px" }}>
        {subs.map(([k, l]) => (
          <button key={k} className={`stab ${sub === k ? "on" : ""}`} onClick={() => setSub(k)}>{l}</button>
        ))}
      </div>
      {photos ? (
        <AwarenessPhotos sources={tabDef.sources} filter={cf} cluster={clusterFilter} color={accentColor} />
      ) : (
        <DataTable pageVertical={vertical} tabDef={tabDef} accentColor={accentColor}
          defaults={clusterFilter ? { cluster: clusterFilter } : {}}
          hideCols={clusterFilter ? ["cluster"] : []}
          extraFilter={cf} />
      )}
      {sub === "registrations" && registrationsExtra}
    </div>
  );
}

/** Awareness sessions from every policy vertical, as the photo gallery. */
function AwarenessPhotos({ sources, filter, cluster, color }) {
  const { fy } = useApp();
  const [rows, setRows] = useState([]);
  const load = useCallback(async () => {
    const { data } = await fetchAll(() => supabase.from("records").select("id,vertical,tab,data").eq("tab", "awareness").eq("fy", fy));
    setRows((data || []).filter((r) => (sources || []).some((s) => s.vertical === r.vertical) && (!filter || filter(r.data || {}))));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fy]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const ch = supabase.channel(`policy-awareness-${cluster || "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "records" }, load).subscribe();
    return () => supabase.removeChannel(ch);
  }, [load, cluster]);
  return <AwarenessGallery rows={rows} cluster={cluster} color={color} />;
}
