package app.velora.seed;

import app.velora.config.MarketTime;
import app.velora.domain.*;
import app.velora.domain.Enums.*;
import app.velora.repo.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Seeds a realistic New York marketplace on first boot (venues, pros, 60 days of history) and
 * keeps the demo alive: every day the next week of appointments and pending requests is topped up.
 */
@Component
public class DemoData {
  private static final Logger log = LoggerFactory.getLogger(DemoData.class);
  public static final String PASSWORD = "velora123";

  private final UserRepository users;
  private final VenueRepository venues;
  private final ServiceItemRepository services;
  private final ProfessionalRepository pros;
  private final WorkingHoursRepository hours;
  private final BookingRepository bookings;
  private final ReviewRepository reviews;
  private final PayoutRepository payouts;
  private final PasswordEncoder encoder;
  private final MarketTime time;
  private final TransactionTemplate tx;
  private final boolean enabled;
  private final Random rnd = new Random(42);

  public DemoData(UserRepository users, VenueRepository venues, ServiceItemRepository services,
                  ProfessionalRepository pros, WorkingHoursRepository hours, BookingRepository bookings,
                  ReviewRepository reviews, PayoutRepository payouts, PasswordEncoder encoder, MarketTime time, TransactionTemplate tx,
                  @Value("${app.seed.enabled}") boolean enabled) {
    this.users = users;
    this.venues = venues;
    this.services = services;
    this.pros = pros;
    this.hours = hours;
    this.bookings = bookings;
    this.reviews = reviews;
    this.payouts = payouts;
    this.encoder = encoder;
    this.time = time;
    this.tx = tx;
    this.enabled = enabled;
  }

  static String img(String id, int w) {
    return "https://images.unsplash.com/photo-" + id + "?w=" + w + "&q=70&auto=format&fit=crop";
  }

  static final String[] AVATARS = {"1494790108377-be9c29b29330", "1507003211169-0a1dd7228f2d",
      "1438761681033-6461ffad8d80", "1500648767791-00dcc994a43e", "1544005313-94ddf0286df2",
      "1534528741775-53994a69daeb"};

  record V(String name, String category, String address, String hood, String cover, String desc, boolean mobile,
           double lat, double lng, String[][] menu, String[][] team) {}

