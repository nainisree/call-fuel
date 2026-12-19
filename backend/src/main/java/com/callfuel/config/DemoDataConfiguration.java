package com.callfuel.config;

import com.callfuel.domain.*;
import com.callfuel.repo.*;
import org.springframework.context.annotation.Profile;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;

@Configuration
@Profile({"demo", "test"})
public class DemoDataConfiguration {
    @Bean
    CommandLineRunner seedDemoData(ProviderRepository providers, ServiceTypeRepository services,
                                  StationRepository stations, UserRepository users, VehicleRepository vehicles,
                                  OutletStationAssignmentRepository assignments, PasswordEncoder passwords) {
        return args -> {
            if (providers.count() == 0) seedCatalog(providers, services);
            if (stations.count() == 0) seedStations(providers, services, stations);
            if (users.count() == 0) seedUsers(users, vehicles, passwords);
            if (assignments.count() == 0 && users.findByEmailIgnoreCase("outlet@example.in").isPresent())
                seedOutletAssignments(users, stations, assignments);
        };
    }

    private void seedCatalog(ProviderRepository providerRepo, ServiceTypeRepository serviceRepo) {
        Map<String, ProviderEntity> map = new LinkedHashMap<>();
        addProvider(providerRepo, map, "IOCL", "IndianOil", "FUEL");
        addProvider(providerRepo, map, "BPCL", "Bharat Petroleum", "FUEL");
        addProvider(providerRepo, map, "HPCL", "Hindustan Petroleum", "FUEL");
        addProvider(providerRepo, map, "NAYARA", "Nayara Energy", "FUEL");
        addProvider(providerRepo, map, "JIO-BP", "Jio-bp", "FUEL & EV");
        addProvider(providerRepo, map, "SHELL", "Shell", "FUEL & EV");
        addProvider(providerRepo, map, "EV", "EV Charging & Battery Swap", "EV");
        Map<String, ServiceTypeEntity> catalog = new HashMap<>();
        service(map.get("IOCL"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("IOCL"), serviceRepo, catalog, "diesel", "Diesel");
        service(map.get("IOCL"), serviceRepo, catalog, "cng", "CNG");
        service(map.get("BPCL"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("BPCL"), serviceRepo, catalog, "diesel", "Diesel");
        service(map.get("HPCL"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("HPCL"), serviceRepo, catalog, "diesel", "Diesel");
        service(map.get("NAYARA"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("NAYARA"), serviceRepo, catalog, "diesel", "Diesel");
        service(map.get("JIO-BP"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("JIO-BP"), serviceRepo, catalog, "ev-charging", "EV Charging");
        service(map.get("SHELL"), serviceRepo, catalog, "petrol", "Petrol");
        service(map.get("SHELL"), serviceRepo, catalog, "ev-charging", "EV Charging");
        service(map.get("EV"), serviceRepo, catalog, "ev-charging", "EV Charging");
        service(map.get("EV"), serviceRepo, catalog, "battery-swap", "Battery Swap");
    }

    private void seedStations(ProviderRepository providerRepo, ServiceTypeRepository serviceRepo,
                              StationRepository stationRepo) {
        Map<String, ProviderEntity> map = new HashMap<>();
        providerRepo.findAll().forEach(provider -> map.put(provider.code, provider));
        Map<String, ServiceTypeEntity> catalog = new HashMap<>();
        serviceRepo.findAll().forEach(service -> catalog.put(service.provider.code + ":" + service.code, service));
        station(stationRepo, map.get("IOCL"), catalog, "IndianOil Koramangala", "80 Feet Road", "Bengaluru", "Karnataka", 12.9352, 77.6245, "petrol", "diesel", "cng", "120.00");
        station(stationRepo, map.get("BPCL"), catalog, "BPCL Baner", "Baner Road", "Pune", "Maharashtra", 18.5590, 73.7868, "petrol", "diesel", "110.00");
        station(stationRepo, map.get("HPCL"), catalog, "HP Fuel Point", "Anna Salai", "Chennai", "Tamil Nadu", 13.0604, 80.2496, "petrol", "diesel", "107.00");
        station(stationRepo, map.get("NAYARA"), catalog, "Nayara Ahmedabad", "SG Highway", "Ahmedabad", "Gujarat", 23.0395, 72.5147, "petrol", "diesel", "106.00");
        station(stationRepo, map.get("JIO-BP"), catalog, "Jio-bp Mumbai Central", "Mahalaxmi", "Mumbai", "Maharashtra", 18.9810, 72.8258, "petrol", "ev-charging", "111.00");
        station(stationRepo, map.get("SHELL"), catalog, "Shell Hyderabad", "Gachibowli", "Hyderabad", "Telangana", 17.4401, 78.3489, "petrol", "ev-charging", "112.00");
        station(stationRepo, map.get("EV"), catalog, "EV Hub Bengaluru", "Whitefield Main Road", "Bengaluru", "Karnataka", 12.9698, 77.7500, "ev-charging", "battery-swap", "18.00");
        station(stationRepo, map.get("EV"), catalog, "EV Hub Delhi", "Connaught Place", "New Delhi", "Delhi", 28.6315, 77.2167, "ev-charging", "battery-swap", "20.00");
    }

    private void addProvider(ProviderRepository repo, Map<String, ProviderEntity> providers,
                             String code, String name, String category) {
        ProviderEntity p = new ProviderEntity(); p.code = code; p.name = name; p.category = category; p.active = true;
        providers.put(code, repo.save(p));
    }

    private void service(ProviderEntity provider, ServiceTypeRepository repo, Map<String, ServiceTypeEntity> all,
                         String code, String name) {
        ServiceTypeEntity s = new ServiceTypeEntity(); s.provider = provider; s.code = code; s.name = name;
        s = repo.save(s); all.put(provider.code + ":" + code, s);
    }

    private void station(StationRepository repo, ProviderEntity provider, Map<String, ServiceTypeEntity> services,
                         String name, String address, String city, String state, double lat, double lng,
                         String service1, String service2, String price) {
        station(repo, provider, services, name, address, city, state, lat, lng, service1, service2, null, price);
    }

    private void station(StationRepository repo, ProviderEntity provider, Map<String, ServiceTypeEntity> services,
                         String name, String address, String city, String state, double lat, double lng,
                         String service1, String service2, String service3, String price) {
        StationEntity s = new StationEntity(); s.provider = provider; s.name = name; s.address = address;
        s.city = city; s.state = state; s.latitude = lat; s.longitude = lng; s.available = true;
        s.operatingHours = "24 hours"; s.pricePerUnit = new BigDecimal(price); s.updatedAt = Instant.now();
        s.services.add(services.get(provider.code + ":" + service1));
        s.services.add(services.get(provider.code + ":" + service2));
        if (service3 != null) s.services.add(services.get(provider.code + ":" + service3));
        repo.save(s);
    }

    private void seedUsers(UserRepository users, VehicleRepository vehicles, PasswordEncoder passwords) {
        UserEntity consumer = user(users, passwords, "Demo Consumer", "consumer@example.in", Role.CONSUMER);
        user(users, passwords, "Demo Outlet", "outlet@example.in", Role.OUTLET);
        user(users, passwords, "Demo Internal", "internal@example.in", Role.INTERNAL);
        user(users, passwords, "Demo Admin", "admin@example.in", Role.SUPER_ADMIN);
        VehicleEntity car = new VehicleEntity(); car.user = consumer; car.type = VehicleType.ELECTRIC;
        car.make = "Tata"; car.model = "Nexon EV"; car.registrationNumber = "KA01EV1234"; car.createdAt = Instant.now();
        vehicles.save(car);
        VehicleEntity bike = new VehicleEntity(); bike.user = consumer; bike.type = VehicleType.TWO_WHEELER;
        bike.make = "Ather"; bike.model = "450X"; bike.registrationNumber = "KA03EV450X"; bike.createdAt = Instant.now();
        vehicles.save(bike);
    }

    private void seedOutletAssignments(UserRepository users, StationRepository stations,
                                       OutletStationAssignmentRepository assignments) {
        UserEntity outlet = users.findByEmailIgnoreCase("outlet@example.in").orElseThrow();
        for (String stationName : List.of("IndianOil Koramangala", "EV Hub Bengaluru")) {
            StationEntity station = stations.findByName(stationName).orElseThrow();
            OutletStationAssignmentEntity assignment = new OutletStationAssignmentEntity();
            assignment.outlet = outlet;
            assignment.station = station;
            assignments.save(assignment);
        }
    }

    private UserEntity user(UserRepository users, PasswordEncoder passwords, String name, String email, Role role) {
        return users.save(new UserEntity(name, email, passwords.encode("DemoPass123!"), role));
    }
}
