import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from "react-router"
import Layout from './Layout.jsx'
import { JobSearch } from './pages/JobSearch.jsx'
import { SavedJobs } from './components/SavedJobs.jsx'
import { Register } from './pages/Register.jsx'
import { SignIn } from './pages/Login.jsx'

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        index: true,
        element: <JobSearch />
      },
      {
        element: <SavedJobs />,
        path: "saved-jobs"
      },
      {
        element: <Register />,
        path: "register"
      },
      {
        element: <SignIn />,
        path: "sign-in"
      }
    ]
  }
], {
    basename: import.meta.env.BASE_URL
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router}></RouterProvider>

  </StrictMode>
)
