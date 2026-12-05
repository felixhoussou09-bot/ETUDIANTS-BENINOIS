-- Défis, saisons, certificats, badges par campus : à coller après schema8.sql, puis Run.
create or replace function mes_badges() returns jsonb language sql security definer stable set search_path=public as $$
  with t as (select date_trunc('week',pt.created_at)::date sem, c.id cid, pt.user_id, count(*) pts
      from points pt join profiles p on p.id=pt.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id
      where pt.created_at<date_trunc('week',now()) group by 1,2,3),
  w as (select *, rank() over(partition by sem,cid order by pts desc) r from t)
  select jsonb_build_object('merite',count(*) filter (where r=1),'or',count(*) filter (where r=1),
    'argent',count(*) filter (where r=2),'bronze',count(*) filter (where r=3),'total',(select count(*) from points where user_id=auth.uid()))
  from w where user_id=auth.uid() $$;

create table seasons(id serial primary key, nom text not null, debut date, fin date);
create table challenges(id serial primary key, titre text not null, season_id int references seasons, seconds int default 60 check(seconds between 10 and 600), status text default 'brouillon', created_at timestamptz default now());
create table challenge_questions(challenge_id int references challenges on delete cascade, position int, texte text, reponse text, primary key(challenge_id,position));
create table challenge_participants(challenge_id int references challenges on delete cascade, user_id uuid references profiles, primary key(challenge_id,user_id));
create table challenge_progress(challenge_id int references challenges on delete cascade, user_id uuid references profiles, pos int default 1, started_at timestamptz default now(), score int default 0, done boolean default false, primary key(challenge_id,user_id));
create table challenge_answers(challenge_id int references challenges on delete cascade, user_id uuid references profiles, position int, texte text, correct boolean, primary key(challenge_id,user_id,position));
create table certificates(num text primary key, challenge_id int references challenges, user_id uuid references profiles, kind text, rang int, score int, created_at timestamptz default now(), unique(challenge_id,user_id));
alter table seasons enable row level security; alter table challenges enable row level security; alter table challenge_questions enable row level security;
alter table challenge_participants enable row level security; alter table challenge_progress enable row level security; alter table challenge_answers enable row level security; alter table certificates enable row level security;
create policy saisons_lecture on seasons for select using (true);
create policy saisons_admin on seasons for all using (is_admin()) with check (is_admin());
create policy defis_admin on challenges for all using (is_admin()) with check (is_admin());

create function norm(t text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(trim(coalesce(t,''))),'àâäéèêëîïôöùûüç','aaaeeeeiioouuuc'),'\s+',' ','g') $$;

create function admin_creer_defi(p_titre text, p_season int, p_seconds int, p_lignes text) returns int language plpgsql security definer set search_path=public as $$
declare cid int; l text; i int:=0;
begin
  if not is_admin() then raise exception 'Réservé à l’administrateur général'; end if;
  insert into challenges(titre,season_id,seconds) values(p_titre,p_season,p_seconds) returning id into cid;
  foreach l in array string_to_array(p_lignes,E'\n') loop
    if position('=>' in l)>0 then i:=i+1; insert into challenge_questions values(cid,i,trim(split_part(l,'=>',1)),trim(split_part(l,'=>',2))); end if;
  end loop;
  if i=0 then raise exception 'Écrivez au moins une ligne « question => réponse »'; end if;
  return cid;
end $$;

-- Invite le meilleur étudiant de chaque campus (semaine précédente) dans le défi.
create function admin_defi_inviter(p_id int) returns int language plpgsql security definer set search_path=public as $$
declare n int;
begin
  if not is_admin() then raise exception 'Réservé à l’administrateur général'; end if;
  insert into challenge_participants select p_id, user_id from (
    select c.id cid, pt.user_id, rank() over(partition by c.id order by count(*) desc) r
    from points pt join profiles p on p.id=pt.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id
    where pt.created_at>=date_trunc('week',now())-interval '7 days' and pt.created_at<date_trunc('week',now()) group by c.id, pt.user_id) x
  where r=1 on conflict do nothing;
  get diagnostics n = row_count; return n;
end $$;

create function admin_defi_statut(p_id int, p_statut text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not is_admin() or p_statut not in ('ouvert','termine') then raise exception 'Action impossible'; end if;
  update challenges set status=p_statut where id=p_id;
end $$;

create function mes_defis() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'titre',c.titre,'status',c.status,'seconds',c.seconds,'done',coalesce(pr.done,false),'score',coalesce(pr.score,0)) order by c.id desc),'[]')
  from challenge_participants cp join challenges c on c.id=cp.challenge_id
  left join challenge_progress pr on pr.challenge_id=c.id and pr.user_id=cp.user_id where cp.user_id=auth.uid() and c.status<>'brouillon' $$;

