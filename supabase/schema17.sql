-- Numéro WhatsApp des publicités et des partenaires. À coller après schema16.sql, puis Run. Ne supprime rien.
alter table ads add column if not exists whatsapp text;
alter table partners add column if not exists whatsapp text;
