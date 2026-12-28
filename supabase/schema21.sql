-- Un seul code d'invitation par groupe : à coller après schema20.sql, puis Run. Ne supprime rien.
create or replace function create_invitation(p_group uuid) returns text language plpgsql security definer set search_path=public as $$
declare c text;
begin
  perform 1 from groups where id=p_group and admin_id=auth.uid() and not closed for update;
  if not found then raise exception 'Réservé à l’administrateur d’un groupe ouvert'; end if;
  select code into c from invitations where group_id=p_group order by created_at, code limit 1;
  if c is null then
    c:=upper(substr(md5(random()::text||clock_timestamp()::text),1,8));
    insert into invitations(code,group_id) values(c,p_group);
  end if;
  return c;
end $$;

create or replace function join_group(p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare i invitations; g groups; p profiles; lv levels; n int;
begin
  select * into i from invitations where code=upper(trim(p_code));
  if not found or i.code is distinct from (select code from invitations where group_id=i.group_id order by created_at, code limit 1) then raise exception 'Code d’invitation invalide'; end if;
  select * into g from groups where id=i.group_id for update;
  if g.closed then raise exception 'Ce groupe est fermé'; end if;
  if exists(select 1 from group_members where group_id=g.id and user_id=auth.uid()) then return g.id; end if;
  select * into p from profiles where id=auth.uid();
  select * into lv from levels where id=g.level_id;
  if p.suspended or p.institution_id is distinct from g.institution_id or p.level_id is distinct from g.level_id
     or (lv.has_filiere and lower(trim(p.filiere_txt)) is distinct from lower(trim(g.filiere_txt))) then
    raise exception 'Ce groupe est réservé aux étudiants du même établissement et du même niveau (et de la même filière dès la L2)'; end if;
  select count(*) into n from group_members where group_id=g.id;
  if n>=g.max_members then raise exception 'Le nombre maximal d’étudiants de ce groupe est atteint'; end if;
  insert into group_members values(g.id,auth.uid());
  return g.id;
end $$;
