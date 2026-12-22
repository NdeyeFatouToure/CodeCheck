function SuiviAnalyse({ statut }) {
  const statuts = {
    queued: 'En attente',
    testing: 'Analyse des tests en cours',
    analyzing: 'Analyse du code en cours',
    answering: 'En attente des réponses',
    grading: 'Calcul de la note',
    ready: 'Analyse terminée',
    failed: 'Une erreur est survenue'
  }

  return (
    <div className="suivi-analyse">
      <h3>Suivi de votre TP</h3>
      <p>{statuts[statut] || 'Statut inconnu'}</p>
    </div>
  )
}

export default SuiviAnalyse