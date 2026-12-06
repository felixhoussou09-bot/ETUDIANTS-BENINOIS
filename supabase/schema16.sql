-- Choix du design de chaque publicité. À coller après schema15.sql, puis Run. Ne supprime rien.
alter table ads add column if not exists design text;
