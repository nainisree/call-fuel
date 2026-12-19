package com.callfuel.api;

import com.callfuel.service.DashboardService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/outlet")
@PreAuthorize("hasRole('OUTLET')")
public class OutletController {
    private final DashboardService dashboards;
    public OutletController(DashboardService dashboards) { this.dashboards = dashboards; }

    @PatchMapping("/stations/{stationId}/availability")
    public ApiModels.StationDto availability(@AuthenticationPrincipal com.callfuel.domain.UserEntity user,
                                             @PathVariable long stationId,
                                             @Valid @RequestBody ApiModels.AvailabilityRequest request) {
        return dashboards.updateAvailability(user, stationId, request.availability());
    }
}
