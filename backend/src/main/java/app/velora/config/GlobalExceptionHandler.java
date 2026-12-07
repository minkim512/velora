package app.velora.config;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<Map<String, Object>> api(ApiException e) {
    return body(e.status(), e.code(), e.getMessage());
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<Map<String, Object>> validation(MethodArgumentNotValidException e) {
    var first = e.getBindingResult().getFieldErrors().stream().findFirst();
    String msg = first.map(f -> f.getField() + " " + f.getDefaultMessage()).orElse("Invalid request");
    return body(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", msg);
  }

  /** The no_double_booking exclusion constraint is the last line of defence against overlaps. */
  @ExceptionHandler(DataIntegrityViolationException.class)
  public ResponseEntity<Map<String, Object>> integrity(DataIntegrityViolationException e) {
    String m = String.valueOf(e.getMostSpecificCause().getMessage());
    if (m.contains("no_double_booking")) {
      return body(HttpStatus.CONFLICT, "SLOT_TAKEN", "That time was just booked by someone else. Please pick another slot.");
    }
    log.warn("Integrity violation: {}", m);
    return body(HttpStatus.CONFLICT, "CONFLICT", "The request conflicts with existing data.");
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<Map<String, Object>> denied(AccessDeniedException e) {
    return body(HttpStatus.FORBIDDEN, "FORBIDDEN", "You don't have access to this resource.");
  }

  private ResponseEntity<Map<String, Object>> body(HttpStatus status, String code, String message) {
    Map<String, Object> b = new LinkedHashMap<>();
    b.put("status", status.value());
    b.put("code", code);
    b.put("message", message);
    b.put("timestamp", Instant.now().toString());
    return ResponseEntity.status(status).body(b);
  }
}
