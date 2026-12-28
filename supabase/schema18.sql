-- Compte rendu enrichi : liste les documents joints à l’exercice et aux réponses.
-- À exécuter dans Supabase SQL Editor après les schémas précédents.
create or replace function get_recap(p_id uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare s sessions; g groups; r jsonb;
begin
  select * into s from sessions where id=p_id;
  select * into g from groups where id=s.group_id;
  if g.admin_id is distinct from auth.uid() then raise exception 'Réservé à l’administrateur du groupe'; end if;
  if s.status<>'termine' then raise exception 'La séance n’est pas terminée'; end if;
  select jsonb_build_object(
    'groupe',g.nom,'universite',u.nom,'campus',c.nom,'etablissement',i.nom,'niveau',l.label,
    'date',to_char(s.started_at at time zone 'Africa/Porto-Novo','DD/MM/YYYY'),
    'debut',to_char(s.started_at at time zone 'Africa/Porto-Novo','HH24:MI'),
    'fin',to_char(s.ended_at at time zone 'Africa/Porto-Novo','HH24:MI'),'exercice',s.exercice,
    'participants',(select coalesce(jsonb_agg(p.prenom||' '||p.nom),'[]'::jsonb) from session_members m join profiles p on p.id=m.user_id where m.session_id=p_id),
    'questions',(select coalesce(jsonb_agg(jsonb_build_object('texte',q.texte,'retient',q.retient) order by q.position),'[]'::jsonb) from questions q where q.session_id=p_id),
    'documents',(select coalesce(jsonb_agg(jsonb_build_object('nom',case when x.chemin=s.fichier then 'Document de l’exercice — '||regexp_replace(x.chemin,'^.*/','') else 'Pièce jointe — '||regexp_replace(x.chemin,'^.*/','') end,'chemin',x.chemin)),'[]'::jsonb)
      from (select s.fichier as chemin where s.fichier is not null union select distinct a.image_path as chemin from answers a join questions q on q.id=a.question_id where q.session_id=p_id and a.image_path is not null) x)
  ) into r
  from institutions i join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id join levels l on l.id=g.level_id
  where i.id=g.institution_id;
  return r;
end $$;
