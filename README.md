# Dashboard des Notes de Version BigQuery & Éditeur de Tweets

Une application web moderne, élégante et performante développée en **Python Flask** et en **HTML/CSS/JS (Vanilla)** qui récupère, met en cache, catégorise et filtre les notes de version officielles de Google Cloud BigQuery. Elle permet également de sélectionner des mises à jour spécifiques et de composer des tweets prêts à être publiés sur X (Twitter).

## Fonctionnalités principales

- **Traitement Automatisé du Flux Atom (XML)** : Récupère et structure le flux XML officiel de BigQuery.
- **Extraction Granulaire des Mises à Jour** : Découpe les publications quotidiennes en fiches individuelles par type (Features, Issues, Deprecations, etc.).
- **Recherche & Filtrage en Temps Réel** : Filtrage par catégorie et recherche par mot-clé instantanés côté client.
- **Bouton de Rafraîchissement avec Indicateur** : Bouton de mise à jour avec icône rotative dynamique (avec un cache mémoire de 5 minutes côté serveur pour éviter les requêtes abusives).
- **Éditeur et Prévisualisation de Tweets** :
  - Publication directe d'une mise à jour unique ou compilation de plusieurs notes sous forme de récapitulatif condensé à puces.
  - Aperçu fidèle du Tweet avec suivi en temps réel du nombre de caractères (prenant en compte la règle de Twitter qui compresse les liens hypertexte en 23 caractères).
  - Alerte visuelle en cas de dépassement de la limite standard des 280 caractères.
  - Bouton de copie rapide dans le presse-papiers et lien direct d'intégration avec l'interface de composition de X (Twitter Web Intent).

---

## Structure du Projet

- `app.py` : Serveur Flask backend. Il s'occupe de la récupération, de l'analyse (via `BeautifulSoup`) et du service des notes au format JSON.
- `requirements.txt` : Liste des dépendances Python requises (`Flask`, `requests`, `beautifulsoup4`).
- `templates/index.html` : Squelette HTML de l'interface (panneau de filtres, zone de flux principal, modale de composition).
- `static/css/style.css` : Thème sombre moderne, mise en page en grille réactive (responsive) et animations de chargement.
- `static/js/app.js` : Logique de l'application cliente (moteur de rendu, filtres, sélection, compteur de caractères).
- `.gitignore` : Configuration Git pour exclure l'environnement virtuel (`.venv`), les fichiers cache, les clés privées et les dossiers de configuration d'éditeurs.

---

## Démarrage Rapide

### Prérequis

- Python 3.8 ou supérieur installé sur votre système.

### Installation & Lancement

1. Accédez au répertoire du projet :
   ```bash
   cd /home/youla1u/agy-cli-projects/bq-releases-notes
   ```

2. Créez un environnement virtuel et activez-le :
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```

3. Installez les dépendances nécessaires :
   ```bash
   pip install -r requirements.txt
   ```

4. Démarrez l'application Flask :
   ```bash
   python app.py
   ```

5. Ouvrez votre navigateur et accédez à l'adresse suivante :
   ```
   http://localhost:5000
   ```
