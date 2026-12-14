// =============================================
// Deck Estimator — Route Definitions
// =============================================

import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import App from './App';
import RouteErrorBoundary from '../components/common/RouteErrorBoundary';

function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('error loading dynamically imported module')
  );
}

function lazyWithRetry(importer) {
  return lazy(async () => {
    try {
      const mod = await importer();
      if (typeof window !== 'undefined') {
        try { sessionStorage.removeItem('drp_chunk_reload'); } catch {}
      }
      return mod;
    } catch (firstErr) {
      if (isChunkLoadError(firstErr)) {
        try {
          await new Promise((r) => setTimeout(r, 250));
          const retryMod = await importer();
          if (typeof window !== 'undefined') {
            try { sessionStorage.removeItem('drp_chunk_reload'); } catch {}
          }
          return retryMod;
        } catch (secondErr) {
          if (typeof window !== 'undefined') {
            let alreadyReloaded = false;
            try {
              alreadyReloaded = sessionStorage.getItem('drp_chunk_reload') === window.location.pathname;
              if (!alreadyReloaded) {
                sessionStorage.setItem('drp_chunk_reload', window.location.pathname);
                window.location.reload();
                return new Promise(() => {});
              }
            } catch {}
          }
          throw secondErr;
        }
      }
      throw firstErr;
    }
  });
}

// Layouts
import CustomerLayout from '../features/customer/components/CustomerLayout';
import ContractorLayout from '../features/contractor/components/ContractorLayout';
import AdminLayout from '../features/admin/components/AdminLayout';

// Core & Auth Pages (Lazy Loaded with Stale-Chunk Auto-Recovery)
const LoginPage = lazyWithRetry(() => import('../features/auth/pages/LoginPage'));
const RegisterPage = lazyWithRetry(() => import('../features/auth/pages/RegisterPage'));
const ResetPasswordPage = lazyWithRetry(() => import('../features/auth/pages/ResetPasswordPage'));
const LandingPage = lazyWithRetry(() => import('../features/landing/pages/LandingPage'));

// Customer Pages (Lazy Loaded)
const CustomerDashboardPage = lazyWithRetry(() => import('../features/customer/pages/CustomerDashboardPage'));
const DeckEstimatorPage = lazyWithRetry(() => import('../features/customer/pages/DeckEstimatorPage'));
const DeckDetailPage = lazyWithRetry(() => import('../features/customer/pages/DeckDetailPage'));
const CustomerEstimatesPage = lazyWithRetry(() => import('../features/customer/pages/CustomerEstimatesPage'));
const EstimateBuilderPage = lazyWithRetry(() => import('../features/customer/pages/EstimateBuilderPage'));
const EstimateDetailPage = lazyWithRetry(() => import('../features/customer/pages/EstimateDetailPage'));
const CustomerProfilePage = lazyWithRetry(() => import('../features/customer/pages/CustomerProfilePage'));
const CustomerSupportPage = lazyWithRetry(() => import('../features/customer/pages/CustomerSupportPage'));

// Contractor Pages (Lazy Loaded)
const ContractorDashboardPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDashboardPage'));
const ContractorLeadsPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorLeadsPage'));
const ContractorProjectsPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorProjectsPage'));
const ContractorDeckEstimatorPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDeckEstimatorPage'));
const ContractorDeckDetailPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDeckDetailPage'));
const ContractorEstimatesPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorEstimatesPage'));
const ContractorEstimateBuilderPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorEstimateBuilderPage'));
const ContractorVerificationPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorVerificationPage'));
const ContractorDocumentDetailPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDocumentDetailPage'));
const ContractorCommissionsPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorCommissionsPage'));
const ContractorCommissionDetailPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorCommissionDetailPage'));
const ContractorDiscountsPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDiscountsPage'));
const ContractorVerificationRequestPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorVerificationRequestPage'));
const ContractorProfilePage = lazyWithRetry(() => import('../features/contractor/pages/ContractorProfilePage'));
const ContractorDiscountsEarningsPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorDiscountsEarningsPage'));
const ContractorSupportPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorSupportPage'));
const ContractorProjectDetailPage = lazyWithRetry(() => import('../features/contractor/pages/ContractorProjectDetailPage'));

