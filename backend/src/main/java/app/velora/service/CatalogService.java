package app.velora.service;

import app.velora.config.ApiException;
import app.velora.domain.Enums.ProStatus;
import app.velora.domain.ServiceItem;
import app.velora.domain.Venue;
import app.velora.repo.ProfessionalRepository;
import app.velora.repo.ServiceItemRepository;
import app.velora.repo.VenueRepository;
import app.velora.web.Dtos.VenueDetail;
import app.velora.web.Dtos.VenueSummary;
import app.velora.web.Mapper;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CatalogService {
  public static final List<String> CATEGORIES = List.of("Hair", "Nails", "Makeup", "Facials", "Brows & lashes", "Massage", "Barber");

  private final VenueRepository venues;
  private final ServiceItemRepository services;
  private final ProfessionalRepository pros;
  private final Mapper map;

  public CatalogService(VenueRepository venues, ServiceItemRepository services, ProfessionalRepository pros, Mapper map) {
    this.venues = venues;
    this.services = services;
    this.pros = pros;
    this.map = map;
  }

  @Transactional(readOnly = true)
  public List<VenueSummary> search(String q, String category) {
    String query = q == null || q.isBlank() ? null : q.trim();
    String cat = category == null || category.isBlank() ? null : category.trim();
    return venues.search(query, cat).stream()
        .map(v -> map.venue(v, services.findByVenueIdAndActiveTrueOrderByPriceCentsDesc(v.getId())))
        .toList();
  }

  @Transactional(readOnly = true)
  public VenueDetail detail(Long id) {
    Venue v = venues.findById(id).orElseThrow(() -> ApiException.notFound("Venue"));
    List<ServiceItem> menu = services.findByVenueIdAndActiveTrueOrderByPriceCentsDesc(id);
    return new VenueDetail(map.venue(v, menu), v.getDescription(), v.getOpenTime().toString(), v.getLat(), v.getLng(),
        menu.stream().map(map::service).toList(),
        pros.findByVenueIdAndStatus(id, ProStatus.ACTIVE).stream().map(map::pro).toList());
  }
}
