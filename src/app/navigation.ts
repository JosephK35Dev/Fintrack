import { ArrowLeftRight, Bike, Brain, BriefcaseBusiness, CheckSquare, LayoutDashboard, PieChart, Settings, Target, Wallet } from 'lucide-react'
export const NAV = {
  finanzas: [
    {
      id: 'movs',
      label: 'Movimientos',
      icon: ArrowLeftRight,
    },
    {
      id: 'carts',
      label: 'Carteras',
      icon: Wallet,
    },
    {
      id: 'metas',
      label: 'Metas',
      icon: Target,
    },
    {
      id: 'analisis',
      label: 'Análisis',
      icon: PieChart,
    },
  ],

  productividad: [
    {
      id: 'trabajo',
      label: 'Trabajo',
      icon: BriefcaseBusiness,
    },
    {
      id: 'tareas',
      label: 'Tareas',
      icon: CheckSquare,
    },
    {
      id: 'habitos',
      label: 'Hábitos',
      icon: Brain,
    },
  ],

  personal: [
    {
      id: 'moto',
      label: 'Moto',
      icon: Bike,
    },
  ],
} as const

export const TABS = [
  { id: 'dash', label: 'Inicio' },
  ...NAV.finanzas,
  ...NAV.productividad,
  ...NAV.personal,
]

