package com.yatrasetu.security;

import com.yatrasetu.config.YatraSetuProperties;
import com.yatrasetu.domain.entity.UserEntity;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtTokenService {

    private final SecretKey signingKey;
    private final long accessExpirationSeconds;

    public JwtTokenService(YatraSetuProperties props) {
        byte[] raw = props.security().jwtSecret().getBytes(StandardCharsets.UTF_8);
        if (raw.length < 32) {
            try {
                raw = MessageDigest.getInstance("SHA-256").digest(raw);
            } catch (Exception e) {
                throw new IllegalStateException("Unable to derive signing key", e);
            }
        }
        this.signingKey = Keys.hmacShaKeyFor(raw);
        this.accessExpirationSeconds = props.security().accessExpirationSeconds();
    }

    public String createAccessToken(UserEntity user) {
        Instant now = Instant.now();
        Instant exp = now.plusSeconds(accessExpirationSeconds);
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("ver", user.getTokenVersion())
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(signingKey)
                .compact();
    }

    public ParsedAccessToken parseAccessToken(String jwt) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(jwt)
                .getPayload();
        UUID userId = UUID.fromString(claims.getSubject());
        Integer ver = claims.get("ver", Integer.class);
        return new ParsedAccessToken(userId, ver == null ? 0 : ver);
    }

    public long getAccessExpirationSeconds() {
        return accessExpirationSeconds;
    }

    public record ParsedAccessToken(UUID userId, int tokenVersion) {}
}
