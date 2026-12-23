import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import AuthGate from './features/auth/AuthGate'

createRoot(document.getElementById('root')!).render(
  <AuthGate>
    <App />
  </AuthGate>,
)
