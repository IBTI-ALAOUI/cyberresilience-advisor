// Version de démonstration (Vercel) : le serveur est sans état, l'historique est gardé par le navigateur.
const CLE = "cra_evaluations";

const lire = () => {
  try {
    return JSON.parse(localStorage.getItem(CLE) || "[]");
  } catch {
    return [];
  }
};
const ecrire = (liste) => {
  try {
    localStorage.setItem(CLE, JSON.stringify(liste.slice(0, 50)));
  } catch {
    /* stockage indisponible : le diagnostic reste affiché mais n'est pas conservé */
  }
};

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
  evaluer: async (nomPme, reponses) => {
    const res = await appel("/api/evaluations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nomPme, reponses }),
    });
    ecrire([res, ...lire()]);
    return res;
  },
  historique: async () =>
    lire().map((e) => ({
      id: e.id,
      nomPme: e.nomPme,
      date: e.date,
      score: e.score,
      niveauPosture: e.niveauPosture,
      risqueMl: e.risqueMl,
      niveauRisqueMl: e.niveauRisqueMl,
    })),
  evaluation: async (id) => {
    const e = lire().find((x) => String(x.id) === String(id));
    if (!e) throw new Error("Ce diagnostic n'existe pas dans ce navigateur.");
    return e;
  },
};
