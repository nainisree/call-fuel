package com.callfuel.api;

import com.callfuel.domain.UserEntity;
import com.callfuel.service.ConsumerService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@PreAuthorize("hasRole('CONSUMER')")
public class ConsumerController {
    private final ConsumerService consumer;
    public ConsumerController(ConsumerService consumer) { this.consumer = consumer; }

    @GetMapping("/vehicles")
    public List<ApiModels.VehicleDto> vehicles(@AuthenticationPrincipal UserEntity user) { return consumer.vehicles(user); }

    @PostMapping("/vehicles")
    public ApiModels.VehicleDto create(@AuthenticationPrincipal UserEntity user,
                                       @Valid @RequestBody ApiModels.VehicleRequest request) {
        return consumer.createVehicle(user, request);
    }

    @PutMapping("/vehicles/{id}")
    public ApiModels.VehicleDto update(@AuthenticationPrincipal UserEntity user, @PathVariable long id,
                                       @Valid @RequestBody ApiModels.VehicleRequest request) {
        return consumer.updateVehicle(user, id, request);
    }

    @DeleteMapping("/vehicles/{id}")
    public void delete(@AuthenticationPrincipal UserEntity user, @PathVariable long id) {
        consumer.deleteVehicle(user, id);
    }

    @PostMapping("/bookings")
    public ApiModels.BookingDto book(@AuthenticationPrincipal UserEntity user,
                                     @Valid @RequestBody ApiModels.BookingRequest request) {
        return consumer.book(user, request);
    }

    @GetMapping("/consumer/bookings")
    public List<ApiModels.BookingRecordDto> bookings(@AuthenticationPrincipal UserEntity user) {
        return consumer.bookings(user);
    }
}
