package app.velora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import app.velora.config.ApiException;
import app.velora.config.MarketTime;
import app.velora.domain.Enums.ProStatus;
import app.velora.domain.Enums.Role;
import app.velora.domain.Professional;
import app.velora.domain.User;
import app.velora.repo.ProfessionalRepository;
import app.velora.repo.UserRepository;
import app.velora.service.AdminService;
import app.velora.service.AvailabilityService;
import app.velora.service.BookingService;
import app.velora.web.Dtos.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@Testcontainers
class BookingFlowTest {

  @Container
  @ServiceConnection
  static PostgreSQLContainer<?> db = new PostgreSQLContainer<>("postgres:16-alpine");

  @Autowired BookingService bookings;
  @Autowired AvailabilityService availability;
  @Autowired AdminService admin;
  @Autowired UserRepository users;
  @Autowired ProfessionalRepository pros;
  @Autowired MarketTime time;
  @Autowired TransactionTemplate tx;

  record Target(Long proId, Long serviceId, SlotDto slot) {}

  /** First free slot for Emma, searching forward from tomorrow. */
  Target freeSlot() {
    return freeSlot(1);
  }

  Target freeSlot(int fromDays) {
    return tx.execute(s -> {
      Professional emma = pros.findByUserId(users.findByEmailIgnoreCase("emma@velora.app").orElseThrow().getId()).orElseThrow();
      Long serviceId = emma.getServices().stream().map(x -> x.getId()).sorted().toList().get(0);
      for (int d = fromDays; d < fromDays + 30; d++) {
        AvailabilityDto a = availability.slots(serviceId, emma.getId(), LocalDate.now(time.zone()).plusDays(d));
        for (SlotDto slot : a.slots()) if (slot.available()) return new Target(emma.getId(), serviceId, slot);
      }
      throw new IllegalStateException("no free slot");
    });
  }

  @Test
  void twoCustomersRacingForTheSameSlotOnlyOneWins() throws Exception {
    Target t = freeSlot();
    List<User> customers = users.findByRole(Role.CUSTOMER).subList(1, 9);
    ExecutorService pool = Executors.newFixedThreadPool(customers.size());
    CountDownLatch go = new CountDownLatch(1);
    List<Future<String>> results = new ArrayList<>();
    for (User c : customers) {
      results.add(pool.submit(() -> {
        go.await();
        try {
          bookings.create(c.getId(), new CreateBookingRequest(t.serviceId(), t.proId(), t.slot().start(), null, "pm_card_visa"));
          return "OK";
        } catch (ApiException e) {
          return e.code();
        } catch (DataIntegrityViolationException e) {
          return "SLOT_TAKEN";
        }
      }));
    }
    go.countDown();
    List<String> outcomes = new ArrayList<>();
    for (Future<String> f : results) outcomes.add(f.get(30, TimeUnit.SECONDS));
    pool.shutdown();

    assertThat(outcomes).filteredOn("OK"::equals).hasSize(1);
    assertThat(outcomes).filteredOn("SLOT_TAKEN"::equals).hasSize(customers.size() - 1);

    LocalDate day = t.slot().start().atZone(time.zone()).toLocalDate();
    AvailabilityDto after = tx.execute(s -> availability.slots(t.serviceId(), t.proId(), day));
    assertThat(after.slots()).filteredOn(s -> s.start().equals(t.slot().start())).allMatch(s -> !s.available());
  }

  @Test
  void cancellingWellAheadIsFreeAndReleasesTheSlot() {
    Target t = freeSlot(3);
    User alex = users.findByEmailIgnoreCase("alex@velora.app").orElseThrow();
    BookingDto b = bookings.create(alex.getId(), new CreateBookingRequest(t.serviceId(), t.proId(), t.slot().start(), "Window seat please", null));
    BookingDto cancelled = bookings.cancelByCustomer(alex.getId(), b.id());
    assertThat(cancelled.status()).isEqualTo("CANCELLED");
    assertThat(cancelled.cancellationFeeCents()).isZero();
    // slot can be booked again
    BookingDto again = bookings.create(alex.getId(), new CreateBookingRequest(t.serviceId(), t.proId(), t.slot().start(), null, null));
    assertThat(again.status()).isIn("PENDING", "CONFIRMED");
  }

  @Test
  void declinedCardDoesNotCreateABooking() {
    Target t = freeSlot();
    User alex = users.findByEmailIgnoreCase("alex@velora.app").orElseThrow();
    assertThatThrownBy(() -> bookings.create(alex.getId(),
        new CreateBookingRequest(t.serviceId(), t.proId(), t.slot().start(), null, "pm_card_declined")))
        .isInstanceOf(ApiException.class).hasMessageContaining("declined");
    AvailabilityDto still = tx.execute(s -> availability.slots(t.serviceId(), t.proId(), t.slot().start().atZone(time.zone()).toLocalDate()));
    assertThat(still.slots()).filteredOn(s -> s.start().equals(t.slot().start())).allMatch(SlotDto::available);
  }

  @Test
  void providerWithMissingDocumentsCannotBeApproved() {
    List<AdminProvider> queue = admin.providers("PENDING");
    AdminProvider incomplete = queue.stream().filter(p -> !(p.docId() && p.docLicense() && p.docInsurance())).findFirst().orElseThrow();
    assertThatThrownBy(() -> admin.decide(incomplete.id(), true)).isInstanceOf(ApiException.class);
    AdminProvider complete = queue.stream().filter(p -> p.docId() && p.docLicense() && p.docInsurance()).findFirst().orElseThrow();
    assertThat(admin.decide(complete.id(), true).status()).isEqualTo(ProStatus.ACTIVE.name());
  }

  @Test
  void adminOverviewHasThirtyDaysOfData() {
    AdminOverview o = admin.overview();
    assertThat(o.series()).hasSize(30);
    assertThat(o.kpis()).hasSize(4);
    assertThat(o.series().stream().mapToInt(DayPoint::bookings).sum()).isGreaterThan(100);
  }
}
