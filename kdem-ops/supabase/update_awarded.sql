-- ============================================================
-- Policy registrations: the "Registered" stage is now "Awarded"
-- (companies that have received the incentive). Safe to re-run.
-- ============================================================
update records set data = jsonb_set(data, '{stage}', '"Awarded"')
 where tab = 'policyreg' and data->>'stage' = 'Registered';

select count(*) as awarded from records where tab = 'policyreg' and data->>'stage' = 'Awarded';
