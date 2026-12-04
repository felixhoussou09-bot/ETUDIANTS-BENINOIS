-- Séances : à coller dans SQL Editor après schema.sql, puis Run.
create table sessions(id uuid primary key default gen_random_uuid(), group_id uuid references groups on delete cascade, code text unique,
  exercice text, status text default 'attente', q_index int default 0, phase text default 'reponses', turn_index int default 0,
  turn_started timestamptz, started_at timestamptz, ended_at timestamptz, created_at timestamptz default now());
create table session_members(session_id uuid references sessions on delete cascade, user_id uuid references profiles, joined_at timestamptz default now(), primary key(session_id,user_id));
create table questions(id uuid primary key default gen_random_uuid(), session_id uuid references sessions on delete cascade, position int, texte text, retient text);
create table answers(id bigserial primary key, question_id uuid references questions on delete cascade, user_id uuid references profiles, texte text, kind text default 'reponse');
create table votes(question_id uuid references questions on delete cascade, user_id uuid references profiles, ok boolean, primary key(question_id,user_id));
alter table sessions enable row level security; alter table session_members enable row level security; alter table questions enable row level security;
alter table answers enable row level security; alter table votes enable row level security; -- accès uniquement par les fonctions

create function need_member(sid uuid) returns void language plpgsql security definer set search_path=public as $$
begin if not exists(select 1 from session_members where session_id=sid and user_id=auth.uid()) then raise exception 'Vous ne participez pas à cette séance'; end if; end $$;
create function turn_user(sid uuid, idx int) returns uuid language sql stable security definer set search_path=public as $$
  select m.user_id from session_members m join sessions s on s.id=m.session_id join groups g on g.id=s.group_id
  where m.session_id=sid order by (m.user_id<>g.admin_id), m.joined_at offset idx limit 1 $$;

create function create_session(p_group uuid, p_exercice text, p_questions text[]) returns uuid language plpgsql security definer set search_path=public as $$
declare sid uuid; i int;
begin
  if not exists(select 1 from groups where id=p_group and admin_id=auth.uid() and not closed) then raise exception 'Réservé à l’administrateur d’un groupe ouvert'; end if;
  if coalesce(array_length(p_questions,1),0)=0 then raise exception 'Ajoutez au moins une question'; end if;
  insert into sessions(group_id,code,exercice) values(p_group,upper(substr(md5(random()::text||clock_timestamp()::text),1,6)),p_exercice) returning id into sid;
  insert into session_members(session_id,user_id) values(sid,auth.uid());
  for i in 1..array_length(p_questions,1) loop insert into questions(session_id,position,texte) values(sid,i,p_questions[i]); end loop;
  return sid;
end $$;

