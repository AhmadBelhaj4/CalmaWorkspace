# **Calma WorkSpace – Product Backlog (version initiale)**

**Cours :** Méthodes agiles – D-IINFO – Semestre 1 – A.U. 2026-2027 **Enseignant responsable :** Dr. Mouez Ali **Équipe :** Mohsen, Ahmed, Kalil, Fedi – PO : Mohsen – SM : Ahmed – Développeurs : Kalil, Fedi 

## **1\. Vision du produit**

**Pour** les étudiants, élèves du secondaire, développeurs et entrepreneurs qui ont besoin d'un espace calme pour réviser, travailler ou se réunir, **Calma WorkSpace** est une application web de réservation de salles **qui** permet de réserver une salle adaptée à la nature de la réservation, de calculer et enregistrer le paiement et de suivre l'occupation du centre. **Contrairement** à une gestion manuelle du planning, le produit empêche les chevauchements, respecte la capacité des salles et donne une vision claire de l'occupation.

## **2\. Acteurs**

| Acteur | Rôle dans le produit |
| :---- | :---- |
| Client (étudiant, élève du secondaire, développeur, entrepreneur) | Consulte les disponibilités, réserve une salle seul ou en groupe, consulte ses réservations et paiements |
| Gérant | Configure les salles, les règles et les tarifs, gère les comptes, suit l'occupation |
| Agent de suivi | Accueil et planning du jour |
| Agent de paiement | Encaissement, enregistrement du paiement, émission du reçu |

Les parties prenantes hors équipe Scrum sont le gérant du centre et les clients, qui donnent leur feedback à la Sprint Review.

## **3\. Méthode de construction du backlog**

**Échelle de priorité :** Haute / Moyenne / Basse. **Estimation :** story points (la vélocité réelle sera mesurée après plusieurs sprints).

## 

## **4\. Structure du backlog (Thèmes et Epics)**

| Thème | Epics | Incrément visé |
| :---- | :---- | :---- |
| Comptes, salles et disponibilités | 1\. Gestion des comptes et profils ; 2\. Authentification ; 3\. Configuration des salles ; 4\. Consultation des disponibilités | Incrément 1 |
| Réservation | 5\. Gestion des réservations ; 6\. Règles de réservation | Incrément 2 |
| Paiement et suivi | 7\. Tarification et paiement ; 8\. Planning et occupation | Incrément 3 |
| Extensions facultatives | 9\. Extensions (bonus) | Après les 3 incréments |

## 

## **5\. Product Backlog**

