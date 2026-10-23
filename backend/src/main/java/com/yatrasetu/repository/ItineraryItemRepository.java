package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.ItineraryItemEntity;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ItineraryItemRepository extends JpaRepository<ItineraryItemEntity, Long> {
    List<ItineraryItemEntity> findByGroupIdOrderByActivityDateAscSortOrderAscStartTimeAsc(UUID groupId);
    List<ItineraryItemEntity> findByGroupIdInOrderByActivityDateAscSortOrderAscStartTimeAsc(Collection<UUID> groupIds);
    Optional<ItineraryItemEntity> findByIdAndGroupId(Long id, UUID groupId);
}
