export const dateLongue = (iso) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export const dateCourte = (iso) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });

/** « Posture Vulnérable » devient « Posture vulnérable ». */
export const phrase = (s) => (s ? s.charAt(0) + s.slice(1).toLowerCase() : "");

export const pourcent = (x) => `${Math.round(x * 100)} %`;

export const resumePosture = (score) =>
  score >= 80
    ? "Les bases sont solides. Maintenez-les et documentez-les."
    : score >= 60
      ? "Des lacunes existent, mais quelques actions suffisent à les combler."
      : "Des lacunes importantes vous exposent. Commencez par les actions prioritaires.";
