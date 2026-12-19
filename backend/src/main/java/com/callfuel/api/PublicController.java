package com.callfuel.api;

import com.callfuel.service.CatalogService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicController {
    private final CatalogService catalog;
    public PublicController(CatalogService catalog) { this.catalog = catalog; }

    @GetMapping("/providers")
    public List<ApiModels.ProviderDto> providers() { return catalog.providers(); }

    @GetMapping("/services")
    public List<ApiModels.ServiceDto> services(@RequestParam(required = false) String providerId) {
        return catalog.services(providerId);
    }

    @GetMapping("/stations")
    public List<ApiModels.StationDto> stations(@RequestParam(required = false) String providerId,
            @RequestParam(required = false) String service, @RequestParam(required = false) String vehicle,
            @RequestParam(required = false) Double lat, @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double radiusKm) {
        return catalog.stations(providerId, service, vehicle, lat, lng, radiusKm);
    }
}
