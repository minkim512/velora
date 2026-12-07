package app.velora.domain;

/** Enum holder so the domain vocabulary lives in one place. */
public final class Enums {
  private Enums() {}

  public enum Role { CUSTOMER, PROVIDER, ADMIN }

  public enum ProStatus { PENDING, ACTIVE, SUSPENDED, REJECTED }

  public enum BookingStatus {
    PENDING, CONFIRMED, COMPLETED, CANCELLED, DECLINED;

    public boolean isActive() { return this == PENDING || this == CONFIRMED; }
  }

  public enum PaymentStatus { AUTHORIZED, CAPTURED, PARTIALLY_CAPTURED, VOIDED, REFUNDED }

  public enum PayoutStatus { PAID, FAILED }
}
