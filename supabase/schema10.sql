-- Répertoire officiel des universités, niveau Doctorat, graphique de points : à coller après schema9.sql, puis Run.
-- ATTENTION : remplace les campus, établissements et filières existants (les comptes de test perdent leur établissement : refaire l'inscription).
alter table institutions add column if not exists doctoral boolean default false;
alter table levels add column if not exists doctoral boolean default false;
insert into levels(label,has_filiere,ordre,doctoral) select 'Doctorat',false,6,true where not exists(select 1 from levels where doctoral);
update profiles set institution_id=null, filiere_id=null; update groups set institution_id=null, filiere_id=null;
delete from filieres; delete from institutions; delete from campuses;
create temp table rep(univ text, campus text, etab text, doc boolean default false);
insert into rep(univ,campus,etab) values
('UAC','Campus d’Abomey-Calavi','FADESP – Droit et Science politique'),('UAC','Campus d’Abomey-Calavi','FASEG – Sciences économiques et Gestion'),
('UAC','Campus d’Abomey-Calavi','FASHS – Sciences humaines et sociales'),('UAC','Campus d’Abomey-Calavi','FAST – Sciences et Techniques'),
('UAC','Campus d’Abomey-Calavi','FLLAC – Lettres, Langues, Arts et Communication'),('UAC','Campus d’Abomey-Calavi','FSA – Sciences agronomiques'),
('UAC','Campus d’Abomey-Calavi','EPAC – École polytechnique d’Abomey-Calavi'),('UAC','Campus d’Abomey-Calavi','ENA – École nationale d’Administration'),
('UAC','Campus d’Abomey-Calavi','ENSTIC – Information et Communication'),('UAC','Campus d’Abomey-Calavi','IFRI – Informatique'),
('UAC','Campus d’Abomey-Calavi','INE – Institut national de l’Eau'),('UAC','Campus d’Abomey-Calavi','INMAAC – Métiers d’art, Archéologie et Culture'),
('UAC','Campus d’Abomey-Calavi','ILACI – Langues arabes et Cultures islamiques'),('UAC','Campus d’Abomey-Calavi','Institut Confucius'),
('UAC','Campus d’Abomey-Calavi','ICaV – Cadre de Vie'),('UAC','Campus d’Abomey-Calavi','CEBELAE'),('UAC','Campus d’Abomey-Calavi','CIFRED'),
('UAC','Campus de Cotonou','FSS – Sciences de la Santé'),('UAC','Campus de Cotonou','ENEAM – Économie appliquée et Management'),
('UAC','Campus de Cotonou','INMeS – Institut médico-sanitaire'),('UAC','Campus de Cotonou','CEFORP'),
('UAC','Campus de Porto-Novo','ENS – École normale supérieure'),('UAC','Campus de Porto-Novo','INEPS'),
('UAC','Campus d’Adjarra','FLASH-Adjarra'),('UAC','Site de Dangbo','IMSP – Mathématiques et Sciences physiques'),
('UAC','Site de Ouidah','IRSP – Santé publique'),('UAC','Site de Sèmè-Kpodji','HERCI – Commerce international'),
('UP','Campus de Parakou','FA – Faculté d’Agronomie'),('UP','Campus de Parakou','FM – Faculté de Médecine'),('UP','Campus de Parakou','FDSP – Droit et Science politique'),
('UP','Campus de Parakou','FASEG – Sciences économiques et Gestion'),('UP','Campus de Parakou','FLASH – Lettres, Arts et Sciences humaines'),
('UP','Campus de Parakou','IUT – Institut universitaire de Technologie'),('UP','Campus de Parakou','IFSIO – Soins infirmiers et obstétricaux'),
('UP','Site de Tchaourou (à confirmer)','ENSPD – Statistique, Planification et Démographie'),('UP','Site de Gogounou (à confirmer)','ENATSE – Santé publique et Surveillance épidémiologique'),
('UNA','Site de Sakété','ESTCTPA – Conservation et Transformation des Produits agricoles'),('UNA','Site de Sakété','EAPA – Agrobusiness et Politiques agricoles'),
('UNA','Site de Kétou','EHAEV – Horticulture et Espaces verts'),('UNA','Site de Kétou','EGPVS – Production végétale et semencière'),('UNA','Site de Kétou','EForT'),('UNA','Site de Kétou','EGR – Génie rural'),
('UNA','Site d’Adja-Ouèrè','EAq – Aquaculture'),('UNA','Autres écoles','EGESE – Systèmes d’Élevage'),('UNA','Autres écoles','ESRVA – Sociologie rurale et Vulgarisation'),
('UNSTIM','Campus d’Abomey','ENSTP – Travaux publics'),('UNSTIM','Campus d’Abomey','ENSGEP – Génie énergétique et Procédés'),('UNSTIM','Campus d’Abomey','ENSGMM'),('UNSTIM','Campus d’Abomey','INSPEI'),
('UNSTIM','Campus de Lokossa','INSTI'),('UNSTIM','Campus de Lokossa','ENSET'),('UNSTIM','Campus de Natitingou','ENS – École normale supérieure'),('UNSTIM','Campus de Natitingou','FAST – Sciences et Techniques'),
('UNSTIM','Campus de Dassa-Zoumé','ENSBBA – Biosciences et Biotechnologies');
insert into rep values ('UNA','École doctorale','EDSAE',true),('UNSTIM','École doctorale','EDSTIM',true);
insert into campuses(university_id,nom) select distinct u.id,r.campus from rep r join universities u on u.nom like '%('||r.univ||')';
insert into institutions(campus_id,nom,doctoral) select c.id,r.etab,r.doc from rep r join universities u on u.nom like '%('||r.univ||')' join campuses c on c.university_id=u.id and c.nom=r.campus;

create function mes_points_semaines() returns jsonb language sql security definer stable set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('sem',to_char(s,'DD/MM'),'pts',x.n) order by s),'[]')
  from generate_series(date_trunc('week',now())-interval '7 weeks',date_trunc('week',now()),interval '1 week') s
  left join lateral (select count(*) n from points where user_id=auth.uid() and created_at>=s and created_at<s+interval '1 week') x on true $$;

create or replace function classement(p_scope text, p_hebdo boolean default false) returns table(rang bigint, nom text, universite text, pts bigint)
language sql security definer stable set search_path=public as $$
  with me as (select p.*, c.university_id as uid, c.id as cid from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id where p.id=auth.uid()),
  t as (select p.id, p.prenom||' '||p.nom as nom, u.nom as uni, count(pt.id) as pts
    from profiles p join institutions i on i.id=p.institution_id join campuses c on c.id=i.campus_id join universities u on u.id=c.university_id
    left join points pt on pt.user_id=p.id and (not p_hebdo or pt.created_at>=date_trunc('week',now())) cross join me
    where case p_scope when 'universite' then c.university_id=me.uid when 'campus' then c.id=me.cid when 'etablissement' then p.institution_id=me.institution_id
      when 'filiere' then p.institution_id=me.institution_id and p.filiere_id is not distinct from me.filiere_id
      when 'niveau' then p.level_id=me.level_id else true end
    group by p.id,u.nom)
  select rank() over(order by pts desc), nom, uni, pts from t where pts>0 order by pts desc, nom limit 10 $$;
