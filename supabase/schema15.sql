-- Revenir à la salle actuelle + suppression des défis et saisons. À coller après schema14.sql (ou schema13.sql), puis Run. Ne supprime rien par lui-même.
create or replace function salle_en_cours(p_group uuid) returns uuid language plpgsql security definer set search_path=public as $$
declare s sessions;
begin
  if not exists(select 1 from group_members where group_id=p_group and user_id=auth.uid()) then return null; end if;
  select * into s from sessions where group_id=p_group and status in ('attente','live') order by created_at desc limit 1;
  if not found then return null; end if;
  if s.status='attente' then insert into session_members(session_id,user_id) values(s.id,auth.uid()) on conflict do nothing; end if;
  if not exists(select 1 from session_members where session_id=s.id and user_id=auth.uid()) then return null; end if;
  return s.id;
end $$;
create or replace function admin_supprimer_defi(p_id int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not is_admin() then raise exception 'Réservé à l''administrateur'; end if;
  delete from certificates where challenge_id=p_id;
  delete from challenges where id=p_id;
end $$;
create or replace function admin_supprimer_saison(p_id int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not is_admin() then raise exception 'Réservé à l''administrateur'; end if;
  update challenges set season_id=null where season_id=p_id;
  delete from seasons where id=p_id;
end $$;
