# Visual Finisher for ComfyUI v3.21

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Langue principale · Français</summary><p><a href="../../README.md">English</a> · <a href="../../README_KO.md">한국어</a> · <a href="../ja/README.md">日本語</a> · <a href="../zh/README.md">简体中文</a><br><a href="../zh-TW/README.md">繁體中文</a> · <a href="README.md"><strong>Français</strong></a> · <a href="../es/README.md">Español</a> · <a href="../ru/README.md">Русский</a><br><a href="../pt-BR/README.md">Português (Brasil)</a> · <a href="../tr/README.md">Türkçe</a> · <a href="../it/README.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/README.md">Українська</a></td></tr></table>

## Avis · Prochaine version

Publié le 1er janvier 2027

| Rubrique | Détails |
| --- | --- |
| Avancement | Plus de 90 % des fonctionnalités réalisées |
| Travaux restants | Ajout de fonctionnalités pratiques, tests de base |
| Sortie prévue | Dans les 5 jours à compter du 1er janvier 2027 |
| Conditions d’utilisation | Gratuit et open source (AGPL-3.0) |
| Actualités | [Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) de ce dépôt · Nouvelles publications du [profil Reddit FOR_000](https://www.reddit.com/user/FOR_000/) |
| Suggestions | [GitHub Issues](https://github.com/flynbird-cyber/Visual-Finisher/issues) |

**Principaux changements**

| Fonction | Détails |
| --- | --- |
| Modèles pris en charge | 9 modèles : SDXL (Illustrious et Pony compris), FLUX.1 Dev, FLUX.1 Schnell, Z-Image, Qwen-Image 2.1, Krea 2, MOSS-Image, Anima, SD 1.5 |
| Changement de modèle | Configuration automatique du flux de travail ; invites et réglages conservés pour chaque modèle |
| Gestion des nœuds | Connexion et retrait automatiques des nœuds pour chaque fonction |
| LoRA | Jusqu’à 200 ensembles enregistrés avec leurs mots déclencheurs |
| ADetailer | Jusqu’à 200 emplacements |
| Ultimate SD Upscale | Panneau de réglages dédié |
| Galerie | Jusqu’à 2 000 000 d’images (20 000 actuellement) |
| Enregistrement des images | 11 formats de fichier |
| Sauvegarde des réglages | Réglages actuels enregistrés sous forme d’image et restaurés avec COPY |
| Organisation des fenêtres | Rangement en un clic des fenêtres réduites et des mémos, avec indication de leur position d’origine |
| Mode d’emploi | Lignes de repère entre les titres et les fonctions du panneau |
| Langues | Ajout de l’allemand, du hindi, du polonais et de l’indonésien (16 langues au total) |

⭐ Les étoiles attribuées à ce dépôt aident à avancer la sortie.

*Les détails peuvent changer avant la sortie.*

---

[Notes de version](RELEASE_NOTES.md) · [Téléchargement · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Retrouvez jusqu’à **20 000 images enregistrées** dans la galerie de ComfyUI. Choisissez une image à agrandir ou à retoucher tout en conservant l’original. Cette extension libre et gratuite restaure les fichiers PNG, JPEG et WebP sans point de contrôle ni autre extension de galerie.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Télécharger la vidéo en haute qualité](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 Mo

La vidéo et les captures d’écran montrent la version de développement **v3.15.11**, antérieure aux tests finaux et au débogage. Toutes les fonctionnalités présentées et leur mise en œuvre sont identiques à celles de la version **v3.21**.

![Visual Finisher · Galerie](../images/01_hero.webp)

*Les réglages varient selon les captures d’écran. Après l’installation, le panneau affiche v3.21.*

Première publication 2026-12-03 · Mise à jour du guide 2026-12-16 (KST)

## Installation

Enregistrez vos flux de travail et les résultats temporaires à conserver. Fermez ComfyUI. Téléchargez `Visual_Finisher_v3.21_Patch1.zip` sur [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases), décompressez l’archive et placez le dossier `Visual-Finisher` entier dans `ComfyUI/custom_nodes`. Vérifiez la présence du fichier ci-dessous. Relancez ComfyUI et appuyez sur **Ctrl+F5** dans le navigateur.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

<details>
<summary>Installation · Git</summary>

`ComfyUI/custom_nodes/`

```sh
git clone https://github.com/flynbird-cyber/Visual-Finisher.git
```

</details>

### Mise à jour

Sauvegardez vos exemples modifiés et fermez ComfyUI. Remplacez les fichiers dans le même dossier, y compris `i18n`. Gardez une seule installation. Déplacez l’ancien dossier `ComfyUI-Restore-Studio` hors de `ComfyUI/custom_nodes`. Après le redémarrage, appuyez sur **Ctrl+F5** et ouvrez [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) dans un nouvel onglet pour voir les réglages initiaux. Testez les anciens flux sur une copie.

Sur une copie d’un ancien flux compatible, choisissez <strong>Configurer huit emplacements</strong> ou <strong>Ajouter 5 à 8</strong>. Pour changer uniquement la taille de guidage, modifiez ce champ dans chaque onglet puis cliquez sur <strong>Appliquer</strong>. <strong>Par défaut</strong> réinitialise aussi d’autres champs. La conversion des anciens nœuds dépend de ComfyUI.

Le [flux de travail](../../workflows/legacy/Restore_Studio_SDXL-v2.05.json) archivé dans le dossier `workflows/legacy/` du dépôt est réservé à Restore Studio v2.05. Visual Finisher v3.21 ne le prend pas en charge.

## Restaurer les images

Ouvrez un flux contenant un nœud **Save Image** ou **Preview Image**. Cliquez sur **Visual Finisher** dans la barre d’outils et choisissez la sortie. Vérifiez <strong>Dossier source</strong>, réglez <strong>Images à restaurer</strong> sur 1 à 3 pour le premier essai et cliquez sur <strong>Restaurer les images</strong>. Par défaut, les images de `ComfyUI/output` s’affichent par date de modification décroissante, à raison de 20 par page au maximum.

<details>
<summary>Restaurer les images · Nœud de sortie · Traiter l’image sélectionnée (Version publique précédente)</summary>

![Restaurer les images](../images/02_gallery_restore.webp)

![ComfyUI · Nœud de sortie](../images/03_canvas_integration.webp)

![Traiter l’image sélectionnée](../images/04_selection_toolbox.webp)

[Version publique précédente · MP4 (24 s · 1.2 MB)](https://raw.githubusercontent.com/flynbird-cyber/Visual-Finisher/main/docs/media/visual-finisher-demo.mp4)

</details>

## Démarrage rapide

Ouvrez le flux Advanced fourni. Dans « Point de contrôle », choisissez un modèle SDXL installé. Laissez Hires fix désactivé, choisissez un exemple dans « Style » et cliquez sur « Générer des images ». Le résultat apparaît dans « Dernier lot ».

Le nouveau flux Advanced démarre sur « Supercar 00 - Original ». Choisissez un style de 00 à 05. Désactivez temporairement ADetailer pour comparer 04 et 02 avant la retouche photoréaliste.

### ✦ Lancer le post-traitement

Sélectionnez une image. « Hires auto » inclut Hires fix pour cette exécution uniquement. « Personnalisé » applique les étapes cochées. Comparez « Avant » et « Après », puis utilisez « Enregistrer sous… » pour conserver une copie. Vous pouvez aussi faire un clic droit sur l’image et choisir « Enregistrer sous… » dans le menu.

L’agrandissement part du fichier sélectionné. À 2×, les dimensions passent de **1360 × 768 à 2720 × 1536 puis à 5440 × 3072**. Resélectionnez l’original pour comparer. L’estimation tient compte de la taille du lot et de la mémoire vidéo disponible. Réduisez au besoin la résolution, le facteur ou la taille du lot.

### Dossiers des modèles

Prévoyez votre propre point de contrôle SDXL. Pour les quatre corrections prédéfinies, installez **ComfyUI Impact Pack**, **Impact Subpack** et les quatre détecteurs ci-dessous. Installez les nœuds facultatifs avec ComfyUI Manager ou dans `ComfyUI/custom_nodes`. Redémarrez et rouvrez le flux. Cliquez sur une ligne verrouillée pour connaître les éléments manquants.

| Réglage | Modèle | Dossier |
| --- | --- | --- |
| Point de contrôle | `zavychromaxl_v100.safetensors` | `ComfyUI/models/checkpoints/` |
| 1 · Visage | `face_yolov8m.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 2 · Mains | `hand_yolov8s.pt` | `ComfyUI/models/ultralytics/bbox/` |
| 3 · Personne entière | `person_yolov8m-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| 4 · Vêtements | `deepfashion2_yolov8s-seg.pt` | `ComfyUI/models/ultralytics/segm/` |
| Aperçu en direct | `taesdxl_decoder.pth` | `ComfyUI/models/vae_approx/` |

Sur un chemin compatible, choisissez <strong>Cocher pour relier</strong>. Le panneau indique les composants manquants et les solutions de remplacement installées. Les contournements automatiques prennent fin une fois les dépendances disponibles. Les choix manuels restent en place. Sur le canevas, **Ctrl+Z** annule la connexion et **Ctrl+Y** la rétablit.

## Éditer les invites · Style

Décrivez à gauche ce que vous voulez et à droite ce que vous souhaitez éviter. Cliquez sur « Appliquer » ou appuyez sur Ctrl+Entrée. Sur le canevas, Ctrl+Z annule la dernière application. Échap conserve le brouillon, « Annuler » abandonne vos modifications.

Dans le flux avancé, saisir ou coller du texte dans une invite standard sur le canevas désactive les invites dynamiques uniquement pour le champ modifié. Générez une image pour voir le résultat. Réactivez l’interrupteur pour retrouver le texte dynamique conservé.

« ＋ Ajouter un style » ajoute les deux textes à la collection ouverte. « Fichiers de styles » permet de changer de collection. Pour enregistrer la paire séparément, choisissez « Dossier par défaut » ou « Dossier personnel ».

Dans l’éditeur, **Ctrl+S** enregistre les deux invites sans les appliquer au canevas. Importez tout CSV en lecture seule sous forme de copie JSON. Changer de collection conserve les invites du canevas. Dans le dossier par défaut, confirmer la suppression d’un fichier supprime aussi toutes ses entrées.

| Dossier | Dossier par défaut | Dossier personnel |
| --- | --- | --- |
| `ComfyUI/user/default/Visual-Finisher/styles/` | `Style001.json` | `UserStyle001.json` |
| `ComfyUI/user/default/Visual-Finisher/memos/` | `Memo001.txt` | `UserMemo001.txt` |

### Exemples

Supercar 00 - Original · Supercar 01 - Rendu 3D · Supercar 02 - Aquarelle · Supercar 03 - Peinture à l’huile · Supercar 04 - Anime · Supercar 05 - Cyberpunk

<details>
<summary>Éditer les invites · Fichiers de styles</summary>

![Éditer les invites](../images/09_prompts.webp)

![Style](../images/10_styles.webp)

</details>

## Réglages de génération

Réglez les dimensions avec « Largeur » et « Hauteur ». « Nombre de lots » indique le nombre de cycles et « Taille du lot » le nombre d’images par cycle. Pour comparer deux réglages, désactivez « Graine aléatoire » et réutilisez la même graine. « ■ Arrêter le calcul en cours » arrête le cycle en cours. « ■ Arrêter tout le lot » annule aussi le reste du lot.

Le choix de l’échantillonneur et du planificateur s’applique à la génération de base et à Hires fix, même si Hires fix est désactivé. Réglez les huit nœuds de détail séparément sur le canevas. Les valeurs initiales sont partout Euler a (euler_ancestral) et Karras (karras).

Le ZIP contient un flux Advanced. Les modèles sont à fournir séparément. FreeU V2 de base et les deux options Dynamic Prompts disponibles sont initialement actifs. Hires fix, Refiner et FreeU V2 de post-traitement sont désactivés.

| Réglage | Par défaut |
| --- | --- |
| Résolution | 1360 × 768 (85:48) |
| Étapes / CFG | 47 / 7 |
| Graine aléatoire | Activé |
| Nombre de lots / Taille du lot | 1 / 1 |
| Échantillonneur / Planificateur | Euler a (`euler_ancestral`) / Karras (`karras`) |
| Hires fix | Désactivé · Échelle 2× · Étapes HD 10 · Débruitage 0.10 |
| ADetailer | 1–4 Activé · 5–8 Désactivé · Taille de référence 1024 / Taille maximale 1024 |

<details>
<summary>Échantillonneur · Planificateur · Aperçu en direct</summary>

![Échantillonneur](../images/12_sampler.webp)

![Planificateur](../images/13_scheduler.webp)

![Aperçu en direct · Génération de base](../images/08_generation_console.webp)

</details>

## Post-traitement · Détailleur

Hires fix agrandit l’image. Plus la valeur de « Débruitage » est élevée, plus l’image peut changer. Activez ADetailer, choisissez un numéro, vérifiez le modèle de détection et les textes, puis cliquez sur « Appliquer ». Les corrections s’appliquent dans l’ordre des numéros. En cas d’alerte mémoire, réduisez la résolution ou la taille du lot.

Un champ vide reprend la condition d’entrée correspondante. Un astérisque signale les modifications en attente. Cliquez sur <strong>Appliquer</strong> dans chaque onglet modifié, puis enregistrez le flux. Pour ne tester que le visage, gardez l’emplacement 1 seul actif, désactivez Hires fix et Refiner, sélectionnez l’original et cliquez sur <strong>Personnalisé</strong>.

L’aperçu se vide entre deux emplacements. Si plusieurs sont actifs et qu’une trame est impossible à attribuer, un avis apparaît et le traitement continue. Le grand côté de l’aperçu peut atteindre 4096 px indépendamment des dimensions enregistrées.

![Annuler le post-traitement · Aperçu ADetailer](../images/05_postprocess_progress.webp)

## Galerie · Stockage des résultats

Pour retrouver des images, utilisez « Choisir le dossier source… » puis « Restaurer les images ». Pour celles du canevas, utilisez « Charger les images générées ». « Agrandir » agrandit la vue et « Ajuster à la fenêtre » montre toute l’image. Choisissez « Choisir le dossier des résultats… » pour conserver les résultats du post-traitement. Les fichiers temporaires peuvent disparaître au redémarrage.

Chaque traitement crée un sous-dossier dans le dossier de résultats choisi. Pour comparer après redémarrage, gardez originaux et résultats hors du dossier temporaire et activez <strong>Rétablir l’historique au redémarrage</strong>. Le nœud de sortie fixe la destination des générations ordinaires.

Double-cliquez pour agrandir, zoomez avec la molette et faites glisser l’image. **1:1** affiche les pixels réels et **Échap** ramène au panneau. Le clic droit permet de copier l’image et de consulter ses métadonnées. Vérifiez les invites intégrées avant de partager un PNG.

Dans Nodes 2.0, le retour à la grille efface la sélection. Ouvrez l’image et attendez son chargement avant d’utiliser **Original** ou <strong>Traiter l’image sélectionnée</strong>. Le fichier cible est vérifié de nouveau avant l’envoi.

<details>
<summary>Agrandir (Version publique précédente)</summary>

![Agrandir](../images/07_view_larger.webp)

</details>

## Mode d’emploi

Visual Finisher place vos outils près de l’aperçu pour vous laisser vous concentrer sur l’image. Ajustez les réglages et observez le résultat sans passer d’un nœud à l’autre.

## Memo · Notification

Cliquez sur Memo à gauche pour noter vos idées, paramètres et textes. Le brouillon reste dans ce navigateur. Avec « Enregistrer », acceptez Memo001.txt ou saisissez un nom. « Dossier personnel » propose UserMemo001.txt. « Ouvrir un fichier » ouvre les fichiers texte UTF-8.

Déplacez la fenêtre par sa barre de titre et redimensionnez-la par le coin inférieur droit. Les avis restent visibles jusqu’au clic sur ×. Pour changer de langue, repérez Language à côté du globe.

Un arrêt normal est indiqué uniquement dans la barre d’état. La fenêtre de notification affiche le message d’erreur original de ComfyUI.

<details>
<summary>Memo</summary>

![Memo](../images/11_memo.webp)

</details>

### 🌐 Language

Le premier menu synchronise 11 langues avec ComfyUI. L’ukrainien change uniquement le panneau. Choisissez une langue principale pour rétablir la synchronisation. Le navigateur mémorise votre choix. Les textes manquants apparaissent en anglais.

## Licence et contact

L’édition standard est gratuite sous licence [GNU AGPL-3.0](../../LICENSE). L’édition Entreprise et Recherche, en cours de conception, vise la gestion de fiches pour **20 milliards d’images**. Pour une licence commerciale, un déploiement, des conseils ou une collaboration, contactez le développeur.

Copyright (C) 2026 Taesoo Hong · [u/FOR_000](https://www.reddit.com/user/FOR_000/) · [flynbird-cyber](https://github.com/flynbird-cyber) · <for999dev@gmail.com>

Autres projets · [Restore · AUTOMATIC1111](https://github.com/flynbird-cyber/Restore)

---

Guide technique · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Historique du développement (EN / 한국어)](../reference/history.md)

[Notes de version](RELEASE_NOTES.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
