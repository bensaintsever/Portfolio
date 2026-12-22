# Sources de la scène « L'espace aérien » (étude ENAC)

La scène est une réinterprétation du poste de supervision de 2018, pas le livrable d'origine.
Elle n'est pas un document de navigation.

| Élément | Source | Fichier |
| --- | --- | --- |
| Seuils et orientation des pistes 14R/32L et 14L/32R, pente ILS de 3°, fréquences, CTR (sol à 2 000 ft) | AIP France, AD 2.LFBO, édition du 26 novembre 2026 (SIA) | `toulouse.json` |
| TMA 1.1 (2 000 à 3 000 ft) et TMA 2 (4 000 ft au FL 065) | AIP France, ENR 2.1, éditions d'août à octobre 2026 (SIA) | `toulouse.json` |
| Trajectoires du trafic et tracés fins | Vols enregistrés à Toulouse-Blagnac (juin 2017, mars 2022), échantillons de la bibliothèque Python `traffic` 2.13 de Xavier Olive, licence MIT | `toulouse.json` |
| Relief et courbes de niveau de 20 m | Terrain Tiles (Mapzen, AWS Open Data) : données Copernicus EU-DEM et SRTM | `toulouse.json`, `toulouse-relief.webp` |
| Cours d'eau et zones habitées | © les contributeurs d'OpenStreetMap (ODbL), via Overture Maps, version du 16 décembre 2026 | `toulouse-sol.webp` |
| Position de la balise TOE | OurAirports. Elle ne figure plus dans l'extrait d'AIP consulté | `toulouse.json` |
| Remise de gaz : cap 027 (deuxième chiffre peu lisible sur la photo), 3 000 ft, QDR 332 TOE, puis 180 kt, cap 260, ILS 14 droite | Maquette papier du projet (`assets/images/simu/simu-maquette-papier.webp`) | `espace-aerien.js` |
| Codes couleur du Navigation Display | Observés dans le simulateur open source FlyByWire A32NX. Aucun code repris | `espace-rendus.js` |

L'AIP a été lue à travers des extraits de recherche, pas sur le site du SIA : à recouper avant tout usage autre qu'illustratif.

## Simplifications

- Altitudes et relief exagérés 6 fois. Temps accéléré 15 fois.
- Vols de jours différents réunis dans une même scène. Trois portent les indicatifs des maquettes
  (SAB3666, SAB5854, LB772TF), CALIBRA garde le sien.
- Les virages, les vitesses et la mise en descente du simulateur sont reconstitués à partir des consignes.
- Les messages ATIS, TOWER et ceux des avions sont écrits pour la scène, puis calés sur les trajectoires :
  SAB5854 se pose bien sur la 14 gauche, LB772TF en décolle, SAB3666 se pose sur la 14 droite.
  Les messages destinés au simulateur n'ont pas d'indicatif, comme sur la maquette papier.
- Le véhicule qui provoque la remise de gaz est inventé et n'est pas dessiné.
- TMA coupée au bord du plateau (22 NM). Parties 1.2, 4, 5 et 6 non dessinées.
- Largeur des pistes et des rivières grossie. Avions hors échelle.
- Cockpit : le relief en points s'inspire de l'affichage terrain d'un ND, avec des seuils simplifiés.
