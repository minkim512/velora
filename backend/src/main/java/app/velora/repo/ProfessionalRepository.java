package app.velora.repo;

import app.velora.domain.Enums.ProStatus;
import app.velora.domain.Professional;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProfessionalRepository extends JpaRepository<Professional, Long> {
  Optional<Professional> findByUserId(Long userId);

  List<Professional> findByVenueIdAndStatus(Long venueId, ProStatus status);

  List<Professional> findByStatusOrderByCreatedAtDesc(ProStatus status);

  long countByStatus(ProStatus status);

  @Query("select p from Professional p join p.services s where s.id = :serviceId and p.status = :status order by p.rating desc")
  List<Professional> findForService(@Param("serviceId") Long serviceId, @Param("status") ProStatus status);

  default List<Professional> findActiveForService(Long serviceId) {
    return findForService(serviceId, ProStatus.ACTIVE);
  }

  /** Row lock so two customers cannot race for the same professional's calendar. */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("select p from Professional p where p.id = :id")
  Optional<Professional> lockById(@Param("id") Long id);
}
