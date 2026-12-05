const M = [
  ['user already registered', 'Cet email a déjà un compte. Connectez-vous.'], ['invalid login credentials', 'Email ou mot de passe incorrect.'],
  ['email not confirmed', 'Email non confirmé. Ouvrez le lien reçu par email.'], ['password should be at least', 'Le mot de passe doit contenir au moins 6 caractères.'],
  ['unable to validate email', 'Adresse email invalide.'], ['invalid format', 'Format invalide.'], ['signup is disabled', 'Les inscriptions sont fermées pour le moment.'],
  ['for security purposes', 'Veuillez patienter quelques secondes avant de réessayer.'], ['rate limit', 'Trop de tentatives. Réessayez dans quelques minutes.'], ['too many requests', 'Trop de tentatives. Réessayez dans quelques minutes.'],
  ['failed to fetch', 'Problème de connexion internet. Vérifiez votre réseau et réessayez.'], ['load failed', 'Problème de connexion internet. Vérifiez votre réseau et réessayez.'], ['networkerror', 'Problème de connexion internet. Vérifiez votre réseau et réessayez.'],
  ['jwt', 'Votre session a expiré. Reconnectez-vous.'], ['auth session missing', 'Votre session a expiré. Reconnectez-vous.'], ['not authenticated', 'Connectez-vous pour continuer.'],
  ['row-level security', 'Vous n’avez pas le droit de faire cette action.'], ['permission denied', 'Vous n’avez pas le droit de faire cette action.'],
  ['duplicate key', 'Cet élément existe déjà.'], ['already exists', 'Cet élément existe déjà.'], ['foreign key', 'Cet élément est lié à d’autres données.'],
  ['not-null', 'Un champ obligatoire est vide.'], ['null value in column', 'Un champ obligatoire est vide.'], ['check constraint', 'Une valeur n’est pas valide.'],
  ['payload too large', 'Fichier trop volumineux.'], ['maximum allowed size', 'Fichier trop volumineux.'], ['bucket not found', 'Espace de stockage introuvable.'], ['mime type', 'Type de fichier non accepté.'],
  ['invalid input syntax', 'Valeur invalide.'], ['could not find the function', 'Une mise à jour de la base de données manque. Contactez l’administrateur.'], ['schema cache', 'Une mise à jour de la base de données manque. Contactez l’administrateur.'], ['does not exist', 'Une mise à jour de la base de données manque. Contactez l’administrateur.'],
]
const EN = /\b(the|is|are|not|to|already|invalid|failed|error|should|must|cannot|could|does|violates|exceeded|unable|required|missing|expired|denied|allowed|please|too many|request)\b/i
export function fr(m) {
  const t = String(m?.message ?? m ?? ''), l = t.toLowerCase()
  for (const [k, v] of M) if (l.includes(k)) return v
  return EN.test(t) ? 'Une erreur est survenue. Réessayez ou contactez l’administrateur.' : t
}
