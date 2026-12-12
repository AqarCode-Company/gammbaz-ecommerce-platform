import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Suppress Vite's client HMR WebSocket rejection in environments where HMR is intentionally disabled
window.addEventListener('unhandledrejection', (event) => {
  const msg = event.reason instanceof Error ? event.reason.message : String(event.reason || '');
  if (msg.includes('WebSocket closed without opened')) {
    event.preventDefault();
  }
});

createRoot(document.getElementById('root')!).render(<App />);
