-- ============================================================
-- Beyond Bengaluru — tasks added on 3 Dec 2026 (Mysuru list + MARGA
-- minutes, Kalaburagi CEO-visit minutes, HDB list), and the Shivamogga
-- office space in the new Infra pipeline. ADDS to the existing tasks.
-- Safe to re-run: it removes only the tasks it adds, then adds them again.
-- ============================================================
do $$
declare
  me uuid := (select id from profiles where lower(email) = 'varun.m@karnatakadigital.in');
  p uuid;
begin
  delete from tasks where vertical = 'bb' and parent_id is null and title in ('Mysuru marketing', 'Mysuru baseline database — ESDM, IT/ITeS/GCC, startups', 'Scope for a Mysuru study (Big Four)', 'Mysuru roadshows', 'NRI forum — global Mysuru diaspora', 'Mysuru-origin CXOs — list', 'MARGA — institutional set-up and funding', 'Women entrepreneurs — Top 10 and Women''s Day programme', 'Ecosystem connections from the CEO visit', 'Capability decks and collateral', 'Equilibrium — mail to the Secretary and MD on its benefits', 'Writer Group — meet in Mumbai', 'Tessolve — 40,000 sq ft LoI', 'Netherlands glass company with Tyagi', 'ESDM land promotion — HDB', '10–20 LoIs from seater startups for the GTC', 'Cluster Seed Fund', 'Arvind Millegri meeting', 'Industry Anchor — weekly calls', 'Bengaluru CXO leaders — pitch HDB', 'Database of IT companies + EV, drones etc.', '1-year progress on the Vision Document — all clusters');

  select id into p from tasks where vertical = 'bb' and parent_id is null and title = 'LEAP Lab and GTC' and cluster = 'Kalaburagi' limit 1;
  if p is not null then
    delete from tasks where parent_id = p and title = 'Get the equipment list for the Common Facility from Zemicon, Aller and Shetty';
    insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) select 'Get the equipment list for the Common Facility from Zemicon, Aller and Shetty', 'bb', cluster, topic, gtc, 'todo', 'medium', null, visibility, 'From the CEO''s Kalaburagi visit, 28 Nov 2026.', (select coalesce(max(sort_order), 0) + 1 from tasks where parent_id = p), false, shared_with, me, p, 'Zemicon, Aller, Shetty' from tasks where id = p;
  end if;

  -- Mysuru · Marketing & outreach
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Mysuru marketing', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. Show Mysuru to the world: progress, developments, opportunities and emerging strengths.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Marketing & outreach'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Continue the monthly Mysuru report', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'MARGA point 1.', 1, false, '{}', me, p, ''),
    ('Launch the Mysuru city tagline competition', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'MARGA point 3: open to citizens, students, institutions and other stakeholders.', 2, false, '{}', me, p, ''),
    ('''Why Mysuru'' promotional video (6–8 min)', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'MARGA point 4: why Mysuru for businesses, talent, investment and innovation.', 3, false, '{}', me, p, 'Adarsh');

  -- Mysuru · Strategic
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Mysuru baseline database — ESDM, IT/ITeS/GCC, startups', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. Capture the existing ecosystem, its growth and the availability of fresh and experienced talent (MARGA point 2).', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Strategic'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('ESDM database', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, ''),
    ('IT / ITeS / GCC database', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, ''),
    ('Startups database', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 3, false, '{}', me, p, ''),
    ('KDEM interns to support as required', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 4, false, '{}', me, p, 'KDEM interns');

  -- Mysuru · Strategic
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Scope for a Mysuru study (Big Four)', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. Engage a Big Four firm to analyse the baseline data and recommend: the sectors with the most opportunity (e.g. RCM, healthcare), Mysuru''s competitive advantages, and the sectors to prioritise.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Strategic'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Define the scope of the study', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, ''),
    ('Shortlist and engage a Big Four firm', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, ''),
    ('Cross-validate KDEM and MARGA findings', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', 'MARGA point 7: ground the positioning in facts, figures and recommendations.', 3, false, '{}', me, p, '');

  -- Mysuru · Strategic
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Mysuru roadshows', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. Based on the study, identify catchment regions and target companies in India and abroad, and run focused outreach including roadshows.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Strategic'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Identify catchment regions and target companies', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', 'After the study.', 1, false, '{}', me, p, ''),
    ('Plan the roadshows', 'bb', 'Mysuru', 'Strategic', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, '');

  -- Mysuru · Marketing & outreach
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('NRI forum — global Mysuru diaspora', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. Make the NRI forum active: connections, investment, mentorship and business opportunities (MARGA point 5).', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Marketing & outreach'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Reach out through AKKA and other associations', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, ''),
    ('Use alumni databases of SJCE, NIE and JSS Vidyapeetha', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, '');

  -- Mysuru · Marketing & outreach
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Mysuru-origin CXOs — list', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. CXOs and senior leaders in India and abroad with a Mysuru connection (MARGA point 6).', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Marketing & outreach'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Build the database of Mysuru-origin CXOs', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, ''),
    ('Engagement strategy for these leaders', 'bb', 'Mysuru', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, '');

  -- Mysuru · New initiatives
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('MARGA — institutional set-up and funding', 'bb', 'Mysuru', 'New initiatives', null, 'todo', 'medium', null, 'vertical', 'From the MARGA meeting with the CEO, 26 Nov 2026. MARGA to be registered as a Section 8 not-for-profit, with directional mentorship, executional leadership and an advisory framework (points 8–9).', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New initiatives'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Register MARGA as a Section 8 company', 'bb', 'Mysuru', 'New initiatives', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'MARGA'),
    ('Set up mentorship, executional leadership and advisory', 'bb', 'Mysuru', 'New initiatives', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, 'MARGA'),
    ('Identify funding and budgets for the priorities with MARGA', 'bb', 'Mysuru', 'New initiatives', null, 'todo', 'medium', null, 'vertical', 'MARGA point 9: joint KDEM–MARGA effort.', 3, false, '{}', me, p, '');

  -- Kalaburagi · New initiatives
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Women entrepreneurs — Top 10 and Women''s Day programme', 'bb', 'Kalaburagi', 'New initiatives', null, 'todo', 'medium', null, 'vertical', 'From the CEO''s Kalaburagi visit, 28 Nov 2026. Women''s entrepreneurship: Top 10 nominations and a Women''s Day programme.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New initiatives'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Nominate the Top 10 women entrepreneurs', 'bb', 'Kalaburagi', 'New initiatives', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'Aller Technologies'),
    ('Women''s Day programme: 100 women students and 10 women entrepreneurs', 'bb', 'Kalaburagi', 'New initiatives', null, 'todo', 'medium', '2027-03-08', 'vertical', '', 2, false, '{}', me, p, 'Namrata Phahtate (Aller Technologies)');

  -- Kalaburagi · General
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Ecosystem connections from the CEO visit', 'bb', 'Kalaburagi', 'General', null, 'todo', 'medium', null, 'vertical', 'From the CEO''s Kalaburagi visit, 28 Nov 2026.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'General'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Put Zemicon in touch with the source for 3D data', 'bb', 'Kalaburagi', 'General', null, 'todo', 'medium', null, 'vertical', 'Pune-based company.', 1, false, '{}', me, p, 'Santosh Huralikoppi'),
    ('Connect Shetty with Innoverse', 'bb', 'Kalaburagi', 'General', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, 'Sujay Mudgal'),
    ('Invite all NAIN institutions for the CEO''s next visit', 'bb', 'Kalaburagi', 'General', null, 'todo', 'medium', null, 'vertical', '', 3, false, '{}', me, p, 'Sujay Mudgal');

  -- Kalaburagi · Marketing & outreach
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Capability decks and collateral', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', 'From the CEO''s Kalaburagi visit, 28 Nov 2026. Decks for ESDM, IT/ITeS, Skilling and GCC; KUDA Building details.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Marketing & outreach'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('ESDM capability deck', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'Zemicon Electronics'),
    ('IT/ITeS capability deck', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, 'Aller Technologies'),
    ('Skilling capability deck', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 3, false, '{}', me, p, 'Aller Technologies'),
    ('GCC capability deck', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 4, false, '{}', me, p, ''),
    ('Share details of the KUDA Building', 'bb', 'Kalaburagi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 5, false, '{}', me, p, 'Sujay Mudgal');

  -- Hubballi-Dharwad-Belagavi · New companies & pipeline
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Equilibrium — mail to the Secretary and MD on its benefits', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New companies & pipeline'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Draft and send the mail to the Secretary and MD', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · New companies & pipeline
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Writer Group — meet in Mumbai', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New companies & pipeline'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Set up the meeting in Mumbai', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · New companies & pipeline
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Tessolve — 40,000 sq ft LoI', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'inprogress', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New companies & pipeline'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Involve Ajay', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'Ajay'),
    ('Meet the Bengaluru leadership', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, ''),
    ('Get the LoI', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 3, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · New companies & pipeline
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Netherlands glass company with Tyagi', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', '2026-12-07', 'vertical', 'Bring a Netherlands glass company in, in partnership with Tyagi.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New companies & pipeline'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Tyagi meeting on 7 December', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', '2026-12-07', 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · New companies & pipeline
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('ESDM land promotion — HDB', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', 'Promote the ESDM land in the clusters to ESDM companies.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New companies & pipeline'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('15 days in Bengaluru reaching out to ESDM companies', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'Ajay, Sujay'),
    ('Make an ESDM deck for BB', 'bb', 'Hubballi-Dharwad-Belagavi', 'New companies & pipeline', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · GTC
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('10–20 LoIs from seater startups for the GTC', 'bb', 'Hubballi-Dharwad-Belagavi', 'GTC', 'Hubballi-Dharwad', 'todo', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'GTC'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Collect 10–20 LoIs from seater startups', 'bb', 'Hubballi-Dharwad-Belagavi', 'GTC', 'Hubballi-Dharwad', 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · New initiatives
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Cluster Seed Fund', 'bb', 'Hubballi-Dharwad-Belagavi', 'New initiatives', null, 'inprogress', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'New initiatives'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Complete KYC documentation with Bharath', 'bb', 'Hubballi-Dharwad-Belagavi', 'New initiatives', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, 'Bharath'),
    ('Pipeline of startups for the CSF Advisory Committee', 'bb', 'Hubballi-Dharwad-Belagavi', 'New initiatives', null, 'todo', 'medium', null, 'vertical', '', 2, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · General
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Arvind Millegri meeting', 'bb', 'Hubballi-Dharwad-Belagavi', 'General', null, 'todo', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'General'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Set up the meeting', 'bb', 'Hubballi-Dharwad-Belagavi', 'General', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · General
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Industry Anchor — weekly calls', 'bb', 'Hubballi-Dharwad-Belagavi', 'General', null, 'inprogress', 'medium', null, 'vertical', 'Regular weekly calls with the Industry Anchor.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'General'), false, '{}', me) returning id into p;

  -- Hubballi-Dharwad-Belagavi · Marketing & outreach
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Bengaluru CXO leaders — pitch HDB', 'bb', 'Hubballi-Dharwad-Belagavi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Marketing & outreach'), false, '{}', me) returning id into p;
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by, parent_id, assignee) values
    ('Connect with CXO leaders in Bengaluru and pitch HDB', 'bb', 'Hubballi-Dharwad-Belagavi', 'Marketing & outreach', null, 'todo', 'medium', null, 'vertical', '', 1, false, '{}', me, p, '');

  -- Hubballi-Dharwad-Belagavi · General
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('Database of IT companies + EV, drones etc.', 'bb', 'Hubballi-Dharwad-Belagavi', 'General', null, 'todo', 'medium', '2026-12-31', 'vertical', 'IT, GCC, ESDM and startups — by 31 December.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'General'), false, '{}', me) returning id into p;

  -- All clusters · Strategic
  insert into tasks (title, vertical, cluster, topic, gtc, status, priority, due_date, visibility, notes, sort_order, strategic, shared_with, created_by)
  values ('1-year progress on the Vision Document — all clusters', 'bb', null, 'Strategic', null, 'todo', 'medium', null, 'vertical', 'One-year progress against the Vision Document for every cluster.', (select coalesce(max(sort_order), 0) + 1 from tasks where vertical = 'bb' and parent_id is null and topic = 'Strategic'), false, '{}', me) returning id into p;

  -- ---------- Infra pipeline: ready office space in Shivamogga (Davanagere cluster) ----------
  if not exists (select 1 from records where vertical = 'bb' and tab = 'infra' and lower(data->>'name') like 'vinyas%') then
    insert into records (vertical, tab, fy, data) values ('bb', 'infra', '2026-27',
      '{"name": "Vinyas Infra Developers — office space", "cluster": "Davanagere", "location": "Shivamogga", "kind": "Office space", "space": "~10,000 (3 floors)", "status": "Offered", "suitable": "GCCs or startups moving out of Bengaluru", "contact_name": "Rakesh and Swetha Adiga", "notes": "Ready-to-use office space with covered parking, offered with Vinyas Infra Developers. Rakesh and Swetha Adiga: 18+ years in IT, postgraduates from IIM-B / IFMR, natives of Shivamogga."}');
  end if;
end $$;
