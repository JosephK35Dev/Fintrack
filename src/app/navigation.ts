import { ArrowLeftRight, Bike, LayoutDashboard, PieChart, Target, Wallet } from 'lucide-react'

export const NAV = {
  finanzas: [
    { id: 'movs', label: 'Movimientos', icon: ArrowLeftRight },
    { id: 'carts', label: 'Carteras', icon: Wallet },
    { id: 'metas', label: 'Metas', icon: Target },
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
