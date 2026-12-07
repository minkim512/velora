package app.velora.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** A bookable service on a venue's menu (named ServiceItem to avoid clashing with Spring's @Service). */
@Entity
@Table(name = "services")
@Getter
@Setter
public class ServiceItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "venue_id")
  private Venue venue;

  private String name;
  private String category;
  private int durationMin;
  private int priceCents;
  private String description;
  private boolean active = true;
}