// Admin Portal Pages (Lazy Loaded)
const AdminLoginPage = lazyWithRetry(() => import('../features/admin/pages/AdminLoginPage'));
const AdminDashboardPage = lazyWithRetry(() => import('../features/admin/pages/AdminDashboardPage'));
const AdminUserManagementPage = lazyWithRetry(() => import('../features/admin/pages/AdminUserManagementPage'));
const AdminUserProfilePage = lazyWithRetry(() => import('../features/admin/pages/AdminUserProfilePage'));
const AdminVerificationProgressPage = lazyWithRetry(() => import('../features/admin/pages/AdminVerificationProgressPage'));
const AdminLeadManagementPage = lazyWithRetry(() => import('../features/admin/pages/AdminLeadManagementPage'));
const AdminProjectsPage = lazyWithRetry(() => import('../features/admin/pages/AdminProjectsPage'));
const AdminPricingDiscountsPage = lazyWithRetry(() => import('../features/admin/pages/AdminPricingDiscountsPage'));
const AdminReportsPage = lazyWithRetry(() => import('../features/admin/pages/AdminReportsPage'));
const AdminSettingsPage = lazyWithRetry(() => import('../features/admin/pages/AdminSettingsPage'));
const AdminGuidelinesPage = lazyWithRetry(() => import('../features/admin/pages/AdminGuidelinesPage'));
const AdminProfilePage = lazyWithRetry(() => import('../features/admin/pages/AdminProfilePage'));

