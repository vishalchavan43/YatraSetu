package com.yatrasetu.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "yatrasetu")
public record YatraSetuProperties(
        String environment,
        String publicBaseUrl,
        boolean seedSampleData,
        SecurityProps security,
        BootstrapAdminProps bootstrapAdmin,
        MailProps mail
) {
    public record SecurityProps(
            String jwtSecret,
            long accessExpirationSeconds,
            long refreshExpirationSeconds,
            boolean cookieSecure,
            String cookieSameSite,
            String cookieDomain,
            String corsAllowedOrigins,
            int authRateLimitPerMinute,
            int inviteRateLimitPerMinute
    ) {}

    public record BootstrapAdminProps(
            String email,
            String password,
            String displayName
    ) {}

    public record MailProps(
            boolean enabled,
            String from
    ) {}
}
