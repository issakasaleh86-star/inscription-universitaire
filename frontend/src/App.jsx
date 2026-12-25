import { useEffect, useState } from "react";
import { HashRouter, Routes, Route, Link, Navigate, useNavigate } from "react-router-dom";
const API = import.meta.env.DEV ? "http://localhost:3000" : "";

function Contenu() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [role, setRole] = useState(localStorage.getItem("role") || "");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState(null);
  const [inscriptions, setInscriptions] = useState([]);
  const [form, setForm] = useState({ nom: "", prenom: "", filiere: "", niveau: "" });

  const info = (texte, ok = false) => setMessage({ texte, ok });

  const entetes = (t) => ({
    "Content-Type": "application/json",
    Authorization: "Bearer " + t,
  });

  function deconnexion() {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setToken("");
    setRole("");
    setInscriptions([]);
    setMessage(null);
    navigate("/connexion");
  }

  async function charger(t = token) {
    const rep = await fetch(API + "/inscriptions", { headers: entetes(t) });
    if (rep.status === 401) return deconnexion();
    const data = await rep.json();
    if (rep.ok) setInscriptions(data);
    else info(data.message);
  }

  useEffect(() => {
    if (token) charger();
  }, [token]);

  async function creerCompte() {
    const rep = await fetch(API + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, motDePasse }),
    });
    const data = await rep.json();
    if (rep.ok) info("Compte créé, tu peux te connecter", true);
    else info(data.message);
  }

  async function seConnecter() {
    const rep = await fetch(API + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, motDePasse }),
    });
    const data = await rep.json();
    if (!rep.ok) return info(data.message);
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    setToken(data.token);
    setRole(data.role);
    setMessage(null);
    navigate("/inscriptions");
  }

  async function envoyer(e) {
    e.preventDefault();
    const rep = await fetch(API + "/inscriptions", {
      method: "POST",
      headers: entetes(token),
      body: JSON.stringify(form),
    });
    const data = await rep.json();
    if (rep.ok) {
      setForm({ nom: "", prenom: "", filiere: "", niveau: "" });
      info("Inscription envoyée", true);
      await charger();
      navigate("/inscriptions");
    } else {
      info(data.message);
    }
  }

  async function changerStatut(id, statut) {
    await fetch(API + "/inscriptions/" + id, {
      method: "PUT",
      headers: entetes(token),
      body: JSON.stringify({ statut }),
    });
    charger();
  }

  async function supprimer(id) {
    await fetch(API + "/inscriptions/" + id, {
      method: "DELETE",
      headers: entetes(token),
    });
    charger();
  }

  const carte = { maxWidth: 600, width: "100%", margin: "20px auto", padding: 16, fontFamily: "Arial", boxSizing: "border-box" };
  const champ = { display: "block", width: "100%", padding: 8, marginBottom: 10, boxSizing: "border-box" };
  const bouton = { padding: "8px 14px", marginRight: 8, marginBottom: 6, cursor: "pointer" };
  const lien = { marginRight: 16, fontWeight: "bold" };

  return (
    <div style={carte}>
      <h1>Inscription universitaire</h1>

      {token && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 16 }}>
          <Link to="/inscriptions" style={lien} onClick={() => setMessage(null)}>
            {role === "admin" ? "Toutes les inscriptions" : "Mes inscriptions"}
          </Link>
          <Link to="/nouvelle" style={lien} onClick={() => setMessage(null)}>Nouvelle inscription</Link>
          <span>({role})</span>
          <button style={bouton} onClick={deconnexion}>Déconnexion</button>
        </div>
      )}

      {message && (
        <p style={{ color: message.ok ? "green" : "crimson" }}>{message.texte}</p>
      )}

      <Routes>
        <Route path="/" element={<Navigate to={token ? "/inscriptions" : "/connexion"} />} />

        <Route
          path="/connexion"
          element={
            token ? (
              <Navigate to="/inscriptions" />
            ) : (
              <div>
                <h3>Connexion / Création de compte</h3>
                <input style={champ} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <input style={champ} type="password" placeholder="Mot de passe" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} />
                <button style={bouton} onClick={seConnecter}>Se connecter</button>
                <button style={bouton} onClick={creerCompte}>Créer un compte</button>
              </div>
            )
          }
        />

        <Route
          path="/nouvelle"
          element={
            token ? (
              <form onSubmit={envoyer}>
                <h3>Nouvelle inscription</h3>
                <input style={champ} placeholder="Nom" value={form.nom} onChange={(e) => setForm({ ...form, nom: e.target.value })} />
                <input style={champ} placeholder="Prénom" value={form.prenom} onChange={(e) => setForm({ ...form, prenom: e.target.value })} />
                <input style={champ} placeholder="Filière" value={form.filiere} onChange={(e) => setForm({ ...form, filiere: e.target.value })} />
                <input style={champ} placeholder="Niveau (L1, L2...)" value={form.niveau} onChange={(e) => setForm({ ...form, niveau: e.target.value })} />
                <button style={bouton} type="submit">Envoyer</button>
              </form>
            ) : (
              <Navigate to="/connexion" />
            )
          }
        />

        <Route
          path="/inscriptions"
          element={
            token ? (
              <div>
                <h3>{role === "admin" ? "Toutes les inscriptions" : "Mes inscriptions"}</h3>
                {inscriptions.length === 0 && <p>Aucune inscription.</p>}
                {inscriptions.map((i) => (
                  <div key={i.id} style={{ border: "1px solid #ccc", padding: 10, marginBottom: 10 }}>
                    <b>{i.nom} {i.prenom}</b> — {i.filiere} ({i.niveau})
                    <br />Statut : <b>{i.statut}</b>
                    {role === "admin" && (
                      <div style={{ marginTop: 8 }}>
                        <button style={bouton} onClick={() => changerStatut(i.id, "validée")}>Valider</button>
                        <button style={bouton} onClick={() => changerStatut(i.id, "refusée")}>Refuser</button>
                        <button style={bouton} onClick={() => supprimer(i.id)}>Supprimer</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Navigate to="/connexion" />
            )
          }
        />

        <Route path="*" element={<p>Page introuvable</p>} />
      </Routes>
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <Contenu />
    </HashRouter>
  );
}