package com.yatrasetu.repository;

import com.yatrasetu.domain.entity.UserEntity;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<UserEntity, UUID> {
    Optional<UserEntity> findByEmailIgnoreCaseAndDeletedAtIsNull(String email);
    boolean existsByEmailIgnoreCase(String email);
    Optional<UserEntity> findByEmailVerificationTokenHashAndDeletedAtIsNull(String hash);
    Optional<UserEntity> findByPasswordResetTokenHashAndDeletedAtIsNull(String hash);

    long countByDeletedAtIsNull();
    long countByActiveTrueAndDeletedAtIsNull();

    @Query("""
           SELECT u FROM UserEntity u
           WHERE u.deletedAt IS NULL
             AND (LOWER(u.email) LIKE :pattern OR LOWER(u.displayName) LIKE :pattern)
           ORDER BY u.createdAt DESC
           """)
    Page<UserEntity> searchUsers(@Param("pattern") String pattern, Pageable pageable);
}
