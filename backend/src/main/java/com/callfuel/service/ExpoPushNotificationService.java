package com.callfuel.service;

import com.callfuel.repo.UserPushTokenRepository;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.Map;

@Service
public class ExpoPushNotificationService {
    private static final Logger log = LoggerFactory.getLogger(ExpoPushNotificationService.class);
    private final UserPushTokenRepository tokens;
    private final RestClient client;

    public ExpoPushNotificationService(UserPushTokenRepository tokens) {
        this.tokens = tokens;
        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(5));
        this.client = RestClient.builder()
                .baseUrl("https://exp.host")
                .requestFactory(requestFactory)
                .build();
    }

    public void sendBookingConfirmation(BookingNotificationEvent event) {
        for (String token : tokens.findByUserId(event.userId()).stream().map(item -> item.token).toList()) {
            try {
                JsonNode response = client.post()
                        .uri("/--/api/v2/push/send")
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(Map.of(
                                "to", token,
                                "title", "Call Fuel request received",
                                "body", event.service() + " request sent to " + event.stationName(),
                                "data", Map.of("bookingId", event.bookingId())
                        ))
                        .retrieve()
                        .body(JsonNode.class);
                if (response == null || hasErrorTicket(response.path("data"))) {
                    log.warn("Expo push service did not accept a booking notification for user {}", event.userId());
                }
            } catch (RestClientException ex) {
                log.error("Expo push delivery failed for user {} ({})",
                        event.userId(), ex.getClass().getSimpleName());
            }
        }
    }

    private boolean hasErrorTicket(JsonNode data) {
        if (data.isArray()) {
            for (JsonNode ticket : data) {
                if ("error".equals(ticket.path("status").asText())) return true;
            }
            return data.isEmpty();
        }
        return "error".equals(data.path("status").asText());
    }
}
