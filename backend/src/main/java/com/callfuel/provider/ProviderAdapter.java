package com.callfuel.provider;

import com.callfuel.config.AppProperties;

public interface ProviderAdapter {
    String code();
    AppProperties.ProviderConfig configuration();
    default String health() {
        return "MOCK".equalsIgnoreCase(configuration().getMode()) ? "MOCK" : "NOT_CONFIGURED";
    }
}
