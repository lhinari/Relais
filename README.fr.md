<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="128" alt="Relais">
</p>

<h1 align="center">Relais</h1>

<p align="center"><b>Alertes, chat et widgets pour Streamer.bot : 100 % en local, en Rust natif.</b></p>

<p align="center">
  <a href="https://github.com/lhinari/Relais/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/lhinari/Relais?style=flat&logo=github&label=Stars&color=0a7cff"></a>
  <a href="https://github.com/lhinari/Relais/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/lhinari/Relais/total?style=flat&logo=github&label=Downloads&color=44cc11"></a>
  <a href="https://github.com/lhinari/Relais/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/lhinari/Relais?style=flat&label=Release&color=a84dff"></a>
  <img alt="Windows" src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4?style=flat&logo=windows&logoColor=white">
  <img alt="Rust" src="https://img.shields.io/badge/Rust-native-b7410e?style=flat&logo=rust&logoColor=white">
  <img alt="Tauri" src="https://img.shields.io/badge/Tauri-2-24c8db?style=flat&logo=tauri&logoColor=white">
  <img alt="Streamer.bot" src="https://img.shields.io/badge/Streamer.bot-1.0%2B-ff3f8e?style=flat">
</p>

<p align="center">
  <a href="https://github.com/lhinari/Relais/releases/latest"><img alt="Télécharger" src="https://img.shields.io/badge/T%C3%A9l%C3%A9charger-Relais%20pour%20Windows-0a7cff?style=for-the-badge&logo=windows&logoColor=white&labelColor=555"></a>
  <a href="https://streamer.bot"><img alt="Streamer.bot" src="https://img.shields.io/badge/Fonctionne%20avec-Streamer.bot-a84dff?style=for-the-badge&labelColor=555"></a>
</p>

<p align="center"><a href="README.md">English</a> · <b>Français</b></p>

Relais se branche sur le serveur WebSocket de Streamer.bot et transforme ses événements en widgets pour OBS et Meld : alertes, chat, objectifs, jeux du chat, générique de fin, écrans de début, cadres de caméra et ton propre code. Choisis-en un dans la **bibliothèque**, prends un style, et c'est prêt. Il fait aussi tourner les **widgets personnalisés StreamElements**, en local. Chaque widget est une URL à coller dans une source navigateur ; sa taille se règle dans ton logiciel de stream.

Tout tourne sur ton PC : pas de compte, pas de cloud, rien qui tombe en panne quand un service en ligne lâche. L'app est un programme natif en Rust (Tauri 2) qui consomme environ 35 Mo de RAM, avec un éditeur visuel, un aperçu en direct, des boutons de test pour chaque événement et des mises à jour automatiques.

<!-- Vidéo : sur github.com, modifie ce fichier et glisse promo/Relais-promo-FR-mobile.mp4 juste ici. -->

## Captures

<table>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/library.png" alt="Une bibliothèque de 78 widgets prêts à l'emploi et 9 packs assortis"><br><sub>Une bibliothèque de 78 widgets prêts à l'emploi et 9 packs assortis</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/themes.png" alt="Douze styles, un clic"><br><sub>Douze styles, un clic</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/alerts.png" alt="Alertes : un style par événement, aperçu en direct"><br><sub>Alertes : un style par événement, aperçu en direct</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/games.png" alt="Jeux du chat : boss, roue, sondages, giveaways"><br><sub>Jeux du chat : boss, roue, sondages, giveaways</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/chat.png" alt="Chat avec badges et emotes"><br><sub>Chat avec badges et emotes</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/credits.png" alt="Un générique de fin qui remercie tous les participants"><br><sub>Un générique de fin qui remercie tous les participants</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="docs/screenshots/streamelements.png" alt="Widgets StreamElements, importés en local"><br><sub>Widgets StreamElements, importés en local</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/updates.png" alt="Mises à jour stables ou bêta, au choix"><br><sub>Mises à jour stables ou bêta, au choix</sub></td>
  </tr>
</table>

## Installation

