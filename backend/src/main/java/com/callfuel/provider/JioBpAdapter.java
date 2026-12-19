package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class JioBpAdapter extends ConfiguredProviderAdapter { public JioBpAdapter(ProviderConfigurationStore c) { super("JIO-BP", c); } }
