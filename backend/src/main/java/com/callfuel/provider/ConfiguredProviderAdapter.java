package com.callfuel.provider;

public abstract class ConfiguredProviderAdapter implements ProviderAdapter {
    private final String code;
    private final ProviderConfigurationStore configurations;
    protected ConfiguredProviderAdapter(String code, ProviderConfigurationStore configurations) {
        this.code = code; this.configurations = configurations;
    }
    @Override public String code() { return code; }
    @Override public com.callfuel.config.AppProperties.ProviderConfig configuration() {
        return configurations.resolve(code);
    }
    @Override public String health() {
        return "MOCK".equalsIgnoreCase(configuration().getMode()) ? "MOCK"
                : "LIVE".equalsIgnoreCase(configuration().getMode()) ? "NOT_CONNECTED" : "DISABLED";
    }
}
