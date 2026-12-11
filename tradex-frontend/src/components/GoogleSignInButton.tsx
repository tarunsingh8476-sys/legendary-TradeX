import { useEffect, useRef, useState } from 'react';

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: 'outline' | 'filled_blue' | 'filled_black';
      size?: 'large' | 'medium' | 'small';
      width?: number;
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
      shape?: 'rectangular' | 'pill';
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface GoogleSignInButtonProps {
  enabled: boolean;
  clientId: string;
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  disabled?: boolean;
  onCredential: (idToken: string) => Promise<void> | void;
  onError?: (message: string) => void;
}

export function GoogleSignInButton({
  enabled,
  clientId,
  text = 'continue_with',
  disabled = false,
  onCredential,
  onError,
}: GoogleSignInButtonProps) {
  const buttonContainerRef = useRef<HTMLDivElement | null>(null);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const [scriptError, setScriptError] = useState(false);

  onCredentialRef.current = onCredential;
  onErrorRef.current = onError;

  useEffect(() => {
    if (!enabled || !clientId) {
      return;
    }

    let cancelled = false;

    const initializeButton = () => {
      if (cancelled || !buttonContainerRef.current || !window.google?.accounts?.id) {
        return;
      }

      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: (response) => {
          if (response.credential) {
            onCredentialRef.current(response.credential);
          } else {
            onErrorRef.current?.('Google did not return an identity credential.');
          }
        },
      });

      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'outline',
        size: 'large',
        width: 360,
        text,
        shape: 'rectangular',
      });
    };

    if (window.google?.accounts?.id) {
      initializeButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (existingScript) {
      existingScript.addEventListener('load', initializeButton);
      return () => {
        cancelled = true;
        existingScript.removeEventListener('load', initializeButton);
      };
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeButton;
    script.onerror = () => {
      if (!cancelled) {
        setScriptError(true);
      }
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [enabled, clientId, text]);

  if (!enabled || !clientId) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-center text-xs text-slate-500">
        Google Sign-In unavailable in local mode — configure <code className="font-mono text-slate-700">GOOGLE_CLIENT_ID</code> to enable.
      </div>
    );
  }

  if (scriptError) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-700">
        Unable to load Google Sign-In script. Check internet access or ad-blockers.
      </div>
    );
  }

  return (
    <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
      <div ref={buttonContainerRef} className="flex justify-center" />
    </div>
  );
}
