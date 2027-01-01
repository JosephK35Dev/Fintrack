import type { Mov } from '../../../lib'

export interface BudgetCycle {
  start: string
  endExclusive: string
  startFromSalary: boolean
  endFromSalary: boolean
}

const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es-CO')

function shiftMonth(month: string, offset: number) {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(year, monthNumber - 1 + offset, 1)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function secondSalaryDate(month: string, movements: Mov[]) {
  const salaries = movements
    .filter(movement => movement.tipo === 'ingreso'
      && normalize(movement.cat) === 'salario'
      && movement.fecha.slice(0, 7) === month)
    .map(movement => movement.fecha.slice(0, 10))
    .sort()
  return salaries.length >= 2 ? salaries[1] : null
}

export function getBudgetCycle(month: string, movements: Mov[]): BudgetCycle {
  const previousMonth = shiftMonth(month, -1)
  const startFromSalary = secondSalaryDate(previousMonth, movements)
  const endFromSalary = secondSalaryDate(month, movements)
  return {
    start: startFromSalary ?? `${month}-01`,
    endExclusive: endFromSalary ?? `${shiftMonth(month, 1)}-01`,
    startFromSalary: !!startFromSalary,
    endFromSalary: !!endFromSalary,
  }
}

function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T12:00:00`)
  date.setDate(date.getDate() + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function getBudgetCycleMovementRange(cycle: BudgetCycle) {
  const endExclusive = cycle.endFromSalary ? cycle.endExclusive : addDays(cycle.start, 30)
  return { start: cycle.start, end: addDays(endExclusive, -1) }
}

export function getActiveBudgetMonth(today: Date, movements: Mov[]) {
  const month = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  const closingSalaryDate = secondSalaryDate(month, movements)
  const todayISO = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return closingSalaryDate && closingSalaryDate <= todayISO ? shiftMonth(month, 1) : month
}

export function isWithinBudgetCycle(date: string, cycle: BudgetCycle) {
  const day = date.slice(0, 10)
  return day >= cycle.start && day < cycle.endExclusive
}

export function formatBudgetCycle(cycle: BudgetCycle) {
  const inclusiveEnd = new Date(`${cycle.endExclusive}T12:00:00`)
  inclusiveEnd.setDate(inclusiveEnd.getDate() - 1)
  const format = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'short' })
  return `${format.format(new Date(`${cycle.start}T12:00:00`))} – ${format.format(inclusiveEnd)}`
}