create function defi_etat(p_id int) returns jsonb language plpgsql security definer set search_path=public as $$
declare c challenges; pr challenge_progress; total int; q challenge_questions;
begin
  select * into c from challenges where id=p_id;
  if not exists(select 1 from challenge_participants where challenge_id=p_id and user_id=auth.uid()) then raise exception 'Vous ne participez pas à ce défi'; end if;
  if c.status<>'ouvert' then return jsonb_build_object('status',c.status,'titre',c.titre); end if;
  insert into challenge_progress(challenge_id,user_id) values(p_id,auth.uid()) on conflict do nothing;
  select * into pr from challenge_progress where challenge_id=p_id and user_id=auth.uid() for update;
  select count(*) into total from challenge_questions where challenge_id=p_id;
  if not pr.done and now()-pr.started_at>make_interval(secs=>c.seconds+2) then
    insert into challenge_answers values(p_id,auth.uid(),pr.pos,'',false) on conflict do nothing;
    update challenge_progress set pos=pos+1, started_at=now(), done=(pos+1>total) where challenge_id=p_id and user_id=auth.uid() returning * into pr;
  end if;
  if pr.done then return jsonb_build_object('status','ouvert','done',true,'score',pr.score,'total',total,'titre',c.titre); end if;
  select * into q from challenge_questions where challenge_id=p_id and position=pr.pos;
  return jsonb_build_object('status','ouvert','done',false,'titre',c.titre,'pos',pr.pos,'total',total,'texte',q.texte,'score',pr.score,
    'restant',greatest(0,c.seconds-extract(epoch from now()-pr.started_at)::int));
end $$;

create function defi_repondre(p_id int, p_texte text) returns void language plpgsql security definer set search_path=public as $$
declare c challenges; pr challenge_progress; total int; q challenge_questions; ok boolean;
begin
  select * into c from challenges where id=p_id;
  if c.status<>'ouvert' then raise exception 'Ce défi n’est pas ouvert'; end if;
  select * into pr from challenge_progress where challenge_id=p_id and user_id=auth.uid() for update;
  if not found or pr.done then raise exception 'Aucune question en cours'; end if;
  select count(*) into total from challenge_questions where challenge_id=p_id;
  select * into q from challenge_questions where challenge_id=p_id and position=pr.pos;
  ok := now()-pr.started_at<=make_interval(secs=>c.seconds+2) and norm(p_texte)=norm(q.reponse);
  insert into challenge_answers values(p_id,auth.uid(),pr.pos,p_texte,ok);
  update challenge_progress set pos=pos+1, started_at=now(), score=score+case when ok then 1 else 0 end, done=(pos+1>total) where challenge_id=p_id and user_id=auth.uid();
end $$;

-- Ex aequo : même rang, sans départage.
create function defi_resultats(p_id int) returns jsonb language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from challenges where id=p_id and status='termine') or not exists(select 1 from challenge_participants where challenge_id=p_id and user_id=auth.uid()) then return '[]'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('rang',rg,'nom',nom,'univ',uni,'score',sc,'badge',case rg when 1 then 'Or' when 2 then 'Argent' when 3 then 'Bronze' end) order by rg,nom),'[]')
   from (select rank() over(order by coalesce(pr.score,0) desc) rg, p.prenom||' '||p.nom nom, u.nom uni, coalesce(pr.score,0) sc
     from challenge_participants cp join profiles p on p.id=cp.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
     left join challenge_progress pr on pr.challenge_id=cp.challenge_id and pr.user_id=cp.user_id where cp.challenge_id=p_id) x);
end $$;

create function verifier_certificat(p_num text) returns jsonb language sql security definer stable set search_path=public as $$
  select jsonb_build_object('num',ce.num,'nom',p.prenom||' '||p.nom,'univ',u.nom,'defi',ch.titre,'kind',ce.kind,'rang',ce.rang,'score',ce.score,'date',to_char(ce.created_at,'DD/MM/YYYY'))
  from certificates ce join profiles p on p.id=ce.user_id join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id
  join universities u on u.id=c.university_id join challenges ch on ch.id=ce.challenge_id where ce.num=upper(trim(p_num)) $$;

create function mon_certificat(p_id int) returns jsonb language plpgsql security definer set search_path=public as $$
declare v_rg int; v_sc int; n text;
begin
  if not exists(select 1 from challenges where id=p_id and status='termine') then raise exception 'Le défi n’est pas terminé'; end if;
  select x.rg, x.sc into v_rg, v_sc from (select cp.user_id, rank() over(order by coalesce(pr.score,0) desc) rg, coalesce(pr.score,0) sc
    from challenge_participants cp left join challenge_progress pr on pr.challenge_id=cp.challenge_id and pr.user_id=cp.user_id where cp.challenge_id=p_id) x where x.user_id=auth.uid();
  if v_rg is null then raise exception 'Vous n’avez pas participé à ce défi'; end if;
  insert into certificates(num,challenge_id,user_id,kind,rang,score) values('EB-'||upper(substr(md5(random()::text||clock_timestamp()::text),1,8)),p_id,auth.uid(),
    case when v_rg<=3 then 'distinction' else 'participation' end,v_rg,v_sc) on conflict(challenge_id,user_id) do nothing;
  select num into n from certificates where challenge_id=p_id and user_id=auth.uid();
  return verifier_certificat(n);
end $$;