| ID | Epic | User story | Priorité | Estim. |
| :---- | :---- | :---- | :---- | :---- |
| US1.1 | 1\. Gestion des comptes et profils | En tant que Visiteur, je souhaite créer un compte en choisissant mon profil (étudiant, élève du secondaire, développeur ou entrepreneur) afin d'accéder au service de réservation. | Haute | 5 |
| US1.2 |  | En tant que Client, je souhaite consulter et modifier mon profil afin de maintenir mes informations à jour. | Moyenne | 3 |
| US1.3 |  | En tant que Gérant, je souhaite créer les comptes de l'agent de suivi et de l'agent de paiement afin de leur donner accès à leurs fonctionnalités. | Haute | 3 |
| US1.4 |  | En tant que Gérant, je souhaite afficher la liste des comptes clients afin de suivre les personnes inscrites. | Moyenne | 3 |
| US1.5 |  | En tant que Gérant, je souhaite désactiver un compte afin de bloquer l'accès d'un utilisateur, sous réserve des règles de gestion. | Basse | 2 |
| US2.1 | 2\. Authentification | En tant qu'Utilisateur (client, gérant, agent de suivi ou agent de paiement), je souhaite m'authentifier de façon sécurisée afin d'accéder aux fonctionnalités autorisées selon mon profil. | Haute | 3 |
|  |  |  |  |  |
| US2.2 |  | En tant qu'Utilisateur, je souhaite me déconnecter afin de sécuriser l'accès à mon compte après utilisation. | Moyenne | 2 |
| US2.3 |  | En tant qu'Utilisateur, je souhaite réinitialiser mon mot de passe afin de récupérer l'accès à mon compte. | Basse | 3 |
| US3.1 | 3\. Configuration des salles | En tant que Gérant, je souhaite ajouter une salle avec sa capacité, son type et ses équipements afin de la rendre réservable. | Haute | 5 |
| US3.2 |  | En tant que Gérant, je souhaite modifier les informations d'une salle afin de maintenir les données à jour. | Moyenne | 3 |
| US3.3 |  | En tant que Gérant, je souhaite supprimer une salle afin de retirer une salle qui n'est plus proposée, sous réserve des règles de gestion. | Basse | 3 |
| US3.4 |  | En tant que Gérant, je souhaite définir la durée maximale d'une réservation, le temps de battement et les horaires d'ouverture afin d'encadrer l'utilisation des salles. | Haute | 5 |
| US4.1 | 4\. Consultation des disponibilités | En tant que Client, je souhaite consulter les salles disponibles selon la date, le créneau et le nombre de personnes afin de choisir une salle adaptée. | Haute | 8 |
| US4.2 |  | En tant que Client, je souhaite consulter les détails d'une salle (capacité, type, équipements) afin de vérifier qu'elle convient à mon besoin. | Moyenne | 2 |
| US4.3 |  | En tant que Client, je souhaite filtrer les salles par type et par équipement afin de trouver plus vite une salle adaptée. | Basse | 3 |
| US5.1 | 5\. Gestion des réservations | En tant que Client, je souhaite réserver une salle pour moi seul (révision personnelle ou tâche personnelle) afin de travailler au calme sur un créneau choisi. | Haute | 8 |
| US5.2 |  | En tant que Client, je souhaite réserver une salle pour plusieurs personnes (réunion de travail ou formation de groupe) en indiquant le nombre de participants afin de disposer d'une salle adaptée au groupe. | Haute | 8 |
| US5.3 |  | En tant que Client, je souhaite consulter la liste de mes réservations afin de suivre mes créneaux à venir. | Haute | 3 |
| US5.4 |  | En tant que Client, je souhaite modifier une réservation à venir afin d'adapter mon créneau à un changement de planning. | Moyenne | 5 |
| US5.5 |  | En tant que Gérant, je souhaite afficher toutes les réservations afin de superviser l'activité du centre. | Moyenne | 3 |
| US6.1 | 6\. Règles de réservation | En tant que Gérant, je souhaite que deux réservations ne puissent pas se chevaucher sur une même salle afin d'éviter les doubles réservations. | Haute | 8 |
| US6.2 |  | En tant que Gérant, je souhaite que le nombre de personnes ne dépasse pas la capacité de la salle afin de respecter la sécurité des lieux. | Haute | 3 |
| US6.3 |  | En tant que Gérant, je souhaite qu'une réservation ne dépasse pas la durée maximale autorisée afin de partager équitablement les salles. | Haute | 3 |
| US6.4 |  | En tant que Gérant, je souhaite qu'un temps de battement soit imposé entre deux réservations afin de laisser le temps de libérer et préparer la salle. | Haute | 5 |
| US6.5 |  | En tant que Client, je souhaite me voir proposer uniquement les salles dont le type correspond à la nature de ma réservation (individuelle, multi-personnes, réunion, formation) afin de réserver une salle adaptée. | Moyenne | 5 |
| US7.1 | 7\. Tarification et paiement | En tant que Gérant, je souhaite définir les tarifs à l'heure et à la journée par type de salle afin de fixer le prix des réservations. | Haute | 3 |
| US7.2 |  | En tant que Client, je souhaite voir le prix calculé (à l'heure ou à la journée) avant de confirmer ma réservation afin de connaître le montant à payer. | Haute | 5 |
| US7.3 |  | En tant qu'Agent de paiement, je souhaite enregistrer le paiement d'une réservation afin de garder la trace de l'encaissement. | Haute | 5 |
| US7.4 |  | En tant qu'Agent de paiement, je souhaite émettre un reçu afin de remettre une preuve de paiement au client. | Haute | 3 |
| US7.5 |  | En tant qu'Agent de paiement, je souhaite consulter l'historique des paiements afin de suivre les encaissements. | Moyenne | 3 |
| US7.6 |  | En tant que Client, je souhaite consulter mes paiements et mes reçus afin de justifier mes dépenses. | Basse | 2 |
| US8.1 | 8\. Planning et occupation | En tant qu'Agent de suivi, je souhaite consulter le planning du jour afin d'accueillir les clients et préparer les salles. | Haute | 5 |
| US8.2 |  | En tant que Gérant, je souhaite suivre le taux d'occupation des salles afin d'ajuster l'offre et les tarifs. | Moyenne | 5 |
| US9.1 | 9\. Extensions (bonus) | En tant que Client, je souhaite souscrire un abonnement mensuel afin de bénéficier d'un tarif avantageux si j'utilise souvent le centre. | Basse | 13 |
| US9.2 |  | En tant que Client mineur, je souhaite fournir une autorisation parentale afin de pouvoir réserver conformément aux règles du centre. | Basse | 8 |
| US9.3 |  | En tant que Client, je souhaite annuler une réservation afin de libérer le créneau si je ne peux plus venir. | Basse | 5 |
| US9.4 |  | En tant que Client, je souhaite recevoir des notifications (confirmation, rappel) afin de ne pas oublier ma réservation. | Basse | 8 |
| US9.5 |  | En tant qu'Agent de suivi, je souhaite enregistrer la présence des clients afin de suivre l'utilisation réelle des salles. | Basse | 5 |
| US9.6 |  | En tant que Gérant, je souhaite consulter un tableau de bord afin de piloter l'activité du centre. | Basse | 8 |

**Total des stories obligatoires (epics 1 à 8\) :** 135 points. **Extensions (epic 9\) :** 47 points.

## **6\. Exigences non fonctionnelles**

| ID | Exigence | Priorité | Estim. |
| :---- | :---- | :---- | :---- |
| NF1 | **Sécurité :** mots de passe stockés de façon hachée, accès aux fonctionnalités contrôlé selon le rôle, protection contre les accès non autorisés. | Haute | 5 |
| NF2 | **Intégrité des données :** deux clients ne peuvent pas réserver le même créneau simultanément. | Haute | 5 |
| NF3 | **Performance :** la consultation des disponibilités s'affiche en moins de 3 secondes. | Moyenne | 3 |
| NF4 | **Ergonomie :** interface simple et utilisable sur ordinateur et sur mobile (responsive). | Moyenne | 3 |
| NF5 | **Qualité :** tests unitaires et tests d'acceptation pour chaque fonctionnalité, code revu par un pair. | Haute | 3 |
| NF6 | **Confidentialité :** données personnelles, notamment celles des mineurs, accessibles uniquement aux profils autorisés. | Moyenne | 2 |
| NF7 | **Exécutabilité :** application exécutable en environnement de test à la fin de chaque sprint. | Haute | 3 |

## **7\. Démos des stories prioritaires**

Chaque story a un test de validation simple (« Demo ») : 

| ID | Démo |
| :---- | :---- |
| US1.1 | Créer un compte étudiant, puis vérifier qu'on peut se connecter avec ce compte. |
| US2.1 | Se connecter avec de bons identifiants (accès accordé) puis avec un mauvais mot de passe (accès refusé). |
| US3.1 | Ajouter une salle de 6 places avec un projecteur, puis la retrouver dans la liste des salles. |
| US4.1 | Pour une date, un créneau et 4 personnes, seules les salles libres de capacité suffisante sont affichées. |
| US5.1 | Réserver une salle individuelle et la retrouver dans « mes réservations ». |
| US5.2 | Réserver une salle pour 5 personnes en réunion et vérifier que le nombre de participants est enregistré. |
| US6.1 | Réserver un créneau déjà pris sur la même salle : la réservation est refusée avec un message clair. |
| US6.2 | Réserver pour 10 personnes une salle de 6 places : la réservation est refusée. |
| US6.4 | Réserver juste après une autre réservation sans respecter le battement : la réservation est refusée. |
| US7.2 | Pour 3 heures puis pour une journée, le prix affiché correspond au tarif configuré. |
| US7.3 / US7.4 | Enregistrer un paiement puis générer le reçu correspondant. |
| US8.1 | Le planning du jour liste toutes les réservations de la date, triées par heure. |

## 

## 

## **8\. Plan de livraison indicatif**

| Incrément | Epics | Objectif |
| :---- | :---- | :---- |
| Incrément 1 | 1, 2, 3, 4 | Comptes, profils, authentification, configuration des salles, consultation des disponibilités |
| Incrément 2 | 5, 6 | Réservation seul ou en groupe, sans chevauchement, avec capacité, durée maximale et battement respectés |
| Incrément 3 | 7, 8 | Calcul du prix, paiement, reçu et planning du jour |
| Bonus | 9 | Extensions facultatives selon le temps restant |

