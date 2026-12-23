import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Check, Cpu, ListChecks, Loader2, X } from "lucide-react";
import {
  getLastSubmissionId,
  getQuestions,
  getSubmission,
  setLastSubmissionId,
  startExaminer,
  submitAnswers,
  submitExaminerAnswer,
} from "../api/client";
import type {
  AnswersSubmittedResponse,
  ExaminerStateResponse,
  QuestionPublic,
} from "../types/api";
import "./QuestionsPage.css";

function renderCodeBlock(
  file: string,
  funcName: string,
  lineno: number,
  snippet: string,
  startLineno: number
) {
  if (!snippet) return null;
  return (
    <div
      style={{
        marginTop: "18px",
        marginBottom: "18px",
        borderRadius: "10px",
        overflow: "hidden",
        border: "1px solid var(--bordure)",
        background: "#0f172a",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "10px 14px",
          background: "#1e293b",
          color: "#cbd5e1",
          fontSize: "12px",
          fontFamily: 'Consolas, "Courier New", monospace',
        }}
      >
        <span>Extrait de votre code — {file}</span>
        <span>
          def {funcName}() · ligne {lineno}
        </span>
      </div>
      <pre
        style={{
          margin: 0,
          padding: "14px 16px",
          overflowX: "auto",
          color: "#e2e8f0",
          fontFamily: 'Consolas, "Courier New", monospace',
          fontSize: "14px",
          lineHeight: 1.75,
        }}
      >
        {snippet.split("\n").map((line, lineIdx) => {
          const lineNum = (startLineno || 1) + lineIdx;
          const isTarget = lineNum === lineno;
          return (
            <div
              key={lineNum}
              style={{
                display: "flex",
                gap: "14px",
                padding: "0 6px",
                borderRadius: "4px",
                background: isTarget
                  ? "rgba(59, 130, 246, 0.22)"
                  : "transparent",
              }}
            >
              <span
                style={{
                  minWidth: "28px",
                  textAlign: "right",
                  color: isTarget ? "#93c5fd" : "#64748b",
                  userSelect: "none",
                }}
              >
                {lineNum}
              </span>
              <code style={{ whiteSpace: "pre" }}>{line}</code>
            </div>
          );
        })}
      </pre>
    </div>
  );
}

