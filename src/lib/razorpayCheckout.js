/**
 * Load the Razorpay checkout script on demand.
 *
 * `new window.Razorpay(...)` throws "is not a constructor" if the script was
 * never added to the page, so every checkout entry point must await this first
 * — ideally before creating the order, so a load failure can't leave an orphan
 * pending order behind.
 */
export function loadRazorpayCheckout() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();

    const existing = document.querySelector('script[src*="checkout.razorpay.com"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Could not load the payment gateway')));
      return;
    }

    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load the payment gateway — check your connection'));
    document.body.appendChild(s);
  });
}

export default loadRazorpayCheckout;
