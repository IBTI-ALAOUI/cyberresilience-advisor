async function appel(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    let message = `Erreur ${res.status}`;
    try {
      message = (await res.json()).message || message;
    } catch {
      /* corps non JSON */
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  questions: () => appel("/api/questions"),
  profilsDemo: () => appel("/api/profils-demo"),
  evaluer: (nomPme, reponses) =>
    appel("/api/evaluations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nomPme, reponses }),
    }),
  historique: () => appel("/api/evaluations"),
  evaluation: (id) => appel(`/api/evaluations/${id}`),
};
