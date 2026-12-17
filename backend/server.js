const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = process.env.JWT_SECRET || "secret_temporaire";

// ===== Données temporaires (en mémoire) =====
let inscriptions = [];
let prochainId = 1;

let utilisateurs = [
  {
    id: 1,
    email: "admin@univ.td",
    motDePasse: bcrypt.hashSync("admin123", 10),
    role: "admin",
  },
];
let prochainIdUtilisateur = 2;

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

// ===== Route de test =====
app.get("/", (req, res) => {
  res.json({ message: "API Inscription Universitaire OK" });
});

// ===== Authentification =====
app.post("/auth/register", (req, res) => {
  const { email, motDePasse } = req.body;

  if (!email || !motDePasse) {
    return res.status(400).json({ message: "Email et mot de passe obligatoires" });
  }
  if (utilisateurs.find((u) => u.email === email)) {
    return res.status(400).json({ message: "Cet email existe déjà" });
  }

  const utilisateur = {
    id: prochainIdUtilisateur++,
    email,
    motDePasse: bcrypt.hashSync(motDePasse, 10),
    role: "etudiant",
  };
  utilisateurs.push(utilisateur);

  res.status(201).json({ id: utilisateur.id, email, role: utilisateur.role });
});

app.post("/auth/login", (req, res) => {
  const { email, motDePasse } = req.body;
  const utilisateur = utilisateurs.find((u) => u.email === email);

  if (!utilisateur || !bcrypt.compareSync(motDePasse || "", utilisateur.motDePasse)) {
    return res.status(401).json({ message: "Email ou mot de passe incorrect" });
  }

  const token = jwt.sign(
    { id: utilisateur.id, role: utilisateur.role },
    SECRET,
    { expiresIn: "1h" }
  );
  res.json({ token, role: utilisateur.role });
});

// ===== Inscriptions =====

// Voir les inscriptions (admin : toutes, étudiant : les siennes)
app.get("/inscriptions", verifierToken, (req, res) => {
  if (req.utilisateur.role === "admin") {
    return res.json(inscriptions);
  }
  res.json(inscriptions.filter((i) => i.utilisateurId === req.utilisateur.id));
});

// Voir une seule inscription
app.get("/inscriptions/:id", verifierToken, (req, res) => {
  const id = Number(req.params.id);
  const inscription = inscriptions.find((i) => i.id === id);

  if (!inscription) {
    return res.status(404).json({ message: "Inscription introuvable" });
  }
  if (req.utilisateur.role !== "admin" && inscription.utilisateurId !== req.utilisateur.id) {
    return res.status(403).json({ message: "Accès refusé" });
  }
  res.json(inscription);
});

// Créer une inscription (utilisateur connecté)
app.post("/inscriptions", verifierToken, (req, res) => {
  const { nom, prenom, filiere, niveau } = req.body;

  if (!nom || !prenom || !filiere || !niveau) {
    return res.status(400).json({ message: "Tous les champs sont obligatoires" });
  }

  const inscription = {
    id: prochainId++,
    utilisateurId: req.utilisateur.id,
    nom,
    prenom,
    filiere,
    niveau,
    statut: "en attente",
  };

  inscriptions.push(inscription);
  res.status(201).json(inscription);
});

// Modifier une inscription (admin seulement)
app.put("/inscriptions/:id", verifierToken, estAdmin, (req, res) => {
  const id = Number(req.params.id);
  const inscription = inscriptions.find((i) => i.id === id);

  if (!inscription) {
    return res.status(404).json({ message: "Inscription introuvable" });
  }

  const { nom, prenom, filiere, niveau, statut } = req.body;
  if (nom) inscription.nom = nom;
  if (prenom) inscription.prenom = prenom;
  if (filiere) inscription.filiere = filiere;
  if (niveau) inscription.niveau = niveau;
  if (statut) inscription.statut = statut;

  res.json(inscription);
});

// Supprimer une inscription (admin seulement)
app.delete("/inscriptions/:id", verifierToken, estAdmin, (req, res) => {
  const id = Number(req.params.id);
  const index = inscriptions.findIndex((i) => i.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "Inscription introuvable" });
  }

  inscriptions.splice(index, 1);
  res.json({ message: "Inscription supprimée" });
});

app.listen(3000, () => {
  console.log("Serveur lancé sur http://localhost:3000");
});