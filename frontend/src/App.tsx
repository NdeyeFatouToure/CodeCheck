import { useState, useEffect, type ReactNode, type FormEvent } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import "./App.css";
import { soumettreTP } from "./services/api.js";
import SuiviAnalyse from "./components/SuiviAnalyse.jsx";
import SuiviPage from "./pages/SuiviPage";
import QuestionsPage from "./pages/QuestionsPage";
import DefiPage from "./pages/DefiPage";
import RapportPage from "./pages/RapportPage";
import EnseignantPage from "./pages/EnseignantPage";
import CreerTpPage from "./pages/CreerTpPage";
import { Sun, Moon } from "lucide-react";

function Layout({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const themeEnregistre = localStorage.getItem("codecheck-theme");
    return themeEnregistre === "light" ? "light" : "dark";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("codecheck-theme", theme);
  }, [theme]);

  function changerTheme() {
    setTheme((themeActuel) => (themeActuel === "dark" ? "light" : "dark"));
  }

  return (
    <>
      <header className="entete">
        <h2>
          <Link to="/" className="logo" translate="no">
            <strong>CodeCheck</strong>
          </Link>
        </h2>

        <nav>
          <Link to="/">Accueil</Link>
          <a href="/#soumission">Soumettre un TP</a>
          <Link to="/enseignant">Enseignant</Link>

          <button
            type="button"
            className="bouton-theme"
            onClick={changerTheme}
            aria-label={
              theme === "dark"
                ? "Activer le mode clair"
                : "Activer le mode sombre"
            }
            title={
              theme === "dark"
                ? "Activer le mode clair"
                : "Activer le mode sombre"
            }
          >
            {theme === "dark" ? (
              <>
                <Sun size={18} strokeWidth={1.8} />
                
              </>
            ) : (
              <>
                <Moon size={18} strokeWidth={1.8} />
                
              </>
            )}
          </button>
        </nav>
      </header>

      {children}
    </>
  );
}

function AccueilPage() {
  const navigate = useNavigate();
  const [statut, setStatut] = useState("");
  const [assignmentId, setAssignmentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(false);

  async function gererSoumission(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErreur("");
    setStatut("");
    setChargement(true);

    try {
      const resultat = await soumettreTP({
        assignment_id: assignmentId,
        student_name: studentName,
        repo_url: repoUrl,
      });

      setStatut(resultat.status);
      alert("TP envoyé avec succès !");
      navigate("/suivi");
    } catch (erreur) {
      console.error(erreur);
      setErreur(
        "Impossible de contacter le serveur. Vérifiez que le backend est démarré.",
      );
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="application">
      <main id="accueil" className="accueil">
        <p className="etiquette">ASSISTANT INTELLIGENT POUR L'APPRENTISSAGE</p>

        <h1>
          Comprenez votre code.
          <br />
          <span>Montrez ce que vous savez.</span>
        </h1>

        <p className="description">
          CodeCheck analyse votre travail de programmation, vérifie les tests et
          vous aide à démontrer votre compréhension du code.
        </p>

        <a className="bouton-principal" href="#soumission">
          Commencer une soumission →
        </a>

        <div className="informations">
          <div>
            <strong>01</strong>
            <h3>Analyse du code</h3>
            <p>Les tests vérifient votre programme.</p>
          </div>

          <div>
            <strong>02</strong>
            <h3>Questions ciblées</h3>
            <p>Expliquez le fonctionnement de votre code.</p>
          </div>

          <div>
            <strong>03</strong>
            <h3>Rapport détaillé</h3>
            <p>Consultez vos résultats et les pistes d'amélioration.</p>
          </div>
        </div>

        <section id="soumission" className="zone-soumission">
          <h2>Soumettre un travail</h2>
          <p>Renseignez vos informations pour lancer l'analyse de votre TP.</p>

          <form className="formulaire" onSubmit={gererSoumission}>
            <label htmlFor="assignment">Identifiant du TP</label>
            <input
              type="text"
              id="assignment"
              placeholder="Ex. : TP-PYTHON-01"
              value={assignmentId}
              onChange={(e) => setAssignmentId(e.target.value)}
              required
            />

            <label htmlFor="nom">Nom de l'étudiant</label>
            <input
              type="text"
              id="nom"
              placeholder="Ex. : Jean Dupont"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              required
            />

            <label htmlFor="repo">URL du dépôt GitHub</label>
            <input
              type="url"
              id="repo"
              placeholder="https://github.com/nom/projet"
              pattern="https://github\.com/[^/]+/[^/]+/?"
              title="Saisissez une URL de dépôt GitHub valide."
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              required
            />

            <button
              type="submit"
              className="bouton-principal"
              disabled={chargement}
            >
              {chargement ? "Envoi en cours..." : "Soumettre mon TP"}
            </button>
          </form>

          {erreur && (
            <p role="alert" className="message-erreur">
              {erreur}
            </p>
          )}

          {statut && <SuiviAnalyse statut={statut} />}
        </section>
      </main>

      <footer>© 2026 CodeCheck — Projet Hackathon Agents IA ISI</footer>
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Layout>
            <AccueilPage />
          </Layout>
        }
      />

      <Route
        path="/suivi"
        element={
          <Layout>
            <SuiviPage />
          </Layout>
        }
      />

      <Route
        path="/questions"
        element={
          <Layout>
            <QuestionsPage />
          </Layout>
        }
      />

      <Route
        path="/defi"
        element={
          <Layout>
            <DefiPage />
          </Layout>
        }
      />

      <Route
        path="/rapport"
        element={
          <Layout>
            <RapportPage />
          </Layout>
        }
      />

      <Route
        path="/enseignant"
        element={
          <Layout>
            <EnseignantPage />
          </Layout>
        }
      />

      <Route
        path="/creer-tp"
        element={
          <Layout>
            <CreerTpPage />
          </Layout>
        }
      />

      <Route
        path="*"
        element={
          <Layout>
            <main className="accueil">
              <h1>Page introuvable</h1>
              <p>La page demandée n'existe pas.</p>
              <Link to="/" className="bouton-principal">
                Retour à l'accueil
              </Link>
            </main>
          </Layout>
        }
      />
    </Routes>
  );
}

export default App;
