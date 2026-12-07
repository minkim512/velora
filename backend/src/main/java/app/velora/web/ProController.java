package app.velora.web;

import app.velora.config.AuthUser;
import app.velora.service.BookingService;
import app.velora.service.ProService;
import app.velora.web.Dtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/pro")
@Tag(name = "Professional")
public class ProController {
  private final ProService pro;
  private final BookingService bookings;

  public ProController(ProService pro, BookingService bookings) {
    this.pro = pro;
    this.bookings = bookings;
  }

  @GetMapping("/dashboard")
  public ProDashboard dashboard(@AuthenticationPrincipal AuthUser u) {
    return pro.dashboard(u.id());
  }

  @GetMapping("/requests")
  public List<BookingDto> requests(@AuthenticationPrincipal AuthUser u, @RequestParam(defaultValue = "PENDING") String status) {
    return pro.requests(u.id(), status);
  }

  @PostMapping("/bookings/{id}/accept")
  public BookingDto accept(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
    return bookings.respond(u.id(), id, true);
  }

  @PostMapping("/bookings/{id}/decline")
  public BookingDto decline(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
    return bookings.respond(u.id(), id, false);
  }

  @GetMapping("/calendar")
  public List<BookingDto> calendar(@AuthenticationPrincipal AuthUser u,
                                   @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
    return pro.calendar(u.id(), date);
  }

  @GetMapping("/earnings")
  public ProEarnings earnings(@AuthenticationPrincipal AuthUser u) {
    return pro.earnings(u.id());
  }

  @PostMapping("/payouts")
  public ProEarnings payout(@AuthenticationPrincipal AuthUser u) {
    return pro.payout(u.id());
  }

  @GetMapping("/hours")
  public List<HoursDto> hours(@AuthenticationPrincipal AuthUser u) {
    return pro.hours(u.id());
  }

  @PutMapping("/hours")
  public List<HoursDto> updateHours(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody List<HoursDto> hours) {
    return pro.updateHours(u.id(), hours);
  }

  @GetMapping("/settings")
  public ProSettings settings(@AuthenticationPrincipal AuthUser u) {
    return pro.settings(u.id());
  }

  @PutMapping("/settings")
  public ProSettings updateSettings(@AuthenticationPrincipal AuthUser u, @RequestBody ProSettings s) {
    return pro.updateSettings(u.id(), s);
  }

  @GetMapping("/services")
  public List<ServiceDto> services(@AuthenticationPrincipal AuthUser u) {
    return pro.services(u.id());
  }
}
