package app.velora.domain;

import app.velora.domain.Enums.ProStatus;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "professionals")
@Getter
@Setter
public class Professional {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @OneToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "user_id")
  private User user;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "venue_id")
  private Venue venue;

  private String displayName;
  private String title;
  private String category;
  private String city;
  private String avatarUrl;

  @Enumerated(EnumType.STRING)
  private ProStatus status;

  private boolean docId;
  private boolean docLicense;
  private boolean docInsurance;
  private boolean autoAcceptReturning = true;
  private int dailyGoalCents = 60000;
  private BigDecimal rating = BigDecimal.ZERO;
  private int reviewCount;
  private Instant createdAt = Instant.now();

  @ManyToMany
  @JoinTable(
      name = "professional_services",
      joinColumns = @JoinColumn(name = "professional_id"),
      inverseJoinColumns = @JoinColumn(name = "service_id"))
  private Set<ServiceItem> services = new HashSet<>();

  public boolean documentsComplete() {
    return docId && docLicense && docInsurance;
  }
}
