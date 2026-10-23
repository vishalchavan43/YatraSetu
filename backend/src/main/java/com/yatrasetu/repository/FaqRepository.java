package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.FaqEntity;
import com.yatrasetu.domain.enums.DomainEnums.PublicationStatus;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FaqRepository extends JpaRepository<FaqEntity, Long> {
    long countByPublicationStatus(PublicationStatus status);

    @Query("""
           SELECT f FROM FaqEntity f
           WHERE f.publicationStatus = 'PUBLISHED'
             AND (:category = '' OR LOWER(f.category) = :category)
             AND (LOWER(f.question) LIKE :pattern OR LOWER(f.answer) LIKE :pattern)
           ORDER BY f.displayOrder ASC, f.id ASC
           """)
    List<FaqEntity> searchPublished(@Param("pattern") String pattern, @Param("category") String categoryLowerOrEmpty);

    @Query("""
           SELECT f FROM FaqEntity f
           WHERE (LOWER(f.question) LIKE :pattern OR LOWER(f.category) LIKE :pattern)
           ORDER BY f.displayOrder ASC, f.updatedAt DESC
           """)
    Page<FaqEntity> searchAllForAdmin(@Param("pattern") String pattern, Pageable pageable);
}
