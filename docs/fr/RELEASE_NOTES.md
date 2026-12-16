# Visual Finisher for ComfyUI v3.21 · Notes de version

<table><tr><td valign="top"><details><summary><strong>🌐 Language</strong> · Langue principale · Français</summary><p><a href="../../RELEASE_NOTES.md">English</a> · <a href="../../RELEASE_NOTES_KO.md">한국어</a> · <a href="../ja/RELEASE_NOTES.md">日本語</a> · <a href="../zh/RELEASE_NOTES.md">简体中文</a><br><a href="../zh-TW/RELEASE_NOTES.md">繁體中文</a> · <a href="RELEASE_NOTES.md"><strong>Français</strong></a> · <a href="../es/RELEASE_NOTES.md">Español</a> · <a href="../ru/RELEASE_NOTES.md">Русский</a><br><a href="../pt-BR/RELEASE_NOTES.md">Português (Brasil)</a> · <a href="../tr/RELEASE_NOTES.md">Türkçe</a> · <a href="../it/RELEASE_NOTES.md">Italiano</a></p></details></td><td valign="top"><a href="../uk/RELEASE_NOTES.md">Українська</a></td></tr></table>

[Guide d’utilisation](README.md) · [Téléchargement · GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases) · [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json)

Première publication 2026-12-03 · Mise à jour du guide 2026-12-16 (KST)

> **v3.21 · Patch 1** — « Enregistrer sous » conserve désormais l’extension de l’image d’origine. Si vous avez enregistré un PNG sous le nom `02`, appuyez sur F2 dans Windows et renommez-le `02.png`.

Choisissez une image enregistrée, appliquez les corrections voulues et comparez avec l’original. L’édition des invites, la génération et le post-traitement sont accessibles à côté de l’aperçu.

https://github.com/user-attachments/assets/6a81684e-4b92-4b56-abfb-cb94591ccc99

