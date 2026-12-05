-- Retire « (à confirmer) » des noms de campus : à coller après schema10.sql, puis Run.
update campuses set nom=replace(nom,' (à confirmer)','') where nom like '%(à confirmer)%';
