-- Permet à un étudiant sans établissement (comptes remis à zéro par schema10) de le choisir une seule fois. À coller après schema13.sql, puis Run. Ne supprime rien.
create or replace function completer_mon_profil(p_institution int, p_level int, p_filiere text default null) returns void language plpgsql security definer set search_path=public as $$
declare p profiles; lv levels; doc boolean;
begin
  select * into p from profiles where id=auth.uid();
  if not found then raise exception 'Profil introuvable'; end if;
  if p.institution_id is not null then raise exception 'Votre établissement est déjà enregistré'; end if;
  select coalesce(doctoral,false) into doc from institutions where id=p_institution;
  if not found then raise exception 'Établissement introuvable'; end if;
  select * into lv from levels where id=p_level;
  if not found then raise exception 'Niveau introuvable'; end if;
  if coalesce(lv.doctoral,false) is distinct from doc then raise exception 'Ce niveau ne correspond pas à cet établissement'; end if;
  if lv.has_filiere and nullif(trim(p_filiere),'') is null then raise exception 'Écrivez votre filière'; end if;
  update profiles set institution_id=p_institution, level_id=p_level, filiere_txt=case when lv.has_filiere then trim(p_filiere) end where id=auth.uid();
end $$;