Télécharge `Relais_x.y.z_x64-setup.exe` dans les [Releases](https://github.com/lhinari/Relais/releases/latest)
et lance-le. L'app n'est pas signée, donc Windows SmartScreen affiche un avertissement bleu : clique sur
**Informations complémentaires**, puis **Exécuter quand même**.

L'installateur te guide ensuite : langue, options (raccourci sur le Bureau, lancement avec Windows), et c'est prêt.
Pas besoin de droits administrateur. Pour retirer Relais, passe par **Applications installées** dans les paramètres
de Windows : tes widgets et tes réglages sont gardés, sauf si tu choisis de les supprimer.

### Mises à jour

Depuis la 1.3.0, Relais vérifie tout seul s'il existe une nouvelle version au lancement. Un bandeau
« Relais x.y.z disponible » apparaît alors en bas de la barre latérale : un clic télécharge la mise à jour,
l'installe et relance Relais, sans rien désinstaller. Tu peux aussi vérifier dans **Réglages → Mises à jour**.

**Stable ou bêta.** Dans **Réglages → Mises à jour**, choisis le canal : *Stable* pour les versions terminées, *Bêta*
pour avoir les nouveautés en avance (avec parfois un bug). Relais peut aussi installer les mises à jour tout seul au lancement.
Si tu reviens au canal Stable, tu gardes la bêta installée jusqu'à la prochaine version stable.

Les versions 1.2.0 et plus anciennes n'ont pas cette fonction : installe une fois la 1.3.0 à la main.

## Démarrage rapide

1. Dans Streamer.bot : **Servers/Clients → WebSocket Server**, coche **Auto Start**, puis clique sur **Start Server**
   (adresse 127.0.0.1, port 8080 par défaut).
2. Dans Relais, le voyant en bas à gauche passe au vert.
3. Ouvre la **Bibliothèque**, ajoute un widget (ou tout un pack assorti), règle-le, puis clique sur **Copier l'URL**.
4. Dans OBS ou Meld, ajoute une **source navigateur** avec cette URL, à la taille de ton choix.
   Pour le son des alertes dans OBS, coche « Contrôler l'audio via OBS ».

Fermer la fenêtre réduit Relais dans la zone de notification : les widgets continuent de fonctionner.
Pour quitter, fais un clic droit sur l'icône, puis **Quitter**.

L'interface est en anglais et en français. Par défaut, elle suit la langue de Windows ; tu peux la changer
dans **Réglages → Langue**.

## Widgets

| Widget | Rôle |
|---|---|
| Alertes | Follow, sub, resub, sub offert, gift bomb, bits, raid, points de chaîne, train de la hype. File d'attente, image/GIF/WebM, son, variantes par palier, 9 animations. |
| Chat | Badges, emotes, fonds, filtres (commandes, bots, chat partagé), suppression des messages modérés. |
| Objectif | Barre de progression : follows, subs, bits, raids, points, ou valeur manuelle. |
| Derniers événements | Liste verticale ou horizontale des derniers événements. |
| Étiquette | Dernier follow, dernier sub, top bits, totaux de la session… |
| Compteur | Compteur libre (morts, victoires…), piloté à la main ou depuis Streamer.bot. |
| Minuteur | Compte à rebours, avec mode subathon (du temps ajouté par sub, bits, follow, raid). |
| Générique de fin | Raids, nouveaux follows, subs, cadeaux, bits, modération et chat de la session. |
| Classement | Les plus gros bavards, donateurs de bits, de subs ou de dons. |
| Giveaway | Inscription par un mot dans le chat, tirage animé. |
| Sondage | Le chat vote avec 1, 2, 3… Même sans affiliation. |
| Roue | Lancée à la main, par une récompense de points de chaîne ou depuis Streamer.bot. |
| Boss | Le chat le combat avec ses follows, subs, bits et dons. Il revient plus fort. |
| Pluie d'emotes | Les emotes du chat tombent, flottent, sautent ou jaillissent. |
| Bandeau défilant | Tes messages et les derniers noms défilent. |
| Horloge | L'heure, la date ou la durée du live. |
| Réseaux sociaux | Tes liens, en rotation ou en liste. |
| Bienvenue | Salue chaque personne à son premier message. |
| Ambiance | Neige, pétales, cœurs, lucioles… par-dessus ta scène. |
| Scène | Écrans de début, de pause et de fin, avec compte à rebours. |
| Cadre de caméra | Contour animé qui réagit aux événements. |
| Personnalisé | Ton propre HTML/CSS/JS, ou un widget StreamElements importé (voir plus bas). |

Les **dons** (StreamElements, Streamlabs, Ko-fi, TipeeeStream, Fourthwall) reçus par Streamer.bot sont aussi relayés :
alertes, liste des derniers événements, étiquettes.

Les widgets existent en 12 **styles** assortis d'un bout à l'autre du live, avec un **CSS personnalisé**, l'**export et l'import**, la **duplication**,
et **Ctrl+Z / Ctrl+Y** pour annuler et rétablir.

Les boutons **Tester** n'agissent que sur l'aperçu de l'éditeur. Ils ne changent jamais les compteurs,
les objectifs ni le « dernier follow » affichés dans OBS. Les alertes et le chat de test, eux,
s'affichent aussi dans OBS, pour que tu puisses vérifier le rendu.

Dispositions des alertes : image au-dessus du texte, image à gauche, texte **par-dessus** l'image (en haut, au centre
ou en bas), ou texte seul. Le texte peut apparaître après l'image et disparaître avant la fin de l'alerte (Événements → Apparition du texte / Durée du texte).

