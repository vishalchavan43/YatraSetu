package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.PilgrimageEventEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PilgrimageEventRepository extends JpaRepository<PilgrimageEventEntity, Long> {
    Optional<PilgrimageEventEntity> findBySlug(String slug);
    List<PilgrimageEventEntity> findByActiveTrueOrderByExpectedYearAscNameAsc();
}
