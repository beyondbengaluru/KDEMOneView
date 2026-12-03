-- ============================================================
-- Beyond Bengaluru — December data fixes. Safe to re-run.
--
--  1. Pipeline access: give Varun and Chetan "sees all pipelines" even
--     when the email on their profile doesn't match the login email
--     (migrate_v11 matched on the profile email only, so the pipeline
--     and data-centre tables could look empty).
--  2. Mysuru: 8 new companies for Q3.
--  3. Data centres: Latos UK on the BB list (contact Harry); NAIDAC contact
--     set to Ankit Khurana.
--
-- The last statement lists who sees every pipeline — check you are in it.
-- ============================================================
do $$
begin
  -- 1. pipeline access
  update profiles set pipeline_all = true
    where id in (select id from auth.users where lower(email) = 'varun.m@karnatakadigital.in')
       or lower(coalesce(email, '')) = 'varun.m@karnatakadigital.in'
       or id = (select id from profiles where name ilike 'chetan%' order by created_at limit 1);

  -- 2. Mysuru — new companies, Q3 (skipped if already there under a similar name)
  insert into records (vertical, tab, fy, data)
  select 'itgcc', 'gccs', '2026-27', jsonb_build_object(
           'name', n, 'cluster', 'Mysuru', 'kind', 'New', 'stage', 'Grounded', 'type', 'IT/ITeS', 'quarter', 'Q3')
  from (values
    ('Nextrove IT Solutions Pvt Ltd', 'nextrove'),
    ('Marmin Technologies Pvt Ltd', 'marmin'),
    ('Zensciences Business Solutions LLP', 'zensciences'),
    ('Tesslogs.com (OPC) Pvt Ltd', 'tesslogs'),
    ('ThinkROI Pvt Ltd', 'thinkroi'),
    ('Techbitz Software Solutions (OPC) Pvt Ltd', 'techbitz'),
    ('Smartaware Accounts and Tax', 'smartaware'),
    ('Still Stream Technologies Pvt Ltd', 'stillstream')
  ) as c(n, k)
  where not exists (
    select 1 from records r where r.tab = 'gccs' and r.fy = '2026-27'
      and regexp_replace(lower(r.data->>'name'), '[^a-z0-9]', '', 'g') like c.k || '%');

  -- 3. data centres
  update records set data = data || '{"contact_name": "Ankit Khurana"}'
    where tab = 'datacentres' and lower(data->>'name') = 'naidac';
  -- Latos is already in the IT & GCC list without a cluster: put it on the BB list
  update records set data = data || jsonb_build_object('name', 'Latos UK', 'contact_name', 'Harry', 'bb', true,
           'cluster', coalesce(nullif(data->>'cluster', ''), 'Cluster TBD'), 'stage', coalesce(nullif(data->>'stage', ''), 'Pipeline'))
    where tab = 'datacentres' and lower(data->>'name') like 'latos%';
  if not exists (select 1 from records where tab = 'datacentres' and lower(data->>'name') like 'latos%') then
    insert into records (vertical, tab, fy, data) values ('itgcc', 'datacentres', '2026-27',
      '{"name": "Latos UK", "contact_name": "Harry", "cluster": "Cluster TBD", "stage": "Pipeline", "bb": true}');
  end if;
end $$;

select name, role, coalesce(vertical, '') as vertical, pipeline_all
  from profiles where pipeline_all or role in ('master', 'ceo') order by name;
