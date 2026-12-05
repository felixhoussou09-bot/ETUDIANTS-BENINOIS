-- Statistiques et recherche d'étudiants : à coller après schema6.sql, puis Run.
create function mes_stats() returns jsonb language sql security definer stable set search_path=public as $$
  with t as (select date_trunc('week',pt.created_at)::date sem, c.university_id uid, pt.user_id, count(*) pts
      from points pt join profiles p on p.id=pt.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id
      where pt.created_at<date_trunc('week',now()) group by 1,2,3),
  w as (select *, rank() over(partition by sem,uid order by pts desc) r, max(pts) over(partition by sem) mx from t)
  select jsonb_build_object('groupes',(select count(*) from group_members where user_id=auth.uid()),
    'seances',(select count(*) from session_members where user_id=auth.uid()),
    'propositions',(select count(*) from points where user_id=auth.uid()),
    'victoires_univ',(select count(*) from w where user_id=auth.uid() and r=1),
    'victoires_gen',(select count(*) from w where user_id=auth.uid() and r=1 and pts=mx)) $$;

create function rechercher_etudiants(p_q text default '', p_univ int default null, p_inst int default null, p_niveau int default null, p_filiere text default '')
returns table(nom text, universite text, etablissement text, filiere text, niveau text) language sql security definer stable set search_path=public as $$
  select p.prenom||' '||p.nom, u.nom, i.nom, f.nom, l.label
  from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
  join levels l on l.id=p.level_id left join filieres f on f.id=p.filiere_id
  where auth.uid() is not null and not p.suspended and (p_q='' or (p.prenom||' '||p.nom) ilike '%'||p_q||'%')
    and (p_univ is null or u.id=p_univ) and (p_inst is null or i.id=p_inst) and (p_niveau is null or l.id=p_niveau)
    and (p_filiere='' or f.nom ilike '%'||p_filiere||'%')
  order by 1 limit 50 $$;
