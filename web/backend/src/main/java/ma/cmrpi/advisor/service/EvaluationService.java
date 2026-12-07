package ma.cmrpi.advisor.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import ma.cmrpi.advisor.domain.Evaluation;
import ma.cmrpi.advisor.domain.EvaluationRepository;
import ma.cmrpi.advisor.domain.Modeles.Recommandation;
import ma.cmrpi.advisor.web.Dto.EvaluationRequest;
import ma.cmrpi.advisor.web.Dto.EvaluationResponse;
import ma.cmrpi.advisor.web.Dto.EvaluationResume;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@Service
public class EvaluationService {
    private final MoteurRecommandation moteur;
    private final MlClient ml;
    private final EvaluationRepository repo;
    private final ObjectMapper json;

    public EvaluationService(MoteurRecommandation moteur, MlClient ml,
                             EvaluationRepository repo, ObjectMapper json) {
        this.moteur = moteur;
        this.ml = ml;
        this.repo = repo;
        this.json = json;
    }

    public EvaluationResponse evaluer(EvaluationRequest req) {
        List<Recommandation> recs = moteur.generer(req.reponses()); // lève IllegalArgumentException si invalide
        int score = moteur.score(recs);

        Evaluation e = new Evaluation();
        e.setNomPme(req.nomPme() == null || req.nomPme().isBlank() ? null : req.nomPme().trim());
        e.setScore(score);
        e.setNiveauPosture(moteur.niveauPosture(score));
        ml.predire(req.reponses()).ifPresent(p -> {
            e.setRisqueMl(p.risque());
            e.setNiveauRisqueMl(p.niveau());
        });
        e.setReponsesJson(ecrire(req.reponses()));
        e.setRecommandationsJson(ecrire(recs));
        return versReponse(repo.save(e));
    }

    public List<EvaluationResume> historique() {
        return repo.findAllByOrderByDateDesc().stream()
                .map(e -> new EvaluationResume(e.getId(), e.getNomPme(), e.getDate(), e.getScore(),
                        e.getNiveauPosture(), e.getRisqueMl(), e.getNiveauRisqueMl()))
                .toList();
    }

    public EvaluationResponse trouver(Long id) {
        return versReponse(repo.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Évaluation " + id + " introuvable")));
    }

    private EvaluationResponse versReponse(Evaluation e) {
        List<Recommandation> recs = lire(e.getRecommandationsJson(), new TypeReference<>() {});
        Map<String, String> reponses = lire(e.getReponsesJson(), new TypeReference<>() {});
        return new EvaluationResponse(e.getId(), e.getNomPme(), e.getDate(), reponses, e.getScore(),
                e.getNiveauPosture(), recs, moteur.categories(recs), e.getRisqueMl(), e.getNiveauRisqueMl());
    }

    private String ecrire(Object o) {
        try {
            return json.writeValueAsString(o);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException(ex);
        }
    }

    private <T> T lire(String s, TypeReference<T> type) {
        try {
            return json.readValue(s, type);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
