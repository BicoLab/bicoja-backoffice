import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App'
import { ApiProvider } from './api/ApiContext'
import { createApi } from './api/createApi'
import { AuthProvider } from './auth/AuthContext'
import { getToken, notifyUnauthorized } from './auth/session'
import { ToastProvider } from './ds/Toast'
import './ds/ds.css'
import './app.css'

const api = createApi({ getToken, onUnauthorized: notifyUnauthorized })

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <ApiProvider api={api}>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ApiProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
)
