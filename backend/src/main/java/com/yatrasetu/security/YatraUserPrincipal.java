package com.yatrasetu.security;

import com.yatrasetu.domain.entity.UserEntity;
import com.yatrasetu.exception.ApiException;
import java.util.Collection;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

public record YatraUserPrincipal(
        UUID id,
        String email,
        String displayName,
        Set<String> roleNames,
        Collection<? extends GrantedAuthority> authorities
) {
    public static YatraUserPrincipal from(UserEntity user) {
        Set<String> roles = user.getRoles().stream()
                .map(r -> r.getName())
                .collect(Collectors.toUnmodifiableSet());
        var authorities = roles.stream()
                .map(SimpleGrantedAuthority::new)
                .toList();
        return new YatraUserPrincipal(user.getId(), user.getEmail(), user.getDisplayName(), roles, authorities);
    }

    public boolean isAdmin() {
        return roleNames.contains("ROLE_ADMIN");
    }

    public static YatraUserPrincipal requireCurrent() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof YatraUserPrincipal principal)) {
            throw ApiException.unauthorized("Please sign in to continue.");
        }
        return principal;
    }

    public static YatraUserPrincipal optionalCurrent() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof YatraUserPrincipal principal) {
            return principal;
        }
        return null;
    }
}
