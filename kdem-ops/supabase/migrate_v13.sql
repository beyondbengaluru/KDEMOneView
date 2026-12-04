-- ============================================================
-- MIGRATE v13 — run on an EXISTING database. Safe to re-run.
--
--  1. The HDSC cluster is stored simply as 'HDSC' (Hassan, Davanagere,
--     Shivamogga, Chikkamagaluru — the districts show under its heading).
--  2. Data centres are visible to everyone again. The pipeline stays
--     need-to-know: Master, the CEO Office and "sees all pipelines"
--     (Varun, Chetan) see all; a cluster head sees their own cluster;
--     other BB members only when given "sees all pipelines" in Admin.
--  3. Resources: documents that were filed as Policy only because Policy
--     was the default go back to the type their name shows (MoM, Report,
--     Presentation, …). Real policy documents stay in Policy.
--  4. Policy registrations: Vertex (₹1.93 Cr) and WrkWrk (₹1.79 Cr),
--     Mangaluru, IT Policy / Beyond Bengaluru.
-- ============================================================

-- 1. HDSC
create or replace function public.bb_clusters() returns text[]
language sql immutable as $$
  select array['Mysuru','Mangaluru','Hubballi-Dharwad-Belagavi','Kalaburagi','Tumakuru','HDSC','Cluster TBD']
$$;
do $$
declare old text[] := array['Hassan-Davanagere-Shivamogga-Chikkamagaluru','Davanagere','Shivamogga'];
begin
  update records  set data = jsonb_set(data, '{cluster}', '"HDSC"') where data->>'cluster' = any(old);
  update events   set cluster = 'HDSC' where cluster = any(old);
  update tasks    set cluster = 'HDSC' where cluster = any(old);
  update profiles set cluster = 'HDSC' where cluster = any(old);
end $$;

-- 2. data centres for everyone; pipeline stays need-to-know
create or replace function public.can_see_pipeline(v text, t text, d jsonb) returns boolean
language sql stable security definer set search_path = public
as $$
  select case
    when t <> 'gccs'
      or coalesce(d->>'stage', '') in ('Grounded', 'Operational', 'Closed')
      or not (coalesce(d->>'cluster', '') = any(bb_clusters()) or d->>'bb' = 'true')
      then true
    when my_role() in ('master', 'ceo')
      or coalesce((select pipeline_all from profiles where id = auth.uid()), false)
      then true
    when my_role() = 'cluster_head'
      then coalesce(d->>'cluster', '') = coalesce(my_cluster(), '')
    when my_vertical() = 'bb'
      then false
    else true
  end
$$;

-- 3. resources wrongly filed as Policy
update resources set category = case
    when (title || ' ' || coalesce(file_name, '')) ~* '(\mmom\M|minutes)' then 'MoM'
    when (title || ' ' || coalesce(file_name, '')) ~* '(guideline|\mopg\M|\msop\M|manual|handbook|framework|circular|notification)' then 'Guideline'
    when (title || ' ' || coalesce(file_name, '')) ~* '(report|landscape|study|survey|analysis|white ?paper)' then 'Report'
    when (title || ' ' || coalesce(file_name, '')) ~* '(template|format|proforma|sample)' then 'Template'
    when (title || ' ' || coalesce(file_name, '')) ~* '(\mform\M|application|checklist)' then 'Form'
    when (title || ' ' || coalesce(file_name, '')) ~* '(\mppt|deck|presentation|pitch)' or coalesce(file_name, '') ~* '\.(pptx?|key|odp)$' then 'Presentation'
    when kind = 'link' then 'Other'
    else 'Document' end
  where category = 'Policy' and (title || ' ' || coalesce(file_name, '')) !~* 'polic';

-- 4. registrations (IT Policy rows live with IT & GCC)
insert into records (vertical, tab, fy, data)
select 'itgcc', 'policyreg', '2026-27', jsonb_build_object(
         'name', n, 'policy', 'IT Policy', 'cluster', 'Mangaluru', 'stage', 'Registered', 'grant', g, 'notes', note)
from (values
  ('Vertex', '₹1.93 Cr (released Jan 2026)', 'Grant released in January 2026 under the Government of Karnataka''s IT Policy and Beyond Bengaluru.'),
  ('WrkWrk', '₹1.79 Cr', 'Grant under the Government of Karnataka''s IT Policy and Beyond Bengaluru.')
) as x(n, g, note)
where not exists (select 1 from records r where r.tab = 'policyreg' and lower(r.data->>'name') = lower(x.n));
