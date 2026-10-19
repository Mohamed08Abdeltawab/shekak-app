import React from 'react'

interface IconProps extends React.SVGProps<SVGSVGElement> {
  className?: string
}

export function VodafoneCashIcon({ className = 'h-5 w-5', ...props }: IconProps): React.JSX.Element {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="11" fill="#E60000" />
      <path
        d="M12 5.5C8.41 5.5 5.5 8.41 5.5 12C5.5 15.59 8.41 18.5 12 18.5C15.59 18.5 18.5 15.59 18.5 12C18.5 8.41 15.59 5.5 12 5.5ZM12.7 15.2C10.4 15.2 8.6 13.5 8.6 11.3C8.6 9.1 10.3 7.5 12.3 7.5C14.3 7.5 15.8 9 15.8 10.9C15.8 12.8 14.4 14.3 12.7 15.2Z"
        fill="white"
      />
      <circle cx="12.4" cy="11.2" r="2.1" fill="#E60000" />
    </svg>
  )
}
