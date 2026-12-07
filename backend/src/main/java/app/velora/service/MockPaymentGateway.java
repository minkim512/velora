package app.velora.service;

import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Test-mode gateway: behaves like a card processor, rejects the documented decline test card. */
@Component
public class MockPaymentGateway implements PaymentGateway {
  private static final Logger log = LoggerFactory.getLogger(MockPaymentGateway.class);
  public static final String DECLINE_CARD = "pm_card_declined";

  @Override
  public String authorize(long customerId, int amountCents, String paymentMethod) {
    if (DECLINE_CARD.equals(paymentMethod)) {
      throw new app.velora.config.ApiException(org.springframework.http.HttpStatus.PAYMENT_REQUIRED, "CARD_DECLINED",
          "Your card was declined. Try another payment method.");
    }
    String ref = "pi_test_" + UUID.randomUUID().toString().replace("-", "").substring(0, 20);
    log.info("authorize {} cents for customer {} → {}", amountCents, customerId, ref);
    return ref;
  }

  @Override
  public void capture(String ref, int amountCents) {
    log.info("capture {} cents on {}", amountCents, ref);
  }

  @Override
  public void voidAuthorization(String ref) {
    log.info("void {}", ref);
  }
}
