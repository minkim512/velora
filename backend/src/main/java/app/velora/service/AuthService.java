package app.velora.service;

import app.velora.config.ApiException;
import app.velora.config.JwtService;
import app.velora.domain.Enums.ProStatus;
import app.velora.domain.Enums.Role;
import app.velora.domain.Professional;
import app.velora.domain.User;
import app.velora.repo.ProfessionalRepository;
import app.velora.repo.UserRepository;
import app.velora.web.Dtos.*;
import app.velora.web.Mapper;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {
  private final UserRepository users;
  private final ProfessionalRepository pros;
  private final PasswordEncoder encoder;
  private final JwtService jwt;
  private final Mapper map;

  public AuthService(UserRepository users, ProfessionalRepository pros, PasswordEncoder encoder, JwtService jwt, Mapper map) {
    this.users = users;
    this.pros = pros;
    this.encoder = encoder;
    this.jwt = jwt;
    this.map = map;
  }

  @Transactional
  public AuthResponse register(RegisterRequest r) {
    User u = newUser(r.name(), r.email(), r.password(), Role.CUSTOMER);
    return new AuthResponse(jwt.issue(u), map.user(u, null));
  }

  /** Professionals sign up as PENDING and appear in the admin verification queue. */
  @Transactional
  public AuthResponse registerPro(RegisterProRequest r) {
    User u = newUser(r.name(), r.email(), r.password(), Role.PROVIDER);
    Professional p = new Professional();
    p.setUser(u);
    p.setDisplayName(r.name());
    p.setTitle(r.businessName() == null || r.businessName().isBlank() ? r.category() + " professional" : r.businessName());
    p.setCategory(r.category());
    p.setCity(r.city());
    p.setStatus(ProStatus.PENDING);
    pros.save(p);
    return new AuthResponse(jwt.issue(u), map.user(u, p.getId()));
  }

  @Transactional(readOnly = true)
  public AuthResponse login(LoginRequest r) {
    User u = users.findByEmailIgnoreCase(r.email().trim())
        .filter(x -> encoder.matches(r.password(), x.getPasswordHash()))
        .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "BAD_CREDENTIALS", "Email or password is incorrect."));
    return new AuthResponse(jwt.issue(u), map.user(u, proId(u)));
  }

  @Transactional(readOnly = true)
  public UserDto me(Long userId) {
    User u = users.findById(userId).orElseThrow(() -> ApiException.notFound("User"));
    return map.user(u, proId(u));
  }

  private Long proId(User u) {
    return u.getRole() == Role.PROVIDER ? pros.findByUserId(u.getId()).map(Professional::getId).orElse(null) : null;
  }

  private User newUser(String name, String email, String password, Role role) {
    if (users.existsByEmailIgnoreCase(email.trim())) {
      throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists.");
    }
    User u = new User();
    u.setName(name.trim());
    u.setEmail(email.trim().toLowerCase());
    u.setPasswordHash(encoder.encode(password));
    u.setRole(role);
    return users.save(u);
  }
}
