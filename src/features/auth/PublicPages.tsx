import { ArrowRight, Bike, CircleDollarSign, Goal, Repeat, ShieldCheck, Wallet } from 'lucide-react'
import './public-pages.css'

const features = [
  { icon: CircleDollarSign, title: 'Movimientos', description: 'Registra y consulta ingresos, gastos y transferencias entre tus carteras.' },
  { icon: Wallet, title: 'Presupuesto mensual', description: 'Define salario, ahorro y límites por categoría para seguir el mes.' },
  { icon: Goal, title: 'Ahorro y metas', description: 'Organiza tus objetivos y revisa el avance de tus ahorros.' },
  { icon: Repeat, title: 'Pagos previstos', description: 'Lleva control de gastos recurrentes, compras a cuotas y préstamos.' },
  { icon: Bike, title: 'Gastos de moto', description: 'Registra gastos, mantenimientos y datos de tu motocicleta.' },
]

function PublicNav({ current }: { current: 'inicio' | 'privacidad' }) {
  return (
    <header className="public-nav">
      <a className="public-brand" href="#inicio" aria-label="FinTrack, inicio">
        <span className="public-brand-icon"><Wallet size={19} strokeWidth={2.2} /></span>
        <span>FinTrack</span>
      </a>
      <nav aria-label="Navegación pública">
        <a className={current === 'privacidad' ? 'is-current' : ''} href="#privacidad">Privacidad</a>
        <a className="public-nav-cta" href="#acceso">Iniciar sesión <ArrowRight size={15} /></a>
      </nav>
    </header>
  )
}

export function PublicHomePage() {
  return (
    <main className="public-page">
      <div className="public-container">
        <PublicNav current="inicio" />

        <section className="public-hero">
          <div className="public-hero-glow" aria-hidden="true" />
          <span className="public-eyebrow"><i /> Finanzas personales, más claras</span>
          <h1>Tu dinero, claro<br /><span>y bajo control.</span></h1>
          <p className="public-lede">FinTrack te ayuda a registrar tus movimientos, organizar tus carteras y planear tu ahorro desde un solo lugar.</p>
          <div className="public-hero-actions">
            <a href="#acceso" className="public-primary">Iniciar sesión con Google <ArrowRight size={17} /></a>
            <a href="#privacidad" className="public-secondary"><ShieldCheck size={16} /> Cómo cuidamos tus datos</a>
          </div>

          <div className="public-preview" aria-label="Resumen de funciones de FinTrack">
            <div className="public-preview-head"><span>Tu panorama financiero</span><span className="public-live"><i /> Organizado en un solo lugar</span></div>
            <div className="public-preview-body">
              <div className="public-preview-balance"><small>Balance de tus carteras</small><b>$•••.•••</b><span>Consulta tus movimientos y saldos</span></div>
              <div className="public-preview-items">
                <div><span className="public-preview-icon mint"><CircleDollarSign size={17} /></span><span><b>Movimientos</b><small>Ingresos y gastos</small></span></div>
                <div><span className="public-preview-icon blue"><Goal size={17} /></span><span><b>Metas</b><small>Avance de ahorro</small></span></div>
                <div><span className="public-preview-icon gold"><Repeat size={17} /></span><span><b>Presupuesto</b><small>Seguimiento mensual</small></span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="public-features" aria-labelledby="public-features-title">
          <div className="public-section-heading"><span>LO QUE PUEDES ORGANIZAR</span><h2 id="public-features-title">Una vista práctica de tus finanzas</h2></div>
          <div className="public-feature-grid">
            {features.map(({ icon: Icon, title, description }) => <article className="public-feature-card" key={title}>
              <span className="public-feature-icon"><Icon size={19} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>)}
          </div>
        </section>

        <footer className="public-footer"><a href="#inicio">FinTrack</a><span>Finanzas personales en orden.</span><a href="#privacidad">Privacidad</a><a href="#terminos">Condiciones del servicio</a></footer>
      </div>
    </main>
  )
}