**[Télécharger la vidéo en haute qualité](https://github.com/flynbird-cyber/Visual-Finisher/releases/download/v3.21/099-1-80-BGM-NICE.mp4)** · MP4 · 1:20 · 38,6 Mo

La vidéo et les captures d’écran montrent la version de développement **v3.15.11**, antérieure aux tests finaux et au débogage. Toutes les fonctionnalités présentées et leur mise en œuvre sont identiques à celles de la version **v3.21**.

![Visual Finisher · Galerie](../images/01_hero.webp)

*Les réglages varient selon les captures d’écran. Après l’installation, le panneau affiche v3.21.*

## Nouveautés de la version 3.21

### Restaurer les images · Galerie

Retrouvez jusqu’à **20 000 images enregistrées** dans la galerie de ComfyUI. Choisissez une image à agrandir ou à retoucher tout en conservant l’original. Cette extension libre et gratuite restaure les fichiers PNG, JPEG et WebP sans point de contrôle ni autre extension de galerie.

Ouvrez un flux contenant un nœud **Save Image** ou **Preview Image**. Cliquez sur **Visual Finisher** dans la barre d’outils et choisissez la sortie. Vérifiez <strong>Dossier source</strong>, réglez <strong>Images à restaurer</strong> sur 1 à 3 pour le premier essai et cliquez sur <strong>Restaurer les images</strong>. Par défaut, les images de `ComfyUI/output` s’affichent par date de modification décroissante, à raison de 20 par page au maximum.

Chaque traitement crée un sous-dossier dans le dossier de résultats choisi. Pour comparer après redémarrage, gardez originaux et résultats hors du dossier temporaire et activez <strong>Rétablir l’historique au redémarrage</strong>. Le nœud de sortie fixe la destination des générations ordinaires.

### ✦ Lancer le post-traitement

<strong>Hires auto</strong> ajoute Hires fix au facteur actuel pour ce seul traitement, même si la case est décochée. <strong>Personnalisé</strong> suit exactement les étapes cochées. Ces deux modes préservent vos réglages. Utilisez <strong>Annuler le post-traitement</strong> si ComfyUI permet d’annuler une tâche isolée.

L’agrandissement part du fichier sélectionné. À 2×, les dimensions passent de **1360 × 768 à 2720 × 1536 puis à 5440 × 3072**. Resélectionnez l’original pour comparer. L’estimation tient compte de la taille du lot et de la mémoire vidéo disponible. Réduisez au besoin la résolution, le facteur ou la taille du lot.

![Annuler le post-traitement · Aperçu ADetailer](../images/05_postprocess_progress.webp)

### Échantillonneur · Planificateur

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

### Éditer les invites · Fichiers de styles

Éditez les invites positive et négative côte à côte. Sur le canevas Advanced, modifier une invite standard désactive le texte dynamique de ce côté uniquement. Les six exemples sont mis à jour indépendamment de vos fichiers. Annuler le choix d’un fichier laisse l’éditeur ouvert.

Supercar 00 - Original · Supercar 01 - Rendu 3D · Supercar 02 - Aquarelle · Supercar 03 - Peinture à l’huile · Supercar 04 - Anime · Supercar 05 - Cyberpunk

### Détailleur · Aperçu en direct

Les huit emplacements se succèdent dans l’ordre. Si tous les modèles sont installés, les emplacements 1 à 4 sont actifs et les 5 à 8 inactifs avec des invites vides. Le compteur indique les emplacements actifs. Vérifiez le masque et le résultat pour confirmer la détection.

L’aperçu se vide entre deux emplacements. Si plusieurs sont actifs et qu’une trame est impossible à attribuer, un avis apparaît et le traitement continue. Le grand côté de l’aperçu peut atteindre 4096 px indépendamment des dimensions enregistrées.

Sur un chemin compatible, choisissez <strong>Cocher pour relier</strong>. Le panneau indique les composants manquants et les solutions de remplacement installées. Les contournements automatiques prennent fin une fois les dépendances disponibles. Les choix manuels restent en place. Sur le canevas, **Ctrl+Z** annule la connexion et **Ctrl+Y** la rétablit.

### Mode d’emploi · Memo · Language

Les fenêtres <strong>Mode d’emploi</strong>, **Memo** et les notifications sont déplaçables et redimensionnables. Un arrêt normal apparaît dans la barre d’état. Les erreurs identiques sont regroupées. Le globe blanc et le libellé **Language** restent visibles dans toutes les langues.

Le premier menu synchronise 11 langues avec ComfyUI. L’ukrainien change uniquement le panneau. Choisissez une langue principale pour rétablir la synchronisation. Le navigateur mémorise votre choix. Les textes manquants apparaissent en anglais.

### Réglages de génération · ComfyUI

<strong>■ Arrêter le calcul en cours</strong> arrête une exécution. <strong>■ Arrêter tout le lot</strong> arrête aussi les exécutions restantes du lot. Les comptes distinguent les tâches terminées, annulées, en échec ou non soumises, même si une tâche se termine pendant l’annulation.

Une nouvelle graine aléatoire est tirée au premier lancement et à la réactivation du mode aléatoire. Un nouveau traitement peut reprendre le texte Dynamic Prompts correspondant du PNG, même en présence de `NaN`. L’original reste intact. Les modèles actifs et sorties sont vérifiés avant l’envoi.

Dans Nodes 2.0, le retour à la grille efface la sélection. Ouvrez l’image et attendez son chargement avant d’utiliser **Original** ou <strong>Traiter l’image sélectionnée</strong>. Le fichier cible est vérifié de nouveau avant l’envoi.

## Installation · Mise à jour

Enregistrez vos flux de travail et les résultats temporaires à conserver. Fermez ComfyUI. Téléchargez `Visual_Finisher_v3.21_Patch1.zip` sur [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases), décompressez l’archive et placez le dossier `Visual-Finisher` entier dans `ComfyUI/custom_nodes`. Vérifiez la présence du fichier ci-dessous. Relancez ComfyUI et appuyez sur **Ctrl+F5** dans le navigateur.

`ComfyUI/custom_nodes/Visual-Finisher/__init__.py`

Sauvegardez vos exemples modifiés et fermez ComfyUI. Remplacez les fichiers dans le même dossier, y compris `i18n`. Gardez une seule installation. Déplacez l’ancien dossier `ComfyUI-Restore-Studio` hors de `ComfyUI/custom_nodes`. Après le redémarrage, appuyez sur **Ctrl+F5** et ouvrez [SDXL Advanced](../../workflows/Visual_Finisher_SDXL_Advanced.json) dans un nouvel onglet pour voir les réglages initiaux. Testez les anciens flux sur une copie.

Sur une copie d’un ancien flux compatible, choisissez <strong>Configurer huit emplacements</strong> ou <strong>Ajouter 5 à 8</strong>. Pour changer uniquement la taille de guidage, modifiez ce champ dans chaque onglet puis cliquez sur <strong>Appliquer</strong>. <strong>Par défaut</strong> réinitialise aussi d’autres champs. La conversion des anciens nœuds dépend de ComfyUI.

---

Guide technique · [English](../reference/guide-en.md) · [한국어](../reference/guide-ko.md) · [Historique du développement (EN / 한국어)](../reference/history.md)

[Guide d’utilisation](README.md) · [GitHub Releases](https://github.com/flynbird-cyber/Visual-Finisher/releases)
