// Traduction de l'interface. Le texte source est le français : chaque chaîne française affichée
// est cherchée dans le dictionnaire de la langue choisie (exacte, puis par motif pour les textes
// qui contiennent une valeur). Une chaîne absente reste telle quelle.
//
// La langue : celle choisie dans les Réglages, sinon celle de Windows (anglais par défaut).

const EN = {
  // ----- général, barre latérale
  'Activité': 'Activity',
  'Médiathèque': 'Media library',
  'Réglages': 'Settings',
  'Widgets': 'Widgets',
  'Général': 'General',
  'Nouveau widget': 'New widget',
  'Sans nom': 'Untitled',
  "Aucun widget pour l'instant": 'No widgets yet',
  'Streamer.bot connecté': 'Streamer.bot connected',
  'Connexion…': 'Connecting…',
  'Streamer.bot hors ligne': 'Streamer.bot offline',
  'Mot de passe refusé': 'Password rejected',
  'Fermer': 'Close',
  'Annuler': 'Cancel',
  'Supprimer': 'Delete',
  'Dupliquer': 'Duplicate',
  'Exporter…': 'Export…',
  'Importer': 'Import',
  'Importer…': 'Import…',
  'Ouvrir': 'Open',
  'Copier': 'Copy',
  'Enregistrer': 'Save',
  'Appliquer': 'Apply',
  'Retirer': 'Remove',
  'Envoyer': 'Send',
  'Tester': 'Test',
  'Test': 'Test',
  'Passer': 'Skip',
  'Vider': 'Clear',
  'Insérer': 'Insert',
  'Écouter': 'Play',
  'Choisir…': 'Choose…',
  'Aucun': 'None',
  'Aucune': 'None',
  'Rechercher': 'Check',
  'Recherche…': 'Checking…',
  'Installer': 'Install',
  'Version': 'Version',

  // ----- mises à jour
  'Installer maintenant': 'Install now',
  'Cliquer pour installer': 'Click to install',
  'Installation…': 'Installing…',
  'Relais va redémarrer tout seul': 'Relais will restart by itself',
  'Relais va se fermer quelques secondes puis redémarrer. Tes widgets et réglages sont conservés. Dans OBS ou Meld, les widgets se reconnectent tout seuls.':
    'Relais will close for a few seconds, then restart. Your widgets and settings are kept. In OBS or Meld, widgets reconnect by themselves.',
  'Installation impossible': 'Could not install',
  'Pas encore vérifié': 'Not checked yet',
  'Relais est à jour': 'Relais is up to date',
  'Vérification impossible': 'Could not check',
  'Mises à jour': 'Updates',
  'Vérification impossible (pas de connexion ?)': 'Could not check (no connection?)',

  // ----- types de widgets
  'Alertes': 'Alerts',
  'Chat': 'Chat',
  'Objectif': 'Goal',
  'Derniers événements': 'Recent events',
  'Étiquette': 'Label',
  'Compteur': 'Counter',
  'Minuteur': 'Timer',
  'Personnalisé': 'Custom',
  'au choix': 'any',
  "Follows, subs, bits, raids, points… avec file d'attente, sons et variantes.": 'Follows, subs, bits, raids, points… with a queue, sounds and variants.',
  'Ton chat avec badges, emotes, thèmes et filtres.': 'Your chat with badges, emotes, themes and filters.',
  'Barre de progression : follows, subs, bits…': 'Progress bar: follows, subs, bits…',
  'La liste des derniers follows, subs, bits et raids.': 'A list of the latest follows, subs, bits and raids.',
  'Dernier follow, dernier sub, top bits, totaux de session…': 'Latest follow, latest sub, top bits, session totals…',
  'Morts, victoires, câlins… que tu incrémentes à la main ou via Streamer.bot.': 'Deaths, wins, hugs… counted by hand or from Streamer.bot.',
  'Compte à rebours, avec mode subathon qui ajoute du temps.': 'Countdown, with a subathon mode that adds time.',
  'Ton propre HTML/CSS/JS, compatible avec les widgets StreamElements.': 'Your own HTML/CSS/JS, compatible with StreamElements widgets.',
  'Choisis un type. Tu pourras tout personnaliser ensuite.': 'Pick a type. You can customize everything afterwards.',
  'Widget StreamElements…': 'StreamElements widget…',
  'Widget StreamElements': 'StreamElements widget',

  // ----- import / export / suppression
  'Exporté dans Téléchargements › Relais': 'Exported to Downloads › Relais',
  'Export impossible': 'Could not export',
  'Widget importé': 'Widget imported',
  "Ce fichier n'est pas un widget Relais": 'This file is not a Relais widget',
  'Widget dupliqué': 'Widget duplicated',
  'Son URL ne fonctionnera plus dans OBS ou Meld. Les médias restent dans la médiathèque.': 'Its URL will stop working in OBS or Meld. Media files stay in the media library.',
  'Importer un widget': 'Import a widget',
  'Fichier .relais.json exporté depuis Relais': '.relais.json file exported from Relais',
  'Importer un widget StreamElements': 'Import a StreamElements widget',
  ".zip, dossier, fichiers ou code copié depuis l'éditeur StreamElements": '.zip, folder, files or code copied from the StreamElements editor',

  // ----- StreamElements
  'Les Fields doivent être un objet JSON : { "nom": { "type": … } }': 'Fields must be a JSON object: { "name": { "type": … } }',
  'Plusieurs fichiers': 'Several files',
  'Police Google ou installée': 'Google font or installed font',
  'Action impossible': 'Action failed',
  'Les Fields contiennent une erreur': 'The Fields contain an error',
  "Corrige-les dans l'onglet Code.": 'Fix them in the Code tab.',
  'Aucun réglage': 'No settings',
  'Ce widget ne définit pas de Fields.': 'This widget defines no Fields.',
  'Ces réglages viennent des « Fields » du widget. Chaque modification recharge le widget.': "These settings come from the widget's “Fields”. Each change reloads the widget.",
  'JSON invalide : ': 'Invalid JSON: ',
  'Même environnement que StreamElements : onWidgetLoad, onEventReceived, onSessionUpdate, SE_API, et jQuery. Les {{champ}} sont remplacés par la valeur du réglage.':
    'Same environment as StreamElements: onWidgetLoad, onEventReceived, onSessionUpdate, SE_API and jQuery. {{field}} is replaced by the setting value.',
  'Fields (JSON)': 'Fields (JSON)',
  "La liste des réglages affichés dans l'onglet Réglages.": 'The list of settings shown in the Settings tab.',
  'Data (JSON)': 'Data (JSON)',
  'Data doit être un objet JSON': 'Data must be a JSON object',
  "Les valeurs des réglages, modifiées aussi par l'onglet Réglages.": 'The setting values, also changed from the Settings tab.',
  'Import en cours…': 'Importing…',
  'Aucun fichier de widget reconnu : il faut au moins un HTML, un CSS ou un JS.': 'No widget file found: at least an HTML, CSS or JS file is needed.',
  'Import impossible': 'Could not import',
  'Dépose ici le .zip ou les fichiers du widget': "Drop the widget's .zip or files here",
  'HTML, CSS, JS, fields.json, data.json, images, sons, polices…': 'HTML, CSS, JS, fields.json, data.json, images, sounds, fonts…',
  'Choisir des fichiers…': 'Choose files…',
  'Choisir un dossier…': 'Choose a folder…',
  'Les widgets personnalisés (« Custom widget ») de StreamElements fonctionnent dans Relais : il leur fournit le même environnement, branché sur Streamer.bot.':
    'StreamElements custom widgets work in Relais: it gives them the same environment, connected to Streamer.bot.',
  "Un widget reste la propriété de son créateur : importe seulement ceux que tu as le droit d'utiliser (achetés, offerts ou gratuits).":
    'A widget belongs to its creator: only import widgets you are allowed to use (bought, gifted or free).',
  'Coller le code…': 'Paste code…',
  'Nom du widget': 'Widget name',
  "Coller le code d'un widget": "Paste a widget's code",
  "Dans l'éditeur StreamElements, copie chaque onglet (HTML, CSS, JS, Fields, Data) dans la case correspondante. Une case peut rester vide.":
    'In the StreamElements editor, copy each tab (HTML, CSS, JS, Fields, Data) into the matching box. A box can stay empty.',
  'Data : JSON invalide': 'Data: invalid JSON',
  'Fields : JSON invalide': 'Fields: invalid JSON',
  'Colle au moins le HTML, le CSS ou le JS': 'Paste at least the HTML, CSS or JS',
  'Code': 'Code',

  // ----- enregistrement, annuler
  "Échec de l'enregistrement": 'Could not save',
  'Rétabli': 'Redone',
  'Annulé': 'Undone',
  'Annuler (Ctrl+Z)': 'Undo (Ctrl+Z)',
  'Rétablir (Ctrl+Y)': 'Redo (Ctrl+Y)',

  // ----- champs communs
  'Police': 'Font',
  'Taille': 'Size',
  'Couleur': 'Color',
  'Graisse': 'Weight',
  'Texte': 'Text',
  'Textes': 'Texts',
  'Titre': 'Title',
  'Image': 'Image',
  'Son': 'Sound',
  'Volume': 'Volume',
  'Durée': 'Duration',
  'Animation': 'Animation',
  'Entrée': 'In',
  'Sortie': 'Out',
  'Vitesse': 'Speed',
  'Disposition': 'Layout',
  'Fond': 'Background',
  'Arrondi': 'Corner radius',
  'Opacité': 'Opacity',
  'Alignement': 'Alignment',
  'Affichage': 'Display',
  'Afficher': 'Show',
  'Style': 'Style',
  'Sens': 'Direction',
  'Hauteur': 'Height',
  'Contenu': 'Content',
  'Valeur': 'Value',
  'Cible': 'Target',
  'Barre': 'Bar',
  'Liste': 'List',
  'Filtres': 'Filters',
  'Comportement': 'Behavior',
  'Apparence': 'Appearance',
  'Événements': 'Events',
  'Avancé': 'Advanced',
  'Médias': 'Media',
  'Variantes': 'Variants',
  'Icônes': 'Icons',
  'Dégradés': 'Gradients',
  'Badges': 'Badges',
  'Bulles': 'Bubbles',
  'Tes polices': 'Your fonts',
  'Polices Windows': 'Windows fonts',
  'Couleur des valeurs': 'Value color',
  'Pseudo, montant…': 'Username, amount…',
  'Ombre portée': 'Drop shadow',
  'Afficher un fond': 'Show a background',
  'Marge intérieure': 'Padding',
  'CSS personnalisé': 'Custom CSS',
  'Règles CSS': 'CSS rules',
  'Glisse vers le haut': 'Slide up',
  'Glisse vers le bas': 'Slide down',
  'Glisse vers la gauche': 'Slide left',
  'Glisse vers la droite': 'Slide right',
  'Fondu': 'Fade',
  'Zoom': 'Zoom',
  'Pop': 'Pop',
  'Rebond': 'Bounce',
  'Très grasse': 'Extra bold',
  'Grasse': 'Bold',
  'Semi-grasse': 'Semi-bold',
  'Normale': 'Regular',
  'Noire': 'Black',
  'Gauche': 'Left',
  'Droite': 'Right',
  'Centre': 'Center',
  'Horizontal': 'Horizontal',
  'Vertical': 'Vertical',
  'Transparent': 'Transparent',
  'Damier': 'Checkerboard',
  'Noir': 'Black',
  'Blanc': 'White',
  'Vert': 'Green',
  'Violet': 'Purple',
  'Or': 'Gold',
  'Feu': 'Fire',
  'Glace': 'Ice',
  'Menthe': 'Mint',
  'Simple': 'Simple',
  'Compact': 'Compact',
  'Minimal': 'Minimal',
  'Pastille': 'Pill',
  'Carte': 'Card',
  'Jeu': 'Game',
  'Cartoon': 'Cartoon',
  'Rien ici pour l\'instant. Importe des fichiers depuis ton PC.': 'Nothing here yet. Import files from your PC.',
  'Choisir une image ou une vidéo': 'Choose an image or a video',
  'Choisir un son': 'Choose a sound',
  'Choisir une police': 'Choose a font',
  'Choisir un fichier': 'Choose a file',
  'Fichier importé': 'File imported',

  // ----- alertes
  'Follow': 'Follow',
  'Abonnement': 'Subscription',
  'Réabonnement': 'Resub',
  'Sub offert': 'Gift sub',
  'Subs offerts en masse': 'Gift bomb',
  'Bits': 'Bits',
  'Raid': 'Raid',
  'Points de chaîne': 'Channel points',
  'Don': 'Donation',
  'Récompense': 'Reward',
  'Nom exact de la récompense': 'Exact reward name',
  'Nouvelle récompense': 'New reward',
  'Texte (vide = texte de base)': 'Text (empty = base text)',
  'Celle de base': 'Base one',
  'Celui de base': 'Base one',
  'Volume (%)': 'Volume (%)',
  'Vide = celui de base': 'Empty = base value',
  'Durée (s)': 'Duration (s)',
  'Apparition du texte': 'Text appears',
  "Après le début de l'alerte": 'After the alert starts',
  'Durée du texte': 'Text duration',
  "0 = jusqu'à la fin de l'alerte": '0 = until the alert ends',
  "Durée de l'alerte": 'Alert duration',
  'Image, son et texte': 'Image, sound and text',
  'Apparition du texte (s)': 'Text appears (s)',
  'Durée du texte (s)': 'Text duration (s)',
  'Vide = celle de base': 'Empty = base value',
  'Alertes par récompense': 'Alerts per reward',
  'Ajouter une récompense': 'Add a reward',
  'Un texte, une image, un son et une durée propres à chaque récompense. La liste propose les récompenses déjà utilisées sur ta chaîne ; tu peux aussi taper le nom exact.':
    'A text, image, sound and duration for each reward. The list suggests rewards already used on your channel; you can also type the exact name.',
  'Au-dessus': 'Above',
  'À gauche': 'Left',
  'Derrière': 'Behind',
  'Position du texte': 'Text position',
  "Sur l'image": 'On the image',
  'En haut': 'Top',
  'Au centre': 'Center',
  'En bas': 'Bottom',
  "Taille de l'image": 'Image size',
  'Message du viewer': 'Viewer message',
  'Pause entre alertes': 'Pause between alerts',
  'À partir de': 'From',
  'Afficher le message du viewer': "Show the viewer's message",
  'Seulement les récompenses listées': 'Only listed rewards',
  "Les autres ne déclenchent pas d'alerte": "Other rewards don't trigger an alert",
  'PNG, GIF, WebM…': 'PNG, GIF, WebM…',
  "Dans OBS, coche « Contrôler l'audio via OBS » sur la source pour régler le son dans le mixeur.": 'In OBS, tick “Control audio via OBS” on the source to adjust the sound in the mixer.',
  'Classes : .alert, .media, .title, .msg, .hl (valeurs).': 'Classes: .alert, .media, .title, .msg, .hl (values).',

  // ----- chat
  'Graisse des pseudos': 'Username weight',
  'Fond des messages': 'Message background',
  'Arrivée': 'Entrance',
  'Depuis la droite': 'From the right',
  'Depuis la gauche': 'From the left',
  'Depuis le bas': 'From the bottom',
  'Depuis le haut': 'From the top',
  "Messages à l'écran": 'Messages on screen',
  'Masquer après (s)': 'Hide after (s)',
  '0 = jamais': '0 = never',
  'Masquer les commandes': 'Hide commands',
  'Messages qui commencent par !': 'Messages starting with !',
  'Masquer le chat partagé': 'Hide shared chat',
  'Messages venant des autres chaînes': 'Messages from other channels',
  'Comptes ignorés': 'Ignored accounts',
  'Séparés par des virgules': 'Comma-separated',
  'Classes : .line, .badge, .name, .text, .emote.': 'Classes: .line, .badge, .name, .text, .emote.',
  'Message': 'Message',
  'Avec emote': 'With emote',
  'Long': 'Long',
  'Rafale': 'Burst',

  // ----- objectif, liste, étiquette, compteur, minuteur
  'Objectif de follows': 'Follower goal',
  'Compte': 'Counts',
  'Subs (tous types)': 'Subs (all types)',
  'Manuel / Streamer.bot': 'Manual / Streamer.bot',
  'Texte dans la barre': 'Text in the bar',
  "La valeur actuelle se règle dans le panneau sous l'aperçu.": 'Set the current value in the panel below the preview.',
  'Couleur de départ': 'Start color',
  "Couleur d'arrivée": 'End color',
  'Couleur du fond': 'Background color',
  'Opacité du fond': 'Background opacity',
  'Classes : .goal, .goal-title, .bar, .fill, .bar-label.': 'Classes: .goal, .goal-title, .bar, .fill, .bar-label.',
  'Événements affichés': 'Events shown',
  "Nombre d'éléments": 'Number of items',
  'Classes : .elist, .tw (élément), .ico, .hl.': 'Classes: .elist, .tw (item), .ico, .hl.',
  'Texte si vide': 'Text when empty',
  'Pour les totaux de session, utilise {count}. Réinitialise la session depuis la page Activité.': 'For session totals, use {count}. Reset the session from the Activity page.',
  'Classes : .tw, .hl.': 'Classes: .tw, .hl.',
  'Pas des boutons + / −': 'Step of the + / − buttons',
  "Pilote-le depuis le panneau sous l'aperçu, ou depuis Streamer.bot (voir la page Streamer.bot).": 'Control it from the panel below the preview, or from Streamer.bot (see the Streamer.bot page).',
  'Durée de départ (min)': 'Start duration (min)',
  'Texte à la fin': 'Text when finished',
  'Ajouter du temps automatiquement': 'Add time automatically',
  'Par sub (s)': 'Per sub (s)',
  'Par 100 bits (s)': 'Per 100 bits (s)',
  'Par follow (s)': 'Per follow (s)',
  'Par raid (s)': 'Per raid (s)',
  "Le temps n'est ajouté que lorsque le minuteur tourne.": 'Time is only added while the timer is running.',
  'Subathon': 'Subathon',
  'Remettre à 0': 'Reset to 0',
  'Événement': 'Event',
  'Démarrer / Pause': 'Start / Pause',
  'Réinitialiser': 'Reset',
  '+1 min': '+1 min',
  '−1 min': '−1 min',
  'Dernier follow': 'Latest follow',
  'Dernier abonné (tous types)': 'Latest subscriber (all types)',
  'Dernier nouvel abonné': 'Latest new subscriber',
  'Dernier réabonnement': 'Latest resub',
  'Dernier don de subs': 'Latest gift sub',
  'Derniers bits': 'Latest bits',
  'Plus gros don de bits (session)': 'Top cheer (session)',
  'Dernier raid': 'Latest raid',
  'Dernier point de chaîne': 'Latest channel points',
  'Dernier don': 'Latest donation',
  'Follows de la session': 'Session follows',
  'Subs de la session': 'Session subs',
  'Bits de la session': 'Session bits',
  'Subs offerts de la session': 'Session gift subs',
  'Raids de la session': 'Session raids',
  'Dons de la session': 'Session donations',
  'Session': 'Session',

  // ----- aperçu, tests
  'Test impossible': 'Test failed',
  'Aperçu réinitialisé': 'Preview reset',
  "Réinitialiser l'aperçu": 'Reset preview',
  'Aperçu': 'Preview',
  'Thèmes': 'Themes',
  "Change l'apparence en un clic. Tes textes, médias et réglages restent intacts. Ctrl+Z pour revenir en arrière.": 'Change the look in one click. Your texts, media and settings stay intact. Ctrl+Z to go back.',
  ': Coucou !': ': Hi there!',
  ' vient de follow !': ' just followed!',
  'URL copiée : colle-la dans une source navigateur': 'URL copied: paste it into a browser source',
  "Copier l'URL": 'Copy URL',
  "Recharger l'aperçu": 'Reload preview',
  'Bienvenue dans Relais': 'Welcome to Relais',
  'Crée tes alertes, ton chat et tes widgets, puis colle leur URL dans une source navigateur OBS ou Meld. Tout reste sur ton PC.':
    'Create your alerts, chat and widgets, then paste their URL into an OBS or Meld browser source. Everything stays on your PC.',
  'Créer un widget': 'Create a widget',

  // ----- activité
  'Alerte passée': 'Alert skipped',
  'File vidée': 'Queue cleared',
  'Historique': 'History',
  'Custom': 'Custom',
  'Follows': 'Follows',
  'Subs': 'Subs',
  'Subs offerts': 'Gift subs',
  'Raids': 'Raids',
  'Points utilisés': 'Points redeemed',
  "Aucun événement reçu depuis l'ouverture de Relais. Ils apparaîtront ici en direct.": 'No events received since Relais opened. They will show up here live.',
  'Session en cours': 'Current session',
  'Commencer une nouvelle session ?': 'Start a new session?',
  'Les totaux (follows, subs, bits…) et le plus gros don de bits repartent de zéro. Les objectifs ne sont pas touchés.': 'Totals (follows, subs, bits…) and the top cheer go back to zero. Goals are not changed.',
  'Nouvelle session': 'New session',
  'En direct': 'Live',
  'Historique enregistré': 'Saved history',
  "Vide pour l'instant.": 'Empty for now.',
  "C'est cet historique qu'utilisent les widgets « Derniers événements » et « Étiquette ».": 'This history is used by the “Recent events” and “Label” widgets.',
  "Vider l'historique ?": 'Clear the history?',
  'Les widgets « Derniers événements » et « Étiquette » seront vides.': 'The “Recent events” and “Label” widgets will be empty.',
  "Vider l'historique": 'Clear history',
  'Ce que Streamer.bot envoie à Relais, en direct.': 'What Streamer.bot sends to Relais, live.',

  // ----- médiathèque
  'Glisse tes fichiers ici ou ': 'Drop your files here or ',
  'choisis-les': 'choose them',
  ' : images, GIF, vidéos WebM, sons, polices (TTF, OTF, WOFF).': ': images, GIFs, WebM videos, sounds, fonts (TTF, OTF, WOFF).',
  "Les widgets qui l'utilisent ne l'afficheront plus.": 'Widgets that use it will no longer show it.',
  'Ta médiathèque est vide.': 'Your media library is empty.',
  'Les fichiers utilisés par tes widgets. Ils restent sur ton PC.': 'The files used by your widgets. They stay on your PC.',

  // ----- Streamer.bot
  'Code copié': 'Code copied',
  'Relais écoute Streamer.bot et transmet les événements à tes widgets.': 'Relais listens to Streamer.bot and passes events to your widgets.',
  'Connexion': 'Connection',
  'Adresse': 'Address',
  'Port': 'Port',
  'Chemin': 'Path',
  'Mot de passe': 'Password',
  "Seulement si l'authentification est activée": 'Only if authentication is enabled',
  'Enregistré, reconnexion…': 'Saved, reconnecting…',
  'Enregistrer et se reconnecter': 'Save and reconnect',
  'Activer le serveur WebSocket': 'Enable the WebSocket server',
  'Dans Streamer.bot, ouvre ': 'In Streamer.bot, open ',
  'Coche ': 'Tick ',
  ', garde ': ', keep ',
  ' et le port ': ' and port ',
  ', puis ': ', then ',
  "Si tu actives l'authentification, recopie le mot de passe ci-dessus.": 'If you enable authentication, copy the password above.',
  'Le voyant passe au vert. Follows, subs, bits, raids, points et chat arrivent tout seuls.': 'The light turns green. Follows, subs, bits, raids, points and chat come in by themselves.',
  'Piloter Relais depuis une action': 'Control Relais from an action',
  'Déclencher une alerte': 'Trigger an alert',
  'Compteur +1 (par nom du widget)': 'Counter +1 (by widget name)',
  'Minuteur : ajouter 60 secondes': 'Timer: add 60 seconds',
  'Objectif : fixer la valeur': 'Goal: set the value',
  "Passer l'alerte en cours": 'Skip the current alert',
  'Ajoute une sous-action « Execute C# Code » dans ton action. « name » est le nom du widget dans Relais (ou son identifiant). Actions du minuteur : start, pause, toggle, reset, add, set.':
    'Add an “Execute C# Code” sub-action to your action. “name” is the widget name in Relais (or its id). Timer actions: start, pause, toggle, reset, add, set.',

  // ----- réglages
  "Préférences de l'application.": 'App preferences.',
  'Démarrage': 'Startup',
  'Lancer Relais avec Windows': 'Start Relais with Windows',
  'Relais démarre réduit dans la zone de notification': 'Relais starts minimized in the notification area',
  'Lancement au démarrage activé': 'Start with Windows enabled',
  'Lancement au démarrage désactivé': 'Start with Windows disabled',
  'Impossible de modifier ce réglage': 'Could not change this setting',
  'Fermer la fenêtre ne quitte pas Relais : il reste dans la zone de notification pour que tes widgets continuent de fonctionner.':
    'Closing the window does not quit Relais: it stays in the notification area so your widgets keep working.',
  'Dossier des données': 'Data folder',
  'Réglages, état et médiathèque': 'Settings, state and media library',
  'À propos': 'About',
  'Adresse des widgets': 'Widget address',
  'Langue': 'Language',
  'Automatique (Windows)': 'Automatic (Windows)',

  // ----- thèmes (presets)
  'Net et lisible': 'Clean and readable',
  'Néon': 'Neon',
  'Lueur cyan': 'Cyan glow',
  'Discret et élégant': 'Subtle and elegant',
  'Contour épais, rebond': 'Thick outline, bounce',
  'Élégant': 'Elegant',
  'Serif doré': 'Golden serif',
  'Panneau en verre dépoli': 'Frosted glass panel',
  'Fond sombre arrondi': 'Rounded dark background',
  'Juste le texte': 'Just the text',
  'Cartes claires': 'Light cards',
  'Blanc, façon messagerie': 'White, messaging style',
  'Bordure lumineuse': 'Glowing border',
  'Petit, sans fond': 'Small, no background',
  'Texte avec ombre': 'Text with shadow',
  'Carte claire': 'Light card',
  'Blanc, ombre douce': 'White, soft shadow',
  'Rétro': 'Retro',
  'Terminal vert': 'Green terminal',

  // ----- textes par défaut des widgets (appliqués à la création)
  '{user} vient de follow !': '{user} just followed!',
  "{user} vient de s'abonner !": '{user} just subscribed!',
  '{user} est abonné depuis {months} mois !': '{user} has been subscribed for {months} months!',
  '{user} offre un sub à {recipient} !': '{user} gifted a sub to {recipient}!',
  '{user} offre {amount} subs !': '{user} gifted {amount} subs!',
  '{user} envoie {amount} bits !': '{user} cheered {amount} bits!',
  '{user} raid avec {amount} viewers !': '{user} is raiding with {amount} viewers!',
  '{user} a utilisé « {reward} »': '{user} redeemed “{reward}”',
  '{user} fait un don de {amount} {currency} !': '{user} donated {amount} {currency}!',
  '{user} · abonné': '{user} · subscribed',
  '{user} · {months} mois': '{user} · {months} months',
  '{user} · {amount} subs offerts': '{user} · {amount} gift subs',
  '{user} · raid de {amount}': '{user} · raid of {amount}',
  'Dernier follow : {user}': 'Latest follow: {user}',
  'Compteur : {count}': 'Counter: {count}',
  'Terminé !': 'Done!',
  'Couleur du texte': 'Text color',
  'Couleur du pseudo': 'Username color',
  'Taille du texte': 'Text size',
  "Durée d'affichage (s)": 'Display time (s)',
  'Tester un follow': 'Test a follow',
  'vient de follow !': 'just followed!',
  "s'abonne !": 'subscribed!',
  'envoie des bits !': 'cheered!',
  'fait un don !': 'donated!',
  'arrive en raid !': 'is raiding!',

  // ----- données de test (aperçu)
  'Trop bien ce stream !': 'Loving this stream!',
  'GG pour la partie': 'GG on that game',
  'Coucou tout le monde': 'Hi everyone',
  'Je passe dire bonjour': 'Just dropping by to say hi',
  'Le dessin est magnifique': 'The drawing looks amazing',
  'Hydrate-toi': 'Hydrate',
  'Choisis la musique': 'Pick the music',
  'Dessine-moi un mouton': 'Draw me a sheep',
  'Avec plaisir !': 'With pleasure!',
  'Salut Kappa ça va ?': 'Hey Kappa how are you?',
  'Salut ': 'Hey ',
  ' ça va ?': ' how are you?',
  "Petit message un peu plus long pour voir comment le chat gère les retours à la ligne quand quelqu'un raconte sa vie 😄":
    'A slightly longer message to see how the chat handles line breaks when someone tells their whole life story 😄',
  'danse sur la musique': 'dances to the music',

  // ----- messages du serveur
  'Ce fichier n\'est pas un .zip valide.': 'This file is not a valid .zip.',
  'Archive trop volumineuse (400 Mo maximum).': 'Archive too large (400 MB maximum).',
};