### Alertes par récompense de points de chaîne

Dans **Alertes → Événements → Points de chaîne**, « Ajouter une récompense » donne à une récompense précise son
propre texte, image ou GIF, son, volume et durée. La liste propose les récompenses déjà utilisées sur ta chaîne.
« Seulement les récompenses listées » ignore toutes les autres.

## Widgets StreamElements

Les widgets personnalisés (« Custom widget ») créés pour StreamElements fonctionnent dans Relais.
**Bibliothèque → Vierge ou importé → Widget StreamElements…** (ou **Réglages → Importer un widget StreamElements**), puis :

- dépose le **.zip** du widget, ou choisis ses fichiers ou son dossier (HTML, CSS, JS, `fields.json`, `data.json`,
  images, sons, polices) ;
- ou **colle le code** des cinq onglets de l'éditeur StreamElements (HTML, CSS, JS, Fields, Data).

Relais fournit le même environnement que StreamElements :

- `onWidgetLoad`, `onEventReceived`, `onSessionUpdate` ;
- `SE_API` : `store` (gardé en local), `counters` (tes widgets Compteur, par nom), `sanitize`, `cheerFilter`,
  `setField`, `getOverlayStatus`, `resumeQueue` ;
- jQuery, préchargé comme chez StreamElements ;
- les `{{champ}}` et `{champ}` remplacés par la valeur du réglage.

Les « Fields » deviennent un panneau de réglages ; l'onglet **Code** permet de tout modifier.

Limites :

