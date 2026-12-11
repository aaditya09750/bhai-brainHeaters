export function BhaiMark({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 2.5L14.6 9.4L21.5 12L14.6 14.6L12 21.5L9.4 14.6L2.5 12L9.4 9.4L12 2.5Z"
        fill="#F0875E"
      />
      <circle cx="12" cy="12" r="2.2" fill="#0D0D0D" />
      <circle cx="18.5" cy="5.5" r="1.4" fill="#D4E16A" />
    </svg>
  );
}