// Textes qui contiennent une valeur. La fonction reçoit les morceaux capturés (déjà traduits si possible).
const EN_PATTERNS = [
  [/^Relais (.+) disponible$/, v => `Relais ${v} available`],
  [/^Version (.+) disponible$/, v => `Version ${v} available`],
  [/^Installer Relais (.+) \?$/, v => `Install Relais ${v}?`],
  [/^Téléchargement… (\d+) %$/, p => `Downloading… ${p}%`],
  [/^Supprimer « (.+) » \?$/, n => `Delete “${n}”?`],
  [/^(.+) \(copie\)$/, n => `${n} (copy)`],
  [/^Échec de l'import : (.+)$/, n => `Import failed: ${n}`],
  [/^(\d+) fichiers importés$/, n => `${n} files imported`],
  [/^Ajouter une variante selon les (.+)$/, a => `Add a variant by ${tr(a)}`],
  [/^Une alerte différente à partir d'un certain nombre de (.+)\. Le palier le plus haut atteint l'emporte\.$/, a => `A different alert from a given number of ${tr(a)}. The highest tier reached wins.`],
  [/^Alertes « (.+) »$/, l => `“${tr(l)}” alerts`],
  [/^Thème « (.+) » appliqué$/, n => `“${tr(n)}” theme applied`],
  [/^Taille conseillée : (.+)$/, s => `Suggested size: ${tr(s)}`],
  [/^Le port (\d+) était occupé : port temporaire utilisé\.$/, p => `Port ${p} was busy: using a temporary port.`],
  [/^([\d.,]+) Mo$/, n => `${n} MB`],
  [/^([\d.,]+) Ko$/, n => `${n} KB`],
  [/^(.+) (\d+)$/, (n, i) => (EN[n] ? `${EN[n]} ${i}` : null)],
];
// Unités utilisées dans les textes ci-dessus.
Object.assign(EN, { mois: 'months', subs: 'subs', bits: 'bits', viewers: 'viewers' });

const DICTS = { en: [EN, EN_PATTERNS] };

export const LANGS = { en: 'English', fr: 'Français' };

/** Langue choisie ('' = automatique), mise à jour par setLang. */
let chosen = '';
export let lang = detect('');

function detect(pref) {
  if (pref && LANGS[pref]) return pref;
  const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
  return nav.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function setLang(pref) {
  chosen = pref || '';
  lang = detect(chosen);
  document.documentElement.lang = lang;
}

export const chosenLang = () => chosen;

/** Traduit un texte français dans la langue de l'interface. */
export function tr(s) {
  if (lang === 'fr' || typeof s !== 'string' || !s) return s;
  const d = DICTS[lang];
  if (!d) return s;
  const [dict, patterns] = d;
  if (Object.prototype.hasOwnProperty.call(dict, s)) return dict[s];
  for (const [re, fn] of patterns) {
    const m = s.match(re);
    if (m) {
      const out = fn(...m.slice(1));
      if (out != null) return out;
    }
  }
  return s;
}

/** Traduit toutes les chaînes d'un objet de réglages (textes par défaut d'un nouveau widget). */
export function trDeep(v) {
  if (lang === 'fr') return v;
  if (typeof v === 'string') return tr(v);
  if (Array.isArray(v)) return v.map(trDeep);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, trDeep(x)]));
  return v;
}

/** Le code d'exemple du widget personnalisé contient des textes au milieu du JS. */
export function trCode(code) {
  if (lang === 'fr' || typeof code !== 'string') return code;
  const [dict] = DICTS[lang];
  let out = code;
  for (const k of ['vient de follow !', "s'abonne !", 'envoie des bits !', 'fait un don !', 'arrive en raid !']) {
    out = out.split(`'${k}'`).join(`'${dict[k]}'`).split(`"${k}"`).join(`"${dict[k]}"`);
  }
  return out.replace('// Même environnement que les widgets personnalisés StreamElements :', '// Same environment as StreamElements custom widgets:')
    .replace('// onWidgetLoad, onEventReceived, onSessionUpdate et SE_API.', '// onWidgetLoad, onEventReceived, onSessionUpdate and SE_API.');
}
