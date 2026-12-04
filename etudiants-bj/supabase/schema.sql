-- Étudiants du Bénin : structure de base. À coller dans Supabase > SQL Editor, puis Run.
create table universities(id serial primary key, nom text not null);
create table campuses(id serial primary key, university_id int references universities on delete cascade, nom text not null);
create table institutions(id serial primary key, campus_id int references campuses on delete cascade, nom text not null);
create table levels(id serial primary key, label text not null, has_filiere boolean default true, ordre int);
create table filieres(id serial primary key, institution_id int references institutions on delete cascade, nom text not null);
create table profiles(id uuid primary key references auth.users on delete cascade, nom text, prenom text,
  institution_id int references institutions, level_id int references levels, filiere_id int references filieres,
  is_admin boolean default false, suspended boolean default false);
create table groups(id uuid primary key default gen_random_uuid(), nom text not null, matiere text,
  max_members int not null check (max_members between 2 and 20), admin_id uuid references profiles not null,
  institution_id int references institutions, level_id int references levels, filiere_id int references filieres,
  closed boolean default false, created_at timestamptz default now());
create table group_members(group_id uuid references groups on delete cascade, user_id uuid references profiles on delete cascade, primary key(group_id, user_id));
create table invitations(code text primary key, group_id uuid references groups on delete cascade, used_by uuid, used_at timestamptz, created_at timestamptz default now());

create function is_admin() returns boolean language sql security definer stable set search_path=public as
$$ select coalesce((select is_admin from profiles where id=auth.uid()),false) $$;

do $$ declare t text; begin
  foreach t in array array['universities','campuses','institutions','levels','filieres'] loop
    execute format('alter table %I enable row level security',t);
    execute format('create policy lecture on %I for select using (true)',t);
    execute format('create policy admin_ecriture on %I for all using (is_admin()) with check (is_admin())',t);
  end loop; end $$;
alter table profiles enable row level security;
create policy profil_lecture on profiles for select using (id=auth.uid() or is_admin());
create policy profil_admin on profiles for update using (is_admin());
alter table groups enable row level security;
create policy groupe_membres on groups for select using (id in (select group_id from group_members where user_id=auth.uid()));
alter table group_members enable row level security;
create policy membre_lecture on group_members for select using (user_id=auth.uid());
alter table invitations enable row level security; -- aucun accès direct : tout passe par les fonctions ci-dessous

create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into profiles(id,nom,prenom,institution_id,level_id,filiere_id) values(new.id,
  new.raw_user_meta_data->>'nom', new.raw_user_meta_data->>'prenom',
  nullif(new.raw_user_meta_data->>'institution_id','')::int, nullif(new.raw_user_meta_data->>'level_id','')::int,
  nullif(new.raw_user_meta_data->>'filiere_id','')::int); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

create function create_group(p_nom text, p_matiere text, p_max int) returns uuid language plpgsql security definer set search_path=public as $$
declare p profiles; lv levels; gid uuid;
begin
  select * into p from profiles where id=auth.uid();
  if not found then raise exception 'Profil introuvable'; end if;
  if p.suspended then raise exception 'Compte suspendu'; end if;
  if p_max<2 or p_max>20 then raise exception 'Le groupe doit avoir entre 2 et 20 étudiants'; end if;
  select * into lv from levels where id=p.level_id;
  insert into groups(nom,matiere,max_members,admin_id,institution_id,level_id,filiere_id)
    values(p_nom,p_matiere,p_max,p.id,p.institution_id,p.level_id,case when lv.has_filiere then p.filiere_id end) returning id into gid;
  insert into group_members values(gid,p.id);
  return gid;
end $$;

create function create_invitation(p_group uuid) returns text language plpgsql security definer set search_path=public as $$
declare c text;
begin
  if not exists(select 1 from groups where id=p_group and admin_id=auth.uid() and not closed) then
    raise exception 'Réservé à l’administrateur d’un groupe ouvert'; end if;
  c:=upper(substr(md5(random()::text||clock_timestamp()::text),1,8));
  insert into invitations(code,group_id) values(c,p_group);
  return c;
end $$;

create function join_group(p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare i invitations; g groups; p profiles; lv levels; n int;
begin
  select * into i from invitations where code=upper(trim(p_code)) for update;
  if not found or i.used_at is not null then raise exception 'Invitation invalide ou déjà utilisée'; end if;
  select * into g from groups where id=i.group_id;
  if g.closed then raise exception 'Ce groupe est fermé'; end if;
  select * into p from profiles where id=auth.uid();
  select * into lv from levels where id=g.level_id;
  if p.suspended or p.institution_id is distinct from g.institution_id or p.level_id is distinct from g.level_id
     or (lv.has_filiere and p.filiere_id is distinct from g.filiere_id) then
    raise exception 'Ce groupe est réservé aux étudiants du même établissement et du même niveau (et de la même filière dès la L2)'; end if;
  select count(*) into n from group_members where group_id=g.id;
  if n>=g.max_members then raise exception 'Ce groupe est complet'; end if;
  insert into group_members values(g.id,auth.uid());
  update invitations set used_by=auth.uid(), used_at=now() where code=i.code;
  return g.id;
end $$;

create function close_group(p_group uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  update groups set closed=true where id=p_group and admin_id=auth.uid();
  if not found then raise exception 'Réservé à l’administrateur du groupe'; end if;
end $$;

insert into universities(nom) values ('Université d’Abomey-Calavi (UAC)'),('Université de Parakou (UP)'),('Université nationale d’agriculture (UNA)'),('Université nationale des sciences, technologies, ingénierie et mathématiques (UNSTIM)');
insert into levels(label,has_filiere,ordre) values ('Licence 1',false,1),('Licence 2',true,2),('Licence 3',true,3),('Master 1',true,4),('Master 2',true,5);
insert into campuses(university_id,nom) select id,'Abomey-Calavi' from universities where nom like '%(UAC)';
insert into institutions(campus_id,nom) select c.id,v.n from campuses c, (values
 ('FADESP – Droit et Science politique'),('FASEG – Sciences économiques et Gestion'),('FASHS – Sciences humaines et sociales'),('FAST – Sciences et Techniques'),
 ('FLLAC – Lettres, Langues, Arts et Communication'),('FSA – Sciences agronomiques'),('ENA – École nationale d’Administration'),('ENSTIC – Information et Communication'),
 ('EPAC – École polytechnique d’Abomey-Calavi'),('IFRI – Informatique'),('INE – Institut national de l’Eau'),('ICaV – Cadre de Vie'),('INMAAC – Métiers d’art, Archéologie et Culture'),
 ('ILACI – Langues arabes et Cultures islamiques'),('IC – Institut Confucius'),('CEBELAE'),('CIFRED'),('CIPMA'),('Chaire DPHD'),('EDPECD'),('EDSAE'),('EDSDI'),('EDSEA'),('EDSJPA'),('EDSVT')) v(n)
 where c.nom='Abomey-Calavi';
-- Les filières sont à ajouter dans la table "filieres" (une ligne par filière et par établissement).
-- Pour devenir administrateur général : update profiles set is_admin=true where id='<ton id d’utilisateur>';
