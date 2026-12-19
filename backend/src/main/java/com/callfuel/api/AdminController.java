package com.callfuel.api;

import com.callfuel.service.DashboardService;
import com.callfuel.domain.UserEntity;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin/providers")
@PreAuthorize("hasRole('SUPER_ADMIN')")
public class AdminController {
    private final DashboardService dashboards;
    public AdminController(DashboardService dashboards) { this.dashboards = dashboards; }

    @GetMapping
    public List<ApiModels.AdminProviderDto> listing() { return dashboards.adminProviders(); }

    @GetMapping("/health")
    public List<ApiModels.ProviderDto> health() { return dashboards.admin().providerHealth(); }

    @GetMapping("/configuration")
    public List<ApiModels.ProviderConfiguration> configuration() { return dashboards.configurations(); }

    @PutMapping("/{code}/configuration")
    public ApiModels.ProviderConfiguration update(@AuthenticationPrincipal UserEntity actor, @PathVariable String code,
             @Valid @RequestBody ApiModels.ProviderConfigurationRequest request) {
        return dashboards.updateConfiguration(code, request, actor);
    }

    @PutMapping("/{code}")
    public ApiModels.ProviderConfiguration updateAtProviderPath(@AuthenticationPrincipal UserEntity actor,
             @PathVariable String code,
             @Valid @RequestBody ApiModels.ProviderConfigurationRequest request) {
        return dashboards.updateConfiguration(code, request, actor);
    }
}
