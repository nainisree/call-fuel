package com.callfuel.api;

import com.callfuel.domain.UserEntity;
import com.callfuel.service.DashboardService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {
    private final DashboardService dashboards;
    public DashboardController(DashboardService dashboards) { this.dashboards = dashboards; }

    @GetMapping("/consumer")
    @PreAuthorize("hasRole('CONSUMER')")
    public ApiModels.DashboardDto consumer(@AuthenticationPrincipal UserEntity user) { return dashboards.consumer(user); }

    @GetMapping("/outlet")
    @PreAuthorize("hasRole('OUTLET')")
    public ApiModels.DashboardDto outlet(@AuthenticationPrincipal UserEntity user) { return dashboards.outlet(user); }

    @GetMapping("/internal")
    @PreAuthorize("hasRole('INTERNAL')")
    public ApiModels.DashboardDto internal() { return dashboards.internal(); }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiModels.DashboardDto admin() { return dashboards.admin(); }
}
