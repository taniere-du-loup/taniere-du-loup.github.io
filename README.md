# La tanière du bois du loup

```
index.html                site public
admin.html                espace hôte : demandes et calendrier
css/site.css              styles
js/config.js              configuration Firebase, téléphone, capacité (à remplir)
js/app.js                 code du site public
js/admin.js               code de l'espace hôte
firebase/firestore.rules  règles à coller dans Firebase
images/                   chambre.jpg, cuisine.jpg, salle-eau.jpg
```

## Installation

1. Firebase > Authentication > Commencer > Adresse e-mail/Mot de passe > Activer. Puis Utilisateurs > Ajouter un utilisateur (le compte de l'hôte).
2. Firebase > Paramètres du projet > Général > Vos applications > `</>`. Recopier les valeurs dans `js/config.js`.
3. Mettre tous les fichiers dans un dépôt GitHub, puis Settings > Pages > Deploy from a branch > `main` > `/ (root)` > Save.
4. Ouvrir `admin.html` sur le site et se connecter : la page affiche l'UID.
5. Mettre cet UID dans `firebase/firestore.rules`, copier tout le fichier dans Firebase > Firestore Database > Règles, puis Publier.

Après un changement de css ou js, augmenter le numéro `?v=` dans `index.html` et `admin.html`.
