-- ============================================================
-- Re-link Varun's account after it was deleted and re-created in
-- Supabase. Safe to re-run.
--
-- A re-created user gets a new id. This makes the new account Master
-- again (with "sees all pipelines"), and moves everything still tied to
-- the old id — tasks created, private tasks shared with you, records,
-- meetings, resources, events, personal items, My documents files and
-- direct messages others sent you —
-- over to the new id.
-- Not recoverable this way: chat messages YOU sent from the old account
-- (Supabase deleted them along with the old profile).
-- ============================================================
do $$
declare
  new_id uuid := (select id from auth.users where lower(email) = 'varun.m@karnatakadigital.in' limit 1);
  old_id uuid;
  r record;
begin
  if new_id is null then raise exception 'No login for varun.m@karnatakadigital.in — add the user in Supabase first'; end if;

  -- the old id: who created the tasks loaded by the BB scripts (no profile any more)
  select t.created_by into old_id from tasks t
   where t.vertical = 'bb' and t.title in ('CoE Dashboard handover', 'Mysuru marketing', 'LEAP Lab and GTC')
     and t.created_by is not null and t.created_by <> new_id
     and not exists (select 1 from profiles p where p.id = t.created_by)
   limit 1;

  -- 1. the new account: Master, sees every pipeline
  insert into profiles (id, email, name, role)
    values (new_id, 'varun.m@karnatakadigital.in', 'Varun M', 'master')
    on conflict (id) do nothing;
  update profiles set role = 'master', vertical = null, cluster = null, pipeline_all = true,
                      email = 'varun.m@karnatakadigital.in',
                      name = case when coalesce(name, '') in ('', 'varun.m') then 'Varun M' else name end
   where id = new_id;

  -- 2. move everything tied to the old id
  if old_id is not null then
    for r in select table_name, column_name, data_type from information_schema.columns
              where table_schema = 'public' and udt_name in ('uuid', '_uuid')
                and column_name in ('created_by', 'user_id', 'shared_with', 'sender')
    loop
      if r.data_type = 'ARRAY' then
        execute format('update public.%I set %I = array_replace(%I, $1, $2) where $1 = any(%I)',
                       r.table_name, r.column_name, r.column_name, r.column_name) using old_id, new_id;
      else
        execute format('update public.%I set %I = $2 where %I = $1', r.table_name, r.column_name, r.column_name)
          using old_id, new_id;
      end if;
    end loop;
    -- Direct messages: the conversation id holds both people's ids (sorted),
    -- so messages others sent you move to the new conversation, with files
    for r in select distinct channel as oldch,
                    'dm:' || (select string_agg(x, ':' order by x)
                              from unnest(string_to_array(replace(substr(channel, 4), old_id::text, new_id::text), ':')) x) as newch
               from messages where channel like 'dm:%' and channel like '%' || old_id::text || '%'
    loop
      update messages set channel = r.newch,
             attachments = replace(attachments::text, 'comms/' || r.oldch || '/', 'comms/' || r.newch || '/')::jsonb
       where channel = r.oldch;
      update storage.objects set name = 'comms/' || r.newch || substr(name, length('comms/' || r.oldch) + 1)
       where bucket_id = 'docs' and name like 'comms/' || r.oldch || '/%';
    end loop;
    -- My documents live under personal/<user id>/
    update storage.objects set name = new_id::text || substr(name, length(old_id::text) + 1)
     where bucket_id = 'personal' and name like old_id::text || '/%';
    raise notice 'Moved data from % to %', old_id, new_id;
  else
    raise notice 'No old account data found to move; the new account is Master now.';
  end if;
end $$;

select name, email, role, pipeline_all from profiles where lower(email) = 'varun.m@karnatakadigital.in';