  static final List<V> VENUES = List.of(
      new V("Maison Lumière", "Hair", "112 Spring St", "SoHo", "1560066984-138dadb4c035",
          "Light-filled SoHo studio known for lived-in color, glossing and precision cuts.", false, 40.7243, -74.0018,
          new String[][]{{"Balayage & Gloss", "150", "18000", "Hair"}, {"Women’s Cut & Blow-dry", "60", "8500", "Hair"},
              {"Root Touch-up", "90", "9500", "Hair"}, {"Toner Refresh", "45", "2500", "Hair"}, {"Blowout", "45", "5500", "Hair"}},
          new String[][]{{"Emma Reyes", "Senior Stylist", "emma@velora.app"}, {"Liam Walker", "Colorist", null}, {"Sofia Marino", "Stylist", null}}),
      new V("Polished Studio", "Nails", "245 W 19th St", "Chelsea", "1604654894610-df63bc536371",
          "Clean, non-toxic nail care with a calm, minimal studio.", true, 40.7425, -73.9990,
          new String[][]{{"Gel Manicure", "60", "5500", "Nails"}, {"Classic Pedicure", "50", "4800", "Nails"},
              {"Nail Art · Full set", "90", "7000", "Nails"}, {"Gel Removal", "20", "1500", "Nails"}},
          new String[][]{{"Mia Chen", "Nail Artist", null}, {"Hana Park", "Senior Nail Tech", null}}),
      new V("Rose & Co. Hair", "Hair", "38 Bond St", "NoHo", "1521590832167-7bcbfaa6381f",
          "Pink-hued neighborhood salon for cuts, curls and special-occasion styling.", false, 40.7265, -73.9933,
          new String[][]{{"Curly Cut", "75", "9500", "Hair"}, {"Silk Press", "90", "11000", "Hair"},
              {"Women’s Cut & Blow-dry", "60", "8000", "Hair"}, {"Updo · Event styling", "60", "9000", "Hair"}},
          new String[][]{{"Grace Lee", "Curl Specialist", null}, {"Olivia Hart", "Stylist", null}}),
      new V("The Color Room", "Hair", "71 Perry St", "West Village", "1600948836101-f9ffda59d250",
          "Color-only atelier: balayage, vivids and corrective color.", false, 40.7351, -74.0035,
          new String[][]{{"Full Highlights", "150", "21000", "Hair"}, {"Single-process Color", "90", "12000", "Hair"},
              {"Gloss", "45", "4500", "Hair"}},
          new String[][]{{"Noah Turner", "Master Colorist", null}, {"Ava Brooks", "Colorist", null}}),
      new V("Studio Nine", "Hair", "9 Harrison St", "Tribeca", "1595476108010-b4d1f102b1b1",
          "Editorial-trained team for modern cuts and effortless styling.", true, 40.7189, -74.0099,
          new String[][]{{"Precision Cut", "60", "9500", "Hair"}, {"Blowout", "45", "6000", "Hair"},
              {"Keratin Smoothing", "150", "28000", "Hair"}},
          new String[][]{{"Jordan Blake", "Creative Director", null}, {"Chloe Davis", "Stylist", null}}),
      new V("Glow Facial Bar", "Facials", "1032 Lexington Ave", "Upper East Side", "1570172619644-dfd03ed5d881",
          "Results-driven facials in 30 to 75 minutes.", false, 40.7716, -73.9619,
          new String[][]{{"Hydrating Facial", "60", "12000", "Facials"}, {"Express Glow", "30", "6500", "Facials"},
              {"LED Add-on", "15", "2500", "Facials"}, {"Lymphatic Massage", "60", "13000", "Massage"}},
          new String[][]{{"Mia Laurent", "Lead Esthetician", null}, {"Isabel Cruz", "Esthetician", null}}),
      new V("Lash Lab", "Brows & lashes", "180 N 10th St", "Williamsburg", "1487412947147-5cebf100ffc2",
          "Lash extensions, lifts and brow lamination by certified artists.", true, 40.7197, -73.9573,
          new String[][]{{"Classic Lash Set", "120", "16000", "Brows & lashes"}, {"Lash Lift & Tint", "60", "9000", "Brows & lashes"},
              {"Brow Lamination", "45", "7500", "Brows & lashes"}, {"Bridal Makeup", "75", "15000", "Makeup"}},
          new String[][]{{"Jade Wong", "Lash Artist", null}, {"Zoe Kim", "Brow Specialist", null}}),
      new V("Fade Republic", "Barber", "152 Orchard St", "Lower East Side", "1633681926022-84c23e8cb2d6",
          "Old-school barbering, new-school fades.", false, 40.7203, -73.9887,
          new String[][]{{"Skin Fade & Beard", "45", "4800", "Barber"}, {"Classic Cut", "30", "3800", "Barber"},
              {"Hot Towel Shave", "30", "3500", "Barber"}},
          new String[][]{{"Marcus Hill", "Master Barber", null}, {"Daniel Ortiz", "Barber", null}}));

  static final String[] FIRST = {"Alex", "Olivia", "Daniel", "Hannah", "Ryan", "Sophie", "Ethan", "Grace", "Lucas",
      "Isla", "Mason", "Ella", "James", "Zara", "Leo", "Nora", "Owen", "Maya", "Henry", "Ruby", "Jack", "Chloe",
      "Sam", "Aria", "Ben", "Lily", "Noah", "Emily", "Theo", "Ivy"};
  static final String[] LAST = {"Kim", "Bennett", "Park", "Lee", "Cole", "Nguyen", "Patel", "Garcia", "Silva",
      "Brown", "Wilson", "Moore", "Taylor", "Clark", "Lopez", "Hall", "Young", "King", "Wright", "Scott"};
  static final String[] COMMENTS = {"Absolutely love the result — will be back!", "So relaxing and professional.",
      "On time, friendly and the price was exactly as listed.", "Best color I’ve had in years.",
      "Great attention to detail.", "Booked last minute and still got a perfect slot.", "Good, but ran a bit late."};

  @EventListener(ApplicationReadyEvent.class)
  public void onReady() {
    if (!enabled) return;
    if (users.count() == 0) {
      long t0 = System.currentTimeMillis();
      tx.executeWithoutResult(s -> seed());
      log.info("Demo data seeded in {} ms", System.currentTimeMillis() - t0);
    }
    topUp();
  }

  private User user(String name, String email, Role role, String avatar) {
    User u = new User();
    u.setName(name);
    u.setEmail(email);
    u.setPasswordHash(encoder.encode(PASSWORD));
    u.setRole(role);
    u.setAvatarUrl(avatar);
    return users.save(u);
  }

