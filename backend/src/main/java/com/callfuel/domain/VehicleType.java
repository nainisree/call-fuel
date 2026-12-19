package com.callfuel.domain;

import java.util.Locale;

public enum VehicleType {
    PETROL, DIESEL, CNG, ELECTRIC, HYBRID, TWO_WHEELER, CAR,
    PETROL_CAR, DIESEL_CAR, CNG_CAR, HYBRID_CAR,
    PETROL_TWO_WHEELER, ELECTRIC_TWO_WHEELER, ELECTRIC_FOUR_WHEELER;

    public static VehicleType parse(String raw) {
        String normalized = raw.trim().toUpperCase(Locale.ROOT).replace('-', '_').replace(' ', '_');
        normalized = switch (normalized) {
            case "EV", "ELECTRIC_VEHICLE" -> "ELECTRIC";
            case "BIKE", "SCOOTER", "2W" -> "TWO_WHEELER";
            default -> normalized;
        };
        return valueOf(normalized);
    }

    public boolean supportsServiceCode(String serviceCode) {
        String code = serviceCode.toLowerCase(Locale.ROOT);
        return switch (this) {
            case PETROL, PETROL_CAR, PETROL_TWO_WHEELER -> code.equals("petrol");
            case DIESEL, DIESEL_CAR -> code.equals("diesel");
            case CNG, CNG_CAR -> code.equals("cng");
            case ELECTRIC, ELECTRIC_FOUR_WHEELER -> code.equals("ev-charging");
            case ELECTRIC_TWO_WHEELER, TWO_WHEELER -> code.equals("ev-charging") || code.equals("battery-swap");
            case HYBRID, HYBRID_CAR -> code.equals("petrol") || code.equals("diesel") || code.equals("ev-charging");
            case CAR -> code.equals("petrol") || code.equals("diesel") || code.equals("cng");
        };
    }
}
