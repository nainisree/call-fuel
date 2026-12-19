package com.callfuel;

import com.callfuel.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class CallFuelApplication {
    public static void main(String[] args) {
        SpringApplication.run(CallFuelApplication.class, args);
    }
}
