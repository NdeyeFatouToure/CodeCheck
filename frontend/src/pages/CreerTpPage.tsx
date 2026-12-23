import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Lock,
  Package,
  PenLine,
  Plus,
  Trash2,
} from "lucide-react";
import { createAssignment, getAssignment } from "../api/client";
import { useAuth } from "../context/AuthContext";
import type { AssignmentOut, TestCaseSpec } from "../types/api";
import "./CreerTpPage.css";

interface CaseRow {
  functionName: string;
  argsJson: string;
  expected: string;
  isException: boolean;
}

function parseDependenciesInput(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseCaseRows(rows: CaseRow[], label: string): TestCaseSpec[] {
  const result: TestCaseSpec[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r.functionName.trim() && !r.expected.trim()) continue;
    if (!r.functionName.trim()) {
      throw new Error(`${label} #${i + 1} : nom de fonction requis.`);
    }
    let parsedArgs: unknown[];
    try {
      const val = JSON.parse(r.argsJson.trim() || "[]");
      if (!Array.isArray(val)) {
        throw new Error("Doit être une liste JSON, ex. [[10, 14, 16]]");
      }
      parsedArgs = val;
    } catch {
      throw new Error(
        `${label} #${i + 1} : arguments JSON invalides (ex: [[3, 1, 2]]).`
      );
    }
    result.push({
      name: `${label.toLowerCase().replace(/\s+/g, "_")}_${i + 1}_${r.functionName.trim()}`,
      function: r.functionName.trim(),
      args: parsedArgs,
      expected: r.expected.trim(),
      is_exception: r.isException,
    });
  }
  return result;
}

function CreerTpPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher";
  const defaultClass = user?.classes?.[0]?.code || "L3GL-ISI";

  const [titre, setTitre] = useState("");
  const [classCode, setClassCode] = useState(defaultClass);
  const [description, setDescription] = useState("");
  const [langage, setLangage] = useState("Python");
  const [targetFile, setTargetFile] = useState("tri.py");
  const [dependenciesRaw, setDependenciesRaw] = useState("");
  const [consignes, setConsignes] = useState("");
  const [publicCases, setPublicCases] = useState<CaseRow[]>([
    { functionName: "", argsJson: "[]", expected: "", isException: false },
  ]);
  const [hiddenCases, setHiddenCases] = useState<CaseRow[]>([
    { functionName: "", argsJson: "[]", expected: "", isException: false },
  ]);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [createdTp, setCreatedTp] = useState<AssignmentOut | null>(null);

  useEffect(() => {
    if (!createdTp || createdTp.image_status !== "building") return;
    let actif = true;

    const timer = window.setInterval(async () => {
      try {
        const updated = await getAssignment(createdTp.id);
        if (actif) {
          setCreatedTp(updated);
          if (updated.image_status !== "building") {
            window.clearInterval(timer);
          }
        }
      } catch {
        // Ignore une erreur ponctuelle de polling
      }
    }, 2500);

    return () => {
      actif = false;
      window.clearInterval(timer);
    };
  }, [createdTp]);

  async function creerTp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setErreur("");
    setCreatedTp(null);

    if (!titre.trim() || !description.trim() || !consignes.trim()) {
      setErreur("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    let pubSpecs: TestCaseSpec[] = [];
    let hidSpecs: TestCaseSpec[] = [];
    try {
      pubSpecs = parseCaseRows(publicCases, "Cas public");
      hidSpecs = parseCaseRows(hiddenCases, "Cas caché");
    } catch (parseErr) {
      setErreur(
        parseErr instanceof Error
          ? parseErr.message
          : "Vérifiez le format JSON de vos cas de test."
      );
      return;
    }

    const deps =
      langage.toLowerCase() === "python"
        ? parseDependenciesInput(dependenciesRaw)
        : [];

    setEnvoi(true);
    try {
      const created = await createAssignment({
        class_code: classCode.trim() || defaultClass,
        title: titre.trim(),
        description: description.trim(),
        instructions: consignes.trim(),
        language: langage.toLowerCase(),
        challenge_target_file: targetFile.trim() || "stats.py",
        challenge_prompt: consignes.trim(),
        public_test_cases: pubSpecs,
        hidden_test_cases: hidSpecs,
        dependencies: deps,
      });
      setCreatedTp(created);
      setMessage(
        `TP créé avec succès ! Identifiant : ${created.id} (classe ${created.class_code}).`
      );
      setTitre("");
      setDescription("");
      setConsignes("");
      setDependenciesRaw("");
      setPublicCases([
        { functionName: "", argsJson: "[]", expected: "", isException: false },
      ]);
      setHiddenCases([
        { functionName: "", argsJson: "[]", expected: "", isException: false },
      ]);
    } catch (err) {
      setErreur(
        err instanceof Error
          ? err.message
          : "Impossible d'enregistrer le TP. Vérifiez votre connexion enseignant."
      );
    } finally {
      setEnvoi(false);
    }
  }

  function reinitialiserFormulaire() {
    setTitre("");
    setClassCode(defaultClass);
    setDescription("");
    setLangage("Python");
    setTargetFile("tri.py");
    setDependenciesRaw("");
    setConsignes("");
    setPublicCases([
      { functionName: "", argsJson: "[]", expected: "", isException: false },
    ]);
    setHiddenCases([
      { functionName: "", argsJson: "[]", expected: "", isException: false },
    ]);
    setMessage("");
    setErreur("");
    setCreatedTp(null);
  }

  function renderCaseTable(
    title: string,
    subtitle: string,
    rows: CaseRow[],
    setRows: (next: CaseRow[]) => void
  ) {
    return (
      <div style={{ marginTop: "14px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            marginBottom: "8px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <strong style={{ fontSize: "14px" }}>{title}</strong>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: "12px",
                color: "var(--texte-secondaire)",
              }}
            >
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setRows([
                ...rows,
                { functionName: "", argsJson: "[]", expected: "", isException: false },
              ])
            }
            style={{
              padding: "6px 10px",
              borderRadius: "8px",
              border: "1px solid var(--bleu)",
              background: "rgba(38, 132, 255, 0.14)",
              color: "var(--bleu-clair)",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            <Plus size={14} /> Ajouter un cas
          </button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {rows.map((row, idx) => (
            <div
              key={idx}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1.2fr 1fr auto auto",
                gap: "8px",
                alignItems: "center",
              }}
            >
              <input
                type="text"
                placeholder="Fonction (ex: trier)"
                value={row.functionName}
                onChange={(e) => {
                  const copy = [...rows];
                  copy[idx] = { ...copy[idx], functionName: e.target.value };
                  setRows(copy);
                }}
              />
              <input
                type="text"
                placeholder="Args JSON (ex: [[3,1,2]])"
                value={row.argsJson}
                onChange={(e) => {
                  const copy = [...rows];
                  copy[idx] = { ...copy[idx], argsJson: e.target.value };
                  setRows(copy);
                }}
              />
              <input
                type="text"
                placeholder={row.isException ? "Ex: ValueError" : "Attendu (ex: [1, 2, 3])"}
                value={row.expected}
                onChange={(e) => {
                  const copy = [...rows];
                  copy[idx] = { ...copy[idx], expected: e.target.value };
                  setRows(copy);
                }}
              />
              <label
                style={{
                  fontSize: "12px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  whiteSpace: "nowrap",
                  color: "var(--texte-secondaire)",
                }}
              >
                <input
                  type="checkbox"
                  checked={row.isException}
                  onChange={(e) => {
                    const copy = [...rows];
                    copy[idx] = { ...copy[idx], isException: e.target.checked };
                    setRows(copy);
                  }}
                />
                Exception
              </label>
              <button
                type="button"
                aria-label="Supprimer ce cas"
                onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                disabled={rows.length <= 1}
                style={{
                  background: "transparent",
                  border: "1px solid var(--bordure)",
                  borderRadius: "8px",
                  padding: "7px",
                  color: "var(--texte-secondaire)",
                  cursor: rows.length <= 1 ? "not-allowed" : "pointer",
                  opacity: rows.length <= 1 ? 0.4 : 1,
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <main className="creer-tp-page">
      <div className="creer-tp-conteneur">
        <p className="creer-tp-etiquette">CODECHECK · ESPACE ENSEIGNANT</p>

        <h1>Créer un TP</h1>

        <p className="creer-tp-introduction">
          Préparez un nouveau travail pratique avec ses propres cas de test
          (évalués côté serveur, jamais envoyés dans la sandbox) et ses
          dépendances Docker éventuelles.
        </p>

        {!isTeacher ? (
          <div className="creer-tp-indication">
            <span className="creer-tp-indication-icone">
              <Lock size={20} strokeWidth={1.8} />
            </span>
            <div>
              <strong>Connexion enseignant requise</strong>
              <p>
                Connectez-vous d'abord dans l'{" "}
                <Link to="/enseignant">espace enseignant</Link> pour créer un TP
                associé à votre classe.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="creer-tp-indication">
              <span className="creer-tp-indication-icone">
                <PenLine size={20} strokeWidth={1.8} />
              </span>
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
                    placeholder="Ex. : TP3 — Algorithmes de tri en Python"
                    value={titre}
                    onChange={(e) => {
                      setTitre(e.target.value);
                      setMessage("");
                      setErreur("");
                    }}
                    required
                    minLength={3}
                  />
                </div>

                <div className="creer-tp-champ">
                  <label htmlFor="classe-tp">Code de la classe *</label>
                  <input
                    id="classe-tp"
                    type="text"
                    placeholder="Ex. : L3GL-ISI"
                    value={classCode}
                    onChange={(e) => setClassCode(e.target.value)}
                    required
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
                      setErreur("");
                    }}
                    rows={3}
                    required
                  />
                </div>
              </section>

              <section className="creer-tp-section">
                <h2>Paramètres de programmation & Sandbox Docker</h2>
                <p className="creer-tp-section-description">
                  Précisez le fichier cible analysé et les bibliothèques Python
                  à embarquer dans l'image Docker dédiée au TP.
                </p>

                <div className="creer-tp-champ">
                  <label htmlFor="langage-tp">Langage de programmation *</label>
                  <select
                    id="langage-tp"
                    value={langage}
                    onChange={(e) => setLangage(e.target.value)}
                    required
                  >
                    <option value="Python">Python</option>
                  </select>
                </div>

                <div className="creer-tp-champ">
                  <label htmlFor="fichier-tp">Fichier cible analysé *</label>
                  <input
                    id="fichier-tp"
                    type="text"
                    placeholder="Ex. : tri.py"
                    value={targetFile}
                    onChange={(e) => setTargetFile(e.target.value)}
                    required
                  />
                </div>

                <div className="creer-tp-champ">
                  <label
                    htmlFor="deps-tp"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Package size={15} />
                    Dépendances Python (optionnel — build Docker dynamique)
                  </label>
                  <input
                    id="deps-tp"
                    type="text"
                    placeholder="Ex. : numpy==2.1.3, pandas (laisser vide pour l'image standard)"
                    value={dependenciesRaw}
                    onChange={(e) => setDependenciesRaw(e.target.value)}
                  />
                </div>
              </section>

              <section className="creer-tp-section">
                <h2 style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                  <FlaskConical size={18} />
                  Cas de test infalsifiables (comparés côté serveur)
                </h2>
                <p className="creer-tp-section-description">
                  Le conteneur Docker exécute uniquement les fonctions de
                  l'étudiant ; les résultats attendus restent sur le serveur.
                </p>

                {renderCaseTable(
                  "Cas de test publics (40% de la note)",
                  "Format arguments : liste JSON des paramètres, ex. [[3, 1, 2]] pour trier([3, 1, 2]).",
                  publicCases,
                  setPublicCases
                )}

                {renderCaseTable(
                  "Cas de test cachés du défi (30% de la note)",
                  "Utilisés uniquement après la modification en direct du défi (jamais montrés à l'étudiant).",
                  hiddenCases,
                  setHiddenCases
                )}
              </section>

              <section className="creer-tp-section">
                <h2>Consignes & défi de modification</h2>
                <p className="creer-tp-section-description">
                  Expliquez précisément ce que les étudiants doivent modifier
                  lors du défi pratique chronométré.
                </p>

                <div className="creer-tp-champ">
                  <label htmlFor="consignes-tp">Consignes *</label>
                  <textarea
                    id="consignes-tp"
                    placeholder="Ex. : Modifiez trier(liste) pour supprimer les doublons et lever ValueError si la liste est vide..."
                    value={consignes}
                    onChange={(e) => {
                      setConsignes(e.target.value);
                      setMessage("");
                      setErreur("");
                    }}
                    rows={5}
                    required
                  />
                </div>
              </section>

              {erreur && (
                <div
                  className="creer-tp-message"
                  role="alert"
                  style={{ color: "#f87171" }}
                >
                  {erreur}
                </div>
              )}

              {message && (
                <div className="creer-tp-message" role="status">
                  <div>{message}</div>
                  {createdTp && (
                    <div
                      style={{
                        marginTop: "10px",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: "1px solid var(--bordure)",
                        background: "var(--fond-secondaire)",
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      {createdTp.image_status === "building" && (
                        <>
                          <Loader2 size={16} style={{ color: "var(--bleu-clair)" }} />
                          <span>
                            Construction de l'image Docker{" "}
                            <code>{createdTp.docker_image}</code> en cours...
                          </span>
                        </>
                      )}
                      {createdTp.image_status === "ready" && (
                        <>
                          <CheckCircle2 size={16} style={{ color: "#4ade80" }} />
                          <span>
                            Image sandbox prête :{" "}
                            <code>{createdTp.docker_image}</code>
                            {createdTp.public_test_cases &&
                            createdTp.public_test_cases.length > 0
                              ? ` · ${createdTp.public_test_cases.length} cas public(s) serveur configuré(s)`
                              : ""}
                          </span>
                        </>
                      )}
                      {createdTp.image_status === "failed" && (
                        <>
                          <AlertTriangle size={16} style={{ color: "#f87171" }} />
                          <span>
                            Échec du build Docker ({createdTp.image_build_log})
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="creer-tp-actions">
                <button
                  type="button"
                  className="creer-tp-bouton-secondaire"
                  onClick={reinitialiserFormulaire}
                  disabled={envoi}
                >
                  Réinitialiser
                </button>

                <button
                  type="submit"
                  className="creer-tp-bouton-principal"
                  disabled={envoi}
                >
                  {envoi ? "Enregistrement..." : "Créer et publier le TP →"}
                </button>
              </div>
            </form>
          </>
        )}

        <Link to="/enseignant" className="creer-tp-retour">
          ← Retour à l'espace enseignant
        </Link>
      </div>
    </main>
  );
}

export default CreerTpPage;
