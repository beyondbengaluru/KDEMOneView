-- ============================================================
-- Beyond Bengaluru — move two confirmed pipeline companies to New
-- companies, then list everything Annexure 1 needs. Safe to re-run.
--
--  1. Agritwin AI and Futuresphere LLP: pipeline → New companies (Q3).
--  2. The last statement returns ONE cell: all landed BB companies (new
--     and expansions) with cluster, quarter, sector, description and
--     jobs. Click the cell, copy it, and paste it to Claude to update
--     the Annexure 1 document.
-- ============================================================
update records
   set data = data || jsonb_build_object('stage', 'Grounded', 'kind', 'New',
                                         'quarter', coalesce(nullif(data->>'quarter', ''), 'Q3'))
 where tab = 'gccs' and fy = '2026-27'
   and regexp_replace(lower(data->>'name'), '[^a-z0-9]', '', 'g') ~ '^(agritwin|futuresphere)'
   and coalesce(data->>'stage', '') not in ('Grounded', 'Operational', 'Closed');

select json_agg(json_build_object(
         'kind', coalesce(data->>'kind', 'New'), 'cluster', data->>'cluster', 'quarter', data->>'quarter',
         'name', data->>'name', 'sector', coalesce(nullif(data->>'sector', ''), data->>'type'), 'type', data->>'type',
         'about', data->>'business', 'jobs', data->>'jobs')
       order by coalesce(data->>'kind', 'New') desc, data->>'quarter', data->>'cluster', data->>'name') as annexure_1
  from records
 where tab = 'gccs' and fy = '2026-27'
   and coalesce(data->>'stage', '') in ('Grounded', 'Operational', 'Closed')
   and (coalesce(data->>'cluster', '') = any(bb_clusters()) or data->>'bb' = 'true');
