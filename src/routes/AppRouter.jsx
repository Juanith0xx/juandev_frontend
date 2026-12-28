import ClientPortal from "../pages/public/ClientPortal";
import CommercialProjects from "../pages/admin/CommercialProjects";
import CrmPage from "../pages/admin/CrmPage";
import QuotesPage from "../pages/admin/QuotesPage";
import { lazy, Suspense } from "react";
import {
  Route,
  Routes,
} from "react-router-dom";

import PublicLayout from "../layouts/PublicLayout";
import AdminLayout from "../layouts/AdminLayout";

import ProtectedRoute from "./ProtectedRoute";

import HomePage from "../pages/public/HomePage";
import ProjectsPage from "../pages/public/ProjectsPage";
import ProjectDetailPage from "../pages/public/ProjectDetailPage";
import NotFoundPage from "../pages/public/NotFoundPage";

import LoginPage from "../pages/admin/LoginPage";
import DashboardPage from "../pages/admin/BusinessDashboard";
import ProjectsAdminPage from "../pages/admin/ProjectsAdminPage";
import BookingsAdminPage from "../pages/admin/BookingsAdminPage";
import TestimonialsAdminPage from "../pages/admin/TestimonialsAdminPage";
import LeadsAdminPage from "../pages/admin/LeadsAdminPage";
import ExperiencesAdminPage from "../pages/admin/ExperiencesAdminPage";
import CertificationsAdminPage from "../pages/admin/CertificationsAdminPage";
import ServicesAdminPage from "../pages/admin/ServicesAdminPage";
import ConsultingServicesAdminPage from "../pages/admin/ConsultingAdminPage";
import AvailabilityAdminPage from "../pages/admin/AvailabilityAdminPage";

const EngineeringLabPage = lazy(() => import("../pages/public/EngineeringLabPage"));
const ApiPlaygroundPage = lazy(() => import("../pages/public/lab/ApiPlaygroundPage"));

const SqlPlaygroundPage = lazy(() => import("../pages/public/lab/SqlPlaygroundPage"));
const ArchitectureExplorerPage = lazy(() => import("../pages/public/lab/ArchitectureExplorerPage"));
const AlgorithmVisualizerPage = lazy(() => import("../pages/public/lab/AlgorithmVisualizerPage"));

const PerformanceLabPage = lazy(() => import("../pages/public/lab/PerformanceLabPage"));

const SecurityLabPage = lazy(() => import("../pages/public/lab/SecurityLabPage"));

function LabRoute({ children }) {
  return <Suspense fallback={<div className="jd-lab-loading" role="status">Cargando laboratorio…</div>}>{children}</Suspense>;
}

function AppRouter() {
  return (
    <Routes>
      <Route path="/portal/:id" element={<ClientPortal/>}/>
      {/* PUBLIC */}

      <Route
        element={
          <PublicLayout />
        }
      >
        <Route
          path="/"
          element={
            <HomePage />
          }
        />

        <Route
          path="/projects"
          element={
            <ProjectsPage />
          }
        />

        <Route
          path="/projects/:slug"
          element={
            <ProjectDetailPage />
          }
        />
        <Route path="/lab" element={<LabRoute><EngineeringLabPage /></LabRoute>} />
        <Route path="/lab/api" element={<LabRoute><ApiPlaygroundPage /></LabRoute>} />
        <Route path="/lab/sql" element={<LabRoute><SqlPlaygroundPage /></LabRoute>} />
        <Route path="/lab/architecture" element={<LabRoute><ArchitectureExplorerPage /></LabRoute>} />
        <Route path="/lab/algorithms" element={<LabRoute><AlgorithmVisualizerPage /></LabRoute>} />
        <Route path="/lab/performance" element={<LabRoute><PerformanceLabPage /></LabRoute>} />
        <Route path="/lab/security" element={<LabRoute><SecurityLabPage /></LabRoute>} />
      </Route>

      <Route
        path="*"
        element={
          <NotFoundPage />
        }
      />

      {/* ADMIN LOGIN */}

      <Route
        path="/admin/login"
        element={
          <LoginPage />
        }
      />

      {/* ADMIN PROTECTED */}

      <Route
        element={
          <ProtectedRoute />
        }
      >
        <Route
          path="/admin"
          element={
            <AdminLayout />
          }
        >
          <Route
            index
            element={
              <DashboardPage />
            }
          />

          <Route
            path="projects"
            element={
              <ProjectsAdminPage />
            }
          />

          <Route
            path="bookings"
            element={
              <BookingsAdminPage />
            }
          />

          <Route
            path="testimonials"
            element={
              <TestimonialsAdminPage />
            }
          />

          <Route
            path="leads"
            element={
              <LeadsAdminPage />
            }
          />

          <Route
            path="experiences"
            element={<ExperiencesAdminPage />}
          />

          <Route
            path="certifications"
            element={<CertificationsAdminPage />}
          />

          <Route
            path="services"
            element={<ServicesAdminPage />}
          />

          <Route
            path="quotes" element={<QuotesPage />} />
          <Route path="commercial-projects" element={<CommercialProjects />} />
          <Route path="crm" element={<CrmPage />} />
          <Route
            path="consulting-services"
            element={<ConsultingServicesAdminPage />}
          />

          <Route
            path="availability"
            element={<AvailabilityAdminPage />}
          />


        </Route>
      </Route>
    </Routes>
  );
}

export default AppRouter;