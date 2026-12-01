import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { hogarLoader, hogaresLoader } from './features/hogares/api'
import { HogarPage } from './features/hogares/HogarPage'
import { HogaresPage } from './features/hogares/HogaresPage'
import { impactoLoader } from './features/impacto/api'
import { ImpactoPage } from './features/impacto/ImpactoPage'
import { ErrorPage } from './shared/ui/ErrorPage'
import { Layout } from './shared/ui/Layout'
import './index.css'

const router = createBrowserRouter([
  {
    element: <Layout />,
    errorElement: <ErrorPage />,
    children: [
      {
        errorElement: <ErrorPage />,
        children: [
          { index: true, loader: hogaresLoader, element: <HogaresPage /> },
          { path: 'hogares/:id', loader: hogarLoader, element: <HogarPage /> },
          { path: 'impacto', loader: impactoLoader, element: <ImpactoPage /> },
          { path: '*', element: <ErrorPage /> },
        ],
      },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
