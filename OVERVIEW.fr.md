App Wallpaper met une image, une vidéo ou un shader animé en fond de toute l'application Paseo et ajoute par-dessus des calques réglables pour que l'interface reste lisible : un dégradé derrière la barre latérale, un derrière le panneau ancré à droite, un derrière la zone d'écriture, un voile sur toute l'image et un voile sur les panneaux annexes comme le terminal ou l'explorateur de fichiers. L'image elle-même n'est jamais modifiée : vous pouvez la changer à tout moment.

## Fonctionnement

Les dégradés suivent la vraie mise en page. Le plugin mesure la barre latérale, le panneau de droite et la zone d'écriture, et ajuste les dégradés quand vous les redimensionnez. Les conversations restent dégagées pour laisser voir l'image ; les cartes de messages, la zone d'écriture, les fenêtres et les menus gardent leur propre fond. Les grands panneaux qui ne sont pas une conversation reçoivent le voile des panneaux annexes.

Une bande de verre dépoli peut se placer derrière chaque colonne de messages. Sur les écrans sans conversation, comme les réglages ou les pages de plugins, un mode concentration floute ou assombrit le fond. Une image pour écran vertical, facultative, est utilisée quand la fenêtre est plus haute que large. L'image peut bouger très lentement, être retouchée (luminosité, saturation, flou, point de cadrage) et défiler depuis une galerie à l'intervalle choisi.

## Shaders animés

L'onglet Shaders propose 25 fonds WebGL animés, dont 20 recettes de la communauté 21st.dev créditées à leurs auteurs, dans une galerie avec filtres par couleur, favoris et rotation programmée. Le zoom, la palette, la vitesse et la cadence sont réglables. Pour en ajouter, cliquez sur **Copy prompt** sur un shader de 21st.dev et collez le texte dans le plugin : le code collé n'est jamais exécuté, le plugin reconnaît les effets qu'il contient déjà et ne garde que leurs réglages vérifiés. Un moteur commun limite chaque shader à 15 images/s par défaut (10 sur batterie), baisse la résolution aux cadences plus élevées et se met en pause quand Paseo est caché ou au second plan.

Trois modes de cadrage sont proposés : remplir la fenêtre (rogne un peu), image entière avec bords flous, ou image entière avec bandes noires. Un indicateur de netteté compare la taille de l'image à celle de la fenêtre et prévient quand l'image est agrandie.

## Mise en place

Nécessite Paseo 0.15.2 ou plus récent. Ouvrez App Wallpaper depuis la barre latérale ou depuis les réglages du plugin, puis cliquez sur **Parcourir…** pour choisir une image sur votre appareil, ou indiquez le chemin d'une image sur la machine où tourne le daemon Paseo (par exemple `~/Pictures/fond.jpg`). Les formats JPG, PNG, WebP, GIF animé et les vidéos MP4 ou WebM sont acceptés, jusqu'à 200 Mo. Les vidéos tournent en boucle, sans le son, et se mettent en pause quand la fenêtre est cachée. Sans chemin, une image carrée fournie en 3840 × 3840 est utilisée : elle s'adapte à toutes les formes d'écran. Pour un rendu net, choisissez une image au moins aussi grande que votre fenêtre, en paysage.

Le fond s'affiche dans l'application de bureau (testée sur macOS et Windows ; Linux utilise la même application mais n'a pas été testé) et dans l'application web. Les applications iOS et Android sont natives et n'ont pas de page à modifier : le plugin n'y a aucun effet. L'écran de réglages est disponible en français et en anglais.

## Données et autorisations

- Une image choisie avec **Parcourir…** est envoyée au daemon et enregistrée dans `$PASEO_HOME/plugin-data/app-wallpaper/wallpaper-<heure>.<ext>` ; seule la dernière est conservée, sauf les images de la galerie, gardées jusqu'à ce que vous les retiriez.
- Le daemon lit le fichier image au chemin indiqué, seulement s'il a une extension d'image ou de vidéo et pèse 200 Mo au plus, puis l'envoie par morceaux aux applications Paseo connectées à ce daemon. L'image n'est envoyée nulle part ailleurs.
- Le plugin lit le fichier de configuration de Paseo (`$PASEO_HOME/config.json`) pour trouver son dossier d'installation et l'image fournie.
- Les réglages sont enregistrés par Paseo sur la machine du daemon et partagés par toutes les applications qui y sont connectées.
- Sur macOS, les PNG de plus de 4 Mo sont copiés une fois en JPEG à la taille de l'écran avec l'outil système `sips`, dans `$PASEO_HOME/cache/app-wallpaper` ; les aperçus des réglages sont faits avec `sips` ou, s'il est installé, `ffmpeg`. Les fichiers d'origine ne sont jamais modifiés.
- Les shaders importés sont enregistrés dans les réglages (couleurs et nombres uniquement) ; leurs aperçus sont gardés dans le stockage local de l'appli.
- Le plugin ne fait aucune requête réseau (le bouton *Explorer 21st.dev* ouvre seulement le site dans votre navigateur), ne collecte aucune donnée et n'envoie rien aux fournisseurs d'agents.
- Dans les applications de bureau et web, il ajoute une feuille de style et quelques attributs à l'interface de Paseo. Il s'appuie sur des repères internes de l'interface de Paseo qui ne sont pas une API publique : une mise à jour de Paseo peut empêcher une partie de s'appliquer jusqu'à la mise à jour du plugin.
