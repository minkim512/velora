package app.velora.config;

import app.velora.domain.Enums.Role;

/** The authenticated principal placed in the security context by {@link JwtFilter}. */
public record AuthUser(Long id, Role role, String name) {}
