export function TypingDots({ name }: { name: string }) {
  const label = `${name} is typing`;
  return (
    <div
      data-testid="typing-indicator"
      aria-live="polite"
      aria-label={label}
      className="flex w-fit items-center gap-2.5 rounded-[22px] rounded-bl-md bg-tile px-[18px] py-3 text-muted-foreground"
    >
      <span className="flex items-center gap-1" aria-hidden="true">
        <span className="size-2 animate-bounce rounded-full bg-current [animation-delay:-0.3s]" />
        <span className="size-2 animate-bounce rounded-full bg-current [animation-delay:-0.15s]" />
        <span className="size-2 animate-bounce rounded-full bg-current" />
      </span>
      <span className="truncate">{label}</span>
    </div>
  );
}
