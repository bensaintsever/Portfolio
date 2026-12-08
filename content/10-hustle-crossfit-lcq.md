# 10, Last Chance Qualifier CrossFit® (Hustle Up)

> Brouillon v3 du 08/12/2026 (titre avec CrossFit®, vue d'ouverture, section inscription), validé sur le fond par Benjamin, à intégrer en page (FR puis EN).
> Source : fichier Figma « Hustleup - mobile », cadre « Last Chance Qualifier », et les faits donnés par Benjamin le 08/12/2026.
> Aucun chiffre de participation : Benjamin n'en a pas. Noms et photos des maquettes publiables tels quels (accord du 08/12/2026).

**Titre :** Last Chance Qualifier CrossFit®
**Sous-titre :** Une compétition de qualification aux CrossFit Games, jugée à distance, dans l'app Hustle Up

---

## Méta

- **Rôle :** co-conception avec l'autre designer de Hustle Up. Je me suis concentré sur le jugement, la saisie des scores et le leaderboard, lui sur l'inscription ; nos travaux se sont chevauchés.
- **Équipe :** deux designers, le CEO qui portait le besoin, les développeurs web et mobile.
- **Pour :** CrossFit®, dont nous avons travaillé le besoin, en particulier côté juges.
- **Période :** printemps 2025, événement en juin 2025.
- **Plateforme :** app mobile Hustle Up.

---

## Contexte

Le Last Chance Qualifier est une pré-compétition en ligne : la dernière chance, pour des athlètes déjà bien classés, de gagner leur place aux CrossFit Games. Il s'est déroulé dans l'app Hustle Up en juin 2025. Les athlètes admissibles s'inscrivaient, réalisaient les workouts de leur côté, puis postaient leur score avec une vidéo. Des juges revoyaient chaque vidéo avant que le score ne compte.

En parallèle, un second événement ouvert à toute la communauté, le Hustle Up Mayhem Golden Ticket, permettait de gagner un billet pour aller voir les CrossFit Games. Une FAQ accompagnait les deux.

Les meilleurs athlètes du Last Chance Qualifier devaient obligatoirement passer par l'app pour poster leurs performances, et les juges l'ont utilisée pour les évaluer.

## L'inscription et le waiver

Avant de concourir, il fallait prouver qu'on avait le droit de le faire. L'inscription, portée surtout par l'autre designer et sur laquelle nos travaux se sont croisés, tient en quatre étapes visibles en tête d'écran : validation, informations, waiver, paiement. La validation vérifie l'admissibilité : l'athlète saisit l'adresse à laquelle il a reçu son invitation, même si elle diffère de son compte Hustle Up, puis le code reçu. Les informations reprennent ce que le classement et les juges utilisent ensuite, catégorie et pays compris.

Le waiver est la décharge que chaque athlète devait accepter avant de payer : prise de connaissance des conditions, renonciation au droit de rétractation, et accord pour que ses coordonnées soient transmises à CrossFit® pour organiser sa participation. Chaque engagement a sa case, avec l'aperçu du document au-dessus, plutôt qu'une seule case qui vaudrait pour tout.

*Images : validation, informations, waiver, paiement (capture Stripe réelle, adresse du collègue floutée avec l'accord de Benjamin, 08/12/2026).*

## Le problème

Une compétition jugée à distance ne tient que si tout le monde lit le même classement de la même façon. Deux choses rendaient ça difficile.

D'abord, le classement de CrossFit® ne compte pas des performances mais des places. Sur chaque workout, le premier marque un point, le deuxième deux points, et ainsi de suite ; au général, celui qui a le moins de points mène. Un leaderboard qui mettrait en avant des temps ou des répétitions serait juste, et pourtant illisible pour qui connaît la règle.

Ensuite, la saisie. Un workout « for time » se termine soit avant la limite de temps, et l'athlète saisit son temps, soit à la limite, et il saisit alors le nombre de répétitions faites. S'y ajoutent des temps de départage intermédiaires (tie-break) et d'autres formats où l'on compte des tours et des répétitions. Les mêmes écrans devaient accueillir tous ces cas sans que l'athlète, seul devant son téléphone après l'effort, se trompe de champ.

## Ce que j'ai fait

Avant de dessiner, j'ai repris les formats des workouts de l'Open, de 24.1 à 25.3, pour lister les cas de score réels : temps, temps plus répétitions au time cap, tours plus répétitions, temps de départage. La saisie s'adapte ensuite au cas. Tant que le temps saisi reste sous la limite, seul le temps compte ; dès qu'il l'atteint, le temps se fige à la limite et un champ de répétitions apparaît, avec le total possible en regard.

Côté juge, chaque performance arrive sous forme de carte : le workout, le score déclaré, la vidéo et une action de revue. Le juge regarde la vidéo, signale les erreurs comme un no rep, corrige le score, commente ou disqualifie. Côté athlète et côté public, la même carte dit ce qui s'est passé : score validé, modifié par un juge, ou disqualification, avec le commentaire du juge quand il y en a un.

Le leaderboard affiche les places et les points, par workout et au général, avec la recherche par nom et des filtres par catégorie et par pays.

*Images : la saisie « Time < time cap » et « Time >= time cap » côte à côte ; la carte de revue côté juge ; la carte de score vue par l'athlète après jugement ; le leaderboard général.*

## L'arbitrage

**Un score n'existe pour personne tant qu'il n'est pas validé.**

Afficher tout de suite ce que l'athlète saisit aurait rendu le leaderboard vivant, mais faux : un temps tapé trop vite, un time cap mal compris, une répétition contestée, et le classement bouge pour rien sous les yeux de tous. Nous avons fait l'inverse. Rien n'apparaît tant que l'athlète n'a pas validé son score. Ensuite, ce sont les juges qui le confirment, après avoir regardé la vidéo et relevé les erreurs. Le public ne voit que des scores validés ou des disqualifications prononcées par un juge, et le classement reste annoncé comme provisoire jusqu'à la fin de l'événement.

## Résultat

L'événement s'est déroulé dans l'app : les juges y ont évalué les performances, et les meilleurs athlètes du Last Chance Qualifier y ont posté les leurs. Une seconde version des écrans juge, athlète et public a été dessinée en juin 2025.