  void seed() {
    String hash = encoder.encode(PASSWORD);
    user("Minseok Kim", "admin@velora.app", Role.ADMIN, img(AVATARS[1], 200));
    List<User> customers = new ArrayList<>();
    customers.add(user("Alex Kim", "alex@velora.app", Role.CUSTOMER, img(AVATARS[5], 200)));
    for (int i = 0; i < 44; i++) {
      User u = new User();
      u.setName(FIRST[i % FIRST.length] + " " + LAST[(i * 7 + 3) % LAST.length]);
      u.setEmail("customer" + i + "@example.com");
      u.setPasswordHash(hash);
      u.setRole(Role.CUSTOMER);
      u.setAvatarUrl(img(AVATARS[i % AVATARS.length], 200));
      customers.add(users.save(u));
    }

    int a = 0;
    List<Professional> active = new ArrayList<>();
    for (V v : VENUES) {
      Venue venue = new Venue();
      venue.setName(v.name());
      venue.setCategory(v.category());
      venue.setAddress(v.address());
      venue.setNeighborhood(v.hood());
      venue.setCity("New York");
      venue.setLat(v.lat());
      venue.setLng(v.lng());
      venue.setCoverUrl(img(v.cover(), 1200));
      venue.setDescription(v.desc());
      venue.setOpenTime(LocalTime.of(9, 0));
      venue.setCloseTime(LocalTime.of(20, 0));
      venue.setMobileService(v.mobile());
      venues.save(venue);
      List<ServiceItem> menu = new ArrayList<>();
      for (String[] m : v.menu()) {
        ServiceItem s = new ServiceItem();
        s.setVenue(venue);
        s.setName(m[0]);
        s.setDurationMin(Integer.parseInt(m[1]));
        s.setPriceCents(Integer.parseInt(m[2]));
        s.setCategory(m[3]);
        menu.add(services.save(s));
      }
      for (String[] t : v.team()) {
        String email = t[2] != null ? t[2] : t[0].toLowerCase().replace(" ", ".") + "@pros.velora.app";
        String avatar = img(t[2] != null ? AVATARS[0] : AVATARS[(a + 2) % AVATARS.length], 200);
        User u = user(t[0], email, Role.PROVIDER, avatar);
        Professional p = new Professional();
        p.setUser(u);
        p.setVenue(venue);
        p.setDisplayName(t[0].split(" ")[0]);
        p.setTitle(t[1]);
        p.setCategory(v.category());
        p.setCity("New York");
        p.setAvatarUrl(avatar);
        p.setStatus(ProStatus.ACTIVE);
        p.setDocId(true);
        p.setDocLicense(true);
        p.setDocInsurance(true);
        p.getServices().addAll(menu);
        p.setCreatedAt(Instant.now().minus(Duration.ofDays(200 + a * 9L)));
        pros.save(p);
        for (int d = 1; d <= 7; d++) {
          WorkingHours h = new WorkingHours();
          h.setProfessional(p);
          h.setDayOfWeek(d);
          boolean late = a % 3 == 2;
          h.setStartTime(late ? LocalTime.of(11, 0) : LocalTime.of(9, 0));
          h.setEndTime(late ? LocalTime.of(20, 0) : LocalTime.of(18, 0));
          h.setActive(a == 0 || (d != 7 && !(d == 1 && a % 2 == 0)));
          hours.save(h);
        }
        active.add(p);
        a++;
      }
    }

    // professionals waiting for verification (admin queue)
    String[][] pending = {{"Ava Martinez", "Ava Nails NYC", "Nails", "Brooklyn, NY", "111"}, {"Marcus Hill Jr.", "Hill Cuts", "Barber", "Queens, NY", "101"},
        {"Sophie Laurent", "Atelier Sophie", "Hair", "Jersey City, NJ", "110"}, {"Jade Monroe", "Lash Theory", "Brows & lashes", "Manhattan, NY", "111"},
        {"Priya Shah", "Thread & Glow", "Brows & lashes", "Hoboken, NJ", "011"}, {"Carlos Vega", "Vega Grooming", "Barber", "Bronx, NY", "111"}};
    int k = 0;
    for (String[] pnd : pending) {
      User u = user(pnd[0], "applicant" + k + "@pros.velora.app", Role.PROVIDER, img(AVATARS[(k + 3) % AVATARS.length], 200));
      Professional p = new Professional();
      p.setUser(u);
      p.setDisplayName(pnd[0]);
      p.setTitle(pnd[1]);
      p.setCategory(pnd[2]);
      p.setCity(pnd[3]);
      p.setAvatarUrl(u.getAvatarUrl());
      p.setStatus(ProStatus.PENDING);
      p.setDocId(pnd[4].charAt(0) == '1');
      p.setDocLicense(pnd[4].charAt(1) == '1');
      p.setDocInsurance(pnd[4].charAt(2) == '1');
      p.setCreatedAt(Instant.now().minus(Duration.ofHours(6 + 20L * k)));
      pros.save(p);
      k++;
    }

    // 60 days of history
    LocalDate today = LocalDate.now(time.zone());
    Map<Long, int[]> proRatings = new HashMap<>();
    List<User> crowd = customers.subList(1, customers.size());
    for (Professional p : active) {
      List<ServiceItem> menu = new ArrayList<>(p.getServices());
      menu.sort(Comparator.comparing(ServiceItem::getId));
      for (int d = -60; d <= 0; d++) {
        fillDay(p, menu, today.plusDays(d), crowd, 0.62, proRatings);
      }
    }
    alexHistory(customers.get(0), active, today);
    for (Professional p : active) {
      int[] r = proRatings.getOrDefault(p.getId(), new int[]{0, 0});
      if (r[1] > 0) {
        p.setRating(BigDecimal.valueOf(r[0] / (double) r[1]).setScale(1, RoundingMode.HALF_UP));
        p.setReviewCount(r[1]);
      }
    }
    for (Venue v : venues.findAll()) {
      int sum = 0, cnt = 0;
      for (Professional p : active) {
        if (p.getVenue().getId().equals(v.getId())) {
          int[] r = proRatings.getOrDefault(p.getId(), new int[]{0, 0});
          sum += r[0];
          cnt += r[1];
        }
      }
      if (cnt > 0) {
        v.setRating(BigDecimal.valueOf(sum / (double) cnt).setScale(1, RoundingMode.HALF_UP));
        v.setReviewCount(cnt);
      }
    }
  }

