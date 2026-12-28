-- Entrer dans la salle sans code : à coller après schema21.sql, puis Run. Ne supprime rien.
create or replace function salle_en_cours(p_group uuid) returns uuid language sql stable security definer set search_path=public as $$
  select id from sessions where group_id=p_group and status in ('attente','live')
    and exists(select 1 from group_members where group_id=p_group and user_id=auth.uid())
  order by created_at desc limit 1 $$;

create or replace function entrer_salle(p_group uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare sid uuid;
begin
  sid:=salle_en_cours(p_group);
  if sid is null then raise exception 'Aucune salle n’est ouverte'; end if;
  insert into session_members(session_id,user_id) values(sid,auth.uid()) on conflict do nothing;
  return sid;
end $$;
