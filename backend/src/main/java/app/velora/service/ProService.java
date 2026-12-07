package app.velora.service;

import app.velora.config.ApiException;
import app.velora.config.MarketTime;
import app.velora.domain.*;
import app.velora.domain.Enums.BookingStatus;
import app.velora.domain.Enums.PayoutStatus;
import app.velora.repo.*;
import app.velora.web.Dtos.*;
import app.velora.web.Mapper;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProService {
  private final ProfessionalRepository pros;
  private final BookingRepository bookings;
  private final WorkingHoursRepository hours;
  private final PayoutRepository payouts;
  private final MarketTime time;
  private final Mapper map;
  private final int feePercent;

  public ProService(ProfessionalRepository pros, BookingRepository bookings, WorkingHoursRepository hours,
                    PayoutRepository payouts, MarketTime time, Mapper map,
                    @Value("${app.platform-fee-percent}") int feePercent) {
    this.pros = pros;
    this.bookings = bookings;
    this.hours = hours;
    this.payouts = payouts;
    this.time = time;
    this.map = map;
    this.feePercent = feePercent;
  }

  Professional me(Long userId) {
    return pros.findByUserId(userId).orElseThrow(() -> ApiException.forbidden("No professional profile for this account"));
  }

  int net(Booking b) {
    return Math.round(b.totalCents() * (100 - feePercent) / 100f);
  }

  @Transactional(readOnly = true)
  public ProDashboard dashboard(Long userId) {
    Professional p = me(userId);
    LocalDate today = LocalDate.now(time.zone());
    List<Booking> day = dayBookings(p.getId(), today);
    int earned = day.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.COMPLETED)
        .mapToInt(this::net).sum();
    int appts = (int) day.stream().filter(b -> b.getStatus() == BookingStatus.CONFIRMED || b.getStatus() == BookingStatus.COMPLETED).count();
    List<Booking> pending = bookings.findByProfessionalIdAndStatusOrderByStartAt(p.getId(), BookingStatus.PENDING);
    Instant now = Instant.now();
    List<BookingDto> upNext = bookings.findByProfessionalIdAndStatusOrderByStartAt(p.getId(), BookingStatus.CONFIRMED).stream()
        .filter(b -> b.getEndAt().isAfter(now)).limit(4).map(map::booking).toList();
    return new ProDashboard(p.getDisplayName(), p.getAvatarUrl(), today, earned, p.getDailyGoalCents(), appts, pending.size(),
        p.getRating(), p.getReviewCount(), pending.stream().limit(3).map(map::booking).toList(), upNext);
  }

  @Transactional(readOnly = true)
  public List<BookingDto> requests(Long userId, String status) {
    Professional p = me(userId);
    List<BookingStatus> st = switch (status == null ? "PENDING" : status.toUpperCase()) {
      case "ACCEPTED" -> List.of(BookingStatus.CONFIRMED, BookingStatus.COMPLETED);
      case "DECLINED" -> List.of(BookingStatus.DECLINED, BookingStatus.CANCELLED);
      default -> List.of(BookingStatus.PENDING);
    };
    List<Booking> list = bookings.findByProfessionalIdAndStatusInOrderByStartAtDesc(p.getId(), st);
    if (st.contains(BookingStatus.PENDING)) list = list.stream().sorted(Comparator.comparing(Booking::getStartAt)).toList();
    return list.stream().limit(30).map(map::booking).toList();
  }

  @Transactional(readOnly = true)
  public List<BookingDto> calendar(Long userId, LocalDate date) {
    Professional p = me(userId);
    return dayBookings(p.getId(), date).stream()
        .filter(b -> b.getStatus() != BookingStatus.DECLINED)
        .map(map::booking).toList();
  }

  private List<Booking> dayBookings(Long proId, LocalDate date) {
    Instant from = date.atStartOfDay(time.zone()).toInstant();
    Instant to = date.plusDays(1).atStartOfDay(time.zone()).toInstant();
    return bookings.findByProfessionalIdAndStartAtBetweenOrderByStartAt(proId, from, to);
  }

  @Transactional(readOnly = true)
  public ProEarnings earnings(Long userId) {
    Professional p = me(userId);
    LocalDate today = LocalDate.now(time.zone());
    LocalDate weekStart = today.with(DayOfWeek.MONDAY);
    Instant from = weekStart.minusWeeks(1).atStartOfDay(time.zone()).toInstant();
    Instant to = weekStart.plusWeeks(1).atStartOfDay(time.zone()).toInstant();
    List<Booking> range = bookings.findByProfessionalIdAndStartAtBetweenOrderByStartAt(p.getId(), from, to).stream()
        .filter(b -> b.getStatus() == BookingStatus.COMPLETED || b.getStatus() == BookingStatus.CONFIRMED).toList();
    Map<LocalDate, Integer> perDay = new HashMap<>();
    for (Booking b : range) perDay.merge(b.getStartAt().atZone(time.zone()).toLocalDate(), net(b), Integer::sum);
    List<DayAmount> week = new ArrayList<>();
    int weekTotal = 0;
    int prevTotal = 0;
    for (int i = 0; i < 7; i++) {
      LocalDate d = weekStart.plusDays(i);
      int c = perDay.getOrDefault(d, 0);
      weekTotal += c;
      prevTotal += perDay.getOrDefault(d.minusWeeks(1), 0);
      week.add(new DayAmount(d, d.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.US), c));
    }
    int available = bookings.findByProfessionalIdAndStatusAndPayoutIsNull(p.getId(), BookingStatus.COMPLETED).stream()
        .mapToInt(this::net).sum();
    List<Activity> activity = new ArrayList<>();
    bookings.findByProfessionalIdAndStatusInOrderByStartAtDesc(p.getId(), List.of(BookingStatus.COMPLETED)).stream().limit(6)
        .forEach(b -> activity.add(new Activity("EARNING", b.getCustomer().getName() + " · " + b.getService().getName(),
            b.getCode(), net(b), b.getEndAt())));
    for (Payout po : payouts.findTop10ByProfessionalIdOrderByCreatedAtDesc(p.getId())) {
      activity.add(new Activity("PAYOUT", "Payout to bank •••• 1183", po.getStatus().name(), -po.getAmountCents(), po.getCreatedAt()));
    }
    activity.sort(Comparator.comparing(Activity::at).reversed());
    LocalDate nextFriday = today.with(java.time.temporal.TemporalAdjusters.next(DayOfWeek.FRIDAY));
    return new ProEarnings(available, weekTotal, prevTotal, week, activity.stream().limit(8).toList(), nextFriday);
  }

  /** Instant payout of everything completed and not yet paid out. */
  @Transactional
  public ProEarnings payout(Long userId) {
    Professional p = me(userId);
    List<Booking> unpaid = bookings.findByProfessionalIdAndStatusAndPayoutIsNull(p.getId(), BookingStatus.COMPLETED);
    int amount = unpaid.stream().mapToInt(this::net).sum();
    if (amount <= 0) throw ApiException.conflict("NOTHING_TO_PAY", "There is no available balance to pay out.");
    Payout po = new Payout();
    po.setProfessional(p);
    po.setAmountCents(amount);
    po.setStatus(PayoutStatus.PAID);
    payouts.save(po);
    unpaid.forEach(b -> b.setPayout(po));
    bookings.flush();
    return earnings(userId);
  }

  @Transactional(readOnly = true)
  public List<HoursDto> hours(Long userId) {
    Professional p = me(userId);
    Map<Integer, WorkingHours> byDay = new HashMap<>();
    hours.findByProfessionalIdOrderByDayOfWeek(p.getId()).forEach(h -> byDay.put(h.getDayOfWeek(), h));
    List<HoursDto> out = new ArrayList<>();
    for (int d = 1; d <= 7; d++) {
      WorkingHours h = byDay.get(d);
      out.add(h == null ? new HoursDto(d, "09:00", "18:00", false)
          : new HoursDto(d, h.getStartTime().toString(), h.getEndTime().toString(), h.isActive()));
    }
    return out;
  }

  @Transactional
  public List<HoursDto> updateHours(Long userId, List<HoursDto> input) {
    Professional p = me(userId);
    for (HoursDto in : input) {
      LocalTime s = LocalTime.parse(in.start());
      LocalTime e = LocalTime.parse(in.end());
      if (in.active() && !e.isAfter(s)) throw ApiException.badRequest("BAD_HOURS", "End time must be after start time.");
      WorkingHours h = hours.findByProfessionalIdAndDayOfWeek(p.getId(), in.dayOfWeek()).orElseGet(() -> {
        WorkingHours n = new WorkingHours();
        n.setProfessional(p);
        n.setDayOfWeek(in.dayOfWeek());
        return n;
      });
      h.setStartTime(s);
      h.setEndTime(e);
      h.setActive(in.active());
      hours.save(h);
    }
    return hours(userId);
  }

  @Transactional(readOnly = true)
  public ProSettings settings(Long userId) {
    Professional p = me(userId);
    return new ProSettings(p.isAutoAcceptReturning(), p.getDailyGoalCents());
  }

  @Transactional
  public ProSettings updateSettings(Long userId, ProSettings s) {
    Professional p = me(userId);
    p.setAutoAcceptReturning(s.autoAcceptReturning());
    if (s.dailyGoalCents() > 0) p.setDailyGoalCents(s.dailyGoalCents());
    return settings(userId);
  }

  @Transactional(readOnly = true)
  public List<ServiceDto> services(Long userId) {
    return me(userId).getServices().stream().sorted(Comparator.comparing(ServiceItem::getPriceCents).reversed())
        .map(map::service).toList();
  }
}
