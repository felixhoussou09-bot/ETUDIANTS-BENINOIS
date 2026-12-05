-- File de passage, objectifs, notifications, publicités et partenaires : à coller après schema7.sql, puis Run.
alter table sessions add column queue uuid[] default '{}';
create or replace function turn_user(sid uuid, idx int) returns uuid language sql stable security definer set search_path=public as $$
  select queue[idx+1] from sessions where id=sid $$;

create or replace function post_question(p_id uuid, p_texte text) returns void language plpgsql security definer set search_path=public as $$
declare s sessions;
begin
  select * into s from sessions where id=p_id for update;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.status<>'live' or s.phase<>'question' then raise exception 'Action impossible maintenant'; end if;
  insert into questions(session_id,position,texte) values(p_id,s.q_index+1,p_texte);
  update sessions set q_index=q_index+1, phase='reponses', turn_index=0, turn_started=now(),
    queue=(select array_agg(m.user_id order by (m.user_id<>g.admin_id), m.joined_at) from session_members m, groups g where m.session_id=p_id and g.id=s.group_id)
  where id=p_id;
end $$;

-- Un étudiant qui passe (ou dont le temps est écoulé) revient une fois à la fin de la file.
create or replace function advance_turn(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; g groups; q questions; cur uuid;
begin
  perform need_member(p_id);
  select * into s from sessions where id=p_id for update; select * into g from groups where id=s.group_id;
  if s.status<>'live' or s.phase<>'reponses' then return; end if;
  cur:=s.queue[s.turn_index+1];
  if not (auth.uid()=g.admin_id or auth.uid()=cur or now()-s.turn_started>interval '3 minutes') then raise exception 'Ce n’est pas votre tour'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  if not exists(select 1 from answers where question_id=q.id and user_id=cur) and array_position(s.queue,cur)=s.turn_index+1 then s.queue:=s.queue||cur; end if;
  if s.turn_index+1>=array_length(s.queue,1) then update sessions set phase='retient', queue=s.queue where id=p_id;
  else update sessions set turn_index=s.turn_index+1, turn_started=now(), queue=s.queue where id=p_id; end if;
end $$;

create function mes_objectifs() returns jsonb language sql security definer stable set search_path=public as $$
  select jsonb_build_array(
   jsonb_build_object('label','Participer à 3 séances cette semaine','val',(select count(*) from session_members where user_id=auth.uid() and joined_at>=date_trunc('week',now())),'cible',3),
   jsonb_build_object('label','Travailler 3 jours différents cette semaine','val',(select count(distinct joined_at::date) from session_members where user_id=auth.uid() and joined_at>=date_trunc('week',now())),'cible',3),
   jsonb_build_object('label','Obtenir 5 propositions retenues cette semaine','val',(select count(*) from points where user_id=auth.uid() and created_at>=date_trunc('week',now())),'cible',5)) $$;

create table notifications(id bigserial primary key, user_id uuid references profiles on delete cascade, texte text, lu boolean default false, created_at timestamptz default now());
alter table notifications enable row level security;
create policy notif_lecture on notifications for select using (user_id=auth.uid());
create policy notif_maj on notifications for update using (user_id=auth.uid());
create function notif_seance() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into notifications(user_id,texte) select user_id,'Nouvelle séance dans votre groupe. Code : '||new.code from group_members
  where group_id=new.group_id and user_id<>(select admin_id from groups where id=new.group_id); return new; end $$;
create trigger t_notif_seance after insert on sessions for each row execute function notif_seance();
create function notif_point() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into notifications(user_id,texte) values(new.user_id,'Votre proposition a été retenue : +1 point'); return new; end $$;
create trigger t_notif_point after insert on points for each row execute function notif_point();

create table ads(id serial primary key, titre text not null, description text, image text, lien text, debut date, fin date, statut text default 'publiee');
create table partners(id serial primary key, nom text not null, description text, logo text, lien text, actif boolean default true);
alter table ads enable row level security; alter table partners enable row level security;
create policy ads_lecture on ads for select using ((statut='publiee' and (debut is null or debut<=current_date) and (fin is null or fin>=current_date)) or is_admin());
create policy ads_admin on ads for all using (is_admin()) with check (is_admin());
create policy part_lecture on partners for select using (actif or is_admin());
create policy part_admin on partners for all using (is_admin()) with check (is_admin());
