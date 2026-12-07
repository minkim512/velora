package app.velora.repo;

import app.velora.domain.WorkingHours;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkingHoursRepository extends JpaRepository<WorkingHours, Long> {
  List<WorkingHours> findByProfessionalIdOrderByDayOfWeek(Long professionalId);

  Optional<WorkingHours> findByProfessionalIdAndDayOfWeek(Long professionalId, int dayOfWeek);
}
