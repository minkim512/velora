package app.velora.web;

import app.velora.config.AuthUser;
import app.velora.service.AuthService;
import app.velora.web.Dtos.*;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@Tag(name = "Auth")
public class AuthController {
  private final AuthService auth;

  public AuthController(AuthService auth) {
    this.auth = auth;
  }

  @PostMapping("/api/auth/register")
  @ResponseStatus(HttpStatus.CREATED)
  public AuthResponse register(@Valid @RequestBody RegisterRequest r) {
    return auth.register(r);
  }

  @PostMapping("/api/auth/register-pro")
  @ResponseStatus(HttpStatus.CREATED)
  public AuthResponse registerPro(@Valid @RequestBody RegisterProRequest r) {
    return auth.registerPro(r);
  }

  @PostMapping("/api/auth/login")
  public AuthResponse login(@Valid @RequestBody LoginRequest r) {
    return auth.login(r);
  }

  @GetMapping("/api/me")
  public UserDto me(@AuthenticationPrincipal AuthUser u) {
    return auth.me(u.id());
  }
}
