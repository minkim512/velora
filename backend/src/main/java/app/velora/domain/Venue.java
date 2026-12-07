package app.velora.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "venues")
@Getter
@Setter
public class Venue {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String name;
  private String category;
  private String address;
  private String neighborhood;
  private String city;
  private Double lat;
  private Double lng;
  private String coverUrl;
  private String description;
  private LocalTime openTime;
  private LocalTime closeTime;
  private boolean mobileService;
  private BigDecimal rating = BigDecimal.ZERO;
  private int reviewCount;
  private Instant createdAt = Instant.now();
}
