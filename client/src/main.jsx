import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { applyBrandingTheme, DEFAULT_BRANDING } from './utils/branding'

applyBrandingTheme(DEFAULT_BRANDING)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
