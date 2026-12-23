@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist .env (
  set /p MDP=Mot de passe PostgreSQL de l'utilisateur postgres : 
  echo DATABASE_URL="postgresql://postgres:!MDP!@localhost:5432/inscriptions"> .env
)
call npx prisma generate
call npx prisma db push --skip-generate
start "" cmd /c "timeout /t 4 >nul && start http://localhost:3000"
node server.js
pause