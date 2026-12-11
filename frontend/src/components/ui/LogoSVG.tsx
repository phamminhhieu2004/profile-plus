interface LogoSVGProps {
  className?: string
}

export default function LogoSVG({ className = 'w-8 h-8' }: LogoSVGProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`rounded-lg overflow-hidden shadow-sm ${className}`}
    >
      <defs>
        <linearGradient id="logo-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="10" fill="url(#logo-grad)" />
      <path
        d="M11 28V12h3.4l5.6 9.2L25.6 12H29v16h-3.3V18.1L20.9 26h-1.8l-4.8-7.9V28H11z"
        fill="#ffffff"
      />
    </svg>
  )
}
