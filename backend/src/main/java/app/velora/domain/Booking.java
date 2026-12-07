package app.velora.domain;

import app.velora.domain.Enums.BookingStatus;
import app.velora.domain.Enums.PaymentStatus;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "bookings")
@Getter
@Setter
public class Booking {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String code;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "customer_id")
  private User customer;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "professional_id")
  private Professional professional;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "venue_id")
  private Venue venue;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "service_id")
  private ServiceItem service;

  private Instant startAt;
  private Instant endAt;
  private int priceCents;
  private int discountCents;
  private int cancellationFeeCents;

  @Enumerated(EnumType.STRING)
  private BookingStatus status;

  @Enumerated(EnumType.STRING)
  private PaymentStatus paymentStatus;

  private String paymentRef;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "payout_id")
  private Payout payout;

  private String note;
  private Instant createdAt = Instant.now();

  /** What the customer pays for the service after discounts. */
  public int totalCents() {
    return priceCents - discountCents;
  }
}
