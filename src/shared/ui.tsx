import { useEffect, type ReactNode } from 'react'
import { AlertTriangle, Inbox, Info, Trash2, X } from 'lucide-react'
import type { AlertOptions } from '../lib'
import { money } from '../lib'

export const COLORS = [
  '#70d6a5',
  '#ff7b7b',
  '#7bb6ff',
  '#ffd27b',
  '#c39bff',
  '#ff9f6b',
  '#5ee0e0',
  '#8b9691',
]

export const inp = `
  w-full min-h-[42px] rounded-xl
  border border-white/[0.09]
  bg-white/[0.035]
  px-3.5 py-2.5
  text-sm text-ink
  outline-none
  transition-all duration-200
  placeholder:text-mute/50
  hover:border-white/[0.15]
  focus:border-brand/50
  focus:bg-white/[0.05]
  focus:ring-4
  focus:ring-brand/[0.09]
  disabled:cursor-not-allowed disabled:opacity-50
`

export const btn = `
  inline-flex items-center gap-2 whitespace-nowrap
  min-h-[42px] rounded-xl
  bg-brand
  px-4 py-2.5
  text-sm font-semibold text-bg
  shadow-[0_1px_0_rgba(255,255,255,0.25)_inset,0_8px_24px_-8px_rgba(112,214,165,0.45)]
  transition-all duration-200
  hover:bg-[#82e0b3]
  hover:shadow-[0_1px_0_rgba(255,255,255,0.3)_inset,0_10px_28px_-8px_rgba(112,214,165,0.55)]
  active:scale-[0.98]
  disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:bg-brand
`

export const btnGhost = `
  inline-flex items-center justify-center gap-2 whitespace-nowrap
  min-h-[42px] rounded-xl
  border border-white/[0.09]
  bg-white/[0.03]
  px-4 py-2.5
  text-sm font-medium text-mute
  transition-all duration-200
  hover:border-white/[0.16] hover:bg-white/[0.06] hover:text-ink
  active:scale-[0.98]
`

export const tip = {
  contentStyle: {
    background: 'rgba(17, 22, 25, 0.95)',
    border: '1px solid rgba(255,255,255,0.09)',
    borderRadius: 12,
    color: '#f4f6f5',
    fontSize: 12,
    padding: '8px 12px',
    boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
    backdropFilter: 'blur(14px)',
  },
  labelStyle: { color: '#8f9a95', marginBottom: 4, fontSize: 11 },
  itemStyle: { color: '#f4f6f5', padding: 0 },
  formatter: (v: unknown) => money(Number(v)),
}

