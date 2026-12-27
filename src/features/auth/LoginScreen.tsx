import './login-screen.css'

type LoginScreenProps = {
  error: string | null
  isSigningIn: boolean
  onSignIn: () => void
}

export function LoginScreen({ error, isSigningIn, onSignIn }: LoginScreenProps) {
  return (
    <div className="login-shell">
      <main className="phone-frame" aria-label="Pantalla de inicio de sesión de FinTrack">
        <div className="ambient-bg" aria-hidden="true">
          <div className="ambient-glow" />
          <div className="mesh-dots" />
        </div>

        <div className="status-bar" aria-hidden="true">
          <span>22:12</span>
          <div className="dynamic-island" />
          <div className="status-icons">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12.55a11 11 0 0 1 14.08 0" /><path d="M1.42 9a16 16 0 0 1 21.16 0" /><path d="M8.53 16.11a6 6 0 0 1 6.95 0" /><path d="M12 20h.01" />
            </svg>
            <svg width="18" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="7" width="16" height="10" rx="2" /><path d="M22 11v2" /><rect x="5" y="10" width="9" height="4" rx=".8" fill="currentColor" stroke="none" />
            </svg>
          </div>
        </div>

        <div className="screen-content">
          <header className="brand-header">
            <div className="app-icon" aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                <path d="M21 12h-5a2 2 0 0 0 0 4h5v-4z" /><path d="m6.5 13 2.5-2.5 2 2 3-3" />
              </svg>
            </div>
            <div className="wordmark-row"><span className="wordmark">FinTrack</span></div>
            <span className="badge-pill"><span className="badge-dot" />Finanzas personales</span>
          </header>

          <section className="hero-card-wrap" aria-label="Vista previa de la aplicación">
            <div className="preview-card">
              <div className="preview-top">
                <span className="preview-label">Balance consolidado</span>
                <span className="preview-trend">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" /></svg>
                  +14,2%
                </span>
              </div>
              <div className="preview-balance-row"><span className="preview-balance">$•••.•••</span><span className="preview-currency">COP</span></div>
              <div className="sparkline-box" aria-hidden="true">
                <svg width="100%" height="100%" viewBox="0 0 300 60" preserveAspectRatio="none">
                  <defs><linearGradient id="loginSparkFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6ee7b7" stopOpacity=".34" /><stop offset="100%" stopColor="#6ee7b7" stopOpacity="0" /></linearGradient></defs>
                  <line x1="0" y1="15" x2="300" y2="15" stroke="rgba(255,255,255,.04)" strokeDasharray="3 3" />
                  <line x1="0" y1="40" x2="300" y2="40" stroke="rgba(255,255,255,.04)" strokeDasharray="3 3" />
                  <path d="M0,46 C28,44 42,32 70,35 C98,38 112,24 142,27 C170,30 190,14 222,19 C248,23 268,9 300,6 L300,60 L0,60 Z" fill="url(#loginSparkFill)" />
                  <path d="M0,46 C28,44 42,32 70,35 C98,38 112,24 142,27 C170,30 190,14 222,19 C248,23 268,9 300,6" fill="none" stroke="#6ee7b7" strokeWidth="2.4" strokeLinecap="round" />
                  <circle cx="300" cy="6" r="4" fill="#6ee7b7" /><circle cx="300" cy="6" r="8" fill="#6ee7b7" fillOpacity=".22" />
                </svg>
              </div>
              <div className="mini-stats">
                <div className="mini-stat-item"><span className="mini-dot" style={{ background: '#6ee7b7' }} /><div><div className="mini-stat-label">Meta mensual</div><div className="mini-stat-val">En progreso</div></div></div>
                <div className="mini-stat-item"><span className="mini-dot" style={{ background: '#60a5fa' }} /><div><div className="mini-stat-label">Carteras</div><div className="mini-stat-val">Sincronizadas</div></div></div>
              </div>
            </div>

            <div className="feature-pills">
              <span className="feature-pill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><path d="M12 20V10M18 20V4M6 20v-4" /></svg>Presupuesto inteligente</span>
              <span className="feature-pill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round"><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg>Control de carteras</span>
              <span className="feature-pill"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></svg>Metas de ahorro</span>
            </div>
          </section>

          <section className="auth-area">
            <div className="headline-group">
              <h1 className="headline">Tu dinero, claro<br />y bajo control</h1>
              <p className="subtitle">Accede en segundos con tu cuenta de Google. Sin contraseñas que recordar.</p>
            </div>

            <button type="button" className="google-btn" onClick={onSignIn} disabled={isSigningIn}>
              {isSigningIn ? <span className="spinner" aria-hidden="true" /> : <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
              </svg>}
              <span>{isSigningIn ? 'Abriendo Google…' : 'Continuar con Google'}</span>
            </button>

            {error && <p className="login-error" role="alert">{error}</p>}
            <p className="trust-line">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
              <span>Acceso seguro mediante OAuth 2.0. Solo usamos tu nombre y correo.</span>
            </p>
            <footer className="legal-footer">Al continuar, aceptas las <a href="#terminos">Condiciones del servicio</a> y la <a href="#privacidad">Política de privacidad</a>.</footer>
          </section>
        </div>
        <div className="home-indicator" aria-hidden="true" />
      </main>
    </div>
  )
}
