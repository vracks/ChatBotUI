'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import ChatWindow from '@/components/ChatWindow';
import InputBar from '@/components/InputBar';
import { type Message } from '@/components/MessageBubble';
import { streamChat } from '@/lib/api';
import { clearToken } from '@/lib/auth';

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export default function ChatPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');

  const handleSend = useCallback(async (text: string) => {
    if (streaming) return;

    setError('');
    setStreaming(true);

    const userMessage: Message = { id: generateId(), role: 'user', content: text };
    const assistantId = generateId();
    const assistantMessage: Message = { id: assistantId, role: 'assistant', content: '', streaming: true };

    setMessages(prev => [...prev, userMessage, assistantMessage]);

    await streamChat(text, {
      onToken(token) {
        setMessages(prev =>
          prev.map(m => m.id === assistantId ? { ...m, content: m.content + token } : m)
        );
      },
      onDone() {
        setMessages(prev =>
          prev.map(m => m.id === assistantId ? { ...m, streaming: false } : m)
        );
        setStreaming(false);
      },
      onError(err) {
        setMessages(prev =>
          prev.map(m =>
            m.id === assistantId
              ? { ...m, content: `Error: ${err.message}`, streaming: false }
              : m
          )
        );
        setError(err.message);
        setStreaming(false);
      },
    });
  }, [streaming]);

  const handleLogout = () => {
    clearToken();
    router.push('/login');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <h1 className="font-semibold text-white">AI Chat Gateway</h1>
        </div>

        <button
          onClick={handleLogout}
          className="text-xs text-slate-400 hover:text-white transition-colors px-2 py-1 rounded hover:bg-slate-700"
        >
          Sign out
        </button>
      </header>

      {/* Error banner */}
      {error && (
        <div className="px-4 py-2 bg-red-900/40 border-b border-red-700 text-red-300 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="ml-4 text-red-400 hover:text-red-200">
            &times;
          </button>
        </div>
      )}

      {/* Messages */}
      <ChatWindow messages={messages} />

      {/* Input */}
      <InputBar onSend={handleSend} disabled={streaming} />
    </div>
  );
}
