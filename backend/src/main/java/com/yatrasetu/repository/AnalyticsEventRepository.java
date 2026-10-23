package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.AnalyticsEventEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AnalyticsEventRepository extends JpaRepository<AnalyticsEventEntity, Long> {
    @Query("SELECT a.eventType, COUNT(a) FROM AnalyticsEventEntity a GROUP BY a.eventType ORDER BY COUNT(a) DESC")
    List<Object[]> countGroupedByEventType();
}
