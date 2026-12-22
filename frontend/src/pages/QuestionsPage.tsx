
import { useState } from "react";
import { Link } from "react-router-dom";
import "./QuestionsPage.css";

const questions = [
  {
    titre: "Question 1",
    question: "Quel est le rôle principal de ce programme ?",
    aide: "Expliquez avec vos propres mots ce que le programme doit accomplir.",
  },
  {
    titre: "Question 2",
    question: "Comment les données sont-elles traitées dans ce programme ?",
    aide: "Décrivez les principales étapes du traitement des données.",
  },
  {
    titre: "Question 3",
    question: "Que se passerait-il si une donnée invalide était fournie ?",
    aide: "Expliquez le résultat possible et les vérifications nécessaires.",
  },
];

function QuestionsPage() {
  const [indexQuestion, setIndexQuestion] = useState(0);
  const [reponses, setReponses] = useState(["", "", ""]);
  const [termine, setTermine] = useState(false);

  const questionActuelle = questions[indexQuestion];

  function modifierReponse(valeur: string) {
    setReponses((anciennes) =>
      anciennes.map((reponse, index) =>
        index === indexQuestion ? valeur : reponse
      )
    );
  }

  function questionSuivante() {
    if (reponses[indexQuestion].trim() === "") {
      alert("Veuillez répondre à cette question avant de continuer.");
      return;
    }

    if (indexQuestion < questions.length - 1) {
      setIndexQuestion(indexQuestion + 1);
    } else {
      setTermine(true);
    }
  }

  function questionPrecedente() {
    if (indexQuestion > 0) {
      setIndexQuestion(indexQuestion - 1);
    }
  }

  function recommencer() {
    setIndexQuestion(0);
    setReponses(["", "", ""]);
    setTermine(false);
  }

  return (
    <main className="questions-page">
      <div className="questions-conteneur">
        <p className="questions-etiquette">CODECHECK · COMPRÉHENSION</p>

        <h1>Questions de compréhension</h1>

        <p className="questions-introduction">
          Expliquez le fonctionnement du programme avec vos propres mots.
          Prenez le temps de réfléchir avant de répondre.
        </p>

        {!termine ? (
          <>
            <div className="questions-progression">
              <div className="questions-progression-texte">
                <span>
                  Question {indexQuestion + 1} sur {questions.length}
                </span>
                <span>
                  {Math.round(
                    ((indexQuestion + 1) / questions.length) * 100
                  )}
                  %
                </span>
              </div>

              <div
                className="questions-barre"
                role="progressbar"
                aria-label="Progression des questions"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(
                  ((indexQuestion + 1) / questions.length) * 100
                )}
              >
                <div
                  className="questions-barre-remplie"
                  style={{
                    width: `${
                      ((indexQuestion + 1) / questions.length) * 100
                    }%`,
                  }}
                />
              </div>
            </div>

            <section className="questions-carte">
              <span className="questions-numero">
                {questionActuelle.titre}
              </span>

              <h2>{questionActuelle.question}</h2>

              <p className="questions-aide">{questionActuelle.aide}</p>

              <label htmlFor="reponse">Votre réponse</label>

              <textarea
                id="reponse"
                rows={7}
                placeholder="Écrivez votre réponse ici..."
                value={reponses[indexQuestion]}
                onChange={(e) => modifierReponse(e.target.value)}
              />

              <p className="questions-compteur">
                {reponses[indexQuestion].trim().length} caractères saisis
              </p>

              <div className="questions-actions">
                <button
                  type="button"
                  className="questions-bouton-secondaire"
                  onClick={questionPrecedente}
                  disabled={indexQuestion === 0}
                >
                  ← Précédente
                </button>

                <button
                  type="button"
                  className="questions-bouton-principal"
                  onClick={questionSuivante}
                >
                  {indexQuestion === questions.length - 1
                    ? "Terminer les réponses"
                    : "Question suivante →"}
                </button>
              </div>
            </section>
          </>
        ) : (
          <section className="questions-carte questions-fin">
            <div className="questions-succes">✓</div>

            <h2>Vous avez terminé les questions !</h2>

            <p>
              Vos trois réponses sont enregistrées temporairement dans cette
              page. Elles ne sont pas encore envoyées au backend.
            </p>

            <div className="questions-resume">
              {questions.map((question, index) => (
                <div className="questions-resume-item" key={question.titre}>
                  <strong>{question.titre}</strong>
                  <p>
                    {reponses[index].length > 0
                      ? reponses[index]
                      : "Aucune réponse"}
                  </p>
                </div>
              ))}
            </div>

            <button
              type="button"
              className="questions-bouton-principal"
              onClick={recommencer}
            >
              Recommencer
            </button>

            <Link to="/defi" className="questions-lien-defi">
              Passer au défi de programmation →
            </Link>
          </section>
        )}

        <Link to="/" className="questions-retour">
          ← Retour à l'accueil
        </Link>
      </div>
    </main>
  );
}

export default QuestionsPage;
