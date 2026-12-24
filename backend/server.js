const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET || "secret_temporaire";

// ===== Vérifications de sécurité =====
function verifierToken(req, res, next) {
  const entete = req.headers.authorization || "";
  const token = entete.startsWith("Bearer ") ? entete.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Connexion requise" });
  }
  try {
    req.utilisateur = jwt.verify(token, SECRET);
    next();
  } catch (erreur) {
    res.status(401).json({ message: "Jeton invalide ou expiré" });
  }
}

function estAdmin(req, res, next) {
  if (req.utilisateur.role !== "admin") {
    return res.status(403).json({ message: "Réservé à l'administrateur" });
  }
  next();
}

function erreurServeur(res, erreur) {
  console.error(erreur);
  res.status(500).json({ message: "Erreur du serveur" });
}

// ===== Route de test =====
app.get("/api", (req, res) => {
  res.json({ message: "API Inscription Universitaire OK" });
});

// ===== Authentification =====
app.post("/auth/register", async (req, res) => {
  try {
    const { email, motDePasse } = req.body;
    if (!email || !motDePasse) {
      return res.status(400).json({ message: "Email et mot de passe obligatoires" });
    }
    const existe = await prisma.utilisateur.findUnique({ where: { email } });
    if (existe) {
      return res.status(400).json({ message: "Cet email existe déjà" });
    }
    const utilisateur = await prisma.utilisateur.create({
      data: { email, motDePasse: bcrypt.hashSync(motDePasse, 10), role: "etudiant" },
    });
    res.status(201).json({ id: utilisateur.id, email, role: utilisateur.role });
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

app.post("/auth/login", async (req, res) => {
  try {
    const { email, motDePasse } = req.body;
    const utilisateur = await prisma.utilisateur.findUnique({ where: { email: email || "" } });

    if (!utilisateur || !bcrypt.compareSync(motDePasse || "", utilisateur.motDePasse)) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }
    const token = jwt.sign(
      { id: utilisateur.id, role: utilisateur.role },
      SECRET,
      { expiresIn: "1h" }
    );
    res.json({ token, role: utilisateur.role });
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

// ===== Inscriptions =====
app.get("/inscriptions", verifierToken, async (req, res) => {
  try {
    const filtre = req.utilisateur.role === "admin" ? {} : { utilisateurId: req.utilisateur.id };
    const liste = await prisma.inscription.findMany({ where: filtre, orderBy: { id: "asc" } });
    res.json(liste);
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

app.get("/inscriptions/:id", verifierToken, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const inscription = Number.isInteger(id)
      ? await prisma.inscription.findUnique({ where: { id } })
      : null;

    if (!inscription) {
      return res.status(404).json({ message: "Inscription introuvable" });
    }
    if (req.utilisateur.role !== "admin" && inscription.utilisateurId !== req.utilisateur.id) {
      return res.status(403).json({ message: "Accès refusé" });
    }
    res.json(inscription);
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

app.post("/inscriptions", verifierToken, async (req, res) => {
  try {
    const { nom, prenom, filiere, niveau } = req.body;
    if (!nom || !prenom || !filiere || !niveau) {
      return res.status(400).json({ message: "Tous les champs sont obligatoires" });
    }
    const inscription = await prisma.inscription.create({
      data: { nom, prenom, filiere, niveau, utilisateurId: req.utilisateur.id },
    });
    res.status(201).json(inscription);
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

app.put("/inscriptions/:id", verifierToken, estAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existe = Number.isInteger(id)
      ? await prisma.inscription.findUnique({ where: { id } })
      : null;
    if (!existe) {
      return res.status(404).json({ message: "Inscription introuvable" });
    }
    const { nom, prenom, filiere, niveau, statut } = req.body;
    const data = {};
    if (nom) data.nom = nom;
    if (prenom) data.prenom = prenom;
    if (filiere) data.filiere = filiere;
    if (niveau) data.niveau = niveau;
    if (statut) data.statut = statut;

    const inscription = await prisma.inscription.update({ where: { id }, data });
    res.json(inscription);
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

app.delete("/inscriptions/:id", verifierToken, estAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existe = Number.isInteger(id)
      ? await prisma.inscription.findUnique({ where: { id } })
      : null;
    if (!existe) {
      return res.status(404).json({ message: "Inscription introuvable" });
    }
    await prisma.inscription.delete({ where: { id } });
    res.json({ message: "Inscription supprimée" });
  } catch (erreur) {
    erreurServeur(res, erreur);
  }
});

// ===== Site (frontend construit) =====
app.use(express.static(path.join(__dirname, "..", "frontend", "dist")));

// ===== Démarrage =====
async function creerAdmin() {
  const email = "admin@univ.td";
  const existe = await prisma.utilisateur.findUnique({ where: { email } });
  if (!existe) {
    await prisma.utilisateur.create({
      data: { email, motDePasse: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10), role: "admin" },
    });
    console.log("Compte administrateur créé");
  }
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  try {
    await creerAdmin();
    console.log("Serveur lancé sur http://localhost:3000");
  } catch (erreur) {
    console.error("Base de données inaccessible :", erreur.message);
  }
});