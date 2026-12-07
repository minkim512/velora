package app.velora.repo;

import app.velora.domain.ServiceItem;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceItemRepository extends JpaRepository<ServiceItem, Long> {
  List<ServiceItem> findByVenueIdAndActiveTrueOrderByPriceCentsDesc(Long venueId);

  List<ServiceItem> findByVenueIdOrderByPriceCentsDesc(Long venueId);
}
