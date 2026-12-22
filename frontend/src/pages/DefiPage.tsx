
import { useState } from "react";
import { Link } from "react-router-dom";
import "./DefiPage.css";

function DefiPage() {
  const [code, setCode] = useState(
    "function additionner(a, b) {\n  // Écris ton code ici\n  \n}"
  );
  const [resultat, setResultat] = useState("");

  function verifierCode() {
    if (code.trim() === "") {
      setResultat("Veuillez écrire du code avant de vérifier.");
      return;
    }

    setResultat(
      "Votre code a été préparé pour la vérification. L'exécution réelle des tests sera disponible après le branchement au backend."
    );
  }

  function reinitialiserCode() {
    setCode(
      "function additionner(a, b) {\n  // Écris ton code ici\n  \n}"
    );
    setResultat("");
  }

  return (
    <main className="defi-page">
      <div className="defi-conteneur">
        <p className="defi-etiquette">CODECHECK · EXERCICE PRATIQUE</p>

        <h1>Défi de programmation</h1>

        <p className="defi-introduction">
          Mettez vos connaissances en pratique et expliquez votre raisonnement
          en réalisant le défi proposé.
        </p>

        <section className="defi-carte">
          <div className="defi-carte-entete">
            <span className="defi-badge">Défi 01</span>
            <span className="defi-difficulte">Facile</span>
          </div>

          <h2>Créer une fonction d'addition</h2>

          <p>
            Écrivez une fonction JavaScript appelée{" "}
            <code>additionner(a, b)</code> qui reçoit deux nombres et retourne
            leur somme.
          </p>

          <h3>Exemples attendus</h3>

          <div className="defi-exemples">
            <p>
              <code>additionner(2, 3)</code>
              <span>→ 5</span>
            </p>
            <p>
              <code>additionner(10, 5)</code>
              <span>→ 15</span>
            </p>
            <p>
              <code>additionner(-2, 7)</code>
              <span>→ 5</span>
            </p>
          </div>

          <p className="defi-conseil">
            Conseil : utilise l'instruction <code>return</code> pour renvoyer
            le résultat de l'addition.
          </p>
        </section>

        <section className="defi-editeur">
          <div className="defi-editeur-entete">
            <div>
              <span className="defi-point defi-point-rouge" />
              <span className="defi-point defi-point-jaune" />
              <span className="defi-point defi-point-vert" />
            </div>
            <span>solution.js</span>
            <span>JavaScript</span>
          </div>

          <label htmlFor="code-solution">Votre solution</label>

          <textarea
            id="code-solution"
            className="defi-zone-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setResultat("");
            }}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            aria-label="Éditeur de code JavaScript"
          />

          <div className="defi-actions">
            <button
              type="button"
              className="defi-bouton-secondaire"
              onClick={reinitialiserCode}
            >
              Réinitialiser
            </button>

            <button
              type="button"
              className="defi-bouton-principal"
              onClick={verifierCode}
            >
              Vérifier mon code →
            </button>
          </div>

          {resultat && (
            <div className="defi-resultat" role="status">
              <h3>Résultat</h3>
              <p>{resultat}</p>
            </div>
          )}
        </section>

        <div className="defi-navigation">
          <Link to="/questions">← Questions de compréhension</Link>
          <Link to="/rapport">Consulter le rapport →</Link>
        </div>

        <Link to="/" className="defi-retour">
          ← Retour à l'accueil
        </Link>
      </div>
    </main>
  );
}

export default DefiPage;
