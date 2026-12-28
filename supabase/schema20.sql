-- Supprimer une question sans perdre les points : à coller après schema19.sql, puis Run.
alter table quiz_questions add column if not exists supprime boolean not null default false;

create or replace function quiz_admin() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from profiles where id=auth.uid() and is_admin) then raise exception 'Réservé à l’administration'; end if;
  return (select jsonb_build_object('id',z.id,'titre',z.titre,'questions',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'texte',q.texte,'choix',q.choix,'bonne',q.bonne) order by q.position)
    from quiz_questions q where q.quiz_id=z.id and not q.supprime),'[]')) from quizzes z where z.semaine=lundi());
end $$;

create or replace function modifier_quiz(p_id uuid, p_titre text, p_questions jsonb) returns void language plpgsql security definer set search_path=public as $$
declare q jsonb; i int:=0; n uuid; garde uuid[]:='{}';
begin
  if not exists(select 1 from profiles where id=auth.uid() and is_admin) then raise exception 'Réservé à l’administration'; end if;
  if jsonb_array_length(p_questions)=0 then raise exception 'Le quiz doit garder au moins une question'; end if;
  update quizzes set titre=p_titre where id=p_id and semaine=lundi();
  if not found then raise exception 'Seul le quiz de cette semaine peut être modifié'; end if;
  for q in select * from jsonb_array_elements(p_questions) loop i:=i+1;
    if q->>'id' is null then
      insert into quiz_questions(quiz_id,position,texte,choix,bonne) values(p_id,i,q->>'texte',array(select jsonb_array_elements_text(q->'choix')),(q->>'bonne')::int) returning id into n;
    else
      update quiz_questions set position=i, texte=q->>'texte', choix=array(select jsonb_array_elements_text(q->'choix')), bonne=(q->>'bonne')::int
        where id=(q->>'id')::uuid and quiz_id=p_id returning id into n;
      if not found then raise exception 'Question introuvable, rechargez la page'; end if;
    end if;
    garde:=garde||n;
  end loop;
  update quiz_questions set supprime=true where quiz_id=p_id and not (id=any(garde));
end $$;

create or replace function quiz_suivante() returns jsonb language plpgsql security definer set search_path=public as $$
declare q quiz_questions; t timestamptz;
begin
  if auth.uid() is null then raise exception 'Connectez-vous'; end if;
  perform clore_ligue();
  insert into ligue(user_id) select id from profiles where id=auth.uid() on conflict do nothing;
  select qq.* into q from quiz_questions qq join quizzes z on z.id=qq.quiz_id and z.semaine=lundi()
    where not qq.supprime and not exists(select 1 from quiz_reponses r where r.question_id=qq.id and r.user_id=auth.uid() and (r.choix is not null or r.vu<now()-interval '30 seconds'))
    order by qq.position limit 1;
  if q.id is null then return null; end if;
  insert into quiz_reponses(user_id,question_id) values(auth.uid(),q.id) on conflict do nothing;
  select vu into t from quiz_reponses where user_id=auth.uid() and question_id=q.id;
  return jsonb_build_object('id',q.id,'texte',q.texte,'choix',q.choix,'reste',greatest(0,30-floor(extract(epoch from now()-t)))::int);
end $$;

