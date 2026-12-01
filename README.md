# Calma WorkSpace

Application web de réservation de salles pour **Calma WorkSpace** (prototype frontend-only en français).

## Lancement

```bash
npm install
npm run dev
```

Pour exécuter les tests et vérifier le build de production :

```bash
npm test
npm run build
```

## Comptes de démonstration

| Rôle | Nom | E-mail | Mot de passe |
| :--- | :--- | :--- | :--- |
| Gérant | Mohsen Ben Ali | `gerant@calma.tn` | `Password123!` |
| Agent de suivi | Ahmed Trabelsi | `suivi@calma.tn` | `Password123!` |
| Agent de paiement | Kalil Mansouri | `paiement@calma.tn` | `Password123!` |
| Client (Étudiant) | Amina Gharbi | `amina@calma.tn` | `Password123!` |
| Client (Élève du secondaire) | Youssef Jaziri | `youssef@calma.tn` | `Password123!` |

## Avertissement prototype (Frontend-Only)

Cette application est un **prototype 100 % frontend** sans serveur backend :
- La persistance repose sur `localStorage` derrière une couche de services asynchrone (`src/api/*.ts`, latence simulée de 150 à 400 ms).
- Le hachage des mots de passe (SHA-256 salé via `crypto.subtle`), les jetons de session, la boîte mail de réinitialisation et la synchronisation inter-onglets (`storage` event) sont simulés côté client.
- Une mise en production réelle nécessiterait un backend sécurisé (authentification serveur, contrôle d'accès API et transactions en base de données pour garantir l'atomicité des réservations).
