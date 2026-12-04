-- Badges : à coller dans SQL Editor après schema4.sql, puis Run.
-- Calcul sur les semaines terminées, par université. Ex aequo : même rang, donc même badge.
create function mes_badges() returns jsonb language sql security definer stable set search_path=public as $$
  with t as (select date_trunc('week',pt.created_at)::date sem, c.university_id uid, pt.user_id, count(*) pts
      from points pt join profiles p on p.id=pt.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id
      where pt.created_at<date_trunc('week',now()) group by 1,2,3),
  w as (select *, rank() over(partition by sem,uid order by pts desc) r from t)
  select jsonb_build_object('merite',count(*) filter (where r=1),'or',count(*) filter (where r=1),
    'argent',count(*) filter (where r=2),'bronze',count(*) filter (where r=3),
    'total',(select count(*) from points where user_id=auth.uid()))
  from w where user_id=auth.uid() $$;