// Route Guards
import {
  GuestOnly,
  RequireAuth,
  RequireRole,
  RequireApprovedContractor,
  RequireAdminAuth,
  AdminGuestOnly,
  RootRedirect,
} from './routeGuards';

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        index: true,
        element: <LandingPage />,
      },
      {
        path: 'landing',
        element: <LandingPage />,
      },
      {
        path: 'estimator',
        element: <Navigate to="/login" replace />,
      },
      // Customer & Contractor Login
      {
        path: 'login',
        element: (
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        ),
      },
      {
        path: 'register',
        element: (
          <GuestOnly>
            <RegisterPage />
          </GuestOnly>
        ),
      },
      {
        path: 'reset-password',
        element: (
          <GuestOnly>
            <ResetPasswordPage />
          </GuestOnly>
        ),
      },
      // Dedicated Admin Login (Completely separate from Customer/Contractor)
      {
        path: 'admin/login',
        element: (
          <AdminGuestOnly>
            <AdminLoginPage />
          </AdminGuestOnly>
        ),
      },

      // Customer Routes
      {
        path: 'customer',
        errorElement: <RouteErrorBoundary />,
        element: (
          <RequireAuth>
            <RequireRole allowedRoles={['customer', 'admin']}>
              <CustomerLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="/customer/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <CustomerDashboardPage />,
          },
          {
            path: 'decks/new',
            element: <DeckEstimatorPage />,
          },
          {
            path: 'decks/:deckId',
            element: <DeckDetailPage />,
          },
          {
            path: 'decks/:deckId/edit',
            element: <DeckEstimatorPage />,
          },
          {
            path: 'decks/:deckId/estimate/new',
            element: <EstimateBuilderPage />,
          },
          {
            path: 'estimates',
            element: <CustomerEstimatesPage />,
          },
          {
            path: 'projects',
            element: <CustomerEstimatesPage />,
          },
          {
            path: 'estimates/:estimateId',
            element: <EstimateDetailPage />,
          },
          {
            path: 'profile',
            element: <CustomerProfilePage />,
          },
          {
            path: 'support',
            element: <CustomerSupportPage />,
          },
        ],
      },

      // Contractor Routes
      {
        path: 'contractor',
        errorElement: <RouteErrorBoundary />,
        element: (
          <RequireAuth>
            <RequireRole allowedRoles={['contractor', 'admin']}>
              <ContractorLayout />
            </RequireRole>
          </RequireAuth>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="/contractor/dashboard" replace />,
          },
          {
            path: 'dashboard',
            element: <ContractorDashboardPage />,
          },
          {
            path: 'decks/new',
            element: (
              <RequireApprovedContractor>
                <ContractorDeckEstimatorPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'projects',
            element: (
              <RequireApprovedContractor>
                <ContractorProjectsPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'discounts-earnings',
            element: (
              <RequireApprovedContractor>
                <ContractorDiscountsEarningsPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'support',
            element: (
              <RequireApprovedContractor>
                <ContractorSupportPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'profile',
            element: <ContractorProfilePage />,
          },
          {
            path: 'decks/:deckId',
            element: (
              <RequireApprovedContractor>
                <ContractorDeckDetailPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'decks/:deckId/edit',
            element: (
              <RequireApprovedContractor>
                <ContractorDeckEstimatorPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'projects/:projectId',
            element: (
              <RequireApprovedContractor>
                <ContractorProjectDetailPage />
              </RequireApprovedContractor>
            ),
          },
          {
            path: 'estimates/:estimateId',
            element: (
              <RequireApprovedContractor>
                <ContractorProjectDetailPage />
              </RequireApprovedContractor>
            ),
          },
          // Route Compatibility Aliases for unified contractor portal
          {
            path: 'estimates',
            element: <Navigate to="/contractor/projects" replace />,
          },
          {
            path: 'estimates/new',
            element: <Navigate to="/contractor/decks/new" replace />,
          },
          {
            path: 'leads',
            element: <Navigate to="/contractor/projects" replace />,
          },
          {
            path: 'verification',
            element: <ContractorVerificationRequestPage />,
          },
          {
            path: 'verification-request',
            element: <ContractorVerificationRequestPage />,
          },
          {
            path: 'settings',
            element: <Navigate to="/contractor/profile" replace />,
          },
          {
            path: 'commissions',
            element: <Navigate to="/contractor/discounts-earnings" replace />,
          },
          {
            path: 'commissions/:commissionId',
            element: <Navigate to="/contractor/discounts-earnings" replace />,
          },
          {
            path: 'discounts',
            element: <Navigate to="/contractor/discounts-earnings" replace />,
          },
        ],
      },

      // Admin Portal Routes (Strict sequence: 11 Pages + Profile + Aliases)
      {
        path: 'admin',
        errorElement: <RouteErrorBoundary />,
        element: (
          <RequireAdminAuth>
            <AdminLayout />
          </RequireAdminAuth>
        ),
        children: [
          {
            index: true,
            element: <Navigate to="/admin/dashboard" replace />,
          },
          // 1. Dashboard
          {
            path: 'dashboard',
            element: <AdminDashboardPage />,
          },
          // 2. User Management
          {
            path: 'users',
            element: <AdminUserManagementPage />,
          },
          {
            path: 'users/:id',
            element: <AdminUserProfilePage />,
          },
          // 3. Verification & Progress
          {
            path: 'verification-progress',
            element: <AdminVerificationProgressPage />,
          },
          // 4. Lead Management
          {
            path: 'leads',
            element: <AdminLeadManagementPage />,
          },
          // 5. Projects
          {
            path: 'projects',
            element: <AdminProjectsPage />,
          },
          // 6. Pricing & Discounts Unified Engine
          {
            path: 'pricing',
            element: <AdminPricingDiscountsPage />,
          },
          {
            path: 'pricing-discounts',
            element: <AdminPricingDiscountsPage />,
          },
          // 7. Reports & Analytics
          {
            path: 'reports',
            element: <AdminReportsPage />,
          },
          // 8. System Settings & Communications
          {
            path: 'settings',
            element: <AdminSettingsPage />,
          },
          // 9. Administrator Guidelines & SOP Manual
          {
            path: 'guidelines',
            element: <AdminGuidelinesPage />,
          },
          // My Profile
          {
            path: 'profile',
            element: <AdminProfilePage />,
          },
          // Removed features / redirects
          {
            path: 'estimator-config',
            element: <Navigate to="/admin/pricing" replace />,
          },
          {
            path: 'catalog',
            element: <Navigate to="/admin/pricing" replace />,
          },
          {
            path: 'discounts',
            element: <Navigate to="/admin/pricing" replace />,
          },
          // Route Compatibility Aliases
          {
            path: 'contractor-verifications',
            element: <Navigate to="/admin/verification-progress" replace />,
          },
          {
            path: 'commissions',
            element: <Navigate to="/admin/discounts" replace />,
          },
        ],
      },

      // Fallback
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);

export default router;
