package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.AnnouncementEntity;
import com.yatrasetu.domain.enums.DomainEnums.AnnouncementCategory;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AnnouncementRepository extends JpaRepository<AnnouncementEntity, Long> {
    long countByPublicationStatus(PublicationStatus status);

    @Query("""
           SELECT a FROM AnnouncementEntity a
           WHERE a.publicationStatus = 'PUBLISHED'
             AND (a.expirationDate IS NULL OR a.expirationDate > :now)
             AND (:filterByCategory = false OR a.category = :category)
             AND (LOWER(a.title) LIKE :pattern OR LOWER(a.content) LIKE :pattern OR LOWER(a.sourceName) LIKE :pattern)
           ORDER BY COALESCE(a.publicationDate, a.createdAt) DESC
           """)
    Page<AnnouncementEntity> searchPublishedActive(
            @Param("pattern") String pattern,
            @Param("filterByCategory") boolean filterByCategory,
            @Param("category") AnnouncementCategory category,
            @Param("now") Instant now,
            Pageable pageable);

    @Query("""
           SELECT a FROM AnnouncementEntity a
           WHERE (LOWER(a.title) LIKE :pattern OR LOWER(a.sourceName) LIKE :pattern)
           ORDER BY a.updatedAt DESC
           """)
    Page<AnnouncementEntity> searchAllForAdmin(@Param("pattern") String pattern, Pageable pageable);
}
