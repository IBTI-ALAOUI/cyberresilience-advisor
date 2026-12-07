package ma.cmrpi.advisor.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import ma.cmrpi.advisor.domain.Modeles.CategorieScore;
import ma.cmrpi.advisor.domain.Modeles.ProfilDemo;
import ma.cmrpi.advisor.domain.Modeles.Question;
import ma.cmrpi.advisor.domain.Modeles.Recommandation;
import ma.cmrpi.advisor.domain.Modeles.Referentiel;
import ma.cmrpi.advisor.domain.Modeles.Regle;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Moteur de règles piloté par questionnaire.json (même fichier que le pipeline ML Python).
 * Les règles et références au Guide CMRPI/AUSIM se modifient dans ce fichier, sans toucher au code.
 */
@Component
public class MoteurRecommandation {

    public static final String BLOC_PRATIQUES = "Pratiques";
    private static final Map<String, Integer> ORDRE_PRIORITE = Map.of("Haute", 0, "Moyenne", 1, "Basse", 2);
    private static final Map<String, Integer> POIDS = Map.of("Haute", 20, "Moyenne", 10);
    private static final int SCORE_MIN = 5;

    private final Referentiel ref;
    private final Map<String, Question> questions = new LinkedHashMap<>();
    private final int penaliteMax;

    public MoteurRecommandation() {
        try (InputStream in = getClass().getResourceAsStream("/questionnaire.json")) {
            ref = new ObjectMapper().readValue(in, Referentiel.class);
        } catch (IOException e) {
            throw new IllegalStateException("questionnaire.json illisible", e);
        }
        ref.questions().forEach(q -> questions.put(q.code(), q));
        // Pénalité maximale : pour chaque groupe de règles exclusives, la plus lourde.
        Map<String, Integer> maxParGroupe = new LinkedHashMap<>();
        for (Regle r : ref.regles()) {
            maxParGroupe.merge(r.groupe(), POIDS.getOrDefault(r.priorite(), 5), Math::max);
        }
        penaliteMax = maxParGroupe.values().stream().mapToInt(Integer::intValue).sum();
    }

    public List<Question> questions() {
        return ref.questions();
    }

    public List<ProfilDemo> profilsDemo() {
        return ref.profilsDemo();
    }

    /** Retourne la liste des erreurs (vide si le profil est valide). */
    public List<String> valider(Map<String, String> profil) {
        List<String> erreurs = new ArrayList<>();
        for (Question q : questions.values()) {
            String val = profil == null ? null : profil.get(q.code());
            if (val == null) {
                erreurs.add("Réponse manquante pour " + q.code() + " (" + q.texte() + ")");
            } else if (!q.reponses().contains(val)) {
                erreurs.add("Réponse invalide pour " + q.code() + " : '" + val
                        + "' (attendu parmi " + q.reponses() + ")");
            }
        }
        return erreurs;
    }

    private boolean declenchee(Regle r, Map<String, String> profil) {
        return r.si().entrySet().stream().allMatch(c -> c.getValue().contains(profil.get(c.getKey())));
    }

    public List<Recommandation> generer(Map<String, String> profil) {
        List<String> erreurs = valider(profil);
        if (!erreurs.isEmpty()) {
            throw new IllegalArgumentException("Profil invalide : " + String.join(" ; ", erreurs));
        }
        List<Recommandation> res = new ArrayList<>();
        for (Regle r : ref.regles()) {
            if (declenchee(r, profil)) {
                res.add(new Recommandation(r.recommandation(), r.priorite(), r.reference(), r.categorie()));
            }
        }
        if (res.isEmpty()) {
            return List.of(new Recommandation(ref.messageToutFavorable(), "Info",
                    ref.referenceToutFavorable(), "Général"));
        }
        res.sort(Comparator.comparingInt(r -> ORDRE_PRIORITE.getOrDefault(r.priorite(), 99)));
        return res;
    }

    /** Score sur 100 : pénalités des recommandations rapportées au pire cas possible. */
    public int score(List<Recommandation> recs) {
        if (recs.isEmpty() || (recs.size() == 1 && ref.messageToutFavorable().equals(recs.get(0).texte()))) {
            return 100;
        }
        int penalite = recs.stream().mapToInt(r -> POIDS.getOrDefault(r.priorite(), 5)).sum();
        return Math.max(SCORE_MIN, (int) Math.round(100.0 * (1.0 - (double) penalite / penaliteMax)));
    }

    public String niveauPosture(int score) {
        if (score >= 80) return "Bonne Posture";
        if (score >= 60) return "À Améliorer";
        return "Posture Vulnérable";
    }

    /** Un score par domaine de pratiques (les questions de contexte n'en font pas partie). */
    public List<CategorieScore> categories(List<Recommandation> recs) {
        Set<String> noms = new LinkedHashSet<>();
        questions.values().stream().filter(q -> BLOC_PRATIQUES.equals(q.bloc())).forEach(q -> noms.add(q.categorie()));
        Map<String, CategorieScore> cats = new LinkedHashMap<>();
        noms.forEach(n -> cats.put(n, new CategorieScore(n, 100, "BON")));
        for (Recommandation r : recs) {
            CategorieScore actuel = cats.get(r.categorie());
            if (actuel == null) continue;
            if ("Haute".equals(r.priorite())) {
                cats.put(r.categorie(), new CategorieScore(r.categorie(), Math.min(actuel.score(), 35), "CRITIQUE"));
            } else {
                String statut = "CRITIQUE".equals(actuel.statut()) ? "CRITIQUE" : "ATTENTION";
                cats.put(r.categorie(), new CategorieScore(r.categorie(), Math.min(actuel.score(), 62), statut));
            }
        }
        return List.copyOf(cats.values());
    }

    public String messageToutFavorable() {
        return ref.messageToutFavorable();
    }
}
