import { ArrowLeftRight, Bike, CalendarClock, CalendarDays, CircleDollarSign, HandCoins, LayoutDashboard, PieChart, Target, Wallet } from 'lucide-react'

export const NAV = {
  finanzas: [
    { id: 'movs', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'carts', label: 'Carteras', icon: Wallet },
    { id: 'metas', label: 'Metas', icon: Target },
    { id: 'presupuesto', label: 'Presupuesto', icon: CircleDollarSign },
    { id: 'recurrentes', label: 'Recurrentes', icon: CalendarClock },
    { id: 'calendario', label: 'Calendario', icon: CalendarDays },
    { id: 'prestamos', label: 'Préstamos', icon: HandCoins },
    { id: 'analisis', label: 'Análisis', icon: PieChart },
  ],
  personal: [
    { id: 'moto', label: 'Moto', icon: Bike },
  ],
} as const

export const TABS = [
  { id: 'dash', label: 'Inicio', icon: LayoutDashboard },
  ...NAV.finanzas,
  ...NAV.personal,
]
