package app.velora.service;

import app.velora.config.ApiException;
import app.velora.config.MarketTime;
import app.velora.domain.*;
import app.velora.domain.Enums.BookingStatus;
import app.velora.domain.Enums.PaymentStatus;
import app.velora.domain.Enums.ProStatus;
import app.velora.repo.*;
import app.velora.web.Dtos.BookingDto;
import app.velora.web.Dtos.CreateBookingRequest;
import app.velora.web.Dtos.ReviewRequest;
import app.velora.web.Mapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BookingService {
  private static final Logger log = LoggerFactory.getLogger(BookingService.class);

  private final BookingRepository bookings;
  private final ProfessionalRepository pros;
  private final ServiceItemRepository services;
  private final UserRepository users;
  private final ReviewRepository reviews;
  private final VenueRepository venues;
  private final AvailabilityService availability;
  private final PaymentGateway payments;
  private final MarketTime time;
  private final Mapper map;
  private final int freeHours;
  private final int lateFeePercent;

  public BookingService(BookingRepository bookings, ProfessionalRepository pros, ServiceItemRepository services,
                        UserRepository users, ReviewRepository reviews, VenueRepository venues,
                        AvailabilityService availability, PaymentGateway payments, MarketTime time, Mapper map,
                        @Value("${app.cancellation.free-hours}") int freeHours,
                        @Value("${app.cancellation.late-fee-percent}") int lateFeePercent) {
    this.bookings = bookings;
    this.pros = pros;
    this.services = services;
    this.users = users;
    this.reviews = reviews;
    this.venues = venues;
    this.availability = availability;
    this.payments = payments;
    this.time = time;
    this.map = map;
    this.freeHours = freeHours;
    this.lateFeePercent = lateFeePercent;
  }

  /**
   * Creates a booking. Concurrency: the professional row is locked (SELECT … FOR UPDATE) before the
   * overlap check, so two requests for the same calendar are serialized; the database exclusion
   * constraint no_double_booking guarantees the invariant even if this code path is bypassed.
   */
  @Transactional
  public BookingDto create(Long customerId, CreateBookingRequest req) {
    User customer = users.findById(customerId).orElseThrow(() -> ApiException.notFound("Customer"));
    ServiceItem service = services.findById(req.serviceId()).filter(ServiceItem::isActive)
        .orElseThrow(() -> ApiException.notFound("Service"));
    ZonedDateTime start = req.start().atZone(time.zone());
    Instant startAt = start.toInstant();
    Instant endAt = startAt.plus(Duration.ofMinutes(service.getDurationMin()));
    if (startAt.isBefore(Instant.now().plus(AvailabilityService.MIN_LEAD))) {
      throw ApiException.badRequest("TOO_LATE", "Bookings must start at least 1 hour from now.");
    }

    Long proId = req.professionalId() != null ? req.professionalId() : pickAnyFree(service, start);
    Professional pro = pros.lockById(proId).orElseThrow(() -> ApiException.notFound("Professional"));
    if (pro.getStatus() != ProStatus.ACTIVE) throw ApiException.badRequest("PRO_UNAVAILABLE", "This professional isn't taking bookings.");
    if (pro.getServices().stream().noneMatch(s -> s.getId().equals(service.getId()))) {
      throw ApiException.badRequest("SERVICE_NOT_OFFERED", pro.getDisplayName() + " doesn't offer this service.");
    }
    if (!availability.withinHours(pro, service, start)) {
      throw ApiException.badRequest("OUTSIDE_HOURS", "That time is outside " + pro.getDisplayName() + "'s working hours.");
    }
    if (!bookings.findActiveOverlapping(pro.getId(), startAt, endAt).isEmpty()) {
      throw ApiException.conflict("SLOT_TAKEN", "That time was just booked by someone else. Please pick another slot.");
    }

    int discount = Pricing.discountCents(service.getPriceCents(), start);
    Booking b = new Booking();
    b.setCode("VL-" + bookings.nextCode());
    b.setCustomer(customer);
    b.setProfessional(pro);
    b.setVenue(service.getVenue());
    b.setService(service);
    b.setStartAt(startAt);
    b.setEndAt(endAt);
    b.setPriceCents(service.getPriceCents());
    b.setDiscountCents(discount);
    b.setNote(req.note());
    boolean returning = bookings.existsByCustomerIdAndProfessionalIdAndStatus(customerId, pro.getId(), BookingStatus.COMPLETED);
    b.setStatus(returning && pro.isAutoAcceptReturning() ? BookingStatus.CONFIRMED : BookingStatus.PENDING);
    b.setPaymentRef(payments.authorize(customerId, b.totalCents(), req.paymentMethod()));
    b.setPaymentStatus(PaymentStatus.AUTHORIZED);
    bookings.saveAndFlush(b);
    log.info("booking {} created for pro {} at {} ({})", b.getCode(), pro.getId(), startAt, b.getStatus());
    return map.booking(b);
  }

  private Long pickAnyFree(ServiceItem service, ZonedDateTime start) {
    for (Professional p : pros.findActiveForService(service.getId())) {
      Boolean free = availability.slotsFor(p, service, start.toLocalDate()).get(start);
      if (Boolean.TRUE.equals(free)) return p.getId();
    }
    throw ApiException.conflict("SLOT_TAKEN", "No professional is free at that time. Please pick another slot.");
  }

  @Transactional(readOnly = true)
  public List<BookingDto> mine(Long customerId) {
    return bookings.findByCustomerIdOrderByStartAtDesc(customerId).stream().map(map::booking).toList();
  }

  @Transactional(readOnly = true)
  public BookingDto get(Long userId, Long bookingId, boolean admin) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
    boolean owner = b.getCustomer().getId().equals(userId) || b.getProfessional().getUser().getId().equals(userId);
    if (!owner && !admin) throw ApiException.forbidden("Not your booking");
    return map.booking(b);
  }

  /** Free cancellation until {@code free-hours} before start; later cancellations keep a late fee. */
  @Transactional
  public BookingDto cancelByCustomer(Long customerId, Long bookingId) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
    if (!b.getCustomer().getId().equals(customerId)) throw ApiException.forbidden("Not your booking");
    if (!b.getStatus().isActive()) throw ApiException.conflict("NOT_CANCELLABLE", "This booking can no longer be cancelled.");
    if (!b.getStartAt().isAfter(Instant.now())) throw ApiException.conflict("ALREADY_STARTED", "This appointment has already started.");
    boolean free = Instant.now().isBefore(b.getStartAt().minus(Duration.ofHours(freeHours)));
    if (free || b.getStatus() == BookingStatus.PENDING) {
      payments.voidAuthorization(b.getPaymentRef());
      b.setPaymentStatus(PaymentStatus.VOIDED);
    } else {
      int fee = Math.round(b.totalCents() * lateFeePercent / 100f);
      payments.capture(b.getPaymentRef(), fee);
      b.setCancellationFeeCents(fee);
      b.setPaymentStatus(PaymentStatus.PARTIALLY_CAPTURED);
    }
    b.setStatus(BookingStatus.CANCELLED);
    return map.booking(b);
  }

  @Transactional
  public BookingDto respond(Long proUserId, Long bookingId, boolean accept) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
    if (!b.getProfessional().getUser().getId().equals(proUserId)) throw ApiException.forbidden("Not your booking");
    if (b.getStatus() != BookingStatus.PENDING) throw ApiException.conflict("ALREADY_HANDLED", "This request was already handled.");
    if (accept) {
      b.setStatus(BookingStatus.CONFIRMED);
    } else {
      b.setStatus(BookingStatus.DECLINED);
      payments.voidAuthorization(b.getPaymentRef());
      b.setPaymentStatus(PaymentStatus.VOIDED);
    }
    return map.booking(b);
  }

  @Transactional
  public BookingDto review(Long customerId, Long bookingId, ReviewRequest req) {
    Booking b = bookings.findById(bookingId).orElseThrow(() -> ApiException.notFound("Booking"));
    if (!b.getCustomer().getId().equals(customerId)) throw ApiException.forbidden("Not your booking");
    if (b.getStatus() != BookingStatus.COMPLETED) throw ApiException.conflict("NOT_COMPLETED", "You can review after the appointment.");
    if (reviews.existsByBookingId(bookingId)) throw ApiException.conflict("ALREADY_REVIEWED", "You already reviewed this booking.");
    Review r = new Review();
    r.setBooking(b);
    r.setRating(req.rating());
    r.setComment(req.comment());
    reviews.saveAndFlush(r);
    Professional p = b.getProfessional();
    p.setRating(round(reviews.avgForPro(p.getId())));
    p.setReviewCount((int) reviews.countForPro(p.getId()));
    Venue v = b.getVenue();
    v.setRating(round(reviews.avgForVenue(v.getId())));
    v.setReviewCount((int) reviews.countForVenue(v.getId()));
    venues.save(v);
    return map.booking(b);
  }

  private static BigDecimal round(Double avg) {
    return BigDecimal.valueOf(avg == null ? 0 : avg).setScale(1, RoundingMode.HALF_UP);
  }

  /** Every 10 minutes: confirmed appointments that have ended are completed and their payment captured. */
  @Scheduled(fixedDelay = 600_000, initialDelay = 30_000)
  @Transactional
  public void completeFinished() {
    for (Booking b : bookings.findByStatusAndEndAtBefore(BookingStatus.CONFIRMED, Instant.now())) {
      payments.capture(b.getPaymentRef(), b.totalCents());
      b.setStatus(BookingStatus.COMPLETED);
      b.setPaymentStatus(PaymentStatus.CAPTURED);
    }
    for (Booking b : bookings.findByStatusAndEndAtBefore(BookingStatus.PENDING, Instant.now())) {
      payments.voidAuthorization(b.getPaymentRef());
      b.setStatus(BookingStatus.DECLINED);
      b.setPaymentStatus(PaymentStatus.VOIDED);
    }
  }
}
