package app.velora.repo;

import app.velora.domain.Payout;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PayoutRepository extends JpaRepository<Payout, Long> {
  List<Payout> findTop10ByProfessionalIdOrderByCreatedAtDesc(Long proId);
}
