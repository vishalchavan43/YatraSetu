package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.FacilityEntity;
import com.yatrasetu.domain.enums.DomainEnums.FacilityCategory;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FacilityRepository extends JpaRepository<FacilityEntity, Long> {
    Optional<FacilityEntity> findByIdAndDeletedAtIsNull(Long id);
    long countByPublicationStatusAndDeletedAtIsNull(PublicationStatus status);

    @Query("""
           SELECT f FROM FacilityEntity f
           WHERE f.deletedAt IS NULL
             AND f.publicationStatus = 'PUBLISHED'
             AND (:filterByCategory = false OR f.category = :category)
             AND (:city = '' OR LOWER(f.city) = :city)
             AND (:destinationId = -1L OR f.destinationId = :destinationId)
             AND (LOWER(f.name) LIKE :pattern
                  OR LOWER(f.description) LIKE :pattern
                  OR LOWER(f.addressText) LIKE :pattern
                  OR LOWER(f.city) LIKE :pattern)
           ORDER BY f.name ASC
           """)
    Page<FacilityEntity> searchPublished(
            @Param("pattern") String pattern,
            @Param("filterByCategory") boolean filterByCategory,
            @Param("category") FacilityCategory category,
            @Param("city") String cityLowerOrEmpty,
            @Param("destinationId") Long destinationIdOrMinusOne,
            Pageable pageable);

    List<FacilityEntity> findByDestinationIdAndPublicationStatusAndDeletedAtIsNullOrderByCategoryAscNameAsc(
            Long destinationId, PublicationStatus status);

    @Query("""
           SELECT f FROM FacilityEntity f
           WHERE f.deletedAt IS NULL
             AND (:filterByCategory = false OR f.category = :category)
             AND (LOWER(f.name) LIKE :pattern OR LOWER(f.city) LIKE :pattern OR LOWER(f.addressText) LIKE :pattern)
           ORDER BY f.updatedAt DESC
           """)
    Page<FacilityEntity> searchAllForAdmin(
            @Param("pattern") String pattern,
            @Param("filterByCategory") boolean filterByCategory,
            @Param("category") FacilityCategory category,
            Pageable pageable);
}
