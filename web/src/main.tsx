import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Self-hosted variable font with the width axis (decisions/0027). Unicode-range, so browsers fetch only the Latin file.
import '@fontsource-variable/archivo/wdth.css'
import './index.css'
import App from './App.tsx'

// Scroll-reveal styles apply only under this class, so content is never hidden when scripts don't run.
document.documentElement.classList.add('js')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
