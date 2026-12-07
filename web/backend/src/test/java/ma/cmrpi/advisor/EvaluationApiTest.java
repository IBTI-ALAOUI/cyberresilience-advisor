package ma.cmrpi.advisor;

import com.fasterxml.jackson.databind.ObjectMapper;
import ma.cmrpi.advisor.service.MoteurRecommandation;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class EvaluationApiTest {
    @Autowired MockMvc mvc;
    @Autowired MoteurRecommandation moteur;
    @Autowired ObjectMapper json;

    @Test
    void questionsExposees() throws Exception {
        mvc.perform(get("/api/questions")).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(18));
    }

    @Test
    void evaluationPersistee() throws Exception {
        Map<String, String> reponses = moteur.profilsDemo().stream()
                .filter(p -> p.nom().startsWith("PME en grande difficulté")).findFirst().orElseThrow().reponses();
        String body = json.writeValueAsString(Map.of("nomPme", "Test SARL", "reponses", reponses));
        mvc.perform(post("/api/evaluations").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.score").value(5))
                .andExpect(jsonPath("$.recommandations.length()").value(15))
                .andExpect(jsonPath("$.risqueMl").doesNotExist());
        mvc.perform(get("/api/evaluations")).andExpect(status().isOk()).andExpect(jsonPath("$[0].nomPme").value("Test SARL"));
    }

    @Test
    void profilInvalideRenvoie400() throws Exception {
        mvc.perform(post("/api/evaluations").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reponses\":{\"Q1\":\"Non\"}}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void evaluationInconnueRenvoie404() throws Exception {
        mvc.perform(get("/api/evaluations/99999")).andExpect(status().isNotFound());
    }
}
