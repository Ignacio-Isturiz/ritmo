import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Selector } from '../pages/Selector';
import { NoEncontrada } from '../pages/NoEncontrada';
import { Skeleton } from '../ui';

// Cada rol se descarga solo cuando se entra a él.
const RutasCliente = lazy(() => import('./RutasCliente'));
const RutasEpm = lazy(() => import('./RutasEpm'));

function CargandoRol() {
  return (
    <div style={{ padding: 16, display: 'grid', gap: 16 }} aria-busy="true">
      <p className="sr-only" role="status">
        Leyendo el ritmo de tu hogar…
      </p>
      <Skeleton tarjeta alto={80} />
      <Skeleton tarjeta alto={320} />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<CargandoRol />}>
        <Routes>
          <Route path="/" element={<Selector />} />
          <Route path="/cliente/*" element={<RutasCliente />} />
          <Route path="/epm/*" element={<RutasEpm />} />
          <Route path="*" element={<NoEncontrada />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
