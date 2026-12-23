import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { ProveedorAviso } from './componentes/Aviso';
import { Marco } from './componentes/Marco';
import { Ajustes } from './pantallas/Ajustes';
import { Comida, ComidaEditar, ComidaNueva, ComidaPegar, GuardadaEditar, Metas } from './pantallas/Comida';
import { Compartido } from './pantallas/Compartido';
import { Dictar } from './pantallas/Dictar';
import { EjercicioPantalla, Ejercicios } from './pantallas/Ejercicios';
import { Entrenar } from './pantallas/Entrenar';
import { Hoy } from './pantallas/Hoy';
import { Progreso } from './pantallas/Progreso';
import { DiaPantalla, Rutina } from './pantallas/Rutina';
import { SesionPantalla } from './pantallas/SesionPantalla';

// Rutas con #: GitHub Pages no redirige rutas internas al index.html.
export function App() {
  return (
    <HashRouter>
      <ProveedorAviso>
        <Routes>
          <Route element={<Marco />}>
            <Route index element={<Hoy />} />
            <Route path="entrenar" element={<Entrenar />} />
            <Route path="entrenar/sesion/:id" element={<SesionPantalla />} />
            <Route path="entrenar/rutina" element={<Rutina />} />
            <Route path="entrenar/rutina/:diaId" element={<DiaPantalla />} />
            <Route path="entrenar/ejercicios" element={<Ejercicios />} />
            <Route path="entrenar/ejercicio/:id" element={<EjercicioPantalla />} />
            <Route path="entrenar/dictar" element={<Dictar />} />
            <Route path="comida" element={<Comida />} />
            <Route path="comida/nueva" element={<ComidaNueva />} />
            <Route path="comida/pegar" element={<ComidaPegar />} />
            <Route path="comida/editar/:id" element={<ComidaEditar />} />
            <Route path="comida/guardada/:id" element={<GuardadaEditar />} />
            <Route path="comida/metas" element={<Metas />} />
            <Route path="progreso" element={<Progreso />} />
            <Route path="ajustes" element={<Ajustes />} />
            <Route path="compartido" element={<Compartido />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </ProveedorAviso>
    </HashRouter>
  );
}
