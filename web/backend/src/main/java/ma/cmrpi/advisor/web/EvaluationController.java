package ma.cmrpi.advisor.web;

import ma.cmrpi.advisor.domain.Modeles.Question;
import ma.cmrpi.advisor.service.EvaluationService;
import ma.cmrpi.advisor.service.MoteurRecommandation;
import ma.cmrpi.advisor.web.Dto.ErreurApi;
import ma.cmrpi.advisor.web.Dto.EvaluationRequest;
import ma.cmrpi.advisor.web.Dto.EvaluationResponse;
import ma.cmrpi.advisor.web.Dto.EvaluationResume;
import ma.cmrpi.advisor.domain.Modeles.ProfilDemo;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api")
public class EvaluationController {
    private final EvaluationService service;
    private final MoteurRecommandation moteur;

    public EvaluationController(EvaluationService service, MoteurRecommandation moteur) {
        this.service = service;
        this.moteur = moteur;
    }

    @GetMapping("/questions")
    public List<Question> questions() {
        return moteur.questions();
    }

    @GetMapping("/profils-demo")
    public List<ProfilDemo> profilsDemo() {
        return moteur.profilsDemo();
    }

    @PostMapping("/evaluations")
    public EvaluationResponse evaluer(@RequestBody EvaluationRequest req) {
        return service.evaluer(req);
    }

    @GetMapping("/evaluations")
    public List<EvaluationResume> historique() {
        return service.historique();
    }

    @GetMapping("/evaluations/{id}")
    public EvaluationResponse detail(@PathVariable Long id) {
        return service.trouver(id);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErreurApi> invalide(IllegalArgumentException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(new ErreurApi(e.getMessage()));
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ErreurApi> introuvable(NoSuchElementException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErreurApi(e.getMessage()));
    }
}
