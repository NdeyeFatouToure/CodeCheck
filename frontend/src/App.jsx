import "./App.css";
import { soumettreTP } from "./services/api";
import { useState } from 'react'
import SuiviAnalyse from './components/SuiviAnalyse'

function App() {
  const [statut, setStatut] = useState('')
  return (
    <div className="application">
      <header className="entete">
        <h2>CodeCheck</h2>
        <nav>
          <a href="#accueil">Accueil</a>
          <a href="#soumission">Soumettre un TP</a>
          <a href="#enseignant">Enseignant</a>
        </nav>
        <button className="bouton-connexion">Connexion</button>
      </header>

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

          <form
            className="formulaire"
            onSubmit={async (e) => {
              e.preventDefault();

              const donnees = {
                assignment_id: document.getElementById("assignment").value,
                student_name: document.getElementById("nom").value,
                repo_url: document.getElementById("repo").value,
              };

              try {
                const resultat = await soumettreTP(donnees);
                console.log(resultat);
                setStatut(resultat.status);
                alert("TP envoyé avec succès !");
              } catch (erreur) {
                console.error(erreur);
                alert(
                  "Impossible de contacter le serveur. Le backend n’est peut-être pas démarré.",
                );
              }
            }}
          >
            <label htmlFor="assignment">Identifiant du TP</label>
            <input
              type="text"
              id="assignment"
              placeholder="Ex. : TP-PYTHON-01"
              required
            />

            <label htmlFor="nom">Nom de l'étudiant</label>
            <input
              type="text"
              id="nom"
              placeholder="Ex. : Jean Dupont"
              required
            />

            <label htmlFor="repo">URL du dépôt GitHub</label>
            <input
              type="url"
              id="repo"
              placeholder="https://github.com/nom/projet"
              pattern="https://github\.com/[^/]+/[^/]+/?"
              title="Saisissez une URL de dépôt GitHub valide."
              required
            />

            <button type="submit" className="bouton-principal">
              Soumettre mon TP
            </button>
          </form>
          {statut && <SuiviAnalyse statut={statut} />}
        </section>
      </main>

      <footer>© 2026 CodeCheck — Projet Hackathon Agents IA ISI</footer>
    </div>
  );
}

export default App;
