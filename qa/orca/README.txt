Parcours français sous Orca, AT-SPI2, Firefox ESR et eSpeak NG

Lancer depuis un environnement Linux muni de Firefox ESR, Orca, AT-SPI2, Xvfb, Openbox, xdotool, Speech Dispatcher avec le module eSpeak NG et ALSA. Le script accepte un préfixe de distribution Debian décompressée. EARFORGE_ORCA_PREFIX désigne le répertoire qui contient usr/bin/orca. EARFORGE_SITE désigne la projection publique, qui doit rester figée. EARFORGE_FIREFOX_DIR peut désigner la distribution Firefox à qualifier. Utiliser un nouveau dossier de sortie à chaque campagne.

EARFORGE_ORCA_PREFIX=/chemin/du/prefixe EARFORGE_SITE=/chemin/du/site EARFORGE_RETURN_REPEAT=5 bash session.sh /chemin/du/rapport

Les services utilisent des ports locaux et un affichage virtuel isolés. La page est servie sur l’adresse de boucle locale. Le parcours crée un profil Firefox neuf. Il utilise Tab, Majuscule-Tabulation et Entrée par X11. Marionette observe le focus. Le contrôle initial place le point de départ dans le document. Orca reçoit ensuite les événements d’accessibilité de Firefox. Le journal indique les chaînes transmises à la synthèse et le signal PCM permet de vérifier que la chaîne vocale a réellement produit des échantillons audibles.

Les mesures ne couvrent que les étapes et les versions indiquées dans result.json. Elles n’évaluent pas VoiceOver sur un appareil Apple.