create function join_session(p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare s sessions;
begin
  select * into s from sessions where code=upper(trim(p_code));
  if not found or s.status<>'attente' then raise exception 'Séance introuvable ou déjà commencée'; end if;
  if not exists(select 1 from group_members where group_id=s.group_id and user_id=auth.uid()) then raise exception 'Cette séance est réservée aux membres du groupe'; end if;
  insert into session_members(session_id,user_id) values(s.id,auth.uid()) on conflict do nothing;
  return s.id;
end $$;

create function start_session(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  update sessions s set status='live', q_index=1, phase='reponses', turn_index=0, turn_started=now(), started_at=now()
   where s.id=p_id and s.status='attente' and exists(select 1 from groups g where g.id=s.group_id and g.admin_id=auth.uid());
  if not found then raise exception 'Impossible de commencer la séance'; end if;
end $$;

create function advance_turn(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; g groups; n int;
begin
  perform need_member(p_id);
  select * into s from sessions where id=p_id for update; select * into g from groups where id=s.group_id;
  if s.status<>'live' or s.phase<>'reponses' then return; end if;
  if not (auth.uid()=g.admin_id or auth.uid()=turn_user(p_id,s.turn_index) or now()-s.turn_started>interval '3 minutes') then raise exception 'Ce n’est pas votre tour'; end if;
  select count(*) into n from session_members where session_id=p_id;
  if s.turn_index+1>=n then update sessions set phase='retient' where id=p_id;
  else update sessions set turn_index=turn_index+1, turn_started=now() where id=p_id; end if;
end $$;

create function post_answer(p_id uuid, p_texte text) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions;
begin
  perform need_member(p_id);
  select * into s from sessions where id=p_id; select * into q from questions where session_id=p_id and position=s.q_index;
  if s.status<>'live' then raise exception 'La séance n’est pas en cours'; end if;
  if s.phase='reponses' and auth.uid()=turn_user(p_id,s.turn_index) then insert into answers(question_id,user_id,texte) values(q.id,auth.uid(),p_texte);
  elsif s.phase='vote' then insert into answers(question_id,user_id,texte,kind) values(q.id,auth.uid(),p_texte,'remarque');
  else raise exception 'Ce n’est pas votre tour'; end if;
end $$;

create function set_retient(p_id uuid, p_texte text) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase not in ('retient','vote') then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  update questions set retient=p_texte where id=q.id; delete from votes where question_id=q.id;
  update sessions set phase='vote' where id=p_id;
end $$;

create function vote(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions;
begin
  perform need_member(p_id); select * into s from sessions where id=p_id;
  if s.phase<>'vote' then raise exception 'Le vote n’est pas ouvert'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  insert into votes values(q.id,auth.uid(),p_ok) on conflict(question_id,user_id) do update set ok=p_ok;
end $$;

create function next_question(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions; n int; total int;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase<>'vote' then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  select count(*) into n from session_members where session_id=p_id;
  if (select count(*) from votes where question_id=q.id and ok)<n then raise exception 'Tout le monde doit répondre Oui'; end if;
  select count(*) into total from questions where session_id=p_id;
  if s.q_index>=total then update sessions set status='termine', ended_at=now() where id=p_id;
  else update sessions set q_index=q_index+1, phase='reponses', turn_index=0, turn_started=now() where id=p_id; end if;
end $$;

create or replace function seance_state(p_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare s sessions; g groups;
begin
  perform need_member(p_id);
  select * into s from sessions where id=p_id;
  select * into g from groups where id=s.group_id;
  return jsonb_build_object(
   's',to_jsonb(s),'admin',g.admin_id=auth.uid(),'me',auth.uid(),'groupe',g.nom,
   'total_questions',(select count(*) from questions q where q.session_id=p_id),
   'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'nom',p.prenom||' '||p.nom) order by (m.user_id<>g.admin_id),m.joined_at)
      from session_members m join profiles p on p.id=m.user_id where m.session_id=p_id),'[]'),
   -- Ne renvoyer que la question active : les suivantes ne doivent pas être
   -- présentes dans la réponse réseau envoyée au navigateur.
   'questions',coalesce((select jsonb_agg(to_jsonb(q) order by q.position)
      from questions q where q.session_id=p_id and q.position=s.q_index),'[]'),
   'answers',coalesce((select jsonb_agg(jsonb_build_object('q',a.question_id,'kind',a.kind,'texte',a.texte,'nom',p.prenom) order by a.id)
      from answers a join profiles p on p.id=a.user_id join questions q on q.id=a.question_id
      where q.session_id=p_id and q.position=s.q_index),'[]'),
   'votes',coalesce((select jsonb_agg(jsonb_build_object('u',v.user_id,'ok',v.ok))
      from votes v join questions q on q.id=v.question_id
      where q.session_id=p_id and q.position=s.q_index),'[]'));
end $$;

create function get_recap(p_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare s sessions; g groups; r jsonb;
begin
  select * into s from sessions where id=p_id; select * into g from groups where id=s.group_id;
  if g.admin_id<>auth.uid() then raise exception 'Réservé à l’administrateur du groupe'; end if;
  if s.status<>'termine' then raise exception 'La séance n’est pas terminée'; end if;
  select jsonb_build_object('groupe',g.nom,'universite',u.nom,'campus',c.nom,'etablissement',i.nom,'niveau',l.label,
    'date',to_char(s.started_at at time zone 'Africa/Porto-Novo','DD/MM/YYYY'),'debut',to_char(s.started_at at time zone 'Africa/Porto-Novo','HH24:MI'),
    'fin',to_char(s.ended_at at time zone 'Africa/Porto-Novo','HH24:MI'),'exercice',s.exercice,
    'participants',(select jsonb_agg(p.prenom||' '||p.nom) from session_members m join profiles p on p.id=m.user_id where m.session_id=p_id),
    'questions',(select jsonb_agg(jsonb_build_object('texte',q.texte,'retient',q.retient) order by q.position) from questions q where q.session_id=p_id))
  into r from institutions i join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id join levels l on l.id=g.level_id where i.id=g.institution_id;
  return r;
end $$;
