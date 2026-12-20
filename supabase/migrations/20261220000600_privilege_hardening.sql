-- Privilege hardening for the API roles.
--
-- Supabase grants ALL on public tables to anon and authenticated by default and
-- relies on Row Level Security. TRUNCATE, REFERENCES and TRIGGER are not governed
-- by RLS, so they are removed from the API roles for current and future tables.

revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke truncate, references, trigger on all tables in schema audit from anon, authenticated;

alter default privileges in schema public
  revoke truncate, references, trigger on tables from anon, authenticated;

-- Private functions are callable only where granted explicitly, function by function.
revoke execute on all functions in schema private from public;

-- Sequences are only advanced by server code.
revoke usage, select, update on all sequences in schema public from anon, authenticated;
alter default privileges in schema public
  revoke usage, select, update on sequences from anon, authenticated;
