package com.yatrasetu.security;

import com.yatrasetu.config.YatraSetuProperties;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class CookieTokenHelper {

    public static final String ACCESS_COOKIE = "ys_access_token";
    public static final String REFRESH_COOKIE = "ys_refresh_token";
    public static final String XSRF_COOKIE = "XSRF-TOKEN";
    public static final String XSRF_HEADER = "X-XSRF-TOKEN";

    private final YatraSetuProperties props;

    public CookieTokenHelper(YatraSetuProperties props) {
        this.props = props;
    }

    public String writeAuthCookies(HttpServletResponse response, String accessToken, String rawRefreshToken) {
        String xsrfToken = TokenHashUtil.randomUrlSafeToken(24);
        var sec = props.security();

        addCookie(response, ACCESS_COOKIE, accessToken, Duration.ofSeconds(sec.accessExpirationSeconds()), true, "/api");
        addCookie(response, REFRESH_COOKIE, rawRefreshToken, Duration.ofSeconds(sec.refreshExpirationSeconds()), true, "/api/v1/auth");
        addCookie(response, XSRF_COOKIE, xsrfToken, Duration.ofSeconds(sec.refreshExpirationSeconds()), false, "/");
        return xsrfToken;
    }

    public void clearAuthCookies(HttpServletResponse response) {
        addCookie(response, ACCESS_COOKIE, "", Duration.ZERO, true, "/api");
        addCookie(response, REFRESH_COOKIE, "", Duration.ZERO, true, "/api/v1/auth");
        addCookie(response, XSRF_COOKIE, "", Duration.ZERO, false, "/");
    }

    private void addCookie(HttpServletResponse response, String name, String value, Duration maxAge, boolean httpOnly, String path) {
        var sec = props.security();
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
                .httpOnly(httpOnly)
                .secure(sec.cookieSecure())
                .path(path)
                .maxAge(maxAge)
                .sameSite(sec.cookieSameSite());
        if (sec.cookieDomain() != null && !sec.cookieDomain().isBlank()) {
            builder.domain(sec.cookieDomain().trim());
        }
        response.addHeader(HttpHeaders.SET_COOKIE, builder.build().toString());
    }

    public String readCookie(HttpServletRequest request, String cookieName) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) {
            return null;
        }
        for (Cookie cookie : cookies) {
            if (cookieName.equals(cookie.getName()) && cookie.getValue() != null && !cookie.getValue().isBlank()) {
                return cookie.getValue();
            }
        }
        return null;
    }
}
