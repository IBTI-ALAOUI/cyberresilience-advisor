package ma.cmrpi.advisor;

import ma.cmrpi.advisor.domain.Modeles.CategorieScore;
import ma.cmrpi.advisor.domain.Modeles.Recommandation;
import ma.cmrpi.advisor.service.MoteurRecommandation;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MoteurRecommandationTest {
    private final MoteurRecommandation moteur = new MoteurRecommandation();

    private Map<String, String> demo(String debutNom) {
        return moteur.profilsDemo().stream().filter(p -> p.nom().startsWith(debutNom))
                .findFirst().orElseThrow().reponses();
    }

    @Test
    void questionnaireComporte18Questions() {
        assertEquals(18, moteur.questions().size());
    }

    @Test
    void tousLesProfilsDemoSontValides() {
        moteur.profilsDemo().forEach(p -> assertTrue(moteur.valider(p.reponses()).isEmpty(), p.nom()));
    }

    @Test
    void pmeModeleToutFavorable() {
        List<Recommandation> r = moteur.generer(demo("PME modèle"));
        assertEquals(1, r.size());
        assertEquals(moteur.messageToutFavorable(), r.get(0).texte());
        assertEquals(100, moteur.score(r));
    }

    @Test
    void pmeEnGrandeDifficulte() {
        List<Recommandation> r = moteur.generer(demo("PME en grande difficulté"));
        assertEquals(15, r.size());
        assertEquals(7, r.stream().filter(x -> "Haute".equals(x.priorite())).count());
        assertEquals("Haute", r.get(0).priorite());
        assertEquals(5, moteur.score(r)); // pire cas : plancher
        assertEquals("Posture Vulnérable", moteur.niveauPosture(moteur.score(r)));
    }

    @Test
    void boutiqueEnLigne() {
        List<Recommandation> r = moteur.generer(demo("Boutique"));
        assertEquals(12, r.size());
        assertEquals(41, moteur.score(r));
    }

    @Test
    void regleConjonctiveChiffrementDependDuContexte() {
        Map<String, String> p = new HashMap<>(demo("PME modèle"));
        p.put("Q17", "Non");
        p.put("Q16", "Non");
        assertTrue(moteur.generer(p).stream().noneMatch(x -> x.texte().startsWith("Chiffrer")));
        p.put("Q16", "Oui, beaucoup");
        List<Recommandation> r = moteur.generer(p);
        assertEquals(1, r.size());
        assertEquals("Haute", r.get(0).priorite());
    }

    @Test
    void categoriesExcluentLeContexte() {
        List<CategorieScore> cats = moteur.categories(moteur.generer(demo("PME en grande difficulté")));
        assertEquals(8, cats.size());
        assertTrue(cats.stream().noneMatch(c -> "Contexte".equals(c.categorie())));
        assertTrue(cats.stream().allMatch(c -> "CRITIQUE".equals(c.statut()) || "ATTENTION".equals(c.statut())));
    }

    @Test
    void profilIncompletRejete() {
        assertFalse(moteur.valider(Map.of("Q1", "Non")).isEmpty());
        assertThrows(IllegalArgumentException.class, () -> moteur.generer(Map.of("Q1", "Non")));
    }

    @Test
    void reponseInvalideRejetee() {
        Map<String, String> p = new HashMap<>(demo("PME modèle"));
        p.put("Q1", "Peut-être");
        assertThrows(IllegalArgumentException.class, () -> moteur.generer(p));
    }
}
