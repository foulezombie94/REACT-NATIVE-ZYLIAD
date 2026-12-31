# Zyliad AI — React Native

Copie React Native de l’application iOS Zyliad AI.

L’app est un client natif : connexion Supabase, compte et crédits via l’API Rust Axum, suivi des générations en SSE.

## Lancer

```bash
npm install
npx expo start
```

## Configuration

1. Copier `supabase.example.json` vers `supabase.local.json` (gitignoré) et renseigner l’URL et la clé publiable Supabase.
2. L’API locale par défaut est `http://127.0.0.1:8080`. En production, l’API doit être en HTTPS.

Les textes de l’interface sont en français par défaut.
