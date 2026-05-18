'use client';

import { useState, useRef, useEffect } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatInput({ onSend, disabled, placeholder }: ChatInputProps) {
  const [message, setMessage] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  }, [disabled]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setMessage('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        ref={inputRef}
        type="text"
        value={message}
        onChange={e => setMessage(e.target.value)}
        disabled={disabled}
        placeholder={placeholder || '输入追问...'}
        className="flex-1 bg-[#222] border border-[#333] rounded-lg px-4 py-2.5 text-sm text-[#e0e0e0] placeholder-[#555] focus:outline-none focus:border-[#d4af37]/50 focus:ring-1 focus:ring-[#d4af37]/20 transition-all disabled:opacity-50"
      />
      <button
        type="submit"
        disabled={disabled || !message.trim()}
        className="px-5 py-2.5 bg-[#d4af37] text-[#111] rounded-lg text-sm font-bold hover:bg-[#f0d060] disabled:bg-[#333] disabled:text-[#666] transition-all active:scale-95"
      >
        发送
      </button>
    </form>
  );
}
