package ma.cmrpi.advisor.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "evaluation")
public class Evaluation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String nomPme;
    private Instant date = Instant.now();
    private int score;
    private String niveauPosture;
    private Double risqueMl;
    private String niveauRisqueMl;

    @Column(columnDefinition = "TEXT")
    private String reponsesJson;

    @Column(columnDefinition = "TEXT")
    private String recommandationsJson;

    public Long getId() { return id; }
    public String getNomPme() { return nomPme; }
    public void setNomPme(String nomPme) { this.nomPme = nomPme; }
    public Instant getDate() { return date; }
    public void setDate(Instant date) { this.date = date; }
    public int getScore() { return score; }
    public void setScore(int score) { this.score = score; }
    public String getNiveauPosture() { return niveauPosture; }
    public void setNiveauPosture(String niveauPosture) { this.niveauPosture = niveauPosture; }
    public Double getRisqueMl() { return risqueMl; }
    public void setRisqueMl(Double risqueMl) { this.risqueMl = risqueMl; }
    public String getNiveauRisqueMl() { return niveauRisqueMl; }
    public void setNiveauRisqueMl(String niveauRisqueMl) { this.niveauRisqueMl = niveauRisqueMl; }
    public String getReponsesJson() { return reponsesJson; }
    public void setReponsesJson(String reponsesJson) { this.reponsesJson = reponsesJson; }
    public String getRecommandationsJson() { return recommandationsJson; }
    public void setRecommandationsJson(String recommandationsJson) { this.recommandationsJson = recommandationsJson; }
}
