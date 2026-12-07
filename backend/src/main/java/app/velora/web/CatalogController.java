package app.velora.web;

import app.velora.service.AvailabilityService;
import app.velora.service.CatalogService;
import app.velora.web.Dtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

@RestController
@Tag(name = "Catalog")
public class CatalogController {
  private final CatalogService catalog;
  private final AvailabilityService availability;

  public CatalogController(CatalogService catalog, AvailabilityService availability) {
    this.catalog = catalog;
    this.availability = availability;
  }

  @GetMapping("/api/categories")
  public List<String> categories() {
    return CatalogService.CATEGORIES;
  }

  @GetMapping("/api/venues")
  public List<VenueSummary> venues(@RequestParam(required = false) String q, @RequestParam(required = false) String category) {
    return catalog.search(q, category);
  }

  @GetMapping("/api/venues/{id}")
  public VenueDetail venue(@PathVariable Long id) {
    return catalog.detail(id);
  }

  /** Open slots for a service on a date; omit professionalId for "any professional". */
  @GetMapping("/api/venues/{id}/availability")
  public AvailabilityDto availability(@PathVariable Long id, @RequestParam Long serviceId,
                                      @RequestParam(required = false) Long professionalId,
                                      @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
    return availability.slots(serviceId, professionalId, date);
  }
}
