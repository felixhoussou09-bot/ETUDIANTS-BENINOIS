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

## État de préparation de la base de données

**Ne lance pas encore les fichiers SQL dans Supabase.** Les scripts historiques `schema.sql` à `schema5.sql` doivent encore être vérifiés ensemble avant la première installation. Le fait qu'aucun script n'ait été exécuté permet de préparer une installation propre.

## Correctif technique – diffusion des questions

La fonction `seance_state` de `supabase/schema2.sql` a été corrigée : elle ne renvoie désormais au navigateur que la question active, le nombre total de questions, les réponses et les votes de cette question. Les questions suivantes ne sont plus envoyées à l'avance dans les données reçues par le navigateur. La page de séance a été adaptée à ce nouveau format.

Cette mesure évite l'exposition anticipée des questions dans la réponse réseau du site. Elle ne peut toutefois pas empêcher un participant de photographier son écran avec un autre appareil ni garantir le blocage des captures d'écran dans un navigateur web.
