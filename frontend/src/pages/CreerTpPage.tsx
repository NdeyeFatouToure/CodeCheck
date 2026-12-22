
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import "./CreerTpPage.css";

function CreerTpPage() {
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [langage, setLangage] = useState("JavaScript");
  const [consignes, setConsignes] = useState("");
  const [message, setMessage] = useState("");

  function creerTp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!titre.trim() || !description.trim() || !consignes.trim()) {
      setMessage("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    setMessage(
      "Le formulaire est valide. L'enregistrement réel sera disponible après la connexion au backend."
    );
  }

  function reinitialiserFormulaire() {
    setTitre("");
    setDescription("");
    setLangage("JavaScript");
    setConsignes("");
    setMessage("");
  }

  return (
    <main className="creer-tp-page">
      <div className="creer-tp-conteneur">
        <p className="creer-tp-etiquette">
          CODECHECK · ESPACE ENSEIGNANT
        </p>

        <h1>Créer un TP</h1>

        <p className="creer-tp-introduction">
          Préparez un nouveau travail pratique pour vos étudiants.
          Définissez les objectifs, le langage et les consignes
          de l'exercice.
        </p>

        <div className="creer-tp-indication">
          <span className="creer-tp-indication-icone">✎</span>
          <div>
            <strong>Préparez votre exercice</strong>
            <p>
              Les champs marqués d'un astérisque (*) sont obligatoires.
            </p>
          </div>
        </div>

        <form className="creer-tp-formulaire" onSubmit={creerTp}>
          <section className="creer-tp-section">
            <h2>Informations générales</h2>
            <p className="creer-tp-section-description">
              Présentez le travail pratique aux étudiants.
            </p>

            <div className="creer-tp-champ">
              <label htmlFor="titre-tp">Titre du TP *</label>
              <input
                id="titre-tp"
                type="text"
                placeholder="Ex. : Les fonctions en JavaScript"
                value={titre}
                onChange={(e) => {
                  setTitre(e.target.value);
                  setMessage("");
                }}
                required
                minLength={3}
              />
            </div>

            <div className="creer-tp-champ">
              <label htmlFor="description-tp">Description *</label>
              <textarea
                id="description-tp"
                placeholder="Présentez brièvement les objectifs de ce TP..."
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  setMessage("");
                }}
                rows={4}
                required
              />
            </div>
          </section>

          <section className="creer-tp-section">
            <h2>Paramètres de programmation</h2>
            <p className="creer-tp-section-description">
              Précisez le langage utilisé pour réaliser l'exercice.
            </p>

            <div className="creer-tp-champ">
              <label htmlFor="langage-tp">
                Langage de programmation *
              </label>

              <select
                id="langage-tp"
                value={langage}
                onChange={(e) => {
                  setLangage(e.target.value);
                  setMessage("");
                }}
                required
              >
                <option value="JavaScript">JavaScript</option>
                <option value="Python">Python</option>
                <option value="Java">Java</option>
                <option value="C">C</option>
                <option value="C++">C++</option>
              </select>
            </div>
          </section>

          <section className="creer-tp-section">
            <h2>Consignes du travail</h2>
            <p className="creer-tp-section-description">
              Expliquez précisément ce que les étudiants doivent réaliser.
            </p>

            <div className="creer-tp-champ">
              <label htmlFor="consignes-tp">Consignes *</label>
              <textarea
                id="consignes-tp"
                placeholder="1. Lire l'énoncé attentivement&#10;2. Écrire le programme demandé&#10;3. Tester la solution..."
                value={consignes}
                onChange={(e) => {
                  setConsignes(e.target.value);
                  setMessage("");
                }}
                rows={6}
                required
              />
            </div>
          </section>

          {message && (
            <div
              className="creer-tp-message"
              role="status"
            >
              {message}
            </div>
          )}

          <div className="creer-tp-actions">
            <button
              type="button"
              className="creer-tp-bouton-secondaire"
              onClick={reinitialiserFormulaire}
            >
              Réinitialiser
            </button>

            <button
              type="submit"
              className="creer-tp-bouton-principal"
            >
              Préparer le TP →
            </button>
          </div>
        </form>

        <Link to="/enseignant" className="creer-tp-retour">
          ← Retour à l'espace enseignant
        </Link>

        <p className="creer-tp-note">
          Pour le moment, ce formulaire ne sauvegarde pas les TP.
          L'enregistrement sera ajouté lors de la connexion au backend.
        </p>
      </div>
    </main>
  );
}

export default CreerTpPage;
