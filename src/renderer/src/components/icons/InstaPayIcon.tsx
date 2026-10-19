import React from 'react'

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string
}

export function InstaPayIcon({ className = 'h-5 w-5', ...props }: IconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <rect width="24" height="24" rx="6" fill="#702082" />
      {/* Dynamic lightning / send arrows characteristic of InstaPay */}
      <path
        d="M13.5 4.5L6.5 13H11.5L10.5 19.5L17.5 11H12.5L13.5 4.5Z"
        fill="#FFD200"
      />
      <circle cx="17.5" cy="6.5" r="1.5" fill="#FFFFFF" />
    </svg>
  )
}
