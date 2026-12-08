import { Loader2 } from 'lucide-react'

export default function Spinner({ size = 18, className = '' }) {
  return (
    <span className={`spinner ${className}`.trim()} aria-hidden="true">
      <Loader2 size={size} />
    </span>
  )
}
