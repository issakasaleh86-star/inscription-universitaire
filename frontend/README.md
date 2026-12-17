# Gestion des inscriptions universitaires

Application web de gestion des inscriptions universitaires, réalisée dans le cadre du cours Outils de développement web.

## Fonctionnalités
- Création de compte et connexion (authentification JWT)
- Un étudiant envoie une demande d'inscription et voit ses propres demandes
- L'administrateur voit toutes les inscriptions, peut les valider, les refuser ou les supprimer

## Technologies
- Frontend : React (Vite)
- Backend : Node.js, Express
- Sécurité : JWT, bcryptjs

## Installation et lancement

### Backend
cd backend
npm install
node server.js
Le serveur démarre sur http://localhost:3000

### Frontend
cd frontend
npm install
npm run dev
L'application s'ouvre sur http://localhost:5173

## Compte administrateur de test
- Email : admin@univ.td
- Mot de passe : admin123

## Limites actuelles
- Les données sont gardées en mémoire (elles sont effacées à l'arrêt du serveur) ; la connexion à une base PostgreSQL avec Prisma reste à faire.
- Docker Compose, GitHub Actions et le déploiement en ligne ne sont pas encore réalisés.