package app.velora.domain;

import app.velora.domain.Enums.Role;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
public class User {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  private String email;
  private String passwordHash;
  private String name;

  @Enumerated(EnumType.STRING)
  private Role role;

  private String phone;
  private String avatarUrl;
  private Instant createdAt = Instant.now();
}
