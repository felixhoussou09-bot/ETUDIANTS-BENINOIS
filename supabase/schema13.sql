-- Points : donnés seulement si la salle compte au moins 3 étudiants. À coller après schema12.sql, puis Run. Ne supprime rien.
create or replace function next_question(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions; n int;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase<>'vote' then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  select count(*) into n from session_members where session_id=p_id;
  if (select count(*) from votes where question_id=q.id and ok)<n then raise exception 'Tout le monde doit répondre Oui'; end if;
  if q.auteur_id is not null and n>=3 then insert into points(user_id,question_id) values(q.auteur_id,q.id) on conflict do nothing; end if;
  update sessions set phase='question' where id=p_id;
end $$;
