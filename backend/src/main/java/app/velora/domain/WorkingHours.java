package app.velora.domain;

import jakarta.persistence.*;
import java.time.LocalTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "working_hours")
@Getter
@Setter
public class WorkingHours {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @ManyToOne(fetch = FetchType.LAZY)
  @JoinColumn(name = "professional_id")
  private Professional professional;

  /** ISO day of week: 1 = Monday … 7 = Sunday. */
  @Column(name = "day_of_week", columnDefinition = "smallint")
  private int dayOfWeek;

  private LocalTime startTime;
  private LocalTime endTime;
  private boolean active = true;
}
