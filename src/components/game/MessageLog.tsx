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
    <div className="bg-card border-2 border-border rounded-sm p-3 h-32 overflow-y-auto">
      <h3 className="text-sm font-bold pixel-text mb-2 text-muted-foreground sticky top-0 bg-card">
        Message Log
      </h3>
      <div className="space-y-1 text-xs">
        {messages.length === 0 ? (
          <div className="text-muted-foreground italic">Welcome to the caves...</div>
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
