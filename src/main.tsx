import { createRoot } from 'react-dom/client'
import { App } from './App'
import './style.css'

// iPadOS의 두 손가락 확대가 쓰기를 방해하지 않게 한다
document.addEventListener('gesturestart', (e) => e.preventDefault())
document.addEventListener('contextmenu', (e) => {
  if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault()
})

createRoot(document.getElementById('root')!).render(<App />)
