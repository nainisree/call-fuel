package com.callfuel;

import com.callfuel.domain.ProviderEntity;
import com.callfuel.repo.AdminAuditRepository;
import com.callfuel.repo.ProviderConfigurationRepository;
import com.callfuel.repo.ProviderRepository;
import com.callfuel.repo.UserPushTokenRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class BackendApiTest {
    @Autowired MockMvc mvc;
    @Autowired ProviderRepository providers;
    @Autowired ProviderConfigurationRepository providerConfigurations;
    @Autowired AdminAuditRepository audits;
    @Autowired UserPushTokenRepository pushTokens;

    @Test
    void registrationLoginAndConsumerRoleAccess() throws Exception {
        String register = """
                {"displayName":"Test Consumer","email":"new.consumer@example.in","password":"SecurePass123!"}
                """;
        String token = mvc.perform(post("/api/auth/register").contentType(MediaType.APPLICATION_JSON).content(register))
                .andExpect(status().isOk()).andExpect(jsonPath("$.token", not(emptyString())))
                .andExpect(jsonPath("$.user.displayName").value("Test Consumer"))
                .andExpect(jsonPath("$.user.role").value("CONSUMER"))
                .andReturn().getResponse().getContentAsString();
        String bearer = "Bearer " + com.jayway.jsonpath.JsonPath.read(token, "$.token");
        mvc.perform(get("/api/auth/me").header("Authorization", bearer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("new.consumer@example.in"));
        mvc.perform(get("/api/dashboard/consumer").header("Authorization", bearer))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stats.vehicles").value(0));
        mvc.perform(post("/api/vehicles").header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vehicleType\":\"ELECTRIC_FOUR_WHEELER\",\"make\":\"Tata\",\"model\":\"Tiago EV\",\"registrationNumber\":\"KA01EV0001\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.vehicleType").value("ELECTRIC_FOUR_WHEELER"))
                .andExpect(jsonPath("$.registrationNumber").value("KA01EV0001"));
        mvc.perform(get("/api/dashboard/admin").header("Authorization", bearer)).andExpect(status().isForbidden());
    }

    @Test
    void loginAttemptsAreRateLimitedByRemoteAddress() throws Exception {
        for (int attempt = 0; attempt < 10; attempt++) {
            mvc.perform(post("/api/auth/login")
                            .with(request -> { request.setRemoteAddr("198.51.100.24"); return request; })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"missing@example.in\",\"password\":\"WrongPass123!\"}"))
                    .andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login")
                        .with(request -> { request.setRemoteAddr("198.51.100.24"); return request; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"missing@example.in\",\"password\":\"WrongPass123!\"}"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.error").value("Too many requests"));
    }

    @Test
    void registrationAttemptsAreRateLimitedByRemoteAddress() throws Exception {
        for (int attempt = 0; attempt < 5; attempt++) {
            mvc.perform(post("/api/auth/register")
                            .with(request -> { request.setRemoteAddr("198.51.100.25"); return request; })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"displayName\":\"Limited User\",\"email\":\"limited" + attempt
                                    + "@example.in\",\"password\":\"SecurePass123!\"}"))
                    .andExpect(status().isOk());
        }
        mvc.perform(post("/api/auth/register")
                        .with(request -> { request.setRemoteAddr("198.51.100.25"); return request; })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"displayName\":\"Limited User\",\"email\":\"limited-last@example.in\",\"password\":\"SecurePass123!\"}"))
                .andExpect(status().isTooManyRequests());
    }

    @Test
    void pushTokenRegistrationIsAuthenticatedAndDoesNotReturnTheToken() throws Exception {
        mvc.perform(post("/api/notifications/push-token").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"ExpoPushToken[abc123]\",\"platform\":\"ANDROID\"}"))
                .andExpect(status().isUnauthorized());
        String consumerToken = login("consumer@example.in");
        mvc.perform(post("/api/notifications/push-token")
                        .header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"invalid-push-token\",\"platform\":\"ANDROID\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/notifications/push-token")
                        .header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"token\":\"ExpoPushToken[abc123]\",\"platform\":\"ANDROID\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.registered").value(true))
                .andExpect(jsonPath("$.token").doesNotExist());
        org.junit.jupiter.api.Assertions.assertTrue(pushTokens.findByToken("ExpoPushToken[abc123]").isPresent());
        mvc.perform(delete("/api/notifications/push-token").header("Authorization", "Bearer " + consumerToken))
                .andExpect(status().isOk());
        org.junit.jupiter.api.Assertions.assertTrue(pushTokens.findByToken("ExpoPushToken[abc123]").isEmpty());
    }

    @Test
    void demoRolesAreIsolatedAndDashboardContractIsStable() throws Exception {
        String outletToken = login("outlet@example.in");
        mvc.perform(get("/api/dashboard/outlet").header("Authorization", "Bearer " + outletToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.stats.stations").value(2))
                .andExpect(jsonPath("$.records", isA(java.util.List.class)))
                .andExpect(jsonPath("$.records", hasSize(2)))
                .andExpect(jsonPath("$.providerHealth", isA(java.util.List.class)));
        mvc.perform(get("/api/dashboard/internal").header("Authorization", "Bearer " + outletToken))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/providers/configuration").header("Authorization", "Bearer " + outletToken))
                .andExpect(status().isForbidden());
        String stationJson = mvc.perform(get("/api/public/stations")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        int stationId = com.jayway.jsonpath.JsonPath.read(stationJson, "$[0].id");
        mvc.perform(patch("/api/outlet/stations/" + stationId + "/availability")
                        .header("Authorization", "Bearer " + outletToken).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availability\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.availability").value(true));
        ProviderEntity hpcl = providers.findByCodeIgnoreCase("HPCL").orElseThrow();
        String hpclStationJson = mvc.perform(get("/api/public/stations")
                        .param("providerId", hpcl.id.toString()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int unassignedStationId = com.jayway.jsonpath.JsonPath.read(hpclStationJson, "$[0].id");
        mvc.perform(patch("/api/outlet/stations/" + unassignedStationId + "/availability")
                        .header("Authorization", "Bearer " + outletToken).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availability\":false}"))
                .andExpect(status().isForbidden());
        String adminToken = login("admin@example.in");
        mvc.perform(get("/api/admin/providers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].integrationMode").value("MOCK"))
                .andExpect(jsonPath("$[0].id", notNullValue())).andExpect(jsonPath("$[0].name", not(emptyString())))
                .andExpect(jsonPath("$[0].secret").doesNotExist());
        mvc.perform(put("/api/admin/providers/IOCL").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"integrationMode\":\"MOCK\",\"baseUrl\":\"\",\"timeoutMs\":5000,\"authMode\":\"NONE\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.timeoutMs").value(5000))
                .andExpect(jsonPath("$.secret").doesNotExist());
        ProviderEntity iocl = providers.findByCodeIgnoreCase("IOCL").orElseThrow();
        org.junit.jupiter.api.Assertions.assertEquals(5000,
                providerConfigurations.findByProvider_Id(iocl.id).orElseThrow().timeoutMs);
        org.junit.jupiter.api.Assertions.assertEquals("PROVIDER_CONFIGURATION_UPDATED",
                audits.findTopByOrderByIdDesc().orElseThrow().action);
        org.junit.jupiter.api.Assertions.assertEquals("admin@example.in",
                audits.findTopByOrderByIdDesc().orElseThrow().actor.email);
        mvc.perform(get("/api/admin/providers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.code == 'IOCL')].timeoutMs", hasItem(5000)));
        mvc.perform(put("/api/admin/providers/IOCL").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"integrationMode\":\"MOCK\",\"baseUrl\":\"https://user:pass@example.com/api\",\"timeoutMs\":5000,\"authMode\":\"NONE\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/admin/providers/IOCL").header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"integrationMode\":\"MOCK\",\"baseUrl\":\"\",\"timeoutMs\":5000,\"authMode\":\"secret-token-value\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void publicProviderServiceAndStationFiltersMatchContract() throws Exception {
        ProviderEntity iocl = providers.findByCodeIgnoreCase("IOCL").orElseThrow();
        mvc.perform(get("/api/public/providers"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.code == 'IOCL')].integrationMode", hasItem("MOCK")))
                .andExpect(jsonPath("$[?(@.code == 'IOCL')].services", not(empty())));
        mvc.perform(get("/api/public/services").param("providerId", iocl.id.toString()))
                .andExpect(status().isOk()).andExpect(jsonPath("$[*].category", hasItems("petrol", "diesel")))
                .andExpect(jsonPath("$[0].label", not(emptyString())));
        mvc.perform(get("/api/public/stations").param("providerId", iocl.id.toString()).param("service", "petrol"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].providerId", everyItem(is(iocl.id.intValue()))))
                .andExpect(jsonPath("$[0].integrationMode").value("MOCK"))
                .andExpect(jsonPath("$[0].vehicleTypes", hasItems("PETROL", "PETROL_CAR", "DIESEL_CAR",
                        "CNG_CAR", "HYBRID_CAR", "PETROL_TWO_WHEELER")));
        mvc.perform(get("/api/public/stations").param("service", "ev-charging").param("vehicle", "EV"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].services", everyItem(hasItem("EV Charging"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "BIKE"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))));
        mvc.perform(get("/api/public/stations").param("vehicle", "PETROL_TWO_WHEELER"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].vehicleTypes", everyItem(hasItem("PETROL_TWO_WHEELER"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "ELECTRIC_TWO_WHEELER"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].vehicleTypes", everyItem(hasItem("ELECTRIC_TWO_WHEELER"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "CAR"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].vehicleTypes", everyItem(hasItem("CAR"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "ELECTRIC_FOUR_WHEELER"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].vehicleTypes", everyItem(hasItem("ELECTRIC_FOUR_WHEELER"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "CNG_CAR"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].services", everyItem(hasItem("CNG"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "DIESEL_CAR"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[*].services", everyItem(hasItem("Diesel"))));
        mvc.perform(get("/api/public/stations").param("vehicle", "HYBRID_CAR"))
                .andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(greaterThan(0))));
    }

    @Test
    void bookingCreatesOnlyMockPaymentIntent() throws Exception {
        String consumerToken = login("consumer@example.in");
        String stationJson = mvc.perform(get("/api/public/stations").param("service", "ev-charging"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int stationId = com.jayway.jsonpath.JsonPath.read(stationJson, "$[0].id");
        mvc.perform(post("/api/bookings").header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stationId\":" + stationId + ",\"service\":\"EV Charging\",\"vehicleType\":\"ELECTRIC_FOUR_WHEELER\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.status").value("PENDING_CONFIRMATION"))
                .andExpect(jsonPath("$.paymentStatus").value("MOCK_INTENT_CREATED"));
        mvc.perform(post("/api/bookings").header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stationId\":" + stationId + ",\"service\":\"EV Charging\",\"vehicleType\":\"ELECTRIC\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.paymentStatus").value("MOCK_INTENT_CREATED"));
        mvc.perform(get("/api/dashboard/consumer").header("Authorization", "Bearer " + consumerToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.records[0].stationName", not(emptyString())))
                .andExpect(jsonPath("$.records[0].service").value("EV Charging"));
        String petrolStationJson = mvc.perform(get("/api/public/stations").param("service", "petrol"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        int petrolStationId = com.jayway.jsonpath.JsonPath.read(petrolStationJson, "$[0].id");
        mvc.perform(post("/api/bookings").header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stationId\":" + petrolStationId + ",\"service\":\"Petrol\",\"vehicleType\":\"CAR\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.paymentStatus").value("MOCK_INTENT_CREATED"));
        mvc.perform(post("/api/bookings").header("Authorization", "Bearer " + consumerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stationId\":" + petrolStationId + ",\"service\":\"Petrol\",\"vehicleType\":\"ELECTRIC_FOUR_WHEELER\"}"))
                .andExpect(status().isBadRequest());
    }

    private String login(String email) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"DemoPass123!\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(body, "$.token");
    }
}