export const Card = ({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) => (
  <div
    className={`
      relative overflow-hidden
      rounded-2xl
      border border-white/[0.075]
      bg-[#111619]
      p-5
      shadow-[0_1px_0_rgba(255,255,255,0.045)_inset,0_18px_45px_-28px_rgba(0,0,0,0.9)]
      backdrop-blur-xl
      transition-all duration-300
      hover:-translate-y-0.5 hover:border-brand/20 hover:shadow-[0_22px_55px_-30px_rgba(112,214,165,0.18)]
      ${className}
    `}
  >
    {children}
  </div>
)

export const Title = ({
  children,
  right,
}: {
  children: ReactNode
  right?: ReactNode
}) => (
  <div className="app-page-heading mb-6 flex flex-wrap items-center justify-between gap-3">
    <h2 className="min-w-0 text-2xl font-semibold tracking-tight md:text-[28px]">
      {children}
    </h2>
    {right}
  </div>
)

export const Empty = ({ t, icon }: { t: string; icon?: ReactNode }) => (
  <div className="flex flex-col items-center gap-3 py-10 text-center">
    <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/[0.07] bg-white/[0.03] text-mute/70">
      {icon ?? <Inbox size={20} strokeWidth={1.6} />}
    </span>
    <p className="max-w-xs text-sm leading-relaxed text-mute">{t}</p>
  </div>
)

export const IconBtn = ({
  onClick,
  children,
  label,
}: {
  onClick: () => void
  children: ReactNode
  label?: string
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="
      grid h-9 w-9 place-items-center
      rounded-lg
      text-mute
      transition-all duration-200
      hover:bg-white/[0.07]
      hover:text-ink
      active:scale-95
    "
  >
    {children}
  </button>
)

export function Modal({
  title,
  onClose,
  children,
  position = 'top',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  position?: 'bottom' | 'center' | 'raised' | 'lower' | 'top'
}) {
  useEffect(() => {
    if (position === 'bottom') return
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [position])

  const centered = position !== 'bottom'
  const verticalPosition = centered
    ? position === 'top'
      ? 'items-start px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4'
      : position === 'lower'
        ? 'items-center px-4 pt-[calc(20rem+env(safe-area-inset-top))] pb-4 md:items-center md:p-4'
        : `items-center px-4 pt-4 ${position === 'raised' ? 'pb-12' : 'pb-4'} md:items-center md:p-4`
    : 'items-end p-0 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:items-center md:p-4'

  return (
    <div
      data-modal-overlay="true"
      className={`
        animate-fade
        fixed inset-0 z-50
        flex justify-center
        ${verticalPosition}
        bg-black/70
        backdrop-blur-sm
      `}
      onClick={onClose}
    >
      <div
        className={`
          animate-modal-enter
          max-h-[92dvh] w-full max-w-md
          overflow-y-auto
          ${centered ? 'rounded-2xl' : 'rounded-t-3xl'} border border-white/[0.09]
          bg-surface/95
          p-5 ${centered ? 'pb-5' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]'}
          shadow-[0_24px_90px_rgba(0,0,0,0.55)]
          backdrop-blur-2xl
          md:rounded-2xl md:pb-5
        `}
        onClick={e => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/[0.12] sm:hidden" />
        <div className="mb-5 flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
          <IconBtn onClick={onClose} label="Cerrar">
            <X size={18} />
          </IconBtn>
        </div>
        {children}
      </div>
    </div>
  )
}

export function AlertModal({
  alert,
  onClose,
}: {
  alert: AlertOptions
  onClose: () => void
}) {
  const variant = alert.variant ?? 'info'

  const styles = {
    info: {
      icon: <Info size={22} />,
      iconClass: 'bg-brand/[0.08] text-brand',
      buttonClass: btn,
    },
    warning: {
      icon: <AlertTriangle size={22} />,
      iconClass: 'bg-[#ffd27b]/[0.08] text-[#ffd27b]',
      buttonClass: `
        inline-flex min-h-[42px] items-center justify-center gap-2
        rounded-xl
        bg-[#ffd27b]
        px-4 py-2.5
        text-sm font-semibold text-bg
        transition-all duration-200
        hover:bg-[#ffda91]
        active:scale-[0.98]
      `,
    },
    danger: {
      icon: <Trash2 size={21} />,
      iconClass: 'bg-neg/[0.08] text-neg',
      buttonClass: `
        inline-flex min-h-[42px] items-center justify-center gap-2
        rounded-xl
        bg-neg
        px-4 py-2.5
        text-sm font-semibold text-bg
        transition-all duration-200
        hover:bg-[#ff8b8b]
        active:scale-[0.98]
      `,
    },
  }[variant]

  const confirm = () => {
    alert.onConfirm?.()
    onClose()
  }

  return (
    <div
      data-modal-overlay="true"
      className="
        animate-fade
        fixed inset-0 z-[60]
        grid place-items-center
        bg-black/75 p-4
        backdrop-blur-sm
      "
      onClick={onClose}
    >
      <div
        className="
          animate-pop
          w-full max-w-sm
          overflow-hidden
          rounded-2xl
          border border-white/[0.08]
          bg-[#111619]/95
          p-5
          shadow-[0_20px_80px_rgba(0,0,0,0.5)]
          backdrop-blur-2xl
        "
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div
            className={`
              grid h-10 w-10
              shrink-0
              place-items-center
              rounded-xl
              ${styles.iconClass}
            `}
          >
            {styles.icon}
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-lg font-semibold tracking-tight">
              {alert.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-mute">
              {alert.message}
            </p>
          </div>

          <IconBtn onClick={onClose}>
            <X size={18} />
          </IconBtn>
        </div>

        <div className="mt-6 flex gap-2">
          {alert.onConfirm ? (
            <>
              <button className={`${btnGhost} flex-1`} onClick={onClose}>
                {alert.cancelText ?? 'Cancelar'}
              </button>
              <button
                className={`${styles.buttonClass} flex-1`}
                onClick={confirm}
              >
                {alert.confirmText ?? 'Confirmar'}
              </button>
            </>
          ) : (
            <button
              className={`${styles.buttonClass} w-full`}
              onClick={onClose}
            >
              {alert.confirmText ?? 'Entendido'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export const Field = ({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) => (
  <label className="block text-xs text-mute">
    <span className="mb-1.5 block font-medium tracking-wide">{label}</span>
    {children}
  </label>
)

