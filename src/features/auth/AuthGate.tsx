import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { LoaderCircle, LogOut, Wallet } from 'lucide-react'
import { supabase } from '../../supabase'

type AuthGateProps = {
  children: React.ReactNode
}

export default function AuthGate({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!isMounted) return
      if (sessionError) setError('No se pudo comprobar la sesión. Intenta recargar la página.')
      setSession(data.session)
      setIsLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setIsLoading(false)
      setIsSigningIn(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signInWithGoogle = async () => {
    setError(null)
    setIsSigningIn(true)

    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })

    if (signInError) {
      setError('No se pudo iniciar sesión con Google. Inténtalo de nuevo.')
      setIsSigningIn(false)
    }
  }

  const signOut = async () => {
    setError(null)
    const { error: signOutError } = await supabase.auth.signOut()
    if (signOutError) setError('No se pudo cerrar la sesión. Inténtalo de nuevo.')
  }

  if (isLoading) {
    return (
      <main className="grid min-h-screen place-items-center px-5 text-mute">
        <div className="flex items-center gap-2 text-sm">
          <LoaderCircle size={17} className="animate-spin text-brand" aria-hidden="true" />
          Comprobando sesión…
        </div>
      </main>
    )
  }

  if (!session) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden px-5 py-12">
        <div className="pointer-events-none absolute -left-28 -top-36 h-96 w-96 rounded-full bg-brand/[0.08] blur-3xl" />
        <div className="pointer-events-none absolute -bottom-44 -right-28 h-[28rem] w-[28rem] rounded-full bg-indigo-400/[0.06] blur-3xl" />

        <section className="glass-soft relative w-full max-w-[410px] rounded-[28px] p-7 shadow-2xl shadow-black/30 sm:p-9">
          <div className="mb-8 flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand text-bg shadow-lg shadow-brand/10">
              <Wallet size={22} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-xl font-semibold tracking-tight text-ink">FinTrack</p>
              <p className="mt-0.5 text-xs text-mute">Tus finanzas, en orden</p>
            </div>
          </div>

          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">Bienvenido</h1>
          <p className="mt-2 text-sm leading-6 text-mute">Inicia sesión con Google para continuar a FinTrack.</p>

          <button
            type="button"
            onClick={signInWithGoogle}
            disabled={isSigningIn}
            className="mt-7 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-bg transition hover:bg-[#8be1b8] disabled:cursor-wait disabled:opacity-70"
          >
            {isSigningIn ? (
              <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
            ) : (
              <span aria-hidden="true" className="grid h-[19px] w-[19px] place-items-center rounded-full bg-white font-bold text-[#4285f4]">G</span>
            )}
            {isSigningIn ? 'Abriendo Google…' : 'Continuar con Google'}
          </button>

          {error && <p role="alert" className="mt-4 rounded-xl border border-[#ff7b7b]/20 bg-[#ff7b7b]/[0.07] px-3 py-2.5 text-sm text-[#ff9a9a]">{error}</p>}
          <p className="mt-6 text-center text-xs leading-5 text-mute">Solo se solicitará acceso básico para identificar tu cuenta.</p>
        </section>
      </main>
    )
  }

  return (
    <>
      <div className="mx-auto flex max-w-[1120px] items-center justify-end gap-3 px-4 pt-2 md:px-5 md:pt-3">
        <span className="max-w-[52vw] truncate text-xs text-mute sm:max-w-none">{session.user.email}</span>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/[0.08] px-3 text-xs text-mute transition hover:border-white/[0.16] hover:text-ink"
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Salir</span>
        </button>
      </div>
      {error && <p role="alert" className="mx-auto mt-2 max-w-[1120px] px-4 text-right text-xs text-[#ff9a9a] md:px-5">{error}</p>}
      {children}
    </>
  )
}
