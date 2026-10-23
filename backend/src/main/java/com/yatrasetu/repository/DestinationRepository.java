package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.DestinationEntity;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DestinationRepository extends JpaRepository<DestinationEntity, Long> {
    Optional<DestinationEntity> findBySlugAndDeletedAtIsNull(String slug);
    Optional<DestinationEntity> findByIdAndDeletedAtIsNull(Long id);
    boolean existsBySlug(String slug);
    long countByPublicationStatusAndDeletedAtIsNull(PublicationStatus status);

    @Query("""
           SELECT d FROM DestinationEntity d
           WHERE d.deletedAt IS NULL
             AND d.publicationStatus = 'PUBLISHED'
             AND (:city = '' OR LOWER(d.city) = :city)
             AND (LOWER(d.name) LIKE :pattern
                  OR LOWER(d.summary) LIKE :pattern
                  OR LOWER(d.locationText) LIKE :pattern
                  OR LOWER(d.city) LIKE :pattern)
           ORDER BY d.name ASC
           """)
    Page<DestinationEntity> searchPublished(
            @Param("pattern") String pattern,
            @Param("city") String cityLowerOrEmpty,
            Pageable pageable);

    @Query("""
           SELECT d FROM DestinationEntity d
           WHERE d.deletedAt IS NULL
             AND (LOWER(d.name) LIKE :pattern OR LOWER(d.slug) LIKE :pattern OR LOWER(d.city) LIKE :pattern)
           ORDER BY d.updatedAt DESC
           """)
    Page<DestinationEntity> searchAllForAdmin(@Param("pattern") String pattern, Pageable pageable);

    List<DestinationEntity> findByPublicationStatusAndDeletedAtIsNullOrderByNameAsc(PublicationStatus status);
}
