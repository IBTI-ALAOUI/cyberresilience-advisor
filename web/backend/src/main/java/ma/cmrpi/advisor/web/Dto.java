package ma.cmrpi.advisor.web;

import ma.cmrpi.advisor.domain.Modeles.CategorieScore;
import ma.cmrpi.advisor.domain.Modeles.Recommandation;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class Dto {
    private Dto() {}

    public record EvaluationRequest(String nomPme, Map<String, String> reponses) {}

    public record EvaluationResponse(Long id, String nomPme, Instant date, Map<String, String> reponses,
                                     int score, String niveauPosture,
                                     List<Recommandation> recommandations,
                                     List<CategorieScore> categories,
                                     Double risqueMl, String niveauRisqueMl) {}

    public record EvaluationResume(Long id, String nomPme, Instant date, int score,
                                   String niveauPosture, Double risqueMl, String niveauRisqueMl) {}

    public record ErreurApi(String message) {}
}
