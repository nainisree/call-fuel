package com.callfuel.service;

import com.callfuel.api.ApiException;
import com.callfuel.api.ApiModels;
import com.callfuel.domain.*;
import com.callfuel.repo.*;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class ConsumerService {
    private final VehicleRepository vehicles;
    private final StationRepository stations;
    private final BookingRepository bookings;
    private final ServiceTypeRepository services;
    private final ApplicationEventPublisher events;

    public ConsumerService(VehicleRepository vehicles, StationRepository stations,
                           BookingRepository bookings, ServiceTypeRepository services, ApplicationEventPublisher events) {
        this.vehicles = vehicles; this.stations = stations; this.bookings = bookings;
        this.services = services; this.events = events;
    }

    @Transactional(readOnly = true)
    public List<ApiModels.VehicleDto> vehicles(UserEntity user) {
        return vehicles.findByUserId(user.id).stream().map(this::vehicleDto).toList();
    }

    @Transactional
    public ApiModels.VehicleDto createVehicle(UserEntity user, ApiModels.VehicleRequest request) {
        VehicleEntity vehicle = new VehicleEntity();
        vehicle.user = user; vehicle.type = request.vehicleType(); vehicle.make = request.make().trim();
        vehicle.model = request.model().trim(); vehicle.registrationNumber = blankToNull(request.registrationNumber());
        vehicle.createdAt = Instant.now();
        return vehicleDto(vehicles.save(vehicle));
    }

    @Transactional
    public ApiModels.VehicleDto updateVehicle(UserEntity user, long id, ApiModels.VehicleRequest request) {
        VehicleEntity vehicle = ownVehicle(user, id);
        vehicle.type = request.vehicleType(); vehicle.make = request.make().trim(); vehicle.model = request.model().trim();
        vehicle.registrationNumber = blankToNull(request.registrationNumber());
        return vehicleDto(vehicle);
    }

    @Transactional
    public void deleteVehicle(UserEntity user, long id) {
        vehicles.delete(ownVehicle(user, id));
    }

    @Transactional
    public ApiModels.BookingDto book(UserEntity user, ApiModels.BookingRequest request) {
        StationEntity station = stations.findById(request.stationId())
                .orElseThrow(() -> ApiException.notFound("Station not found"));
        if (!station.available) throw ApiException.badRequest("Station is currently unavailable");
        ServiceTypeEntity service = station.services.stream().filter(s -> s.code.equalsIgnoreCase(request.service())
                || s.name.equalsIgnoreCase(request.service())).findFirst()
                .orElseThrow(() -> ApiException.badRequest("The selected service is not available at this station"));
        VehicleType type;
        try {
            type = VehicleType.parse(request.vehicleType());
        } catch (IllegalArgumentException ex) {
            throw ApiException.badRequest("Unsupported vehicleType");
        }
        VehicleType selectedType = type;
        VehicleEntity vehicle = vehicles.findByUserId(user.id).stream()
                .filter(v -> v.type == selectedType).findFirst().orElse(null);
        boolean compatible = selectedType.supportsServiceCode(service.code);
        if (!compatible) throw ApiException.badRequest("The selected service is incompatible with vehicleType");
        BookingEntity booking = new BookingEntity();
        booking.user = user; booking.station = station; booking.serviceCode = service.code; booking.vehicle = vehicle;
        booking.status = "PENDING_CONFIRMATION";
        booking.paymentStatus = "MOCK_INTENT_CREATED";
        booking.createdAt = Instant.now();
        BookingEntity saved = bookings.save(booking);
        events.publishEvent(new BookingNotificationEvent(user.id, saved.id, station.name, service.name));
        return new ApiModels.BookingDto(saved.id, saved.status, saved.paymentStatus);
    }

    @Transactional(readOnly = true)
    public List<ApiModels.BookingRecordDto> bookings(UserEntity user) {
        return bookings.findByUserIdOrderByCreatedAtDesc(user.id).stream()
                .map(b -> new ApiModels.BookingRecordDto(b.id, b.status, b.paymentStatus,
                        b.station.name, serviceLabel(b))).toList();
    }

    private VehicleEntity ownVehicle(UserEntity user, long id) {
        return vehicles.findByIdAndUserId(id, user.id).orElseThrow(() -> ApiException.notFound("Vehicle not found"));
    }

    private ApiModels.VehicleDto vehicleDto(VehicleEntity v) {
        return new ApiModels.VehicleDto(v.id, v.type, v.make, v.model, v.registrationNumber);
    }
    private String serviceLabel(BookingEntity booking) {
        return booking.station.services.stream()
                .filter(service -> service.code.equalsIgnoreCase(booking.serviceCode))
                .map(service -> service.name).findFirst().orElse(booking.serviceCode);
    }
    private String blankToNull(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
