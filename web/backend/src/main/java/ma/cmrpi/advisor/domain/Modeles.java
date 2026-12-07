package ma.cmrpi.advisor.domain;

import java.util.List;
import java.util.Map;

/** Types du domaine. Le questionnaire et les règles sont chargés depuis questionnaire.json. */
public final class Modeles {
    private Modeles() {}

    /** bloc = "Pratiques" (évaluées par les règles et le score) ou "Contexte" (profil de la PME). */
    public record Question(String code, String bloc, String categorie, String texte, List<String> reponses) {}

    /** Une règle se déclenche si TOUTES les conditions de `si` sont vraies (code question -> réponses). */
    public record Regle(String id, String groupe, Map<String, List<String>> si, String priorite,
                        String categorie, String recommandation, String reference) {}

    public record Recommandation(String texte, String priorite, String reference, String categorie) {}

    public record CategorieScore(String categorie, int score, String statut) {}

    public record ProfilDemo(String nom, Map<String, String> reponses) {}

    public record Referentiel(String messageToutFavorable, String referenceToutFavorable,
                              List<Question> questions, List<Regle> regles, List<ProfilDemo> profilsDemo) {}
}