  /** A short, believable history for the demo customer: two completed visits (one not yet reviewed). */
  private void alexHistory(User alex, List<Professional> active, LocalDate today) {
    Object[][] plan = {{"Glow Facial Bar", 0, -13, LocalTime.of(11, 0), BookingStatus.COMPLETED},
        {"Polished Studio", 0, -31, LocalTime.of(15, 0), BookingStatus.COMPLETED},
        {"Maison Lumière", 1, -44, LocalTime.of(12, 0), BookingStatus.COMPLETED},
        {"Rose & Co. Hair", 0, -20, LocalTime.of(10, 0), BookingStatus.CANCELLED}};
    for (Object[] x : plan) {
      Professional p = active.stream().filter(q -> q.getVenue().getName().equals(x[0])).findFirst().orElseThrow();
      List<ServiceItem> menu = new ArrayList<>(p.getServices());
      menu.sort(Comparator.comparing(ServiceItem::getId));
      ServiceItem s = menu.get((Integer) x[1]);
      BookingStatus st = (BookingStatus) x[4];
      ZonedDateTime start = today.plusDays((Integer) x[2]).atTime((LocalTime) x[3]).atZone(time.zone());
      Booking b = booking(alex, p, s, start, st, st == BookingStatus.COMPLETED ? PaymentStatus.CAPTURED : PaymentStatus.VOIDED);
      if (x[0].equals("Polished Studio")) {
        Review rv = new Review();
        rv.setBooking(b);
        rv.setRating(5);
        rv.setComment("Flawless gel set and super friendly team.");
        reviews.save(rv);
      }
    }
  }

