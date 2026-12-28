-- Modifier le quiz de la semaine : à coller après schema18.sql, puis Run.
create or replace function quiz_admin() returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from profiles where id=auth.uid() and is_admin) then raise exception 'Réservé à l’administration'; end if;
  return (select jsonb_build_object('id',z.id,'titre',z.titre,'questions',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'texte',q.texte,'choix',q.choix,'bonne',q.bonne) order by q.position)
    from quiz_questions q where q.quiz_id=z.id),'[]')) from quizzes z where z.semaine=lundi());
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
  delete from quiz_questions where quiz_id=p_id and not (id=any(garde));
end $$;
