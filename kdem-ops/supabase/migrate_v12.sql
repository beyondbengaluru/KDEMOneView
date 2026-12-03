-- ============================================================
-- MIGRATE v12 — run on an EXISTING database. Safe to re-run.
-- Davanagere becomes the HDSC cluster: Hassan, Davanagere, Shivamogga
-- and Chikkamagaluru districts (one cluster, like HDB). Full name
-- 'Hassan-Davanagere-Shivamogga-Chikkamagaluru', shown as HDSC.
--
--  1. Rename the cluster everywhere (records, events, tasks, cluster heads).
--  2. Activities located in these four districts move into HDSC:
--     records and events whose location names one of them, and BB
--     tasks that mention Shivamogga, Davanagere or Chikkamagaluru
--     (Hassan only when the task has no cluster yet — it is also a name).
--     Sub-tasks follow their parent.
-- Landed / pipeline rules, cluster-head rights etc. pick up the new name
-- through bb_clusters().
-- ============================================================
create or replace function public.bb_clusters() returns text[]
language sql immutable as $$
  select array['Mysuru','Mangaluru','Hubballi-Dharwad-Belagavi','Kalaburagi',
               'Tumakuru','Hassan-Davanagere-Shivamogga-Chikkamagaluru','Cluster TBD']
$$;

do $$
declare
  h   text := 'Hassan-Davanagere-Shivamogga-Chikkamagaluru';
  old text[] := array['Davanagere','Davangere','Shivamogga','Shimoga','Hassan','Chikkamagaluru','Chikmagalur','HDSC'];
  place text := '(shivamog|shimoga|davana?gere|davangere|hassan|chikka?ma?ga?lu?r|chikmagal)';   -- district names in a location
  named text := '(shivamog|shimoga|davana?gere|davangere|chikka?ma?ga?lu?r|chikmagal)';         -- safe to match in a title
begin
  -- 1. rename
  update records  set data = jsonb_set(data, '{cluster}', to_jsonb(h)) where data->>'cluster' = any(old);
  update events   set cluster = h where cluster = any(old);
  update tasks    set cluster = h where cluster = any(old);
  update profiles set cluster = h where cluster = any(old);

  -- 2. activities in these districts
  update records set data = jsonb_set(data, '{cluster}', to_jsonb(h))
    where coalesce(data->>'cluster', '') <> h and coalesce(data->>'cluster', '') <> 'Bengaluru'
      and coalesce(data->>'location', '') ~* place;
  update events set cluster = h
    where coalesce(cluster, '') <> h and coalesce(location, '') ~* place;
  update tasks set cluster = h
    where vertical = 'bb' and parent_id is null and coalesce(cluster, '') <> h
      and (title || ' ' || coalesce(notes, '')) ~* named;
  update tasks set cluster = h
    where vertical = 'bb' and parent_id is null and coalesce(cluster, 'Cluster TBD') = 'Cluster TBD'
      and (title || ' ' || coalesce(notes, '')) ~* '\mhassan\M';
  update tasks c set cluster = p.cluster
    from tasks p where c.parent_id = p.id and coalesce(c.cluster, '') <> coalesce(p.cluster, '');
end $$;
