package app.velora.web;

import app.velora.service.AdminService;
import app.velora.web.Dtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
@Tag(name = "Admin")
public class AdminController {
  private final AdminService admin;

  public AdminController(AdminService admin) {
    this.admin = admin;
  }

  @GetMapping("/overview")
  public AdminOverview overview() {
    return admin.overview();
  }

  @GetMapping("/bookings")
  public PageDto<BookingDto> bookings(@RequestParam(required = false) String status, @RequestParam(required = false) String q,
                                      @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "10") int size) {
    return admin.bookings(status, q, page, size);
  }

  @GetMapping("/bookings/counts")
  public Map<String, Long> bookingCounts() {
    return admin.bookingCounts();
  }

  @GetMapping("/providers")
  public List<AdminProvider> providers(@RequestParam(required = false) String status) {
    return admin.providers(status);
  }

  @GetMapping("/providers/counts")
  public Map<String, Long> providerCounts() {
    return admin.providerCounts();
  }

  @PostMapping("/providers/{id}/approve")
  public AdminProvider approve(@PathVariable Long id) {
    return admin.decide(id, true);
  }

  @PostMapping("/providers/{id}/reject")
  public AdminProvider reject(@PathVariable Long id) {
    return admin.decide(id, false);
  }
}
