# Étudiants du Bénin
1. Supabase : créer un projet, ouvrir SQL Editor, coller `supabase/schema.sql`, cliquer Run.
2. Supabase > Project Settings > API : copier l'URL et la clé `anon`.
3. Vercel : importer le dépôt GitHub, ajouter NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY, puis Deploy.
Pour tester vite : Supabase > Authentication > Providers > Email, désactiver "Confirm email".

Séances : après schema.sql, coller aussi supabase/schema2.sql dans SQL Editor et cliquer Run.

Administration : dans Supabase > SQL Editor, lancer update profiles set is_admin=true where id=(select id from auth.users where email='ton@email.com'); puis ouvrir /admin sur le site.

Points et classements : coller aussi supabase/schema3.sql (après schema2.sql) dans SQL Editor et cliquer Run.

Tableau d'honneur : coller aussi supabase/schema4.sql (après schema3.sql) dans SQL Editor et cliquer Run.

Badges : coller aussi supabase/schema5.sql (après schema4.sql) dans SQL Editor et cliquer Run.

Séances v2 : coller aussi supabase/schema6.sql (après schema5.sql) dans SQL Editor et cliquer Run. Administration : ouvrir /admin (page séparée, sans lien dans le site des étudiants).

Statistiques et recherche : coller aussi supabase/schema7.sql (après schema6.sql) dans SQL Editor et cliquer Run. Les messages vocaux n'ont pas besoin de SQL.

File de passage, objectifs, notifications, publicités et partenaires : coller aussi supabase/schema8.sql (après schema7.sql) dans SQL Editor et cliquer Run.

Défis, saisons, certificats, badges par campus : coller aussi supabase/schema9.sql (après schema8.sql) dans SQL Editor et cliquer Run.

Répertoire des universités, Doctorat, classements : coller aussi supabase/schema10.sql (après schema9.sql) dans SQL Editor et cliquer Run.

Correction des libellés de campus : coller aussi supabase/schema11.sql (après schema10.sql) dans SQL Editor et cliquer Run.

Filière écrite à la main : coller aussi supabase/schema12.sql (après schema11.sql) dans SQL Editor et cliquer Run.

Points (minimum 3 étudiants dans la salle) : coller aussi supabase/schema13.sql (après schema12.sql) dans SQL Editor et cliquer Run.

Compléter son établissement après schema10 : coller aussi supabase/schema14.sql (après schema13.sql) dans SQL Editor et cliquer Run.

Revenir à la salle + suppression défis/saisons : coller aussi supabase/schema15.sql dans SQL Editor et cliquer Run.

schema14.sql permet maintenant de changer d'université, d'établissement, de niveau et de filière à tout moment (bouton « Modifier mon profil »).

Design choisi pour chaque publicité : coller aussi supabase/schema16.sql dans SQL Editor et cliquer Run.

Numéro WhatsApp des publicités et partenaires : coller aussi supabase/schema17.sql dans SQL Editor et cliquer Run.

Quiz et ligue : coller supabase/schema18.sql dans SQL Editor et cliquer Run.

Modifier le quiz : coller supabase/schema19.sql dans SQL Editor et cliquer Run.

Points conservés après suppression d'une question : coller supabase/schema20.sql dans SQL Editor et cliquer Run.

Code d'invitation unique par groupe : coller supabase/schema21.sql dans SQL Editor et cliquer Run.

Entrée en salle sans code : coller supabase/schema22.sql dans SQL Editor et cliquer Run.

Chrono du quiz en pause et points dans le profil : coller supabase/schema23.sql dans SQL Editor et cliquer Run.

Points uniquement par le quiz : coller supabase/schema24.sql dans SQL Editor et cliquer Run.
