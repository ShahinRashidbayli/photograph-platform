/**
 * Stripe.js sets `__stripe_mid`/`__stripe_sid` the moment its script runs, so
 * the script must not be on the page until a client starts a payment (§25
 * TTDSG). The customer portal and the payments page import the modal
 * statically; what keeps Stripe off those pages is that importing the modal
 * does not inject the script. The real `@stripe/stripe-js` is used here — no
 * mock — because the side effect under test lives in that package.
 */

const STRIPE_SCRIPT = 'script[src^="https://js.stripe.com"]';

// The package root injects on a resolved promise, not synchronously.
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
  document.querySelectorAll(STRIPE_SCRIPT).forEach((el) => el.remove());
});

describe('loading StripePaymentModal', () => {
  it('does not put Stripe.js on the page when the modal is only imported', async () => {
    jest.isolateModules(() => {
      require('./StripePaymentModal');
    });
    await flush();

    expect(document.querySelector(STRIPE_SCRIPT)).toBeNull();
  });

  it('puts Stripe.js on the page once a payment asks for it', async () => {
    // Proves the selector above sees the script when it is there, so the
    // first test passing means "not loaded" rather than "not detectable".
    let loadStripe: typeof import('@stripe/stripe-js/pure').loadStripe;
    jest.isolateModules(() => {
      ({ loadStripe } = require('@stripe/stripe-js/pure'));
    });
    void loadStripe!('pk_test_123').catch(() => undefined);
    await flush();

    expect(document.querySelector(STRIPE_SCRIPT)).not.toBeNull();
  });
});
