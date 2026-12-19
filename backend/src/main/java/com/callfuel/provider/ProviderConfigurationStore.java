package com.callfuel.provider;

import com.callfuel.config.AppProperties;
import com.callfuel.domain.ProviderConfigurationEntity;
import com.callfuel.domain.ProviderEntity;
import com.callfuel.domain.UserEntity;
import com.callfuel.repo.ProviderConfigurationRepository;
import com.callfuel.repo.ProviderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;

@Service
public class ProviderConfigurationStore {
    private final AppProperties properties;
    private final ProviderRepository providers;
    private final ProviderConfigurationRepository configurations;

    public ProviderConfigurationStore(AppProperties properties, ProviderRepository providers,
                                      ProviderConfigurationRepository configurations) {
        this.properties = properties;
        this.providers = providers;
        this.configurations = configurations;
    }

    @Transactional(readOnly = true)
    public AppProperties.ProviderConfig resolve(String code) {
        ProviderEntity provider = providers.findByCodeIgnoreCase(code).orElse(null);
        if (provider != null) {
            ProviderConfigurationEntity stored = configurations.findByProvider_Id(provider.id).orElse(null);
            if (stored != null) return fromEntity(stored);
        }
        return configuredEnvironmentValue(code);
    }

    @Transactional
    public AppProperties.ProviderConfig persist(ProviderEntity provider, String mode, String baseUrl,
                                                  int timeoutMs, String authMode, UserEntity updatedBy) {
        ProviderConfigurationEntity entity = configurations.findByProvider_Id(provider.id)
                .orElseGet(ProviderConfigurationEntity::new);
        entity.provider = provider;
        entity.integrationMode = mode;
        entity.baseUrl = baseUrl;
        entity.timeoutMs = timeoutMs;
        entity.authMode = authMode;
        entity.updatedBy = updatedBy;
        entity.updatedAt = Instant.now();
        return fromEntity(configurations.save(entity));
    }

    private AppProperties.ProviderConfig configuredEnvironmentValue(String code) {
        Map.Entry<String, AppProperties.ProviderConfig> match = properties.getProviders().entrySet().stream()
                .filter(entry -> entry.getKey().equalsIgnoreCase(code)).findFirst().orElse(null);
        return match == null ? new AppProperties.ProviderConfig() : match.getValue();
    }

    private AppProperties.ProviderConfig fromEntity(ProviderConfigurationEntity entity) {
        AppProperties.ProviderConfig result = new AppProperties.ProviderConfig();
        result.setMode(entity.integrationMode);
        result.setBaseUrl(entity.baseUrl);
        result.setTimeoutMs(entity.timeoutMs);
        result.setAuthMode(entity.authMode);
        return result;
    }
}
