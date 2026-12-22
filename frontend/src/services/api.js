const API_URL = 'http://localhost:8000/api'

export async function soumettreTP(donnees) {
  const reponse = await fetch(`${API_URL}/submissions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(donnees)
  })

  if (!reponse.ok) {
    throw new Error('Erreur lors de la soumission du TP.')
  }

  return await reponse.json()
}