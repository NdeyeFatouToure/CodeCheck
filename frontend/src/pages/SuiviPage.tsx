
import { Link } from "react-router-dom";
import "./SuiviPage.css";

function SuiviPage() {
  const etapes = [
    {
      numero: 1,
      titre: "Soumission du TP",
      description: "Votre travail a été transmis.",
      statut: "termine",
    },
    {
      numero: 2,
      titre: "Analyse du code",
      description: "Vérification du code et exécution des tests.",
      statut: "en_cours",
    },
    {
      numero: 3,
      titre: "Questions de compréhension",
      description: "Évaluation de votre compréhension du programme.",
      statut: "en_attente",
    },
    {
      numero: 4,
      titre: "Génération du rapport",
      description: "Préparation de vos résultats.",
      statut: "en_attente",
    },
  ];

  return (
    <main className="suivi-page">
      <div className="suivi-conteneur">
        <p className="suivi-etiquette">CODECHECK</p>

        <h1>Suivi de l'analyse</h1>

        <p className="suivi-introduction">
          Consultez les étapes de traitement de votre travail de programmation.
        </p>

        <section className="suivi-statut">
          <div className="suivi-statut-icone">↻</div>

          <div>
            <h2>Analyse en cours</h2>
            <p>
              Votre travail est en cours de traitement. Les résultats
              apparaîtront lorsque l'analyse sera terminée.
            </p>
          </div>

          <span className="suivi-badge">En cours</span>
        </section>

        <section className="suivi-progression">
          <div className="suivi-progression-titre">
            <h2>Progression</h2>
            <span>2 étapes sur 4</span>
          </div>

          <div
            className="suivi-barre"
            role="progressbar"
            aria-label="Progression de l'analyse"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={50}
          >
            <div className="suivi-barre-remplie" />
          </div>
        </section>

        <section className="suivi-etapes">
          <h2>Étapes de l'analyse</h2>

          {etapes.map((etape) => (
            <div className="suivi-etape" key={etape.numero}>
              <div
                className={`suivi-numero ${etape.statut}`}
                aria-label={
                  etape.statut === "termine"
                    ? "Étape terminée"
                    : etape.statut === "en_cours"
                      ? "Étape en cours"
                      : "Étape en attente"
                }
              >
                {etape.statut === "termine" ? "✓" : etape.numero}
              </div>

              <div className="suivi-etape-contenu">
                <h3>{etape.titre}</h3>
                <p>{etape.description}</p>
              </div>

              <span className={`suivi-etape-badge ${etape.statut}`}>
                {etape.statut === "termine"
                  ? "Terminé"
                  : etape.statut === "en_cours"
                    ? "En cours"
                    : "En attente"}
              </span>
            </div>
          ))}
        </section>

        <div className="suivi-actions">
          <Link to="/" className="suivi-bouton-secondaire">
            ← Retour à l'accueil
          </Link>

          <Link to="/questions" className="suivi-bouton-principal">
            Accéder aux questions →
          </Link>
        </div>

        <p className="suivi-note">
          Cette interface est une maquette : les statuts et la progression
          devront ensuite être reliés aux données réelles du backend.
        </p>
      </div>
    </main>
  );
}

export default SuiviPage;
