-- Séances v2 (exercice avec fichier, questions posées pendant la séance, photos) : à coller après schema5.sql, puis Run.
alter table sessions add column fichier text;
alter table answers add column image_path text;
insert into storage.buckets(id,name,public) values('seances','seances',true) on conflict do nothing;
create policy envoi_connectes on storage.objects for insert to authenticated with check (bucket_id='seances');

drop function create_session(uuid,text,text[]);
create function create_session(p_group uuid, p_exercice text, p_fichier text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare sid uuid;
begin
  if not exists(select 1 from groups where id=p_group and admin_id=auth.uid() and not closed) then raise exception 'Réservé à l’administrateur d’un groupe ouvert'; end if;
  if coalesce(trim(p_exercice),'')='' and p_fichier is null then raise exception 'Écrivez l’exercice ou ajoutez un fichier'; end if;
  insert into sessions(group_id,code,exercice,fichier) values(p_group,upper(substr(md5(random()::text||clock_timestamp()::text),1,6)),p_exercice,p_fichier) returning id into sid;
  insert into session_members(session_id,user_id) values(sid,auth.uid());
  return sid;
end $$;

create or replace function start_session(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  update sessions s set status='live', q_index=0, phase='question', started_at=now()
   where s.id=p_id and s.status='attente' and exists(select 1 from groups g where g.id=s.group_id and g.admin_id=auth.uid());
  if not found then raise exception 'Impossible de commencer la séance'; end if;
end $$;

create function post_question(p_id uuid, p_texte text) returns void language plpgsql security definer set search_path=public as $$
declare s sessions;
begin
  select * into s from sessions where id=p_id for update;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.status<>'live' or s.phase<>'question' then raise exception 'Action impossible maintenant'; end if;
  insert into questions(session_id,position,texte) values(p_id,s.q_index+1,p_texte);
  update sessions set q_index=q_index+1, phase='reponses', turn_index=0, turn_started=now() where id=p_id;
end $$;

drop function post_answer(uuid,text);
create function post_answer(p_id uuid, p_texte text, p_image text default null) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions;
begin
  perform need_member(p_id);
  if coalesce(trim(p_texte),'')='' and p_image is null then raise exception 'Écrivez un message ou ajoutez une photo'; end if;
  select * into s from sessions where id=p_id; select * into q from questions where session_id=p_id and position=s.q_index;
  if s.status<>'live' then raise exception 'La séance n’est pas en cours'; end if;
  if s.phase='reponses' and auth.uid()=turn_user(p_id,s.turn_index) then insert into answers(question_id,user_id,texte,image_path) values(q.id,auth.uid(),p_texte,p_image);
  elsif s.phase='vote' then insert into answers(question_id,user_id,texte,kind,image_path) values(q.id,auth.uid(),p_texte,'remarque',p_image);
  else raise exception 'Ce n’est pas votre tour'; end if;
end $$;

create or replace function next_question(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
declare s sessions; q questions; n int;
begin
  select * into s from sessions where id=p_id;
  if not exists(select 1 from groups where id=s.group_id and admin_id=auth.uid()) or s.phase<>'vote' then raise exception 'Action impossible maintenant'; end if;
  select * into q from questions where session_id=p_id and position=s.q_index;
  select count(*) into n from session_members where session_id=p_id;
  if (select count(*) from votes where question_id=q.id and ok)<n then raise exception 'Tout le monde doit répondre Oui'; end if;
  if q.auteur_id is not null then insert into points(user_id,question_id) values(q.auteur_id,q.id) on conflict do nothing; end if;
  update sessions set phase='question' where id=p_id;
end $$;

create function finish_session(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  update sessions s set status='termine', ended_at=now() where s.id=p_id and s.status='live' and s.phase='question' and s.q_index>0
    and exists(select 1 from groups g where g.id=s.group_id and g.admin_id=auth.uid());
  if not found then raise exception 'Terminez d’abord la question en cours (tout le monde doit dire Oui)'; end if;
end $$;

create or replace function seance_state(p_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare s sessions; g groups;
begin
  perform need_member(p_id); select * into s from sessions where id=p_id; select * into g from groups where id=s.group_id;
  return jsonb_build_object('s',to_jsonb(s),'admin',g.admin_id=auth.uid(),'me',auth.uid(),'groupe',g.nom,
   'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'nom',p.prenom||' '||p.nom) order by (m.user_id<>g.admin_id),m.joined_at)
      from session_members m join profiles p on p.id=m.user_id where m.session_id=p_id),'[]'),
   'questions',coalesce((select jsonb_agg(to_jsonb(q) order by q.position) from questions q where q.session_id=p_id),'[]'),
   'answers',coalesce((select jsonb_agg(jsonb_build_object('q',a.question_id,'kind',a.kind,'texte',a.texte,'img',a.image_path,'nom',p.prenom) order by a.id)
      from answers a join profiles p on p.id=a.user_id join questions q on q.id=a.question_id where q.session_id=p_id),'[]'),
   'votes',coalesce((select jsonb_agg(jsonb_build_object('u',v.user_id,'ok',v.ok)) from votes v join questions q on q.id=v.question_id
      where q.session_id=p_id and q.position=s.q_index),'[]'));
end $$;