  /** Fills one day of a professional's calendar with non-overlapping appointments. */
  private void fillDay(Professional p, List<ServiceItem> menu, LocalDate day, List<User> customers, double density,
                       Map<Long, int[]> ratings) {
    Optional<WorkingHours> wh = hours.findByProfessionalIdAndDayOfWeek(p.getId(), day.getDayOfWeek().getValue());
    if (wh.isEmpty() || !wh.get().isActive()) return;
    ZoneId zone = time.zone();
    Instant now = Instant.now();
    LocalTime t = wh.get().getStartTime();
    LocalTime close = wh.get().getEndTime();
    while (true) {
      t = t.plusMinutes(30L * rnd.nextInt(2));
      ServiceItem s = menu.get(rnd.nextInt(menu.size()));
      LocalTime end = t.plusMinutes(s.getDurationMin());
      if (end.isAfter(close) || end.isBefore(t)) break;
      if (rnd.nextDouble() < density) {
        ZonedDateTime start = day.atTime(t).atZone(zone);
        Instant startAt = start.toInstant();
        Instant endAt = startAt.plus(Duration.ofMinutes(s.getDurationMin()));
        boolean past = endAt.isBefore(now);
        if (!past && startAt.isBefore(now.plus(Duration.ofHours(1)))) {
          t = roundUp(end);
          continue;
        }
        User c = customers.get(rnd.nextInt(customers.size()));
        BookingStatus st;
        PaymentStatus ps;
        double r = rnd.nextDouble();
        if (past) {
          st = r < 0.05 ? BookingStatus.CANCELLED : r < 0.07 ? BookingStatus.DECLINED : BookingStatus.COMPLETED;
          ps = st == BookingStatus.COMPLETED ? PaymentStatus.CAPTURED : PaymentStatus.VOIDED;
        } else {
          st = r < 0.15 ? BookingStatus.PENDING : BookingStatus.CONFIRMED;
          ps = PaymentStatus.AUTHORIZED;
        }
        Booking b = booking(c, p, s, start, st, ps);
        if (st == BookingStatus.COMPLETED && rnd.nextDouble() < 0.45) {
          int rating = rnd.nextDouble() < 0.78 ? 5 : rnd.nextDouble() < 0.8 ? 4 : 3;
          Review rv = new Review();
          rv.setBooking(b);
          rv.setRating(rating);
          rv.setComment(COMMENTS[rnd.nextInt(COMMENTS.length)]);
          rv.setCreatedAt(endAt.plus(Duration.ofHours(3)));
          reviews.save(rv);
          int[] acc = ratings.computeIfAbsent(p.getId(), x -> new int[]{0, 0});
          acc[0] += rating;
          acc[1]++;
        }
      }
      t = roundUp(end);
      if (!t.isBefore(close)) break;
    }
  }

  private static LocalTime roundUp(LocalTime t) {
    int m = t.getMinute() % 30;
    return m == 0 ? t : t.plusMinutes(30 - m);
  }

  private Booking booking(User c, Professional p, ServiceItem s, ZonedDateTime start, BookingStatus st, PaymentStatus ps) {
    Booking b = new Booking();
    b.setCode("VL-" + bookings.nextCode());
    b.setCustomer(c);
    b.setProfessional(p);
    b.setVenue(s.getVenue());
    b.setService(s);
    b.setStartAt(start.toInstant());
    b.setEndAt(start.toInstant().plus(Duration.ofMinutes(s.getDurationMin())));
    b.setPriceCents(s.getPriceCents());
    b.setDiscountCents(app.velora.service.Pricing.discountCents(s.getPriceCents(), start));
    b.setStatus(st);
    b.setPaymentStatus(ps);
    b.setPaymentRef("pi_test_seed_" + Long.toHexString(rnd.nextLong()).substring(0, 10));
    Instant created = start.toInstant().minus(Duration.ofHours(4 + rnd.nextInt(24 * 9)));
    b.setCreatedAt(created.isAfter(Instant.now()) ? Instant.now().minus(Duration.ofMinutes(5 + rnd.nextInt(90))) : created);
    return bookings.save(b);
  }

  /** Hourly: keep today and the next 7 days populated, settle weekly payouts and refill the admin queue. */
  @Scheduled(cron = "0 7 * * * *", zone = "America/New_York")
  public void topUp() {
    if (!enabled) return;
    tx.executeWithoutResult(s -> {
      LocalDate today = LocalDate.now(time.zone());
      List<User> customers = users.findByRole(Role.CUSTOMER);
      User alex = users.findByEmailIgnoreCase("alex@velora.app").orElse(null);
      List<User> others = customers.stream().filter(u -> alex == null || !u.getId().equals(alex.getId())).toList();
      for (Professional p : pros.findByStatusOrderByCreatedAtDesc(ProStatus.ACTIVE)) {
        if (p.getVenue() == null) continue;
        List<ServiceItem> menu = new ArrayList<>(p.getServices());
        if (menu.isEmpty()) continue;
        menu.sort(Comparator.comparing(ServiceItem::getId));
        for (int d = 0; d <= 7; d++) {
          LocalDate day = today.plusDays(d);
          Instant from = day.atStartOfDay(time.zone()).toInstant();
          Instant to = day.plusDays(1).atStartOfDay(time.zone()).toInstant();
          if (bookings.findByProfessionalIdAndStartAtBetweenOrderByStartAt(p.getId(), from, to).isEmpty()) {
            fillDay(p, menu, day, others, 0.45, new HashMap<>());
          }
        }
      }
      ensureDemoAccounts(today, alex);
      settleWeeklyPayouts(today);
      refillApplicants();
    });
  }

