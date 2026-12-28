-- Seuls les quiz donnent des points : à coller après schema23.sql, puis Run. Ne supprime rien.
create or replace view points_quiz as
  select row_number() over () as id, s.user_id, s.semaine::timestamptz as created_at
  from quiz_scores s cross join generate_series(1, s.pts);
revoke all on points_quiz from anon, authenticated;

-- Classements, tableau d'honneur, badges et profil lisent désormais les points du quiz.
do $$
declare f record;
begin
  for f in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.prokind='f' and p.prosrc ~* '(from|join)\s+points\M' and p.prosrc !~* 'delete\s+from\s+points\M'
  loop
    execute regexp_replace(pg_get_functiondef(f.oid), '(from|join)(\s+)points\M', '\1\2points_quiz', 'gi');
  end loop;
end $$;
