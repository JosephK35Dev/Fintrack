import { Bell, Eye, EyeOff, SlidersHorizontal } from 'lucide-react'

export type FinanceView = 'movs' | 'carts' | 'metas'

export function MobileFinanceHeader({
  page,
  title,
  hidden,
  onToggleHidden,
  onAction,
}: {
  page: FinanceView
  title: string
  hidden: boolean
  onToggleHidden: () => void
  onAction: () => void
}) {
  return (
    <div className="finance-mobile-chrome md:hidden" data-page={page}>
      <header className="finance-mobile-header">
        <h1 className="finance-mobile-title">{title}</h1>
        <div className="finance-mobile-tools">
          <button type="button" aria-label={hidden ? 'Mostrar saldos' : 'Ocultar saldos'} aria-pressed={hidden} onClick={onToggleHidden}>
            {hidden ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
          <button type="button" aria-label="Abrir notificaciones" onClick={() => window.dispatchEvent(new Event('jintrack:open-notifications'))}>
            <Bell size={16} />
          </button>
          <button type="button" aria-label="Opciones de esta pantalla" onClick={onAction}>
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </header>
    </div>
  )
}