export function PrivacyPage() {
  return (
    <main className="public-page public-policy-page">
      <div className="public-container">
        <PublicNav current="privacidad" />
        <article className="public-policy">
          <a href="#inicio" className="public-back-link">← Volver a FinTrack</a>
          <span className="public-eyebrow"><ShieldCheck size={14} /> Transparencia y privacidad</span>
          <h1>Política de privacidad</h1>
          <p className="public-policy-date">Última actualización: 26 de diciembre de 2026</p>
          <p>Esta política explica cómo FinTrack recopila, utiliza, almacena y protege la información cuando usas la aplicación web. FinTrack es una herramienta personal para organizar finanzas y gastos relacionados con una motocicleta.</p>

          <section><h2>1. Información que procesamos</h2>
            <p><b>Datos de cuenta:</b> al iniciar sesión con Google, recibimos la información básica que permite identificar tu cuenta, como nombre, dirección de correo electrónico e identificador de usuario. La autenticación la gestiona Supabase Auth mediante Google OAuth.</p>
            <p><b>Información que registras:</b> movimientos, categorías, carteras y saldos, presupuestos, metas de ahorro, gastos recurrentes, compras a cuotas, préstamos, notificaciones y registros de gastos y mantenimiento de moto. Si agregas una imagen de la moto, también se almacena ese archivo.</p>
            <p>FinTrack no solicita credenciales bancarias ni se conecta automáticamente a bancos. No introduzcas números completos de tarjetas, claves bancarias ni otros datos que no sean necesarios para registrar tus finanzas.</p>
          </section>

          <section><h2>2. Para qué usamos la información</h2>
            <p>Usamos los datos para autenticarte, mostrar y calcular tus saldos, movimientos, presupuestos, metas, proyecciones y recordatorios, y para guardar los cambios que haces en la aplicación.</p>
          </section>

          <section><h2>3. Dónde se almacena y quién la procesa</h2>
            <p>Los datos de cuenta y finanzas se procesan y almacenan en Supabase, que proporciona la autenticación, la base de datos y el almacenamiento de archivos. La aplicación se entrega desde Vercel. Google procesa el inicio de sesión y comparte con FinTrack la información básica autorizada en ese flujo.</p>
            <p>Estos proveedores procesan información para prestar sus servicios de infraestructura. FinTrack no vende tus datos ni los comparte con anunciantes.</p>
          </section>

          <section><h2>4. Acceso y seguridad</h2>
            <p>Los registros financieros están asociados a la cuenta autenticada y el acceso se limita mediante políticas de seguridad de la base de datos. La conexión a la aplicación utiliza HTTPS. Ningún sistema conectado a Internet puede garantizar seguridad absoluta, por lo que también debes proteger el acceso a tu cuenta de Google y a tus dispositivos.</p>
          </section>

          <section><h2>5. Almacenamiento local</h2>
            <p>El navegador conserva la información técnica de sesión necesaria para mantenerte autenticado. No se usa para publicidad. Si cierras sesión o borras los datos del navegador, puede que debas volver a iniciar sesión.</p>
          </section>

          <section><h2>6. Conservación y eliminación</h2>
            <p>La información se conserva mientras la cuenta y el servicio estén activos. Para solicitar acceso, corrección o eliminación de los datos asociados a tu cuenta, escribe a <a href="mailto:josepharubiorivera@gmail.com">josepharubiorivera@gmail.com</a> desde el correo vinculado a FinTrack. Verificaremos la solicitud antes de actuar.</p>
          </section>

          <section><h2>7. Cambios a esta política</h2>
            <p>Podemos actualizar esta política cuando cambien las funciones, los proveedores o las obligaciones aplicables. Publicaremos la versión vigente en esta página e indicaremos su fecha de actualización.</p>
          </section>

          <section><h2>8. Contacto</h2><p>Para preguntas sobre privacidad o solicitudes relacionadas con tus datos, escríbenos a <a href="mailto:josepharubiorivera@gmail.com">josepharubiorivera@gmail.com</a>.</p></section>
          <div className="public-policy-end"><ShieldCheck size={17} /><span>FinTrack utiliza tus datos para ofrecerte las funciones de finanzas personales que solicitas.</span></div>
        </article>
        <footer className="public-footer"><a href="#inicio">FinTrack</a><span>Finanzas personales en orden.</span><a href="#acceso">Iniciar sesión</a><a href="#terminos">Condiciones del servicio</a></footer>
      </div>
    </main>
  )
}

