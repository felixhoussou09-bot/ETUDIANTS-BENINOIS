-- Points et classements : à coller dans SQL Editor après schema2.sql, puis Run.
alter table questions add column auteur_id uuid references profiles;
create table points(id bigserial primary key, user_id uuid references profiles, question_id uuid unique references questions, created_at timestamptz default now());
alter table points enable row level security; -- aucun accès direct : les étudiants ne peuvent pas modifier leurs points

drop function set_retient(uuid, text);
create function set_retient(p_id uuid, p_texte text, p_auteur uuid default null) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase not in ('retient','vote') then raise exception 'Action impossible maintenant'; end if;
  if p_auteur is not null and not exists(select 1 from session_members where session_id=p_id and user_id=p_auteur) then raise exception 'Cet étudiant ne participe pas à la séance'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  update questions set retient=p_texte, auteur_id=p_auteur where id=q.id; delete from votes where question_id=q.id;
  update sessions set phase='vote' where id=p_id;
end $$;

create or replace function next_question(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions; n int; total int;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase<>'vote' then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  select count(*) into n from session_members where session_id=p_id;
  if (select count(*) from votes where question_id=q.id and ok)<n then raise exception 'Tout le monde doit répondre Oui'; end if;
  if q.auteur_id is not null then insert into points(user_id,question_id) values(q.auteur_id,q.id) on conflict do nothing; end if;
  select count(*) into total from questions where session_id=p_id;
  if s.q_index>=total then update sessions set status='termine', ended_at=now() where id=p_id;
  else update sessions set q_index=q_index+1, phase='reponses', turn_index=0, turn_started=now() where id=p_id; end if;
end $$;

-- Classement : ex aequo = même rang, sans départage. Portée relative au profil de l'étudiant connecté.
create function classement(p_scope text, p_hebdo boolean default false) returns table(rang bigint, nom text, universite text, pts bigint)
language sql security definer stable set search_path=public as $$
  with me as (select p.*, c.university_id as uid from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id where p.id=auth.uid()),
  t as (select p.id, p.prenom||' '||p.nom as nom, u.nom as uni, count(pt.id) as pts
    from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
    left join points pt on pt.user_id=p.id and (not p_hebdo or pt.created_at>=date_trunc('week',now())) cross join me
    where case p_scope when 'universite' then c.university_id=me.uid when 'etablissement' then p.institution_id=me.institution_id
      when 'filiere' then p.institution_id=me.institution_id and p.filiere_id is not distinct from me.filiere_id
      when 'niveau' then p.level_id=me.level_id else true end
    group by p.id,u.nom)
  select rank() over(order by pts desc), nom, uni, pts from t where pts>0 order by pts desc, nom limit 50 $$;

create function etudiant_semaine() returns table(universite text, nom text, pts bigint, general boolean)
language sql security definer stable set search_path=public as $$
  with t as (select u.id uid, u.nom uni, p.prenom||' '||p.nom as nom, count(pt.id) as pts from points pt join profiles p on p.id=pt.user_id
    join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
    where pt.created_at>=date_trunc('week',now()) group by u.id,u.nom,p.id),
  w as (select *, rank() over(partition by uid order by pts desc) r from t), b as (select * from w where r=1)
  select uni, nom, pts, pts=(select max(pts) from b) from b order by pts desc $$;
