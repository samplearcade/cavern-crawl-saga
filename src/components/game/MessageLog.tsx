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
    <div className="bg-card/80 border border-border rounded-sm p-1 h-16 overflow-y-auto backdrop-blur-sm w-[160px]">
      <h3 className="text-[7px] font-bold pixel-text mb-0.5 text-muted-foreground sticky top-0 bg-card/80">
        Log
      </h3>
      <div className="space-y-0 text-[7px] leading-tight">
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
