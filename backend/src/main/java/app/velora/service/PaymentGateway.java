package app.velora.service;

/**
 * Payment abstraction. The demo uses {@link MockPaymentGateway}; a Stripe implementation
 * (PaymentIntent with capture_method=manual) plugs in here without touching booking logic.
 */
public interface PaymentGateway {
  /** Places a hold on the customer's card and returns a provider reference. */
  String authorize(long customerId, int amountCents, String paymentMethod);

  void capture(String ref, int amountCents);

  void voidAuthorization(String ref);
}
