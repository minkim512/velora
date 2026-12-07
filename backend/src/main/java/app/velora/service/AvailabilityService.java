package app.velora.service;

import app.velora.config.ApiException;
import app.velora.config.MarketTime;
import app.velora.domain.Booking;
import app.velora.domain.Professional;
import app.velora.domain.ServiceItem;
import app.velora.domain.WorkingHours;
import app.velora.repo.BookingRepository;
import app.velora.repo.ProfessionalRepository;
import app.velora.repo.ServiceItemRepository;
import app.velora.repo.WorkingHoursRepository;
import app.velora.web.Dtos.AvailabilityDto;
import app.velora.web.Dtos.SlotDto;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Computes bookable slots from working hours minus active bookings.
 * Slots start every 30 minutes, must fit the whole service before closing,
 * and must start at least one hour from now.
 */
@Service
public class AvailabilityService {
  public static final int STEP_MIN = 30;
  public static final Duration MIN_LEAD = Duration.ofHours(1);
  private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("h:mm a", Locale.US);

  private final WorkingHoursRepository hours;
  private final BookingRepository bookings;
  private final ServiceItemRepository services;
  private final ProfessionalRepository pros;
  private final MarketTime time;

  public AvailabilityService(WorkingHoursRepository hours, BookingRepository bookings, ServiceItemRepository services,
                             ProfessionalRepository pros, MarketTime time) {
    this.hours = hours;
    this.bookings = bookings;
    this.services = services;
    this.pros = pros;
    this.time = time;
  }

  /** Slots for one professional, or for "any professional" when professionalId is null. */
  @Transactional(readOnly = true)
  public AvailabilityDto slots(Long serviceId, Long professionalId, LocalDate date) {
    ServiceItem service = services.findById(serviceId).orElseThrow(() -> ApiException.notFound("Service"));
    List<Professional> candidates;
    if (professionalId != null) {
      Professional p = pros.findById(professionalId).orElseThrow(() -> ApiException.notFound("Professional"));
      if (p.getServices().stream().noneMatch(s -> s.getId().equals(serviceId))) {
        throw ApiException.badRequest("SERVICE_NOT_OFFERED", p.getDisplayName() + " doesn't offer this service");
      }
      candidates = List.of(p);
    } else {
      candidates = pros.findActiveForService(serviceId);
    }
    // label → first professional free at that time
    Map<ZonedDateTime, Long> free = new TreeMap<>();
    Set<ZonedDateTime> all = new TreeSet<>();
    for (Professional p : candidates) {
      for (var e : slotsFor(p, service, date).entrySet()) {
        all.add(e.getKey());
        if (e.getValue()) free.putIfAbsent(e.getKey(), p.getId());
      }
    }
    List<SlotDto> out = new ArrayList<>();
    for (ZonedDateTime start : all) {
      int discount = Pricing.discountCents(service.getPriceCents(), start);
      Long proId = free.get(start);
      out.add(new SlotDto(start.toInstant(), start.format(LABEL), proId != null, discount > 0, service.getPriceCents(),
          discount, proId));
    }
    return new AvailabilityDto(date, serviceId, professionalId, out);
  }

  /** Map of slot start → bookable, for a single professional and day. */
  public Map<ZonedDateTime, Boolean> slotsFor(Professional pro, ServiceItem service, LocalDate date) {
    Map<ZonedDateTime, Boolean> result = new LinkedHashMap<>();
    Optional<WorkingHours> wh = hours.findByProfessionalIdAndDayOfWeek(pro.getId(), date.getDayOfWeek().getValue());
    if (wh.isEmpty() || !wh.get().isActive()) return result;
    ZoneId zone = time.zone();
    ZonedDateTime open = date.atTime(wh.get().getStartTime()).atZone(zone);
    ZonedDateTime close = date.atTime(wh.get().getEndTime()).atZone(zone);
    Duration len = Duration.ofMinutes(service.getDurationMin());
    List<Booking> taken = bookings.findActiveOverlapping(pro.getId(), open.toInstant(), close.toInstant());
    Instant earliest = Instant.now().plus(MIN_LEAD);
    for (ZonedDateTime s = open; !s.plus(len).isAfter(close); s = s.plusMinutes(STEP_MIN)) {
      Instant a = s.toInstant();
      Instant b = s.plus(len).toInstant();
      boolean clash = taken.stream().anyMatch(x -> x.getStartAt().isBefore(b) && x.getEndAt().isAfter(a));
      result.put(s, !clash && a.isAfter(earliest));
    }
    return result;
  }

  /** True when [start, start+duration) is inside the professional's hours for that day and on the 30-min grid. */
  public boolean withinHours(Professional pro, ServiceItem service, ZonedDateTime start) {
    Optional<WorkingHours> wh = hours.findByProfessionalIdAndDayOfWeek(pro.getId(), start.getDayOfWeek().getValue());
    if (wh.isEmpty() || !wh.get().isActive()) return false;
    LocalTime s = start.toLocalTime();
    LocalTime e = s.plusMinutes(service.getDurationMin());
    boolean onGrid = s.getMinute() % STEP_MIN == 0 && s.getSecond() == 0;
    return onGrid && !s.isBefore(wh.get().getStartTime()) && !e.isAfter(wh.get().getEndTime()) && e.isAfter(s);
  }
}