export function TermsPage() {
  return (
    <main className="public-page public-policy-page">
      <div className="public-container">
        <PublicNav current="inicio" />
        <article className="public-policy">
          <a href="#inicio" className="public-back-link">← Volver a FinTrack</a>
          <span className="public-eyebrow">Condiciones de uso</span>
          <h1>Condiciones del servicio</h1>
          <p className="public-policy-date">Última actualización: 26 de diciembre de 2026</p>
          <p>Estas condiciones describen el uso de FinTrack, una aplicación web para organizar finanzas personales y registrar gastos relacionados con una motocicleta. Al acceder o usar FinTrack, aceptas estas condiciones. Si no estás de acuerdo, no uses el servicio.</p>

          <section><h2>1. Qué ofrece FinTrack</h2>
            <p>FinTrack permite registrar y consultar movimientos, carteras, presupuestos, metas de ahorro, gastos recurrentes, compras a cuotas, préstamos y registros de moto. Algunas cifras, proyecciones y avisos se calculan a partir de la información que ingresas y tienen fines de organización personal.</p>
          </section>

          <section><h2>2. Cuenta y acceso</h2>
            <p>El acceso se realiza mediante una cuenta de Google a través de Supabase Auth. Eres responsable de proteger el acceso a esa cuenta y a los dispositivos donde mantengas una sesión abierta. Si sospechas que alguien accedió a tu cuenta, cierra la sesión y comunícate con nosotros.</p>
          </section>

          <section><h2>3. Uso de la información registrada</h2>
            <p>Debes procurar que los datos y montos que ingresas sean correctos y mantener bajo tu control la información que deseas guardar. Conservas tus derechos sobre la información que proporcionas. Autorizas a FinTrack y a sus proveedores de infraestructura a procesarla únicamente para operar y mantener las funciones que solicitas, conforme a la <a href="#privacidad">Política de privacidad</a>.</p>
          </section>

          <section><h2>4. Uso adecuado</h2>
            <p>Usa FinTrack de forma lícita y para su propósito previsto. No intentes acceder a cuentas o datos ajenos, interferir con el servicio, evadir sus controles de seguridad ni utilizar la aplicación para actividades fraudulentas o que perjudiquen a otras personas.</p>
          </section>

          <section><h2>5. Información financiera</h2>
            <p>FinTrack es una herramienta de registro y organización. Sus cálculos, recordatorios y proyecciones son informativos y dependen de los datos ingresados. No constituyen asesoría financiera, contable, tributaria ni de inversión. Verifica los valores importantes con tus propios registros y con las entidades correspondientes. FinTrack no se conecta automáticamente a bancos ni realiza pagos por ti.</p>
          </section>

          <section><h2>6. Disponibilidad y proveedores</h2>
            <p>El servicio depende de proveedores externos de autenticación, almacenamiento, base de datos y alojamiento. Puede haber interrupciones, mantenimiento o cambios en sus servicios. Procuraremos mantener FinTrack disponible y corregir problemas, pero no podemos asegurar que funcione sin interrupciones o errores en todo momento.</p>
          </section>

          <section><h2>7. Cambios y cierre del servicio</h2>
            <p>Podemos actualizar las funciones o estas condiciones para reflejar cambios del servicio. Publicaremos la versión vigente en esta página con su fecha de actualización. Si dejamos de ofrecer FinTrack, procuraremos comunicarlo y dar una oportunidad razonable para consultar o solicitar los datos de la cuenta, cuando sea posible.</p>
          </section>

          <section><h2>8. Contacto</h2><p>Si tienes preguntas sobre estas condiciones, escríbenos a <a href="mailto:josepharubiorivera@gmail.com">josepharubiorivera@gmail.com</a>.</p></section>
        </article>
        <footer className="public-footer"><a href="#inicio">FinTrack</a><span>Finanzas personales en orden.</span><a href="#privacidad">Política de privacidad</a><a href="#acceso">Iniciar sesión</a></footer>
      </div>
    </main>
  )
}
