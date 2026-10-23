package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.PilgrimageGroupEntity;
import com.yatrasetu.domain.enums.DomainEnums.GroupStatus;
import com.yatrasetu.domain.enums.DomainEnums.ModerationStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PilgrimageGroupRepository extends JpaRepository<PilgrimageGroupEntity, UUID> {
    Optional<PilgrimageGroupEntity> findByIdAndDeletedAtIsNull(UUID id);
    Optional<PilgrimageGroupEntity> findByShareSlugAndShareEnabledTrueAndDeletedAtIsNull(String shareSlug);
    long countByCreatedByAndStatusAndDeletedAtIsNull(UUID createdBy, GroupStatus status);
    long countByStatusAndDeletedAtIsNull(GroupStatus status);

    @Query("""
           SELECT g FROM PilgrimageGroupEntity g
           WHERE g.deletedAt IS NULL
             AND (:filterModeration = false OR g.moderationStatus = :moderationStatus)
             AND (LOWER(g.name) LIKE :pattern OR LOWER(g.destinationLabel) LIKE :pattern)
           ORDER BY g.createdAt DESC
           """)
    Page<PilgrimageGroupEntity> searchForAdmin(
            @Param("pattern") String pattern,
            @Param("filterModeration") boolean filterModeration,
            @Param("moderationStatus") ModerationStatus moderationStatus,
            Pageable pageable);
}
