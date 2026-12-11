declare global {
  interface Window {
    grecaptcha?: {
      ready: (cb: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

let recaptchaLoadPromise: Promise<void> | null = null;

function loadRecaptchaScript(siteKey: string): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.resolve();
  }
  if (window.grecaptcha) {
    return Promise.resolve();
  }
  if (recaptchaLoadPromise) {
    return recaptchaLoadPromise;
  }

  recaptchaLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      recaptchaLoadPromise = null;
      reject(new Error('Failed to load Google reCAPTCHA script.'));
    };
    document.head.appendChild(script);
  });

  return recaptchaLoadPromise;
}

export async function executeRecaptcha(
  enabled: boolean,
  siteKey: string,
  action: string
): Promise<string | undefined> {
  if (!enabled || !siteKey) {
    return undefined;
  }

  await loadRecaptchaScript(siteKey);

  return new Promise((resolve, reject) => {
    if (!window.grecaptcha) {
      reject(new Error('reCAPTCHA is not initialized.'));
      return;
    }
    window.grecaptcha.ready(() => {
      window.grecaptcha!
        .execute(siteKey, { action })
        .then(resolve)
        .catch(() => reject(new Error('Failed to execute reCAPTCHA challenge.')));
    });
  });
}
