function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="#3478d4" />
      <circle cx="16" cy="16" r="7" fill="none" stroke="#ffffff" strokeWidth="3" />
      <circle cx="23.5" cy="8.5" r="3" fill="#f2a93b" />
    </svg>
  );
}

export default Logo;