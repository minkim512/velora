package app.velora.domain;

import app.velora.domain.Enums.PayoutStatus;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "payouts")
@Getter
@Setter
public class Payout {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "professional_id")
  private Professional professional;

  private int amountCents;

  @Enumerated(EnumType.STRING)
  private PayoutStatus status;

  private Instant createdAt = Instant.now();
}
