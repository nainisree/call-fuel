package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class HpclAdapter extends ConfiguredProviderAdapter { public HpclAdapter(ProviderConfigurationStore c) { super("HPCL", c); } }
