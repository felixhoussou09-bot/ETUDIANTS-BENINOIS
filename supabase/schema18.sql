-- Quiz et ligue de la semaine : à coller après schema17.sql, puis Run. Ne supprime aucun ancien point.
create table quizzes(id uuid primary key default gen_random_uuid(), titre text not null, semaine date not null unique);
create table quiz_questions(id uuid primary key default gen_random_uuid(), quiz_id uuid references quizzes on delete cascade, position int, texte text, choix text[], bonne int);
create table quiz_reponses(user_id uuid references profiles on delete cascade, question_id uuid references quiz_questions on delete cascade, vu timestamptz default now(), choix int, points int not null default 0, primary key(user_id,question_id));
create table ligue(user_id uuid primary key references profiles on delete cascade, division int not null default 1);
create table ligue_closes(semaine date primary key);
alter table quizzes enable row level security; alter table quiz_questions enable row level security;
alter table quiz_reponses enable row level security; alter table ligue enable row level security; alter table ligue_closes enable row level security;

create function lundi() returns date language sql stable as $$ select date_trunc('week', now() at time zone 'Africa/Porto-Novo')::date $$;

create view quiz_scores as select z.semaine, r.user_id, sum(r.points)::int pts from quiz_reponses r
  join quiz_questions q on q.id=r.question_id join quizzes z on z.id=q.quiz_id group by 1,2;
revoke all on quiz_scores from anon, authenticated;

-- Clôture des semaines passées : 30 % montent, 30 % du bas et les absents descendent.
create function clore_ligue() returns void language plpgsql security definer set search_path=public as $$
declare w date;
begin
  perform pg_advisory_xact_lock(18);
  for w in select semaine from quizzes where semaine<lundi() and semaine not in (select semaine from ligue_closes) order by semaine loop
    with r as (select l.user_id, s.pts, percent_rank() over(partition by l.division order by s.pts desc) pr,
        count(*) over(partition by l.division) n
      from ligue l join quiz_scores s on s.user_id=l.user_id and s.semaine=w)
    update ligue l set division=greatest(1,least(3,l.division+x.d)) from (
      select l2.user_id, case when r.user_id is null then -1 when r.pts>0 and r.pr<0.3 then 1 when r.n>=4 and r.pr>0.7 then -1 else 0 end d
      from ligue l2 left join r on r.user_id=l2.user_id) x where x.user_id=l.user_id;
    insert into ligue_closes values(w);
  end loop;
end $$;
revoke execute on function clore_ligue() from public, anon, authenticated;

create function publier_quiz(p_titre text, p_questions jsonb) returns void language plpgsql security definer set search_path=public as $$
declare z uuid; q jsonb; i int:=0;
begin
  if not exists(select 1 from profiles where id=auth.uid() and is_admin) then raise exception 'Réservé à l’administration'; end if;
  perform clore_ligue();
  if exists(select 1 from quizzes where semaine=lundi()) then raise exception 'Le quiz de cette semaine est déjà publié'; end if;
  insert into quizzes(titre,semaine) values(p_titre,lundi()) returning id into z;
  for q in select * from jsonb_array_elements(p_questions) loop i:=i+1;
    insert into quiz_questions(quiz_id,position,texte,choix,bonne) values(z,i,q->>'texte',array(select jsonb_array_elements_text(q->'choix')),(q->>'bonne')::int);
  end loop;
end $$;

-- Donne la question suivante ; le chrono de 30 s démarre côté serveur.
create function quiz_suivante() returns jsonb language plpgsql security definer set search_path=public as $$
declare q quiz_questions; t timestamptz;
begin
  if auth.uid() is null then raise exception 'Connectez-vous'; end if;
  perform clore_ligue();
  insert into ligue(user_id) select id from profiles where id=auth.uid() on conflict do nothing;
  select qq.* into q from quiz_questions qq join quizzes z on z.id=qq.quiz_id and z.semaine=lundi()
    where not exists(select 1 from quiz_reponses r where r.question_id=qq.id and r.user_id=auth.uid() and (r.choix is not null or r.vu<now()-interval '30 seconds'))
    order by qq.position limit 1;
  if q.id is null then return null; end if;
  insert into quiz_reponses(user_id,question_id) values(auth.uid(),q.id) on conflict do nothing;
  select vu into t from quiz_reponses where user_id=auth.uid() and question_id=q.id;
  return jsonb_build_object('id',q.id,'texte',q.texte,'choix',q.choix,'reste',greatest(0,30-floor(extract(epoch from now()-t)))::int);
end $$;

create function quiz_repondre(p_id uuid, p_choix int) returns int language plpgsql security definer set search_path=public as $$
declare g int;
begin
  update quiz_reponses r set choix=p_choix, points=case when p_choix=q.bonne and now()-r.vu<=interval '31 seconds'
      then 10+greatest(0,least(5,ceil((30-extract(epoch from now()-r.vu))/5)::int)) else 0 end
    from quiz_questions q join quizzes z on z.id=q.quiz_id
    where r.question_id=p_id and q.id=p_id and z.semaine=lundi() and r.user_id=auth.uid() and r.choix is null returning r.points into g;
  return coalesce(g,0);
end $$;

create function ligue_etat() returns jsonb language plpgsql security definer set search_path=public as $$
declare d int; a date;
begin
  if auth.uid() is null then raise exception 'Connectez-vous'; end if;
  perform clore_ligue();
  select coalesce((select division from ligue where user_id=auth.uid()),1) into d;
  select max(semaine) into a from quizzes where semaine<lundi();
  return jsonb_build_object('division',d,'moi',auth.uid(),
   'titre',(select titre from quizzes where semaine=lundi()),
   'classement',coalesce((select jsonb_agg(to_jsonb(x) order by x.pts desc) from (select p.id, p.prenom||' '||p.nom nom, s.pts
      from quiz_scores s join ligue l on l.user_id=s.user_id join profiles p on p.id=s.user_id where s.semaine=lundi() and l.division=d and not p.suspended) x),'[]'),
   'universites',coalesce((select jsonb_agg(to_jsonb(x) order by x.moy desc) from (select u.nom, round(avg(s.pts))::int moy, count(*) n
      from quiz_scores s join profiles p on p.id=s.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
      where s.semaine=lundi() group by u.id,u.nom) x),'[]'),
   'podium',coalesce((select jsonb_agg(to_jsonb(x) order by x.pts desc) from (select p.prenom||' '||p.nom nom, s.pts from quiz_scores s join profiles p on p.id=s.user_id
      where s.semaine=a and s.pts>0 and not p.suspended order by s.pts desc limit 3) x),'[]'));
end $$;

-- En séance : la proposition retenue ne donne plus de point.
create or replace function next_question(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions; n int;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase<>'vote' then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  select count(*) into n from session_members where session_id=p_id;
  if (select count(*) from votes where question_id=q.id and ok)<n then raise exception 'Tout le monde doit répondre Oui'; end if;
  update sessions set phase='question' where id=p_id;
end $$;
