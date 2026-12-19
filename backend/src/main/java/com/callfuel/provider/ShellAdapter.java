package com.callfuel.provider;
import org.springframework.stereotype.Component;
@Component public class ShellAdapter extends ConfiguredProviderAdapter { public ShellAdapter(ProviderConfigurationStore c) { super("SHELL", c); } }
