package app.velora.web;

import app.velora.config.MarketTime;
import app.velora.repo.ReviewRepository;
import app.velora.domain.*;
import app.velora.domain.Enums.BookingStatus;
import app.velora.web.Dtos.*;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class Mapper {
  private final MarketTime time;
  private final int freeHours;
  private final ReviewRepository reviews;

  public Mapper(MarketTime time, @Value("${app.cancellation.free-hours}") int freeHours, ReviewRepository reviews) {
    this.time = time;
    this.freeHours = freeHours;
    this.reviews = reviews;
  }

  public UserDto user(User u, Long professionalId) {
    return new UserDto(u.getId(), u.getName(), u.getEmail(), u.getRole().name(), u.getAvatarUrl(), professionalId);
  }

  public ServiceDto service(ServiceItem s) {
    return new ServiceDto(s.getId(), s.getName(), s.getCategory(), s.getDurationMin(), s.getPriceCents(), s.getDescription());
  }

  public ProDto pro(Professional p) {
    return new ProDto(p.getId(), p.getDisplayName(), p.getTitle(), p.getAvatarUrl(), p.getRating(), p.getReviewCount(),
        p.getServices().stream().map(ServiceItem::getId).sorted().toList());
  }

  public VenueSummary venue(Venue v, List<ServiceItem> services) {
    int from = services.stream().mapToInt(ServiceItem::getPriceCents).min().orElse(0);
    LocalTime now = ZonedDateTime.now(time.zone()).toLocalTime();
    boolean open = !now.isBefore(v.getOpenTime()) && now.isBefore(v.getCloseTime());
    return new VenueSummary(v.getId(), v.getName(), v.getCategory(), v.getNeighborhood(), v.getCity(), v.getAddress(),
        v.getCoverUrl(), v.getRating(), v.getReviewCount(), from, v.isMobileService(), true, open,
        v.getCloseTime().toString());
  }

  public BookingDto booking(Booking b) {
    Instant now = Instant.now();
    Instant freeUntil = b.getStartAt().minus(Duration.ofHours(freeHours));
    boolean canCancel = b.getStatus().isActive() && b.getStartAt().isAfter(now);
    boolean canReview = b.getStatus() == BookingStatus.COMPLETED && !reviews.existsByBookingId(b.getId());
    Instant respondBy = b.getStatus() == BookingStatus.PENDING ? b.getCreatedAt().plus(Duration.ofHours(2)) : null;
    Professional p = b.getProfessional();
    User c = b.getCustomer();
    Venue v = b.getVenue();
    ServiceItem s = b.getService();
    return new BookingDto(b.getId(), b.getCode(), b.getStatus().name(), b.getPaymentStatus().name(), b.getStartAt(),
        b.getEndAt(),
        new Ref(v.getId(), v.getName(), v.getCoverUrl(), v.getAddress()),
        new Ref(s.getId(), s.getName(), null, s.getDurationMin() + " min"),
        new Ref(p.getId(), p.getDisplayName(), p.getAvatarUrl(), p.getTitle()),
        new Ref(c.getId(), c.getName(), c.getAvatarUrl(), null),
        b.getPriceCents(), b.getDiscountCents(), b.totalCents(), b.getCancellationFeeCents(), freeUntil, canCancel,
        canReview, b.getNote(), b.getCreatedAt(), respondBy);
  }
}
