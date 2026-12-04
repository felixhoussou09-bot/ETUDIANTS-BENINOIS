-- Tableau d'honneur : à coller dans SQL Editor après schema3.sql, puis Run.
create function tableau_honneur() returns jsonb language sql security definer stable set search_path=public as $$
  with t as (select date_trunc('week',pt.created_at)::date sem, u.id uid, u.nom uni, p.id pid, p.prenom||' '||p.nom nom, count(*) pts
      from points pt join profiles p on p.id=pt.user_id join institutions i on i.id=p.institution_id
      join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id group by 1,2,3,4,5),
  w as (select *, rank() over(partition by sem,uid order by pts desc) r from t),
  b as (select *, pts=max(pts) over(partition by sem) as gen from w where r=1 and sem<date_trunc('week',now())::date),
  tot as (select nom, uni, sum(pts) pts, rank() over(order by sum(pts) desc) rg from t group by pid,nom,uni)
  select jsonb_build_object(
    'top',(select coalesce(jsonb_agg(jsonb_build_object('rg',rg,'nom',nom,'uni',uni,'pts',pts) order by rg,nom),'[]') from tot where rg<=10),
    'semaines',(select coalesce(jsonb_agg(jsonb_build_object('sem',sem,'uni',uni,'nom',nom,'pts',pts,'gen',gen) order by sem desc,pts desc),'[]')
      from (select * from b order by sem desc limit 40) x),
    'multi',(select coalesce(jsonb_agg(jsonb_build_object('nom',nom,'n',n) order by n desc),'[]')
      from (select nom,count(*) n from b where gen group by pid,nom having count(*)>=2) m)) $$;
