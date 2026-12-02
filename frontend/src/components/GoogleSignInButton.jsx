import React, { useEffect, useRef } from 'react';
import api from '../api/axios.js';

/**
 * Renders the official "Sign in with Google" button and, on success,
 * sends the ID token to our backend (/api/auth/google) which verifies
 * it and returns our own app JWT.
 */
export default function GoogleSignInButton({ onSuccess, onError }) {
  const buttonRef = useRef(null);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

    if (!clientId || clientId.includes('paste_your_google')) {
      return; 
    }

    function renderButton() {
      if (!window.google || !buttonRef.current) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          try {
            const { data } = await api.post('/auth/google', {
              credential: response.credential,
            });
            onSuccess(data);
          } catch (err) {
            onError?.(err.response?.data?.message || 'Google Sign-In failed');
          }
        },
      });

      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 320,
        text: 'continue_with',
      });
    }

    if (window.google) {
      renderButton();
    } else {
      // The GSI script is loaded async in index.html; poll briefly until ready.
      const interval = setInterval(() => {
        if (window.google) {
          clearInterval(interval);
          renderButton();
        }
      }, 200);
      return () => clearInterval(interval);
    }
  }, [onSuccess, onError]);

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (!clientId || clientId.includes('paste_your_google')) {
    return null;
  }

  return <div ref={buttonRef} className="flex justify-center my-4" />;
}
