package com.yatrasetu.security;

import com.yatrasetu.domain.entity.UserEntity;
import com.yatrasetu.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Set<String> SAFE_METHODS = Set.of("GET", "HEAD", "OPTIONS", "TRACE");
    private static final Set<String> CSRF_EXEMPT_PATHS = Set.of(
            "/api/v1/auth/login",
            "/api/v1/auth/register",
            "/api/v1/auth/refresh",
            "/api/v1/auth/logout",
            "/api/v1/auth/forgot-password",
            "/api/v1/auth/reset-password",
            "/api/v1/auth/verify-email"
    );

    private final JwtTokenService jwtTokenService;
    private final UserRepository userRepository;
    private final CookieTokenHelper cookieTokenHelper;

    public JwtAuthenticationFilter(
            JwtTokenService jwtTokenService,
            UserRepository userRepository,
            CookieTokenHelper cookieTokenHelper) {
        this.jwtTokenService = jwtTokenService;
        this.userRepository = userRepository;
        this.cookieTokenHelper = cookieTokenHelper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        String bearerHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        boolean usedCookieToken = false;
        String token = null;

        if (bearerHeader != null && bearerHeader.startsWith("Bearer ") && bearerHeader.length() > 7) {
            token = bearerHeader.substring(7).trim();
        } else {
            token = cookieTokenHelper.readCookie(request, CookieTokenHelper.ACCESS_COOKIE);
            usedCookieToken = (token != null);
        }

        if (usedCookieToken
                && !SAFE_METHODS.contains(request.getMethod())
                && !CSRF_EXEMPT_PATHS.contains(request.getRequestURI())) {
            String xsrfCookie = cookieTokenHelper.readCookie(request, CookieTokenHelper.XSRF_COOKIE);
            String xsrfHeader = request.getHeader(CookieTokenHelper.XSRF_HEADER);
            if (xsrfCookie == null || !xsrfCookie.equals(xsrfHeader)) {
                response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"status\":403,\"code\":\"CSRF_INVALID\",\"message\":\"Missing or invalid CSRF token.\"}");
                return;
            }
        }

        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                JwtTokenService.ParsedAccessToken parsed = jwtTokenService.parseAccessToken(token);
                UserEntity user = userRepository.findById(parsed.userId()).orElse(null);
                if (user != null
                        && user.isActive()
                        && user.getDeletedAt() == null
                        && user.getTokenVersion() == parsed.tokenVersion()) {
                    YatraUserPrincipal principal = YatraUserPrincipal.from(user);
                    var auth = new UsernamePasswordAuthenticationToken(
                            principal, null, principal.authorities());
                    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(auth);
                }
            } catch (Exception ignored) {
                // Invalid or expired JWT — proceed unauthenticated so public endpoints continue working
                // and protected endpoints cleanly return 401.
            }
        }

        filterChain.doFilter(request, response);
    }
}
