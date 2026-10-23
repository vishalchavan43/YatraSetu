package com.yatrasetu.service;

import com.yatrasetu.domain.entity.RoleEntity;
import com.yatrasetu.domain.entity.UserEntity;
import com.yatrasetu.domain.entity.UserProfileEntity;
import com.yatrasetu.dto.AuthDtos.UpdateProfileRequest;
import com.yatrasetu.dto.AuthDtos.UserProfileDto;
import com.yatrasetu.exception.ApiException;
import com.yatrasetu.repository.UserProfileRepository;
import com.yatrasetu.repository.UserRepository;
import java.time.Instant;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    private final UserRepository userRepository;
    private final UserProfileRepository profileRepository;

    public ProfileService(UserRepository userRepository, UserProfileRepository profileRepository) {
        this.userRepository = userRepository;
        this.profileRepository = profileRepository;
    }

    @Transactional
    public UserProfileDto getProfile(UUID userId) {
        UserEntity user = userRepository.findById(userId)
                .filter(u -> u.isActive() && u.getDeletedAt() == null)
                .orElseThrow(() -> ApiException.unauthorized("Account not found."));
        UserProfileEntity profile = profileRepository.findById(userId).orElseGet(() -> {
            UserProfileEntity created = new UserProfileEntity();
            created.setUserId(userId);
            return profileRepository.save(created);
        });
        return toDto(user, profile);
    }

    @Transactional
    public UserProfileDto updateProfile(UUID userId, UpdateProfileRequest req) {
        UserEntity user = userRepository.findById(userId)
                .filter(u -> u.isActive() && u.getDeletedAt() == null)
                .orElseThrow(() -> ApiException.unauthorized("Account not found."));
        user.setDisplayName(req.displayName().trim());
        if (req.preferredLanguage() != null) {
            user.setPreferredLanguage(req.preferredLanguage());
        }
        user.setUpdatedAt(Instant.now());
        userRepository.save(user);

        UserProfileEntity profile = profileRepository.findById(userId).orElseGet(() -> {
            UserProfileEntity created = new UserProfileEntity();
            created.setUserId(userId);
            return created;
        });
        profile.setHomeCity(trimToNull(req.homeCity()));
        profile.setHomeState(trimToNull(req.homeState()));
        profile.setEmergencyNote(trimToNull(req.emergencyNote()));
        profile.setDietaryNotes(trimToNull(req.dietaryNotes()));
        profile.setMobilityAccessibilityNeeds(trimToNull(req.mobilityAccessibilityNeeds()));
        profile.setShareContactWithOrganizers(req.shareContactWithOrganizers());
        profile.setOptionalContactPhone(trimToNull(req.optionalContactPhone()));
        profile.setDefaultAccompanyingCount(req.defaultAccompanyingCount());
        profile.setUpdatedAt(Instant.now());
        profileRepository.save(profile);

        return toDto(user, profile);
    }

    private static String trimToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }

    private static UserProfileDto toDto(UserEntity u, UserProfileEntity p) {
        return new UserProfileDto(
                u.getId(),
                u.getEmail(),
                u.getDisplayName(),
                u.getPreferredLanguage(),
                u.isEmailVerified(),
                u.getRoles().stream().map(RoleEntity::getName).collect(Collectors.toSet()),
                p.getHomeCity(),
                p.getHomeState(),
                p.getEmergencyNote(),
                p.getDietaryNotes(),
                p.getMobilityAccessibilityNeeds(),
                p.isShareContactWithOrganizers(),
                p.getOptionalContactPhone(),
                p.getDefaultAccompanyingCount(),
                p.getUpdatedAt()
        );
    }
}
