# Gestion des inscriptions universitaires

Application web de gestion des inscriptions universitaires, réalisée dans le cadre du cours Outils de développement web.

## Fonctionnalités
- Création de compte et connexion (authentification JWT)
- Un étudiant envoie une demande d'inscription et voit ses propres demandes
- L'administrateur voit toutes les inscriptions, peut les valider, les refuser ou les supprimer
- Navigation entre plusieurs pages (React Router)

## Technologies
- Frontend : React (Vite), React Router
- Backend : Node.js, Express
- Base de données : PostgreSQL avec Prisma (ORM)
- Sécurité : JWT, bcryptjs

## Prérequis
- Node.js
- PostgreSQL installé, avec le service démarré

## Installation et lancement

### 1. Configurer la base de données
Dans le dossier backend, créer un fichier .env contenant (en mettant votre mot de passe PostgreSQL) :

DATABASE_URL="postgresql://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/inscriptions"

### 2. Backend
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
node server.js

Le serveur démarre sur http://localhost:3000 et crée automatiquement le compte administrateur.

### 3. Frontend
Mode développement :
cd frontend
npm install
npm run dev
L'application s'ouvre sur http://localhost:5173

Mode construit : après npm run build dans le dossier frontend, le backend sert directement le site sur http://localhost:3000.

## Compte administrateur de test
- Email : admin@univ.td
- Mot de passe : admin123

## Ce qui reste à faire
- Docker Compose
- GitHub Actions (intégration continue)
- Déploiement en ligne