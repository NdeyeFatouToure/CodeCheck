
import { Link } from "react-router-dom";
import "./RapportPage.css";

function RapportPage() {
  return (
    <main className="rapport-page">
      <div className="rapport-conteneur">
        <p className="rapport-etiquette">
          CODECHECK · RÉSULTATS
        </p>

        <h1>Rapport de compréhension</h1>

        <p className="rapport-introduction">
          Retrouvez vos résultats, votre score et les pistes
          d'amélioration pour progresser en programmation.
        </p>

        <section className="rapport-carte">
          <div className="rapport-icone">📊</div>
          <h2>Votre analyse</h2>
          <p>
            Votre rapport sera disponible après la fin de
            l'analyse de votre travail.
          </p>
          <span className="rapport-statut">
            En attente d'analyse
          </span>
        </section>

        <section className="rapport-statistiques">
          <article className="rapport-statistique">
            <span className="rapport-statistique-icone">🎯</span>
            <h3>Score obtenu</h3>
            <p>-- <small>/ 100</small></p>
            <span>Pas encore disponible</span>
          </article>

          <article className="rapport-statistique">
            <span className="rapport-statistique-icone">💻</span>
            <h3>Code analysé</h3>
            <p>--</p>
            <span>En attente</span>
          </article>

          <article className="rapport-statistique">
            <span className="rapport-statistique-icone">📚</span>
            <h3>Compréhension</h3>
            <p>--</p>
            <span>En attente</span>
          </article>
        </section>

        <section className="rapport-conseils">
          <h2>Conseils pour progresser</h2>

          <div className="rapport-conseil">
            <span>01</span>
            <div>
              <h3>Comprenez votre code</h3>
              <p>
                Soyez capable d'expliquer le rôle de chaque
                fonction et des principales instructions.
              </p>
            </div>
          </div>

          <div className="rapport-conseil">
            <span>02</span>
            <div>
              <h3>Testez plusieurs situations</h3>
              <p>
                Essayez votre programme avec différentes
                valeurs, y compris des cas particuliers.
              </p>
            </div>
          </div>

          <div className="rapport-conseil">
            <span>03</span>
            <div>
              <h3>Expliquez votre raisonnement</h3>
              <p>
                Entraînez-vous à justifier vos choix et à
                expliquer comment votre solution fonctionne.
              </p>
            </div>
          </div>
        </section>

        <div className="rapport-actions">
          <Link to="/suivi" className="rapport-bouton-secondaire">
            ← Voir le suivi
          </Link>

          <Link to="/" className="rapport-bouton-principal">
            Retour à l'accueil →
          </Link>
        </div>

        <p className="rapport-note">
          Les scores et les résultats réels seront affichés
          lorsque le rapport sera connecté au backend.
        </p>
      </div>
    </main>
  );
}

export default RapportPage;
