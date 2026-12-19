package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class IoclAdapter extends ConfiguredProviderAdapter { public IoclAdapter(ProviderConfigurationStore c) { super("IOCL", c); } }
