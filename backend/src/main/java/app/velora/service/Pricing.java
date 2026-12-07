package app.velora.service;

import java.time.DayOfWeek;
import java.time.LocalTime;
import java.time.ZonedDateTime;

/** Off-peak pricing: weekday slots starting 1:00–3:59 PM get 15% off to fill quiet hours. */
public final class Pricing {
  public static final int OFF_PEAK_PERCENT = 15;
  private static final LocalTime FROM = LocalTime.of(13, 0);
  private static final LocalTime TO = LocalTime.of(16, 0);

  private Pricing() {}

  public static boolean isOffPeak(ZonedDateTime start) {
    DayOfWeek d = start.getDayOfWeek();
    if (d == DayOfWeek.SATURDAY || d == DayOfWeek.SUNDAY) return false;
    LocalTime t = start.toLocalTime();
    return !t.isBefore(FROM) && t.isBefore(TO);
  }

  public static int discountCents(int priceCents, ZonedDateTime start) {
    return isOffPeak(start) ? Math.round(priceCents * OFF_PEAK_PERCENT / 100f) : 0;
  }
}
