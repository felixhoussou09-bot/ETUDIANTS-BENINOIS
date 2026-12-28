-- Chrono du quiz en pause + points du quiz dans le profil : à coller après schema22.sql, puis Run. Ne supprime rien.
alter table quiz_reponses add column if not exists ecoule numeric not null default 30;
alter table quiz_reponses alter column ecoule set default 0;

create or replace function quiz_tic(p_id uuid) returns void language sql security definer set search_path=public as $$
  update quiz_reponses set ecoule=ecoule+least(extract(epoch from now()-vu),2), vu=now()
  where question_id=p_id and user_id=auth.uid() and choix is null $$;

create or replace function quiz_suivante() returns jsonb language plpgsql security definer set search_path=public as $$
declare q quiz_questions; t numeric;
begin
  if auth.uid() is null then raise exception 'Connectez-vous'; end if;
  perform clore_ligue();
  insert into ligue(user_id) select id from profiles where id=auth.uid() on conflict do nothing;
  select qq.* into q from quiz_questions qq join quizzes z on z.id=qq.quiz_id and z.semaine=lundi()
    where not qq.supprime and not exists(select 1 from quiz_reponses r where r.question_id=qq.id and r.user_id=auth.uid() and (r.choix is not null or r.ecoule>=30))
    order by qq.position limit 1;
  if q.id is null then return null; end if;
  insert into quiz_reponses(user_id,question_id) values(auth.uid(),q.id) on conflict do nothing;
  update quiz_reponses set vu=now() where user_id=auth.uid() and question_id=q.id returning ecoule into t;
  return jsonb_build_object('id',q.id,'texte',q.texte,'choix',q.choix,'reste',greatest(0,ceil(30-t))::int);
end $$;

create or replace function quiz_repondre(p_id uuid, p_choix int) returns int language plpgsql security definer set search_path=public as $$
declare g int;
begin
  update quiz_reponses r set choix=p_choix, points=case when p_choix=q.bonne and r.ecoule+least(extract(epoch from now()-r.vu),2)<=31
      then 10+greatest(0,least(5,ceil((30-r.ecoule-least(extract(epoch from now()-r.vu),2))/5)::int)) else 0 end
    from quiz_questions q join quizzes z on z.id=q.quiz_id
    where r.question_id=p_id and q.id=p_id and z.semaine=lundi() and r.user_id=auth.uid() and r.choix is null returning r.points into g;
  return coalesce(g,0);
end $$;

create or replace function mes_points_quiz() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('total',coalesce(sum(pts),0),'semaines',coalesce(jsonb_object_agg(to_char(semaine,'DD/MM'),pts) filter (where semaine>lundi()-56),'{}'))
  from quiz_scores where user_id=auth.uid() $$;
