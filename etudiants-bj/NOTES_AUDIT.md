# Notes de travail – audit du projet Étudiants du Bénin

## Correctif effectué
- `supabase/schema2.sql` : `seance_state(p_id)` renvoie uniquement la question correspondant à `sessions.q_index`, avec `total_questions` séparé.
- Les réponses et votes renvoyés sont limités à la question active.
- `app/seance/page.js` lit désormais `st.questions[0]` et affiche `st.total_questions`.
- Le README avertit explicitement de ne pas exécuter les anciens scripts SQL avant vérification complète.

## Vérifications restant à faire
- Auditer les cinq scripts SQL ensemble (ordre, dépendances, RLS, privilèges des fonctions `SECURITY DEFINER`).
- Vérifier la cohérence des règles de points et de validation des réponses.
- Tester les parcours inscription, connexion, groupe, invitation et séance avec un vrai projet Supabase de test.
- Vérifier le build Next.js après installation des dépendances.
- Ne pas considérer la protection contre les captures d'écran comme garantie dans un site web.

Aucun SQL n'a été exécuté sur le projet Supabase de l'utilisateur. Aucun accès à son projet Supabase n'a été effectué.
