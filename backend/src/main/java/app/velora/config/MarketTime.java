package app.velora.config;

import java.time.ZoneId;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Marketplace time zone — slots, "today" and reports are computed in venue local time. */
@Component
public class MarketTime {
  private final ZoneId zone;

  public MarketTime(@Value("${app.zone}") String zone) {
    this.zone = ZoneId.of(zone);
  }

  public ZoneId zone() { return zone; }
}
