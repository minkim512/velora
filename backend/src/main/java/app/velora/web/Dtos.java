package app.velora.web;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Request/response shapes for the REST API. */
public final class Dtos {
  private Dtos() {}

  // ---------- auth ----------
  public record LoginRequest(@Email @NotBlank String email, @NotBlank String password) {}

  public record RegisterRequest(@NotBlank @Size(max = 120) String name, @Email @NotBlank String email,
                                @NotBlank @Size(min = 8, max = 72) String password) {}

  public record RegisterProRequest(@NotBlank @Size(max = 120) String name, @Email @NotBlank String email,
                                   @NotBlank @Size(min = 8, max = 72) String password, @NotBlank String category,
                                   @NotBlank String city, String businessName) {}

  public record UserDto(Long id, String name, String email, String role, String avatarUrl, Long professionalId) {}

  public record AuthResponse(String token, UserDto user) {}

  // ---------- catalog ----------
  public record ServiceDto(Long id, String name, String category, int durationMin, int priceCents, String description) {}

  public record ProDto(Long id, String displayName, String title, String avatarUrl, BigDecimal rating, int reviewCount,
                       List<Long> serviceIds) {}

  public record VenueSummary(Long id, String name, String category, String neighborhood, String city, String address,
                             String coverUrl, BigDecimal rating, int reviewCount, int fromPriceCents,
                             boolean mobileService, boolean offPeakDeals, boolean openNow, String closesAt) {}

  public record VenueDetail(VenueSummary venue, String description, String opensAt, Double lat, Double lng,
                            List<ServiceDto> services, List<ProDto> professionals) {}

  public record SlotDto(Instant start, String label, boolean available, boolean deal, int priceCents,
                        int discountCents, Long professionalId) {}

  public record AvailabilityDto(LocalDate date, Long serviceId, Long professionalId, List<SlotDto> slots) {}

  // ---------- bookings ----------
  public record CreateBookingRequest(@NotNull Long serviceId, Long professionalId, @NotNull Instant start,
                                     @Size(max = 500) String note, String paymentMethod) {}

  public record Ref(Long id, String name, String imageUrl, String extra) {}

  public record BookingDto(Long id, String code, String status, String paymentStatus, Instant start, Instant end,
                           Ref venue, Ref service, Ref professional, Ref customer, int priceCents, int discountCents,
                           int totalCents, int cancellationFeeCents, Instant freeCancellationUntil, boolean canCancel,
                           boolean canReview, String note, Instant createdAt, Instant respondBy) {}

  public record ReviewRequest(@Min(1) @Max(5) int rating, @Size(max = 1000) String comment) {}

  // ---------- pro ----------
  public record ProDashboard(String name, String avatarUrl, LocalDate date, int earningsTodayCents, int goalCents,
                             int appointmentsToday, int pendingCount, BigDecimal rating, int reviewCount,
                             List<BookingDto> requests, List<BookingDto> upNext) {}

  public record DayAmount(LocalDate date, String label, int cents) {}

  public record Activity(String type, String title, String subtitle, int amountCents, Instant at) {}

  public record ProEarnings(int availableCents, int weekTotalCents, int previousWeekTotalCents, List<DayAmount> week,
                            List<Activity> activity, LocalDate nextAutomaticPayout) {}

  public record HoursDto(@Min(1) @Max(7) int dayOfWeek, @NotBlank String start, @NotBlank String end, boolean active) {}

  public record ProSettings(boolean autoAcceptReturning, int dailyGoalCents) {}

  // ---------- admin ----------
  public record Kpi(String label, String value, String delta, boolean good) {}

  public record DayPoint(LocalDate date, int bookings, int revenueCents) {}

  public record CategoryShare(String name, int percent) {}

  public record AdminOverview(List<Kpi> kpis, List<DayPoint> series, List<CategoryShare> categories,
                              List<BookingDto> recent) {}

  public record AdminProvider(Long id, String name, String business, String category, String city, String avatarUrl,
                              String status, boolean docId, boolean docLicense, boolean docInsurance,
                              Instant appliedAt, BigDecimal rating, int reviewCount) {}

  public record PageDto<T>(List<T> items, long total, int page, int size) {}
}
