import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastMessage } from '../types/countdown'

interface ToastContainerProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const iconMap = {
          success: <CheckCircle2 className="h-5 w-5 text-[#8B5CF6]" />,
          info: <Info className="h-5 w-5 text-[#A78BFA]" />,
          error: <AlertCircle className="h-5 w-5 text-rose-400" />,
        }

        const borderMap = {
          success: 'border-[#8B5CF6]/40',
          info: 'border-[#8B5CF6]/30',
          error: 'border-rose-500/40',
        }

        return (
          <div
            key={toast.id}
            className={`animate-toast-in pointer-events-auto glass-panel flex items-start gap-3 rounded-xl px-4 py-3.5 ${borderMap[toast.type]}`}
          >
            <div className="mt-0.5 flex-shrink-0">{iconMap[toast.type]}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#F5F3FA]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#A79BBF]">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-[#A79BBF] transition hover:bg-white/5 hover:text-[#F5F3FA]"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
