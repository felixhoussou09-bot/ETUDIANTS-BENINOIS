-- Filière écrite à la main par l'étudiant : à coller après schema11.sql, puis Run. Ne supprime rien.
alter table profiles add column if not exists filiere_txt text;
alter table groups add column if not exists filiere_txt text;
update profiles p set filiere_txt=f.nom from filieres f where f.id=p.filiere_id and p.filiere_txt is null;
update groups g set filiere_txt=f.nom from filieres f where f.id=g.filiere_id and g.filiere_txt is null;
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,nom,prenom,institution_id,level_id,filiere_txt) values(new.id,
  new.raw_user_meta_data->>'nom', new.raw_user_meta_data->>'prenom',
  nullif(new.raw_user_meta_data->>'institution_id','')::int, nullif(new.raw_user_meta_data->>'level_id','')::int,
  nullif(trim(new.raw_user_meta_data->>'filiere'),'')); return new; end $$;
create or replace function create_group(p_nom text, p_matiere text, p_max int) returns uuid language plpgsql security definer set search_path=public as $$
declare p profiles; lv levels; gid uuid;
begin
  select * into p from profiles where id=auth.uid();
  if not found then raise exception 'Profil introuvable'; end if;
  if p.suspended then raise exception 'Compte suspendu'; end if;
  if p_max<2 or p_max>20 then raise exception 'Le groupe doit avoir entre 2 et 20 étudiants'; end if;
  select * into lv from levels where id=p.level_id;
  insert into groups(nom,matiere,max_members,admin_id,institution_id,level_id,filiere_txt)
    values(p_nom,p_matiere,p_max,p.id,p.institution_id,p.level_id,case when lv.has_filiere then p.filiere_txt end) returning id into gid;
  insert into group_members values(gid,p.id);
  return gid;
end $$;
create or replace function join_group(p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare i invitations; g groups; p profiles; lv levels; n int;
begin
  select * into i from invitations where code=upper(trim(p_code)) for update;
  if not found or i.used_at is not null then raise exception 'Invitation invalide ou déjà utilisée'; end if;
  select * into g from groups where id=i.group_id;
  if g.closed then raise exception 'Ce groupe est fermé'; end if;
  select * into p from profiles where id=auth.uid();
  select * into lv from levels where id=g.level_id;
  if p.suspended or p.institution_id is distinct from g.institution_id or p.level_id is distinct from g.level_id
     or (lv.has_filiere and lower(trim(p.filiere_txt)) is distinct from lower(trim(g.filiere_txt))) then
    raise exception 'Ce groupe est réservé aux étudiants du même établissement et du même niveau (et de la même filière dès la L2)'; end if;
  select count(*) into n from group_members where group_id=g.id;
  if n>=g.max_members then raise exception 'Ce groupe est complet'; end if;
  insert into group_members values(g.id,auth.uid());
  update invitations set used_by=auth.uid(), used_at=now() where code=i.code;
  return g.id;
end $$;
create or replace function rechercher_etudiants(p_q text default '', p_univ int default null, p_inst int default null, p_niveau int default null, p_filiere text default '')
returns table(nom text, universite text, etablissement text, filiere text, niveau text) language sql security definer stable set search_path=public as $$
  select p.prenom||' '||p.nom, u.nom, i.nom, p.filiere_txt, l.label
  from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
  join levels l on l.id=p.level_id
  where auth.uid() is not null and not p.suspended and (p_q='' or (p.prenom||' '||p.nom) ilike '%'||p_q||'%')
    and (p_univ is null or u.id=p_univ) and (p_inst is null or i.id=p_inst) and (p_niveau is null or l.id=p_niveau)
    and (p_filiere='' or p.filiere_txt ilike '%'||p_filiere||'%')
  order by 1 limit 50 $$;
create or replace function classement(p_scope text, p_hebdo boolean default false) returns table(rang bigint, nom text, universite text, pts bigint)
language sql security definer stable set search_path=public as $$
  with me as (select p.*, c.university_id as uid, c.id as cid from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id where p.id=auth.uid()),
  t as (select p.id, p.prenom||' '||p.nom as nom, u.nom as uni, count(pt.id) as pts
    from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
    left join points pt on pt.user_id=p.id and (not p_hebdo or pt.created_at>=date_trunc('week',now())) cross join me
    where case p_scope when 'universite' then c.university_id=me.uid when 'campus' then c.id=me.cid when 'etablissement' then p.institution_id=me.institution_id
      when 'filiere' then p.institution_id=me.institution_id and lower(trim(p.filiere_txt)) is not distinct from lower(trim(me.filiere_txt))
      when 'niveau' then p.level_id=me.level_id else true end
    group by p.id,u.nom)
  select rank() over(order by pts desc), nom, uni, pts from t where pts>0 order by pts desc, nom limit 10 $$;
