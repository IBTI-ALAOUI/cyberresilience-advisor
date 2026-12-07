package ma.cmrpi.advisor.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.Optional;

/** Client du micro-service FastAPI. Toute panne est absorbée : le ML est un bonus, pas un prérequis. */
@Component
public class MlClient {
    private static final Logger log = LoggerFactory.getLogger(MlClient.class);

    public record Prediction(double risque, String niveau) {}

    private final RestClient client;
    private final boolean actif;

    public MlClient(@Value("${ml.url:}") String url) {
        this.actif = url != null && !url.isBlank();
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(1000);
        f.setReadTimeout(3000);
        this.client = actif ? RestClient.builder().baseUrl(url).requestFactory(f).build() : null;
    }

    public Optional<Prediction> predire(Map<String, String> reponses) {
        if (!actif) return Optional.empty();
        try {
            Prediction p = client.post().uri("/predict").body(reponses).retrieve().body(Prediction.class);
            return Optional.ofNullable(p);
        } catch (Exception e) {
            log.warn("Service ML indisponible, score ML ignoré : {}", e.getMessage());
            return Optional.empty();
        }
    }
}
