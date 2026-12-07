package app.velora.web;

import app.velora.config.AuthUser;
import app.velora.domain.Enums.Role;
import app.velora.service.BookingService;
import app.velora.web.Dtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@Tag(name = "Bookings (customer)")
public class BookingController {
  private final BookingService bookings;

  public BookingController(BookingService bookings) {
    this.bookings = bookings;
  }

  @PostMapping("/api/bookings")
  @ResponseStatus(HttpStatus.CREATED)
  public BookingDto create(@AuthenticationPrincipal AuthUser u, @Valid @RequestBody CreateBookingRequest r) {
    return bookings.create(u.id(), r);
  }

  @GetMapping("/api/bookings")
  public List<BookingDto> mine(@AuthenticationPrincipal AuthUser u) {
    return bookings.mine(u.id());
  }

  @GetMapping("/api/bookings/{id}")
  public BookingDto get(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
    return bookings.get(u.id(), id, u.role() == Role.ADMIN);
  }

  @PostMapping("/api/bookings/{id}/cancel")
  public BookingDto cancel(@AuthenticationPrincipal AuthUser u, @PathVariable Long id) {
    return bookings.cancelByCustomer(u.id(), id);
  }

  @PostMapping("/api/bookings/{id}/review")
  public BookingDto review(@AuthenticationPrincipal AuthUser u, @PathVariable Long id, @Valid @RequestBody ReviewRequest r) {
    return bookings.review(u.id(), id, r);
  }
}
