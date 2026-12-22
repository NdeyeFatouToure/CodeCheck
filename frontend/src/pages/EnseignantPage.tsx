
import { Link } from "react-router-dom";
import "./EnseignantPage.css";

function EnseignantPage() {
  return (
    <main className="enseignant-page">
      <div className="enseignant-conteneur">
        <p className="enseignant-etiquette">
          CODECHECK · ESPACE PÉDAGOGIQUE
        </p>

        <h1>Espace enseignant</h1>

        <p className="enseignant-introduction">
          Consultez les travaux soumis, suivez les analyses et
          accompagnez vos étudiants dans leur apprentissage.
        </p>

        <section className="enseignant-bienvenue">
          <div>
            <h2>Bienvenue dans votre espace de suivi</h2>
            <p>
              Retrouvez ici les informations essentielles sur
              les travaux de programmation de vos étudiants.
            </p>
          </div>

          <span className="enseignant-illustration">👨‍🏫</span>
        </section>

        <section className="enseignant-statistiques">
          <article className="enseignant-statistique">
            <span className="enseignant-stat-icone">📄</span>
            <p className="enseignant-stat-label">Travaux soumis</p>
            <h2>--</h2>
            <span>Données en attente</span>
          </article>

          <article className="enseignant-statistique">
            <span className="enseignant-stat-icone">⏳</span>
            <p className="enseignant-stat-label">Analyses en cours</p>
            <h2>--</h2>
            <span>Données en attente</span>
          </article>

          <article className="enseignant-statistique">
            <span className="enseignant-stat-icone">✅</span>
            <p className="enseignant-stat-label">Rapports disponibles</p>
            <h2>--</h2>
            <span>Données en attente</span>
          </article>
        </section>

        <section className="enseignant-soumissions">
          <div className="enseignant-section-entete">
            <div>
              <h2>Dernières soumissions</h2>
              <p>Consultez les travaux transmis par les étudiants.</p>
            </div>

            <span className="enseignant-badge">En attente</span>
          </div>

          <div className="enseignant-table-conteneur">
            <table className="enseignant-table">
              <thead>
                <tr>
                  <th>Étudiant</th>
                  <th>Travail</th>
                  <th>Date</th>
                  <th>Statut</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td colSpan={4} className="enseignant-table-vide">
                    <span>📂</span>
                    <strong>Aucune soumission à afficher</strong>
                    <p>
                      Les travaux apparaîtront ici lorsque les
                      données seront connectées.
                    </p>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="enseignant-actions">
          <h2>Accès rapide</h2>

          <div className="enseignant-actions-grille">
            <Link to="/creer-tp" className="enseignant-action">
              <span className="enseignant-action-icone">＋</span>
              <div>
                <h3>Créer un TP</h3>
                <p>Préparez un nouvel exercice de programmation.</p>
              </div>
              <span className="enseignant-fleche">→</span>
            </Link>

            <Link to="/suivi" className="enseignant-action">
              <span className="enseignant-action-icone">↗</span>
              <div>
                <h3>Suivre une analyse</h3>
                <p>Consultez la progression d'une analyse.</p>
              </div>
              <span className="enseignant-fleche">→</span>
            </Link>

            <Link to="/rapport" className="enseignant-action">
              <span className="enseignant-action-icone">▤</span>
              <div>
                <h3>Consulter un rapport</h3>
                <p>Accédez à la page des résultats.</p>
              </div>
              <span className="enseignant-fleche">→</span>
            </Link>
          </div>
        </section>

        <div className="enseignant-retour">
          <Link to="/">← Retour à l'accueil</Link>
        </div>

        <p className="enseignant-note">
          Les statistiques et les soumissions réelles nécessitent
          une connexion au backend.
        </p>
      </div>
    </main>
  );
}

export default EnseignantPage;
