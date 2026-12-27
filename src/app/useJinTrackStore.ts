import { useEffect, useState } from 'react'
import { AlertOptions, GastoMoto, Meta, MotoInfo, MantenimientoMoto, Mov, Prestamo, Store, Transferencia, signed } from '../lib'
import { getCarteras } from '../features/finance/services/carteras'
import { getCategorias } from '../features/finance/services/categorias'
import { getMovimientos } from '../features/finance/services/movimientos'
import { getTransferencias } from '../features/finance/services/transferencias'
import { getPrestamos } from '../features/finance/services/prestamos'
import { getMetas } from '../features/finance/services/metas'
import { getMoto } from '../features/moto/services/moto'
import { getMantenimientosMoto } from '../features/moto/services/mantenimientosMoto'
import { getGastosMoto } from '../features/moto/services/gastosMoto'

export function useJinTrackStore() {
  const [transferModalOpen, setTransferModalOpen] = useState(false)
  const [movs, setMovs] =
    useState<Mov[]>([])

  useEffect(() => {
    const loadMovimientos = async () => {
      try {
        const data =
          await getMovimientos()

        setMovs(data)
      } catch (error) {
        console.error(
          'ERROR CARGANDO MOVIMIENTOS:',
          error
        )

        setAlert({
          title: 'Error',
          message:
            'No se pudieron cargar los movimientos desde Supabase.',
          variant: 'danger',
          confirmText: 'Entendido',
        })
      }
    }

    loadMovimientos()
  }, [])

  // ─────────────────────────────────────
  // CARTERAS
  // ─────────────────────────────────────

  const [carts, setCarts] =
    useState<Store['carts']>([])

  useEffect(() => {
    const loadCarteras = async () => {
      try {
        const data =
          await getCarteras()

        setCarts(data)
      } catch (error) {
        console.error(
          'Error cargando carteras:',
          error
        )
      }
    }

    loadCarteras()
  }, [])

  // ─────────────────────────────────────
  // CATEGORÍAS
  // ─────────────────────────────────────

  const [cats, setCats] =
    useState<string[]>([])

  useEffect(() => {
    const loadCategorias = async () => {
      try {
        const data =
          await getCategorias()

        setCats(data)
      } catch (error) {
        console.error(
          'ERROR CARGANDO CATEGORÍAS:',
          error
        )
      }
    }

    loadCategorias()
  }, [])

  // ─────────────────────────────────────
  // METAS
  // ─────────────────────────────────────

  const [metas, setMetas] =
    useState<Meta[]>([])

  useEffect(() => {
    const loadMetas = async () => {
      try {
        const data =
          await getMetas()

        setMetas(data)
      } catch (error) {
        console.error(
          'ERROR CARGANDO METAS:',
          error
        )

        setAlert({
          title: 'Error',
          message:
            'No se pudieron cargar las metas desde Supabase.',
          variant: 'danger',
          confirmText: 'Entendido',
        })
      }
    }

    loadMetas()
  }, [])

  // ─────────────────────────────────────
  // TRANSFERENCIAS
  // ─────────────────────────────────────

  const [transfers, setTransfers] =
    useState<Transferencia[]>([])

  const [prestamos, setPrestamos] = useState<Prestamo[]>([])

  useEffect(() => {
    let alive = true
    getPrestamos()
      .then(data => { if (alive) setPrestamos(data) })
      .catch(error => console.error('No se pudieron cargar los préstamos:', error))
    return () => { alive = false }
  }, [])

  useEffect(() => {
    const loadTransferencias = async () => {
      try {
        const data =
          await getTransferencias()

        setTransfers(data)
      } catch (error) {
        console.error(
          'ERROR CARGANDO TRANSFERENCIAS:',
          error
        )

        setAlert({
          title: 'Error',
          message:
            'No se pudieron cargar las transferencias desde Supabase.',
          variant: 'danger',
          confirmText: 'Entendido',
        })
      }
    }

    loadTransferencias()
  }, [])


  // ─────────────────────────────────────
  // ALERTAS Y MODALES
  // ─────────────────────────────────────

  const [alert, setAlert] =
    useState<AlertOptions | null>(null)

  const [modal, setModal] =
    useState<{ mov?: Mov } | null>(null)


  // ─────────────────────────────────────
  // MOTO
  const [moto, setMoto] = useState<MotoInfo | null>(null)
  const [mantenimientosMoto, setMantenimientosMoto] =
    useState<MantenimientoMoto[]>([])
  const [gastosMoto, setGastosMoto] = useState<GastoMoto[]>([])

  useEffect(() => {
    const loadMoto = async () => {
      try {
        const [motoData, mantenimientosData, gastosData] = await Promise.all([
          getMoto(),
          getMantenimientosMoto(),
          getGastosMoto(),
        ])
        setMoto(motoData)
        setMantenimientosMoto(mantenimientosData)
        setGastosMoto(gastosData)
      } catch (error) {
        console.error('ERROR CARGANDO MÓDULO MOTO:', error)
        setAlert({
          title: 'Error',
          message: 'No se pudo cargar la información de la moto desde Supabase.',
          variant: 'danger',
          confirmText: 'Entendido',
        })
      }
    }

    loadMoto()
  }, [])

  // ─────────────────────────────────────
  // SALDO DE CARTERA
  // ─────────────────────────────────────

  const saldo = (id: string) =>
    (carts.find(
      c => c.id === id
    )?.saldoInicial ?? 0) +

    movs
      .filter(
        m => m.cartera === id
      )
      .reduce(
        (a, m) => a + signed(m),
        0
      ) +

    transfers.reduce((a, t) => {
      if (t.desde === id) {
        return a - t.monto
      }

      if (t.hacia === id) {
        return a + t.monto
      }

      return a
    }, 0) -

    prestamos
      .filter(prestamo => prestamo.carteraId === id)
      .reduce((total, prestamo) => total + prestamo.monto, 0) +

    prestamos
      .flatMap(prestamo => prestamo.abonos)
      .filter(abono => abono.carteraId === id)
      .reduce((total, abono) => total + abono.monto, 0)

  // ─────────────────────────────────────
  // STORE GLOBAL
  // ─────────────────────────────────────

  const s: Store = {
    movs,
    setMovs,

    carts,
    setCarts,

    cats,
    setCats,

    metas,
    setMetas,

    moto,
    setMoto,
    mantenimientosMoto,
    setMantenimientosMoto,
    gastosMoto,
    setGastosMoto,

    transfers,
    setTransfers,

    prestamos,
    setPrestamos,

    saldo,

    openMov: mov =>
      setModal({ mov }),

    openTransfer: () => setTransferModalOpen(true),

    showAlert: options =>
      setAlert(options),


  }

  // ─────────────────────────────────────
  return { s, movs, setMovs, transfers, setTransfers, alert, setAlert, modal, setModal, transferModalOpen, setTransferModalOpen }
}