- les totaux « de la semaine », « du mois » et « depuis toujours » valent ceux de la session (Relais ne connaît
  que ce qu'il a reçu) ;
- les objectifs StreamElements (`*-goal`) valent 0 ;
- un widget qui charge des ressources en ligne (polices Google, bibliothèques…) a besoin d'internet ;
- les fonctions propres à StreamElements (bot, boutique, points de fidélité) ne sont pas disponibles.

Par sécurité, ces widgets sont servis sur `http://localhost:…` : leur code n'a pas accès aux réglages de Relais
(ni au mot de passe Streamer.bot).

## Piloter Relais depuis Streamer.bot

Dans une action, ajoute la sous-action « Execute C# Code » :

```csharp
CPH.WebsocketBroadcastJson("{\"kind\":\"follow\",\"user\":\"Lina\"}");                          // alerte
CPH.WebsocketBroadcastJson("{\"kind\":\"counter\",\"name\":\"Morts\",\"delta\":1}");             // compteur +1
CPH.WebsocketBroadcastJson("{\"kind\":\"timer\",\"name\":\"Subathon\",\"action\":\"add\",\"seconds\":60}");
CPH.WebsocketBroadcastJson("{\"kind\":\"goal\",\"name\":\"Objectif\",\"value\":42}");
CPH.WebsocketBroadcastJson("{\"kind\":\"alert_skip\"}");                                        // passer l'alerte
```

- `name` : le nom du widget dans Relais, sans tenir compte des majuscules. Tu peux aussi donner son identifiant dans `widget`.
- Giveaway : `{"kind":"giveaway","name":"…","action":"draw"}` (`open`, `close`, `draw`, `reset`).
- Sondage : `{"kind":"poll","name":"…","action":"start"}` (`start`, `stop`, `reset`).
- Roue : `{"kind":"wheel","name":"…"}`. Boss : `{"kind":"boss","name":"…","damage":50,"user":"Lina"}`.
- Générique : `{"kind":"credits"}` le relance.
- Actions du minuteur : `start`, `pause`, `toggle`, `reset`, `add`, `set`.
- Contrôles de session : `session_reset` (remet les totaux à zéro) et `recent_clear` (vide l'historique).

## Données

`%APPDATA%\app.relais.overlays\` contient :

- `config.json` : les widgets et les réglages ;
- `state.json` : les compteurs, objectifs, minuteurs et l'historique ;
- `media\` : tes images, sons et polices.

Les mises à jour n'y touchent pas.

## Compiler

Il faut Rust (rustup), Node.js et les outils C++ de Visual Studio.

```powershell
npm install
npm run dev      # lance l'app en mode développement
npm run build    # crée l'installateur dans dist/ (demande la clé de signature)
```

### Publier une version

1. Monte la version dans `package.json`, `src-tauri/tauri.conf.json` et `src-tauri/Cargo.toml`.
2. Lance `powershell -ExecutionPolicy Bypass -File scripts\release.ps1 -Notes "Ce qui change"`.

Une version comme `2.0.0` part sur le canal stable. Une version comme `2.1.0-beta.1` part seulement sur le canal bêta
(« pre-release » GitHub). Les deux mettent à jour la release `beta-channel`, que lisent les Relais en bêta.

Le script compile l'installateur, le signe pour les mises à jour, écrit `latest.json` et crée la release
`vX.Y.Z` sur GitHub (avec `gh`). La clé de signature est dans `%USERPROFILE%\.tauri\relais-updater.key` :
ne la publie jamais et garde-en une copie. Sans elle, les Relais installés ne pourront plus se mettre à jour.

Si la compilation échoue avec « LNK1104 », le chemin du projet est trop long pour Windows.
Déplace le projet dans un dossier court, ou définis `CARGO_TARGET_DIR` vers un chemin court.

## Structure

- `src-tauri/src/sb.rs` : client WebSocket Streamer.bot (authentification, abonnement, reconnexion).
- `src-tauri/src/events.rs` : conversion des événements Streamer.bot dans un format commun, quelle que soit la plateforme.
- `src-tauri/src/stats.rs` : état persistant (objectifs, compteurs, minuteurs, session, historique).
- `src-tauri/src/server.rs` : serveur local (éditeur, widgets, médias, API, `/ws`).
- `src-tauri/src/update.rs` : mises à jour automatiques (GitHub Releases).
- `src-tauri/src/se.rs` et `web/static/se.js` : compatibilité avec les widgets StreamElements.
- `web/editor/` : interface de l'éditeur (`i18n.js` : traductions).
- `web/editor/presets.js` : styles, bibliothèque et packs.
- `web/static/` : widgets chargés par OBS/Meld (JavaScript pur, sans framework) et polices libres fournies
  (licences dans `web/static/fonts/licenses/`).
- `src-tauri/setup/` : fenêtres d'installation et de désinstallation (`page.html`). Elles lancent l'installateur NSIS en silence.
- `src-tauri/installer/` : images et script de l'installateur NSIS, utilisé par les mises à jour et en secours sans WebView2.
