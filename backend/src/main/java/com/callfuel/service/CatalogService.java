package com.callfuel.service;

import com.callfuel.api.ApiException;
import com.callfuel.api.ApiModels;
import com.callfuel.domain.*;
import com.callfuel.provider.ProviderAdapter;
import com.callfuel.repo.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class CatalogService {
    private final ProviderRepository providers;
    private final ServiceTypeRepository serviceTypes;
    private final StationRepository stations;
    private final List<ProviderAdapter> adapters;

    public CatalogService(ProviderRepository providers, ServiceTypeRepository serviceTypes,
                          StationRepository stations, List<ProviderAdapter> adapters) {
        this.providers = providers; this.serviceTypes = serviceTypes; this.stations = stations; this.adapters = adapters;
    }

    @Transactional(readOnly = true)
    public List<ApiModels.ProviderDto> providers() {
        return providers.findAll().stream().map(this::providerDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ApiModels.ServiceDto> services(String providerId) {
        Long id = resolveProviderId(providerId);
        return serviceTypes.findAll().stream().filter(s -> id == null || s.provider.id.equals(id))
                .map(s -> new ApiModels.ServiceDto(s.id, s.code, s.name)).toList();
    }

    @Transactional(readOnly = true)
    public List<ApiModels.StationDto> stations(String providerId, String service, String vehicle,
                                               Double lat, Double lng, Double radiusKm) {
        if ((lat == null) != (lng == null)) throw ApiException.badRequest("lat and lng must be supplied together");
        if (lat != null && (lat < -90 || lat > 90 || lng < -180 || lng > 180))
            throw ApiException.badRequest("lat/lng are outside valid coordinate ranges");
        if (radiusKm != null && (radiusKm <= 0 || radiusKm > 500))
            throw ApiException.badRequest("radiusKm must be greater than 0 and no more than 500");
        Long provider = resolveProviderId(providerId);
        VehicleType vehicleType = parseVehicle(vehicle);
        return stations.findAll().stream()
                .filter(s -> provider == null || s.provider.id.equals(provider))
                .filter(s -> service == null || service.isBlank() || s.services.stream().anyMatch(x ->
                        x.code.equalsIgnoreCase(service) || x.name.equalsIgnoreCase(service)))
                .filter(s -> vehicleType == null || supportsVehicle(s, vehicleType))
                .filter(s -> lat == null || distanceKm(lat, lng, s.latitude, s.longitude) <= (radiusKm == null ? 10 : radiusKm))
                .map(this::stationDto).toList();
    }

    public ApiModels.ProviderDto providerDto(ProviderEntity p) {
        ProviderAdapter adapter = adapter(p.code);
        String mode = adapter == null ? "MOCK" : adapter.configuration().getMode().toUpperCase(Locale.ROOT);
        String health = adapter == null ? "MOCK" : adapter.health();
        List<String> services = serviceTypes.findByProviderId(p.id).stream().map(s -> s.name).toList();
        return new ApiModels.ProviderDto(p.id, p.code, p.name, mode, health, health, services, List.of(p.category));
    }

    public ApiModels.StationDto stationDto(StationEntity s) {
        ProviderAdapter adapter = adapter(s.provider.code);
        String mode = adapter == null ? "MOCK" : adapter.configuration().getMode().toUpperCase(Locale.ROOT);
        List<String> serviceCodes = s.services.stream().map(x -> x.code).toList();
        List<String> vehicles = Arrays.stream(VehicleType.values())
                .filter(type -> serviceCodes.stream().anyMatch(type::supportsServiceCode))
                .map(Enum::name).toList();
        return new ApiModels.StationDto(s.id, s.name, s.provider.id, s.provider.name,
                s.services.stream().map(x -> x.name).sorted().toList(), vehicles,
                s.address + ", " + s.city + ", " + s.state, s.latitude, s.longitude,
                s.operatingHours, s.pricePerUnit, s.available, mode);
    }

    public ProviderAdapter adapter(String code) {
        return adapters.stream().filter(a -> a.code().equalsIgnoreCase(code)).findFirst().orElse(null);
    }

    private Long resolveProviderId(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            long id = Long.parseLong(value);
            return providers.existsById(id) ? id : -1L;
        } catch (NumberFormatException ignored) {
            return providers.findByCodeIgnoreCase(value).map(p -> p.id).orElse(-1L);
        }
    }

    private VehicleType parseVehicle(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try { return VehicleType.parse(raw); }
        catch (IllegalArgumentException ex) { throw ApiException.badRequest("Unsupported vehicle filter: " + raw); }
    }

    private boolean supportsVehicle(StationEntity station, VehicleType type) {
        return station.services.stream().anyMatch(service -> type.supportsServiceCode(service.code));
    }

    private double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1), dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
