import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { sample } from './sample'
import './styles.css'

const program = sample()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App program={program} />
  </StrictMode>
)
