import { useEffect, useRef } from 'react';

interface MessageLogProps {
  messages: string[];
}

export const MessageLog = ({ messages }: MessageLogProps) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="bg-card border border-border rounded-sm p-2 h-24 overflow-y-auto">
      <h3 className="text-[10px] font-bold pixel-text mb-1 text-muted-foreground sticky top-0 bg-card">
        Message Log
      </h3>
      <div className="space-y-0.5 text-[10px]">
        {messages.length === 0 ? (
          <div className="text-muted-foreground italic">Messages will appear here...</div>
        ) : (
          messages.map((msg, i) => (
            <div key={i} className="text-foreground">
              › {msg}
            </div>
          ))
        )}
        <div ref={endRef} />
      </div>
    </div>
  );
};
