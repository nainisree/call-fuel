package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class EvNetworkAdapter extends ConfiguredProviderAdapter { public EvNetworkAdapter(ProviderConfigurationStore c) { super("EV", c); } }
