# NAIP Results Exploration Platform

Dashboard React + Vite avec backend Node.js pour explorer des sorties de super-resolution NAIP.

Le projet affiche :

- `LR RGB`
- `SR RGB`
- `SR Contraste RGB`
- `HR RGB`
- le contenu de `metrics.txt`
- `feature_space_scatter.png`
- les courbes de reflectance

## Architecture

### Frontend

- `Vite`
- `React`
- `Tailwind CSS`
- `motion`
- `react-compare-image`

Point d'entree :

- [src/main.tsx](./src/main.tsx)
- [src/app/App.tsx](./src/app/App.tsx)

Composants actifs principaux :

- [src/app/components/EnhancedImageUploader.tsx](./src/app/components/EnhancedImageUploader.tsx)
- [src/app/components/EnhancedProcessingControls.tsx](./src/app/components/EnhancedProcessingControls.tsx)
- [src/app/components/EnhancedImageComparison.tsx](./src/app/components/EnhancedImageComparison.tsx)
- [src/app/components/EnhancedMetricsPanel.tsx](./src/app/components/EnhancedMetricsPanel.tsx)

### Backend

- backend HTTP Node.js sans framework
- fichier principal : [server/index.mjs](./server/index.mjs)

Le backend :

- telecharge automatiquement le dataset s'il est absent
- indexe les dossiers `naip_sample_*`
- parse les `metrics.txt`
- sert les images et courbes via `/api/assets/...`
- gere un cache en memoire
- tente d'associer une image uploadee a un sample existant

### Base de donnees

Il n'y a pas de base de donnees.

Le projet utilise :

- le systeme de fichiers pour stocker les resultats
- un index en memoire dans le process Node.js

## Structure utile

```text
.
|-- server/
|   `-- index.mjs
|-- src/
|   |-- app/
|   |   |-- App.tsx
|   |   |-- components/
|   |   `-- lib/dashboard-api.ts
|   `-- styles/
|-- data/
|   `-- naip_pretrained_20steps/final/
|-- package.json
|-- vite.config.ts
`-- README.md
```

## Prerequis

- `Node.js 18+`
- `npm`

Optionnel :

- `git`
- `GitHub CLI (gh)` si tu veux creer le repo GitHub en ligne de commande

## Installation

Depuis le dossier du projet :

```powershell
npm install
```

## Donnees / dataset

### Comportement par defaut

Par defaut, le backend cherche les resultats ici :

```text
data\naip_pretrained_20steps\final
```

Si ce dossier n'existe pas, le backend essaie de telecharger automatiquement le dataset zip depuis Google Drive puis de l'extraire.

### Utiliser un dossier local existant

Si tu veux pointer vers un dossier local deja genere :

```powershell
$env:NAIP_RESULTS_DIR="C:\P2M\naip_pretrained_20steps\final"
```

Puis lance le backend dans le meme terminal.

### Utiliser une autre URL de dataset

```powershell
$env:NAIP_DATASET_URL="https://example.com/naip-dataset.zip"
```

## Variables d'environnement utiles

### Backend

Changer le port :

```powershell
$env:PORT="8787"
```

Changer l'hote :

```powershell
$env:HOST="127.0.0.1"
```

Forcer un dossier de resultats :

```powershell
$env:NAIP_RESULTS_DIR="C:\P2M\naip_pretrained_20steps\final"
```

Changer l'URL du zip :

```powershell
$env:NAIP_DATASET_URL="https://example.com/naip-dataset.zip"
```

### Frontend

Par defaut, Vite proxy `/api` vers :

```text
http://127.0.0.1:8787
```

Si tu veux forcer une autre API :

```powershell
$env:VITE_API_BASE="http://127.0.0.1:8787"
```

## Commandes de developpement

Ouvre 2 terminaux PowerShell dans le dossier du projet.

### Terminal 1 : backend

```powershell
npm run dev:server
```

### Terminal 2 : frontend

```powershell
npm run dev
```

Ensuite ouvre l'URL Vite affichee dans le terminal, en general :

```text
http://localhost:5173
```

## Commandes de production locale

### Build frontend

```powershell
npm run build
```

### Lancer le serveur

```powershell
npm start
```

Le serveur Node servira :

- les endpoints API
- le frontend build dans `dist/`

## Commandes disponibles

```powershell
npm install
npm run dev
npm run dev:server
npm run build
npm run server
npm start
```

## Endpoints API

### Health

```text
GET /api/health
```

Retourne l'etat du backend, le dossier de resultats et le timestamp d'indexation.

### Liste des samples

```text
GET /api/samples
GET /api/samples?refresh=1
```

### Detail d'un sample

```text
GET /api/samples/{sampleId}
```

Exemple :

```text
GET /api/samples/naip_sample_000_steps20
```

### Assets d'un sample

```text
GET /api/assets/{sampleId}/{assetKey}
```

`assetKey` possibles :

- `lr`
- `sr`
- `contrast`
- `hr`
- `feature-space-scatter`
- `curve-lr-srdown`
- `curve-hr-sr`

### Reindexation

```text
POST /api/reindex
```

### Matching d'upload

```text
POST /api/upload-match
```

Le backend essaie de retrouver un sample via :

- hash `SHA-256`
- ou nom de fichier si possible

## Workflow recommande

### Cas 1 : tu utilises le dataset embarque / telecharge

```powershell
npm install
npm run dev:server
npm run dev
```

### Cas 2 : tu utilises tes propres resultats locaux

```powershell
$env:NAIP_RESULTS_DIR="C:\P2M\naip_pretrained_20steps\final"
npm run dev:server
```

Puis dans un autre terminal :

```powershell
npm run dev
```

### Cas 3 : build puis execution locale type prod

```powershell
npm install
npm run build
npm start
```

## Git et GitHub

Le projet n'est pas initialise en depot Git dans l'etat actuel.

Important :

- `node_modules/` est ignore
- `dist/` est ignore
- `data/` est ignore

Cela veut dire que le repo poussera le code source, pas le dataset telecharge localement.

### Initialiser Git localement

```powershell
git init
git add .
git commit -m "Initial commit"
```

### Creer le repo GitHub avec GitHub CLI

Authentification si besoin :

```powershell
gh auth login
```

Creation du repo et push :

```powershell
git branch -M main
gh repo create interactive-ai-image-dashboard --private --source . --remote origin --push
```

### Si tu preferes creer le repo sur github.com manuellement

Apres avoir cree un repo vide sur GitHub :

```powershell
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<ton-user>/<nom-du-repo>.git
git push -u origin main
```

## Verification rapide

Verifier le build frontend :

```powershell
npm run build
```

Verifier la sante du backend une fois lance :

```powershell
Invoke-RestMethod http://127.0.0.1:8787/api/health
```

Verifier la liste des samples :

```powershell
Invoke-RestMethod http://127.0.0.1:8787/api/samples
```
