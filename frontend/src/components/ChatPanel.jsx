import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { io } from 'socket.io-client';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5050/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || API_URL.replace(/\/api\/?$/, '');

/**
 * Real-time chat for one incident.
 * Props:
 *   incidentId - the incident whose thread is shown
 *   role       - 'user' | 'expert' | 'admin' (decides which stored token is used)
 */
export default function ChatPanel({ incidentId, role = 'user' }) {
  const token = localStorage.getItem(`cg_${role}_token`);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('connecting'); // connecting | ready | disabled | error
  const [error, setError] = useState('');
  const socketRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      try {
        const { data } = await axios.get(`${API_URL}/chat/${incidentId}/messages`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;
        setMessages(data.messages);
        if (!data.chatEnabled) {
          setStatus('disabled');
          return;
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setError(err.response?.data?.message || 'Could not load chat');
        }
        return;
      }

      const socket = io(SOCKET_URL, { auth: { token } });
      socketRef.current = socket;

      socket.on('connect', () => {
        socket.emit('chat:join', incidentId, (res) => {
          if (cancelled) return;
          if (res?.ok) setStatus('ready');
          else {
            setStatus('error');
            setError(res?.error || 'Could not join chat');
          }
        });
      });
      socket.on('connect_error', () => {
        if (!cancelled) {
          setStatus('error');
          setError('Live connection failed');
        }
      });
      socket.on('chat:message', (msg) => {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      });
    }

    start();
    return () => {
      cancelled = true;
      socketRef.current?.disconnect();
    };
  }, [incidentId, token]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function send(e) {
    e.preventDefault();
    const message = text.trim();
    if (!message || status !== 'ready') return;
    socketRef.current.emit('chat:message', { incidentId, message }, (res) => {
      if (!res?.ok) setError(res?.error || 'Message not sent');
    });
    setText('');
  }

  if (status === 'disabled') {
    return (
      <p className="text-gray-400 text-sm">
        Live chat opens once an expert is assigned to this case.
      </p>
    );
  }

  return (
    <div>
      <div className="h-72 overflow-y-auto bg-gray-900 rounded p-3 space-y-2">
        {messages.length === 0 && (
          <p className="text-gray-500 text-sm text-center mt-8">No messages yet. Say hello!</p>
        )}
        {messages.map((m) => {
          const mine = m.sender_type === role;
          return (
            <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[80%] rounded-lg px-3 py-2 text-sm ${
                  mine ? 'bg-cyan-500 text-black' : 'bg-gray-700 text-white'
                }`}
              >
                {!mine && <p className="text-xs text-cyan-300 mb-0.5">{m.sender_name}</p>}
                <p className="break-words whitespace-pre-wrap">{m.message}</p>
                <p className={`text-[10px] mt-1 ${mine ? 'text-black/60' : 'text-gray-400'}`}>
                  {new Date(m.sent_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {error && <p className="text-red-400 text-xs mt-2">{error}</p>}

      <form onSubmit={send} className="flex gap-2 mt-3">
        <input
          className="auth-input mb-0"
          placeholder={status === 'ready' ? 'Type a message...' : 'Connecting...'}
          maxLength={1000}
          value={text}
          disabled={status !== 'ready'}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="auth-btn w-auto px-5" disabled={status !== 'ready'}>
          Send
        </button>
      </form>
    </div>
  );
}
