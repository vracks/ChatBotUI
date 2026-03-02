import { getToken } from './auth';

export interface LoginResponse {
  token: string;
}

export async function login(username: string, password: string): Promise<LoginResponse> {
  const res = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'Login failed');
  }

  return res.json();
}

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: () => void;
  onError: (err: Error) => void;
}

export async function streamChat(
  message: string,
  callbacks: StreamCallbacks
): Promise<void> {
  const token = getToken();

  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) {
    const text = await res.text();
    callbacks.onError(new Error(text || `HTTP ${res.status}`));
    return;
  }

  if (!res.body) {
    callbacks.onError(new Error('No response body'));
    return;
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += value;

      // SSE events are separated by \n\n
      const events = buffer.split('\n\n');
      // Keep the last (potentially incomplete) chunk in the buffer
      buffer = events.pop() ?? '';

      for (const eventStr of events) {
        if (!eventStr.trim()) continue;

        const lines = eventStr.split('\n');
        let eventType = 'message';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5));
          }
        }

        // Join multi-line data fields (SSE spec splits on newlines)
        let data = dataLines.join('\n').trim();

        // Spring SSE JSON-encodes string data — unwrap quotes
        if (data) {
          try {
            data = JSON.parse(data);
          } catch {
            // Not JSON — use raw value
          }
        }

        if (eventType === 'done' || data === '[DONE]') {
          callbacks.onDone();
          return;
        }

        if (eventType === 'token' && data) {
          callbacks.onToken(data);
        }
      }
    }
  } catch (err) {
    callbacks.onError(err instanceof Error ? err : new Error(String(err)));
  } finally {
    reader.releaseLock();
  }

  callbacks.onDone();
}