function QuestionsPage() {
  const { submissionId: paramId } = useParams();
  const submissionId = paramId || getLastSubmissionId() || "";

  // Mode par defaut : Agent Examinateur adaptatif (avec secours QCM classique)
  const [mode, setMode] = useState<"examiner" | "classic">("examiner");

  // Etat Examinateur adaptatif
  const [examinerState, setExaminerState] =
    useState<ExaminerStateResponse | null>(null);
  const [examAnswer, setExamAnswer] = useState("");
  const [examNote, setExamNote] = useState("");
  const [examSending, setExamSending] = useState(false);

  // Etat QCM classique de secours
  const [questions, setQuestions] = useState<QuestionPublic[]>([]);
  const [indexQuestion, setIndexQuestion] = useState(0);
  const [reponses, setReponses] = useState<Record<string, string>>({});
  const [chargement, setChargement] = useState(Boolean(submissionId));
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [verrouille, setVerrouille] = useState(false);
  const [resultat, setResultat] = useState<AnswersSubmittedResponse | null>(
    null
  );

  useEffect(() => {
    if (!submissionId) {
      setChargement(false);
      return;
    }
    setLastSubmissionId(submissionId);
    setChargement(true);
    setErreur("");

    Promise.all([
      getSubmission(submissionId),
      getQuestions(submissionId),
      startExaminer(submissionId).catch(() => null),
    ])
      .then(([subState, classicQs, exam]) => {
        setQuestions(classicQs);
        setIndexQuestion(0);
        if (exam) {
          setExaminerState(exam);
        } else {
          setMode("classic");
        }
        if (subState.answers_locked) {
          setVerrouille(true);
        }
      })
      .catch((err) => {
        setErreur(
          err instanceof Error
            ? err.message
            : "Impossible de charger les questions pour cette soumission."
        );
      })
      .finally(() => setChargement(false));
  }, [submissionId]);

  const questionActuelle = questions[indexQuestion];

  async function handleExaminerSubmit() {
    if (!examinerState?.pending_question || !examAnswer.trim()) {
      setErreur("Veuillez sélectionner ou saisir votre réponse avant de valider.");
      return;
    }
    setErreur("");
    setExamSending(true);
    try {
      const updated = await submitExaminerAnswer(
        submissionId,
        examAnswer.trim(),
        examNote.trim()
      );
      setExaminerState(updated);
      setExamAnswer("");
      setExamNote("");
      if (updated.status === "concluded") {
        setVerrouille(true);
      }
    } catch (err) {
      setErreur(
        err instanceof Error
          ? err.message
          : "Impossible d'envoyer votre réponse à l'examinateur."
      );
    } finally {
      setExamSending(false);
    }
  }

  function choisirReponse(questionId: string, valeur: string) {
    if (verrouille) return;
    setReponses((prev) => ({ ...prev, [questionId]: valeur }));
  }

  async function questionSuivante() {
    if (!questionActuelle || verrouille) return;
    const choixCourant = reponses[questionActuelle.question_id] || "";
    if (!choixCourant.trim()) {
      setErreur("Veuillez sélectionner une réponse avant de continuer.");
      return;
    }
    setErreur("");

    if (indexQuestion < questions.length - 1) {
      setIndexQuestion(indexQuestion + 1);
      return;
    }

    setEnvoi(true);
    try {
      const payload = questions.map((q) => ({
        question_id: q.question_id,
        answer: reponses[q.question_id] || "",
      }));
      const res = await submitAnswers(submissionId, payload);
      setResultat(res);
      setVerrouille(true);
    } catch (err) {
      setErreur(
        err instanceof Error
          ? err.message
          : "Erreur lors de l'enregistrement de vos réponses."
      );
    } finally {
      setEnvoi(false);
    }
  }

  function questionPrecedente() {
    setErreur("");
    if (indexQuestion > 0) {
      setIndexQuestion(indexQuestion - 1);
    }
  }

  const pendingExamQ = examinerState?.pending_question || null;

  return (
    <main className="questions-page">
      <div className="questions-conteneur">
        <p className="questions-etiquette">CODECHECK · COMPRÉHENSION</p>

        <h1>Mini-soutenance de compréhension</h1>

        <p className="questions-introduction">
          L'Agent Examinateur choisit des cas réels sur votre code, les exécute
          dans la sandbox et adapte chaque question suivante selon vos réponses.
        </p>

        {!verrouille && examinerState && examinerState.status !== "concluded" && (
          <div
            style={{
              display: "flex",
              gap: "10px",
              marginBottom: "18px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("examiner");
                setErreur("");
              }}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border:
                  mode === "examiner"
                    ? "1px solid var(--bleu)"
                    : "1px solid var(--bordure)",
                background:
                  mode === "examiner"
                    ? "rgba(38, 132, 255, 0.16)"
                    : "var(--fond-secondaire)",
                color:
                  mode === "examiner" ? "var(--bleu-clair)" : "var(--texte)",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Cpu size={15} />
              Entretien adaptatif (Examinateur)
            </button>

            <button
              type="button"
              onClick={() => {
                setMode("classic");
                setErreur("");
              }}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                border:
                  mode === "classic"
                    ? "1px solid var(--bleu)"
                    : "1px solid var(--bordure)",
                background:
                  mode === "classic"
                    ? "rgba(38, 132, 255, 0.16)"
                    : "var(--fond-secondaire)",
                color:
                  mode === "classic" ? "var(--bleu-clair)" : "var(--texte)",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <ListChecks size={15} />
              QCM classique (secours)
            </button>
          </div>
        )}

        {!submissionId ? (
          <section className="questions-carte">
            <h2>Aucune soumission active</h2>
            <p className="questions-aide">
              Soumettez d'abord votre dépôt GitHub pour lancer la vérification.
            </p>
            <Link
              to="/#soumission"
              className="questions-bouton-principal"
              style={{ textDecoration: "none", display: "inline-block" }}
            >
              Soumettre un TP →
            </Link>
          </section>
        ) : chargement ? (
          <section className="questions-carte">
            <h2>Préparation de l'entretien...</h2>
            <p className="questions-aide">
              L'Agent Examinateur exécute un premier cas sur votre code dans la
              sandbox.
            </p>
          </section>
        ) : erreur && !pendingExamQ && questions.length === 0 ? (
          <section className="questions-carte">
            <h2>Questions indisponibles</h2>
            <p className="questions-aide" style={{ color: "#f87171" }}>
              {erreur}
            </p>
            <Link to={`/suivi/${submissionId}`} className="questions-lien-defi">
              ← Retourner au suivi de l'analyse
            </Link>
          </section>
        ) : mode === "examiner" && examinerState ? (
          examinerState.status === "concluded" || verrouille ? (
            <section className="questions-carte questions-fin">
              <div className="questions-succes">
                <Check size={28} strokeWidth={2.5} />
              </div>

              <h2>Entretien adaptatif terminé</h2>
              <p>{examinerState.bilan || "Vos réponses sont enregistrées et verrouillées."}</p>

              {examinerState.history.length > 0 && (
                <div className="questions-resume">
                  {examinerState.history.map((item, idx) => (
                    <div className="questions-resume-item" key={item.id}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                        }}
                      >
                        <strong>
                          Question {idx + 1} — <code>{item.function}()</code>{" "}
                          (ligne {item.lineno})
                        </strong>
                        {item.is_correct !== null &&
                          item.is_correct !== undefined && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "12px",
                                fontWeight: 600,
                                color: item.is_correct ? "#4ade80" : "#f87171",
                              }}
                            >
                              {item.is_correct ? (
                                <>
                                  <Check size={14} /> Correct
                                </>
                              ) : (
                                <>
                                  <X size={14} /> À revoir
                                </>
                              )}
                            </span>
                          )}
                      </div>
                      <p>{item.question}</p>
                      <p>
                        Votre réponse : <code>{item.given}</code>
                        {item.evidence ? (
                          <>
                            {" "}
                            · Preuve d'exécution : <code>{item.evidence}</code>
                          </>
                        ) : null}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <Link
                to={`/defi/${submissionId}`}
                className="questions-bouton-principal"
                style={{ textDecoration: "none", display: "inline-block" }}
              >
                Passer au défi de modification →
              </Link>
            </section>
          ) : pendingExamQ ? (
            <>
              <div className="questions-progression">
                <div className="questions-progression-texte">
                  <span>
                    Question {examinerState.questions_answered + 1} (minimum{" "}
                    {examinerState.min_questions}) · Étape{" "}
                    {examinerState.step_count}/{examinerState.max_steps}
                  </span>
                  <span>
                    {Math.min(
                      100,
                      Math.round(
                        ((examinerState.questions_answered + 1) /
                          examinerState.min_questions) *
                          100
                      )
                    )}
                    %
                  </span>
                </div>
                <div className="questions-barre">
                  <div
                    className="questions-barre-remplie"
                    style={{
                      width: `${Math.min(
                        100,
                        ((examinerState.questions_answered + 1) /
                          examinerState.min_questions) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <section className="questions-carte">
                <span className="questions-numero">
                  Examinateur · {pendingExamQ.file} → {pendingExamQ.function}()
                  (ligne {pendingExamQ.lineno})
                </span>

                {pendingExamQ.reason && (
                  <p
                    style={{
                      marginTop: "10px",
                      fontSize: "13px",
                      color: "var(--bleu-clair)",
                    }}
                  >
                    <strong>Adaptation :</strong> {pendingExamQ.reason}
                  </p>
                )}

                {renderCodeBlock(
                  pendingExamQ.file,
                  pendingExamQ.function,
                  pendingExamQ.lineno,
                  pendingExamQ.code_snippet,
                  pendingExamQ.start_lineno
                )}

                <h2>{pendingExamQ.question}</h2>

                {pendingExamQ.free_text || pendingExamQ.choices.length === 0 ? (
                  <textarea
                    rows={4}
                    placeholder="Expliquez avec vos propres mots..."
                    value={examAnswer}
                    onChange={(e) => setExamAnswer(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "12px",
                      borderRadius: "10px",
                      border: "1px solid var(--bordure)",
                      background: "var(--fond-secondaire)",
                      color: "var(--texte)",
                      marginBottom: "14px",
                      fontFamily: "inherit",
                    }}
                  />
                ) : (
                  <div
                    role="radiogroup"
                    aria-label="Choix de réponse"
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                      marginBottom: "14px",
                    }}
                  >
                    {pendingExamQ.choices.map((choice, idx) => {
                      const selected = examAnswer === choice;
                      return (
                        <label
                          key={`${pendingExamQ.id}-${idx}`}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                            padding: "14px 16px",
                            borderRadius: "10px",
                            border: selected
                              ? "2px solid var(--bleu, #2684ff)"
                              : "1px solid var(--bordure, #cbd5e1)",
                            background: selected
                              ? "rgba(38, 132, 255, 0.16)"
                              : "var(--fond-secondaire, rgba(255,255,255,0.06))",
                            color: "var(--texte)",
                            cursor: "pointer",
                            marginBottom: 0,
                            fontWeight: selected ? 700 : 500,
                          }}
                        >
                          <input
                            type="radio"
                            name={`exam-${pendingExamQ.id}`}
                            value={choice}
                            checked={selected}
                            onChange={() => setExamAnswer(choice)}
                          />
                          <code>{choice}</code>
                        </label>
                      );
                    })}
                  </div>
                )}

                <div style={{ marginBottom: "14px" }}>
                  <label
                    htmlFor="exam-note"
                    style={{
                      display: "block",
                      fontSize: "13px",
                      color: "var(--texte-secondaire)",
                      marginBottom: "6px",
                    }}
                  >
                    Explication courte pour l'enseignant (optionnel, transmise
                    sans notation automatique) :
                  </label>
                  <input
                    id="exam-note"
                    type="text"
                    placeholder="Ex. : Car len(notes) vaut 0 donc Python lève ZeroDivisionError"
                    value={examNote}
                    onChange={(e) => setExamNote(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid var(--bordure)",
                      background: "var(--fond-secondaire)",
                      color: "var(--texte)",
                      fontSize: "14px",
                    }}
                  />
                </div>

                {erreur && (
                  <p
                    style={{
                      color: "#f87171",
                      fontSize: "14px",
                      marginBottom: "12px",
                    }}
                  >
                    {erreur}
                  </p>
                )}

                <div className="questions-actions">
                  <span
                    style={{
                      fontSize: "13px",
                      color: "var(--texte-secondaire)",
                    }}
                  >
                    Chaque réponse est définitive et guide la question suivante.
                  </span>
                  <button
                    type="button"
                    className="questions-bouton-principal"
                    onClick={handleExaminerSubmit}
                    disabled={examSending}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    {examSending ? (
                      <>
                        <Loader2 size={15} /> L'examinateur analyse...
                      </>
                    ) : (
                      "Valider et continuer →"
                    )}
                  </button>
                </div>
              </section>
            </>
          ) : null
        ) : verrouille ? (
          <section className="questions-carte questions-fin">
            <div className="questions-succes">
              <Check size={28} strokeWidth={2.5} />
            </div>

            <h2>Réponses enregistrées et verrouillées</h2>

            {resultat ? (
              <p>
                Résultat sur les questions de compréhension :{" "}
                <strong>
                  {resultat.correct} / {resultat.total}
                </strong>{" "}
                bonne(s) réponse(s). Vos réponses ne peuvent plus être modifiées.
              </p>
            ) : (
              <p>
                Vous avez déjà soumis vos réponses pour cette évaluation. Elles
                sont verrouillées et ne peuvent plus être modifiées.
              </p>
            )}

            <Link
              to={`/defi/${submissionId}`}
              className="questions-bouton-principal"
              style={{ textDecoration: "none", display: "inline-block" }}
            >
              Passer au défi de modification →
            </Link>
          </section>
        ) : questionActuelle ? (
          <>
            <div className="questions-progression">
              <div className="questions-progression-texte">
                <span>
                  Question {indexQuestion + 1} sur {questions.length}
                </span>
                <span>
                  {Math.round(((indexQuestion + 1) / questions.length) * 100)}%
                </span>
              </div>
              <div className="questions-barre">
                <div
                  className="questions-barre-remplie"
                  style={{
                    width: `${((indexQuestion + 1) / questions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            <section className="questions-carte">
              <span className="questions-numero">
                Question {indexQuestion + 1} · {questionActuelle.target.file} →{" "}
                {questionActuelle.target.function}() (ligne{" "}
                {questionActuelle.target.lineno})
              </span>

              {renderCodeBlock(
                questionActuelle.target.file,
                questionActuelle.target.function,
                questionActuelle.target.lineno,
                questionActuelle.code_snippet || "",
                questionActuelle.start_lineno || 1
              )}

              <h2>{questionActuelle.text}</h2>

              <div
                role="radiogroup"
                aria-label="Choix de réponse"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  marginBottom: "16px",
                }}
              >
                {questionActuelle.choices.map((choice, idx) => {
                  const selected =
                    reponses[questionActuelle.question_id] === choice;
                  return (
                    <label
                      key={`${questionActuelle.question_id}-${idx}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "12px",
                        padding: "14px 16px",
                        borderRadius: "10px",
                        border: selected
                          ? "2px solid var(--bleu, #2684ff)"
                          : "1px solid var(--bordure, #cbd5e1)",
                        background: selected
                          ? "rgba(38, 132, 255, 0.16)"
                          : "var(--fond-secondaire, rgba(255,255,255,0.06))",
                        color: "var(--texte)",
                        cursor: "pointer",
                        marginBottom: 0,
                        fontWeight: selected ? 700 : 500,
                      }}
                    >
                      <input
                        type="radio"
                        name={`q-${questionActuelle.question_id}`}
                        value={choice}
                        checked={selected}
                        onChange={() =>
                          choisirReponse(questionActuelle.question_id, choice)
                        }
                      />
                      <code>{choice}</code>
                    </label>
                  );
                })}
              </div>

              {erreur && (
                <p style={{ color: "#f87171", fontSize: "14px", marginBottom: "12px" }}>
                  {erreur}
                </p>
              )}

              <div className="questions-actions">
                <button
                  type="button"
                  className="questions-bouton-secondaire"
                  onClick={questionPrecedente}
                  disabled={indexQuestion === 0 || envoi}
                >
                  ← Précédente
                </button>

                <button
                  type="button"
                  className="questions-bouton-principal"
                  onClick={questionSuivante}
                  disabled={envoi}
                >
                  {envoi
                    ? "Enregistrement..."
                    : indexQuestion === questions.length - 1
                      ? "Valider définitivement"
                      : "Question suivante →"}
                </button>
              </div>
            </section>
          </>
        ) : null}

        <Link to="/" className="questions-retour">
          ← Retour à l'accueil
        </Link>
      </div>
    </main>
  );
}

export default QuestionsPage;
