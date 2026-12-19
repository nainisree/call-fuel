package com.callfuel.api;

import com.callfuel.domain.Role;
import com.callfuel.domain.VehicleType;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public final class ApiModels {
    private ApiModels() {}

    public record ProviderDto(Long id, String code, String name, String integrationMode, String health,
                              String status, List<String> services, List<String> categories) {}
    public record ServiceDto(Long id, String category, String label) {}
    public record StationDto(Long id, String name, Long providerId, String providerName, List<String> services,
                             List<String> vehicleTypes, String address, double latitude, double longitude,
                             String operatingHours, BigDecimal pricePerUnit, boolean availability,
                             String integrationMode) {}
    public record UserDto(Long id, String email, String displayName, Role role) {}
    public record AuthResponse(String token, UserDto user) {}

    public record RegisterRequest(@NotBlank @Size(max = 120) String displayName,
                                  @NotBlank @Email @Size(max = 254) String email,
                                  @NotBlank @Size(min = 8, max = 72) String password,
                                  Role role) {}
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record VehicleRequest(@NotNull VehicleType vehicleType, @NotBlank @Size(max = 80) String make,
                                 @NotBlank @Size(max = 80) String model,
                                 @Size(max = 20) String registrationNumber) {}
    public record VehicleDto(Long id, VehicleType vehicleType, String make, String model, String registrationNumber) {}
    public record BookingRequest(@NotNull Long stationId, @NotBlank String service,
                                 @NotBlank String vehicleType) {}
    public record BookingDto(Long id, String status, String paymentStatus) {}
    public record BookingRecordDto(Long id, String status, String paymentStatus, String stationName, String service) {}
    public record AvailabilityRequest(@NotNull Boolean availability) {}
    public record DashboardDto(Map<String, Object> stats, List<?> records, List<ProviderDto> providerHealth) {}
    public record ProviderConfiguration(String code, String integrationMode, String baseUrl, int timeoutMs,
                                        String authMode, String health) {}
    public record AdminProviderDto(Long id, String code, String name, String integrationMode,
                                   String baseUrl, int timeoutMs, String authMode, String health) {}
    public record ProviderConfigurationRequest(@NotBlank String integrationMode, @Size(max = 500) String baseUrl,
                                               @Min(100) @Max(120000) int timeoutMs,
                                               @NotBlank @Size(max = 30) String authMode) {}
    public record PushTokenRequest(@NotBlank @Size(max = 255)
                                   @Pattern(regexp = "^(Expo|Exponent)PushToken\\[[A-Za-z0-9_-]+\\]$") String token,
                                   @NotBlank @Pattern(regexp = "^(IOS|ANDROID)$") String platform) {}
    public record ErrorDto(String error, String message, Instant timestamp) {}
}
