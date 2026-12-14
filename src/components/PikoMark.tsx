export function PikoMark({
  size = 28,
  showWordmark = true,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="9" fill="#E11D48" />
        {/* Stylized NFC wave + tap dot */}
        <circle cx="11.5" cy="19.5" r="3" fill="#FFFFFF" />
        <path
          d="M12.5 12.5C16.09 12.5 19 15.41 19 19"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M12.5 8C18.575 8 23.5 12.925 23.5 19"
          stroke="#FFFFFF"
          strokeOpacity="0.72"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-semibold tracking-[-0.03em] text-[#111111] text-[17px] leading-none">
          Piko
        </span>
      )}
    </span>
  );
}
