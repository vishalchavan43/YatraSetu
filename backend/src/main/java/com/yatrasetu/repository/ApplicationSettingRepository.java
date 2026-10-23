package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.ApplicationSettingEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApplicationSettingRepository extends JpaRepository<ApplicationSettingEntity, String> {
    List<ApplicationSettingEntity> findByPublicVisibleTrueOrderBySettingKeyAsc();
    List<ApplicationSettingEntity> findAllByOrderByCategoryAscSettingKeyAsc();
}
