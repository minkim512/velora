package app.velora.service;

import app.velora.config.ApiException;
import app.velora.config.MarketTime;
import app.velora.domain.Booking;
import app.velora.domain.Enums.BookingStatus;
import app.velora.domain.Enums.ProStatus;
import app.velora.domain.Professional;
import app.velora.repo.BookingRepository;
import app.velora.repo.ProfessionalRepository;
import app.velora.web.Dtos.*;
import app.velora.web.Mapper;
import java.text.NumberFormat;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminService {
  private final BookingRepository bookings;
  private final ProfessionalRepository pros;
  private final MarketTime time;
  private final Mapper map;

  public AdminService(BookingRepository bookings, ProfessionalRepository pros, MarketTime time, Mapper map) {
    this.bookings = bookings;
    this.pros = pros;
    this.time = time;
    this.map = map;
  }

  private static boolean counts(Booking b) {
    return b.getStatus() != BookingStatus.CANCELLED && b.getStatus() != BookingStatus.DECLINED;
  }

  @Transactional(readOnly = true)
  public AdminOverview overview() {
    LocalDate today = LocalDate.now(time.zone());
    LocalDate start = today.minusDays(29);
    Instant curFrom = start.atStartOfDay(time.zone()).toInstant();
    Instant curTo = today.plusDays(1).atStartOfDay(time.zone()).toInstant();
    Instant prevFrom = start.minusDays(30).atStartOfDay(time.zone()).toInstant();
    List<Booking> cur = bookings.findByStartAtBetween(curFrom, curTo);
    List<Booking> prev = bookings.findByStartAtBetween(prevFrom, curFrom);

    long gmv = cur.stream().filter(AdminService::counts).mapToLong(Booking::totalCents).sum();
    long gmvPrev = prev.stream().filter(AdminService::counts).mapToLong(Booking::totalCents).sum();
    long n = cur.stream().filter(AdminService::counts).count();
    long nPrev = prev.stream().filter(AdminService::counts).count();
    double cancel = rate(cur);
    double cancelPrev = rate(prev);
    long active = pros.countByStatus(ProStatus.ACTIVE);
    long pending = pros.countByStatus(ProStatus.PENDING);

    NumberFormat usd = NumberFormat.getCurrencyInstance(Locale.US);
    usd.setMaximumFractionDigits(0);
    List<Kpi> kpis = List.of(
        new Kpi("Gross bookings value", usd.format(gmv / 100.0), pct(gmv, gmvPrev), gmv >= gmvPrev),
        new Kpi("Bookings", String.format(Locale.US, "%,d", n), pct(n, nPrev), n >= nPrev),
        new Kpi("Active providers", String.valueOf(active), pending + " awaiting review", true),
        new Kpi("Cancellation rate", String.format(Locale.US, "%.1f%%", cancel),
            String.format(Locale.US, "%+.1f pt", cancel - cancelPrev), cancel <= cancelPrev));

    Map<LocalDate, List<Booking>> byDay = cur.stream().filter(AdminService::counts)
        .collect(Collectors.groupingBy(b -> b.getStartAt().atZone(time.zone()).toLocalDate()));
    List<DayPoint> series = new ArrayList<>();
    for (LocalDate d = start; !d.isAfter(today); d = d.plusDays(1)) {
      List<Booking> l = byDay.getOrDefault(d, List.of());
      series.add(new DayPoint(d, l.size(), l.stream().mapToInt(Booking::totalCents).sum()));
    }

    Map<String, Long> byCat = cur.stream().filter(AdminService::counts)
        .collect(Collectors.groupingBy(b -> b.getService().getCategory(), Collectors.counting()));
    long total = Math.max(1, byCat.values().stream().mapToLong(Long::longValue).sum());
    List<CategoryShare> cats = byCat.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed())
        .limit(5).map(e -> new CategoryShare(e.getKey(), (int) Math.round(e.getValue() * 100.0 / total))).toList();

    return new AdminOverview(kpis, series, cats, bookings.findTop8ByOrderByCreatedAtDesc().stream().map(map::booking).toList());
  }

  private static double rate(List<Booking> l) {
    if (l.isEmpty()) return 0;
    return l.stream().filter(b -> b.getStatus() == BookingStatus.CANCELLED).count() * 100.0 / l.size();
  }

  private static String pct(long cur, long prev) {
    if (prev == 0) return "new";
    return String.format(Locale.US, "%+.1f%%", (cur - prev) * 100.0 / prev);
  }

  @Transactional(readOnly = true)
  public PageDto<BookingDto> bookings(String status, String q, int page, int size) {
    BookingStatus st = status == null || status.isBlank() || status.equalsIgnoreCase("ALL") ? null : BookingStatus.valueOf(status.toUpperCase());
    String query = q == null || q.isBlank() ? null : q.trim();
    var p = bookings.adminSearch(st, query, PageRequest.of(Math.max(0, page), Math.min(Math.max(size, 1), 100),
        Sort.by(Sort.Direction.DESC, "startAt")));
    return new PageDto<>(p.getContent().stream().map(map::booking).toList(), p.getTotalElements(), p.getNumber(), p.getSize());
  }

  @Transactional(readOnly = true)
  public Map<String, Long> bookingCounts() {
    Map<String, Long> m = new LinkedHashMap<>();
    m.put("ALL", bookings.count());
    for (BookingStatus s : BookingStatus.values()) m.put(s.name(), bookings.countByStatus(s));
    return m;
  }

  @Transactional(readOnly = true)
  public List<AdminProvider> providers(String status) {
    ProStatus st = status == null || status.isBlank() ? ProStatus.PENDING : ProStatus.valueOf(status.toUpperCase());
    return pros.findByStatusOrderByCreatedAtDesc(st).stream().map(this::provider).toList();
  }

  @Transactional(readOnly = true)
  public Map<String, Long> providerCounts() {
    Map<String, Long> m = new LinkedHashMap<>();
    for (ProStatus s : ProStatus.values()) m.put(s.name(), pros.countByStatus(s));
    return m;
  }

  private AdminProvider provider(Professional p) {
    String business = p.getVenue() != null ? p.getVenue().getName() : p.getTitle();
    return new AdminProvider(p.getId(), p.getDisplayName(), business, p.getCategory(), p.getCity(), p.getAvatarUrl(),
        p.getStatus().name(), p.isDocId(), p.isDocLicense(), p.isDocInsurance(), p.getCreatedAt(), p.getRating(),
        p.getReviewCount());
  }

  /** A professional can only go live once ID, license and insurance are all on file. */
  @Transactional
  public AdminProvider decide(Long proId, boolean approve) {
    Professional p = pros.findById(proId).orElseThrow(() -> ApiException.notFound("Professional"));
    if (approve) {
      if (!p.documentsComplete()) {
        throw ApiException.conflict("DOCUMENTS_MISSING", "Approval needs ID, license and insurance on file.");
      }
      p.setStatus(ProStatus.ACTIVE);
    } else {
      p.setStatus(ProStatus.REJECTED);
    }
    return provider(p);
  }
}
