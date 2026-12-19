package com.callfuel.service;

import com.callfuel.api.ApiException;
import com.callfuel.api.ApiModels;
import com.callfuel.domain.*;
import com.callfuel.provider.ProviderAdapter;
import com.callfuel.provider.ProviderConfigurationStore;
import com.callfuel.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;

@Service
public class DashboardService {
    private final UserRepository users;
    private final StationRepository stations;
    private final BookingRepository bookings;
    private final VehicleRepository vehicles;
    private final ProviderRepository providers;
    private final CatalogService catalog;
    private final OutletStationAssignmentRepository outletAssignments;
    private final ProviderConfigurationStore providerConfigurations;
    private final AdminAuditRepository audit;

    public DashboardService(UserRepository users, StationRepository stations, BookingRepository bookings,
                            VehicleRepository vehicles, ProviderRepository providers, CatalogService catalog,
                            OutletStationAssignmentRepository outletAssignments,
                            ProviderConfigurationStore providerConfigurations, AdminAuditRepository audit) {
        this.users = users; this.stations = stations; this.bookings = bookings; this.vehicles = vehicles;
        this.providers = providers; this.catalog = catalog;
        this.outletAssignments = outletAssignments;
        this.providerConfigurations = providerConfigurations;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public ApiModels.DashboardDto consumer(UserEntity user) {
        List<ApiModels.BookingRecordDto> records = bookings.findByUserIdOrderByCreatedAtDesc(user.id).stream()
                .map(b -> new ApiModels.BookingRecordDto(b.id, b.status, b.paymentStatus, b.station.name,
                        b.station.services.stream().filter(s -> s.code.equalsIgnoreCase(b.serviceCode))
                                .map(s -> s.name).findFirst().orElse(b.serviceCode))).toList();
        return dashboard(Map.of("bookings", records.size(), "vehicles", vehicles.findByUserId(user.id).size()),
                records, List.of());
    }

    @Transactional(readOnly = true)
    public ApiModels.DashboardDto outlet(UserEntity user) {
        List<ApiModels.StationDto> records = outletAssignments.findByOutlet_Id(user.id).stream()
                .map(assignment -> catalog.stationDto(assignment.station)).toList();
        return dashboard(Map.of("stations", records.size(),
                "availableStations", records.stream().filter(ApiModels.StationDto::availability).count()), records, List.of());
    }

    @Transactional(readOnly = true)
    public ApiModels.DashboardDto internal() {
        List<ApiModels.ProviderDto> health = catalog.providers();
        return dashboard(Map.of("providers", providers.count(), "stations", stations.count(),
                "users", users.count(), "bookings", bookings.count()), List.of(), health);
    }

    @Transactional(readOnly = true)
    public ApiModels.DashboardDto admin() {
        return dashboard(Map.of("providers", providers.count(), "stations", stations.count(),
                "users", users.count(), "bookings", bookings.count()), List.of(), catalog.providers());
    }

    @Transactional
    public ApiModels.StationDto updateAvailability(UserEntity outlet, long stationId, boolean available) {
        if (!outletAssignments.existsByOutlet_IdAndStation_Id(outlet.id, stationId))
            throw new ApiException(org.springframework.http.HttpStatus.FORBIDDEN,
                    "Station is not assigned to this outlet");
        StationEntity station = stations.findById(stationId).orElseThrow(() -> ApiException.notFound("Station not found"));
        station.available = available;
        station.updatedAt = Instant.now();
        return catalog.stationDto(station);
    }

    public List<ApiModels.ProviderConfiguration> configurations() {
        return providers.findAll().stream().map(p -> configuration(p.code)).toList();
    }

    public List<ApiModels.AdminProviderDto> adminProviders() {
        return providers.findAll().stream().map(provider -> {
            ApiModels.ProviderConfiguration config = configuration(provider.code);
            return new ApiModels.AdminProviderDto(provider.id, provider.code, provider.name,
                    config.integrationMode(), config.baseUrl(), config.timeoutMs(), config.authMode(), config.health());
        }).toList();
    }

    @Transactional
    public ApiModels.ProviderConfiguration updateConfiguration(String code, ApiModels.ProviderConfigurationRequest request,
                                                               UserEntity actor) {
        ProviderEntity provider = providers.findByCodeIgnoreCase(code)
                .orElseThrow(() -> ApiException.notFound("Provider not found"));
        String mode = request.integrationMode().trim().toUpperCase(Locale.ROOT);
        if (!mode.equals("MOCK") && !mode.equals("LIVE"))
            throw ApiException.badRequest("integrationMode must be MOCK or LIVE");
        ProviderAdapter adapter = catalog.adapter(provider.code);
        if (adapter == null) throw ApiException.badRequest("No adapter is configured for this provider");
        String baseUrl = validateBaseUrl(request.baseUrl());
        String authMode = request.authMode().trim().toUpperCase(Locale.ROOT);
        if (!Set.of("NONE", "API_KEY", "BEARER", "OAUTH2", "BASIC").contains(authMode))
            throw ApiException.badRequest("authMode must be NONE, API_KEY, BEARER, OAUTH2, or BASIC");
        providerConfigurations.persist(provider, mode, baseUrl, request.timeoutMs(), authMode, actor);
        AdminAuditEntity auditEvent = new AdminAuditEntity();
        auditEvent.actor = actor;
        auditEvent.provider = provider;
        auditEvent.action = "PROVIDER_CONFIGURATION_UPDATED";
        auditEvent.details = "Updated non-secret fields: integrationMode, baseUrl, timeoutMs, authMode";
        auditEvent.createdAt = Instant.now();
        audit.save(auditEvent);
        return configuration(provider.code);
    }

    private ApiModels.ProviderConfiguration configuration(String code) {
        ProviderAdapter adapter = catalog.adapter(code);
        if (adapter == null) return new ApiModels.ProviderConfiguration(code, "MOCK", "", 3000, "NONE", "MOCK");
        var config = adapter.configuration();
        return new ApiModels.ProviderConfiguration(code, config.getMode().toUpperCase(Locale.ROOT),
                safeBaseUrl(config.getBaseUrl()), config.getTimeoutMs(),
                safeAuthMode(config.getAuthMode()), adapter.health());
    }

    private String validateBaseUrl(String value) {
        String candidate = value == null ? "" : value.trim();
        if (candidate.isEmpty()) return "";
        try {
            java.net.URI uri = java.net.URI.create(candidate);
            if (!uri.isAbsolute() || uri.getHost() == null ||
                    !List.of("http", "https").contains(uri.getScheme().toLowerCase(Locale.ROOT)) ||
                    uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null)
                throw ApiException.badRequest("baseUrl must be an http(s) URL without credentials, query, or fragment");
            return uri.toASCIIString();
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("baseUrl must be a valid http(s) URL");
        }
    }

    private String safeBaseUrl(String value) {
        if (value == null || value.isBlank()) return "";
        try {
            java.net.URI uri = java.net.URI.create(value);
            if (!uri.isAbsolute() || uri.getHost() == null) return "";
            if (uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null)
                return new java.net.URI(uri.getScheme(), null, uri.getHost(), uri.getPort(), null, null, null).toASCIIString();
            return uri.toASCIIString();
        } catch (Exception ignored) {
            return "";
        }
    }

    private String safeAuthMode(String value) {
        if (value == null) return "NONE";
        String normalized = value.trim().toUpperCase(Locale.ROOT);
        return Set.of("NONE", "API_KEY", "BEARER", "OAUTH2", "BASIC").contains(normalized) ? normalized : "CUSTOM";
    }

    private ApiModels.DashboardDto dashboard(Map<String, Object> stats, List<?> records,
                                              List<ApiModels.ProviderDto> health) {
        return new ApiModels.DashboardDto(stats, records, health);
    }
}
