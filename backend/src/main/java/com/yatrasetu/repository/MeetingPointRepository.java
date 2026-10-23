package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.MeetingPointEntity;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MeetingPointRepository extends JpaRepository<MeetingPointEntity, Long> {
    List<MeetingPointEntity> findByGroupIdOrderByMeetingDateAscMeetingTimeAscIdAsc(UUID groupId);
    Optional<MeetingPointEntity> findByIdAndGroupId(Long id, UUID groupId);
}
