package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class BpclAdapter extends ConfiguredProviderAdapter { public BpclAdapter(ProviderConfigurationStore c) { super("BPCL", c); } }
