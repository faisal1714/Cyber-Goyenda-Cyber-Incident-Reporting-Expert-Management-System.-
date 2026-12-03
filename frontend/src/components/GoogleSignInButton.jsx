
import React, { useEffect, useRef } from 'react';
import api from '../api/axios.js';

const GOOGLE_SCRIPT =
  'https://accounts.google.com/gsi/client';

export default function GoogleSignInButton({ onSuccess, onError }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const initializeGoogle = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonRef.current) {
        return;
      }

      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

      if (!clientId) {
        onError?.('Google Client ID is missing.');
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            const { data } = await api.post('/auth/google', {
              credential: response.credential,
            });

            onSuccess?.(data);
          } catch (error) {
            onError?.(
              error.response?.data?.message ||
              'Google Sign-In failed.'
            );
          }
        },
      });

      buttonRef.current.innerHTML = '';

      window.google.accounts.id.renderButton(buttonRef.current, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'rectangular',
        width: 320,
      });
    };

    let script = document.querySelector(
      `script[src="${GOOGLE_SCRIPT}"]`
    );

    if (window.google?.accounts?.id) {
      initializeGoogle();
    } else {
      if (!script) {
        script = document.createElement('script');
        script.src = GOOGLE_SCRIPT;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener('load', initializeGoogle);
      script.addEventListener('error', () => {
        onError?.('Unable to load Google Sign-In.');
      });
    }

    return () => {
      cancelled = true;
      script?.removeEventListener('load', initializeGoogle);
    };
  }, [onSuccess, onError]);

  return (
    <div className="flex justify-center my-3">
      <div ref={buttonRef}></div>
    </div>
  );
}