  /** Completed work up to last Friday is paid out once per professional, like a weekly payout run. */
  private void settleWeeklyPayouts(LocalDate today) {
    Instant cutoff = today.with(java.time.temporal.TemporalAdjusters.previous(DayOfWeek.FRIDAY)).atStartOfDay(time.zone()).toInstant();
    for (Professional p : pros.findByStatusOrderByCreatedAtDesc(ProStatus.ACTIVE)) {
      List<Booking> due = bookings.findByProfessionalIdAndStatusAndPayoutIsNull(p.getId(), BookingStatus.COMPLETED).stream()
          .filter(b -> b.getEndAt().isBefore(cutoff)).toList();
      if (due.isEmpty()) continue;
      int amount = due.stream().mapToInt(b -> Math.round(b.totalCents() * 0.9f)).sum();
      Payout po = new Payout();
      po.setProfessional(p);
      po.setAmountCents(amount);
      po.setStatus(PayoutStatus.PAID);
      po.setCreatedAt(cutoff.plus(Duration.ofHours(9)));
      payouts.save(po);
      due.forEach(b -> b.setPayout(po));
    }
  }

  /** Demo visitors approve/reject applicants; put the seeded applicants back in the queue. */
  private void refillApplicants() {
    for (ProStatus st : List.of(ProStatus.ACTIVE, ProStatus.REJECTED)) {
      for (Professional p : pros.findByStatusOrderByCreatedAtDesc(st)) {
        if (p.getVenue() == null && p.getUser().getEmail().startsWith("applicant")) p.setStatus(ProStatus.PENDING);
      }
    }
  }

  /** Alex (customer) always has an upcoming and a reviewable booking; Emma (pro) always has requests to answer. */
  private void ensureDemoAccounts(LocalDate today, User alex) {
    Professional emma = users.findByEmailIgnoreCase("emma@velora.app").flatMap(u -> pros.findByUserId(u.getId())).orElse(null);
    if (alex == null || emma == null) return;
    for (WorkingHours h : hours.findByProfessionalIdOrderByDayOfWeek(emma.getId())) h.setActive(true);
    List<Booking> mine = bookings.findByCustomerIdOrderByStartAtDesc(alex.getId());
    Instant now = Instant.now();
    boolean upcoming = mine.stream().anyMatch(b -> b.getStatus().isActive() && b.getStartAt().isAfter(now));
    List<ServiceItem> menu = new ArrayList<>(emma.getServices());
    menu.sort(Comparator.comparing(ServiceItem::getId));
    if (!upcoming) bookFirstFree(alex, emma, menu.get(0), today.plusDays(2), BookingStatus.CONFIRMED, LocalTime.of(10, 30));
    long pendingCount = bookings.countByProfessionalIdAndStatusAndStartAtAfter(emma.getId(), BookingStatus.PENDING, now);
    List<User> customers = users.findByRole(Role.CUSTOMER);
    for (long i = pendingCount; i < 2; i++) {
      User c = customers.get(1 + rnd.nextInt(customers.size() - 1));
      bookFirstFree(c, emma, menu.get(menu.size() > 1 ? 1 : 0), today.plusDays(3 + i), BookingStatus.PENDING, LocalTime.of(14, 0));
    }
  }

  private void bookFirstFree(User c, Professional p, ServiceItem s, LocalDate startDay, BookingStatus st, LocalTime preferred) {
    for (int d = 0; d < 7; d++) {
      LocalDate day = startDay.plusDays(d);
      Optional<WorkingHours> wh = hours.findByProfessionalIdAndDayOfWeek(p.getId(), day.getDayOfWeek().getValue());
      if (wh.isEmpty() || !wh.get().isActive()) continue;
      for (LocalTime t = preferred; !t.plusMinutes(s.getDurationMin()).isAfter(wh.get().getEndTime()); t = t.plusMinutes(30)) {
        if (t.isBefore(wh.get().getStartTime())) continue;
        ZonedDateTime start = day.atTime(t).atZone(time.zone());
        Instant a = start.toInstant();
        Instant b = a.plus(Duration.ofMinutes(s.getDurationMin()));
        if (bookings.findActiveOverlapping(p.getId(), a, b).isEmpty()) {
          booking(c, p, s, start, st, PaymentStatus.AUTHORIZED);
          return;
        }
      }
    }
  }
}
