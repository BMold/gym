import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { protegerDatos } from './datos/almacenamiento';
import './estilos.css';

void protegerDatos();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
