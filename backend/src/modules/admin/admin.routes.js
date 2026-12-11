// =============================================
// Deck Estimator — Admin Management Routes
// =============================================

const express = require('express');
const multer = require('multer');
const path = require('path');
const adminController = require('./admin.controller');
const { authenticate } = require('../../middleware/authenticate');
const { authorize, requireAdminPermission } = require('../../middleware/authorize');
const { ROLES } = require('../../shared/constants');

// Multer storage for catalog image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../../uploads/catalog'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, 'catalog-' + uniqueSuffix + ext);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
});

const router = express.Router();

// Strict Admin-Only Guard for all admin routes
router.use(authenticate, authorize(ROLES.ADMIN));

// 1. Dashboard
router.get('/dashboard/summary', adminController.getDashboardSummary);
router.get('/dashboard/trend', adminController.getBusinessActivityTrend);
router.get('/alerts/summary', adminController.getAlertsSummary);

// 2. User Management & Moderation
router.get('/users/search-recipients', requireAdminPermission('settings'), adminController.searchRecipients);
router.get('/users', requireAdminPermission('users'), adminController.listUsers);
router.post('/users/bulk-delete', requireAdminPermission('users'), adminController.bulkDeleteUsers);
router.get('/users/:id/export', requireAdminPermission('users'), adminController.exportSingleUserDossier);
router.get('/users/:id', requireAdminPermission('users'), adminController.getUserProfile);
router.patch('/users/:id/status', requireAdminPermission('users'), adminController.updateUserStatus);
router.delete('/users/:id', requireAdminPermission('users'), adminController.softDeleteUser);

// User Appeals & Requests
router.get('/user-requests', requireAdminPermission('users'), adminController.getUserRequests);
router.patch('/user-requests/:id/action', requireAdminPermission('users'), adminController.handleUserRequest);

// 3. Contractor Verifications & Documents
router.get('/verifications', requireAdminPermission('verifications'), adminController.listVerifications);
router.post('/verifications/bulk-delete', requireAdminPermission('verifications'), adminController.bulkDeleteVerifications);
router.post('/verification-records/bulk-delete', requireAdminPermission('verifications'), adminController.bulkDeleteUserRecordsOnly);
router.post('/verifications/:id/approve', requireAdminPermission('verifications'), adminController.approveContractorVerification);
router.post('/verifications/:id/reject', requireAdminPermission('verifications'), adminController.rejectContractorVerification);
router.get('/verifications/:contractorId/history', requireAdminPermission('verifications'), adminController.getVerificationHistory);
router.get('/contractor-documents', requireAdminPermission('verifications'), adminController.listContractorDocuments);
router.post('/contractor-documents/bulk-delete', requireAdminPermission('verifications'), adminController.bulkDeleteContractorDocuments);
router.get('/contractor-documents/:id/file', requireAdminPermission('verifications'), adminController.downloadContractorDocument);
router.get('/contractor-documents/:id/stream', requireAdminPermission('verifications'), adminController.downloadContractorDocument);
router.patch('/contractor-documents/:id/review', requireAdminPermission('verifications'), adminController.reviewContractorDocument);
router.patch('/contractor-documents/:id', requireAdminPermission('verifications'), adminController.reviewContractorDocument);

// 4. Projects & Progress Tracking
router.get('/projects', requireAdminPermission('projects'), adminController.listProjects);
router.get('/projects/:id', requireAdminPermission('projects'), adminController.getProjectDetails);
router.patch('/projects/:id/progress', requireAdminPermission('projects'), adminController.updateProjectProgress);
router.delete('/projects/:id', requireAdminPermission('projects'), adminController.deleteProject);
router.post('/projects/bulk-delete', requireAdminPermission('projects'), adminController.bulkDeleteProjects);
router.get('/projects/export', requireAdminPermission('projects'), adminController.exportProjects);
router.get('/projects/:id/export', requireAdminPermission('projects'), adminController.exportSingleProjectDossier);

// 5. Lead Management (4 Tabs & Auto Hot Priority)
router.get('/leads', requireAdminPermission('leads'), adminController.listLeads);
router.delete('/leads/:id', requireAdminPermission('leads'), adminController.deleteLead);
router.get('/leads/export', requireAdminPermission('leads'), adminController.exportLeads);
router.get('/leads/:id/export', requireAdminPermission('leads'), adminController.exportSingleLeadDossier);
router.get('/leads/:id', requireAdminPermission('leads'), adminController.getLeadDetails);

// 6. Estimator Configuration (Fields & Dependencies)
router.get('/estimator-config/fields', requireAdminPermission('pricing'), adminController.listEstimatorFields);
router.post('/estimator-config/fields', requireAdminPermission('pricing'), adminController.saveEstimatorField);
router.put('/estimator-config/fields/:id', requireAdminPermission('pricing'), adminController.saveEstimatorField);
router.delete('/estimator-config/fields/:id', requireAdminPermission('pricing'), adminController.deleteEstimatorField);
router.get('/estimator-config/dependencies', requireAdminPermission('pricing'), adminController.listEstimatorDependencies);
router.post('/estimator-config/dependencies', requireAdminPermission('pricing'), adminController.saveEstimatorDependency);
router.put('/estimator-config/dependencies/:id', requireAdminPermission('pricing'), adminController.saveEstimatorDependency);
router.delete('/estimator-config/dependencies/:id', requireAdminPermission('pricing'), adminController.deleteEstimatorDependency);

// 7. Catalog Management (Materials, Products, Substrates, Services, Coverage Rates)
router.get('/catalog/overview', requireAdminPermission('pricing'), adminController.getCatalogOverview);
router.get('/catalog/materials', requireAdminPermission('pricing'), adminController.listCatalogMaterials);
router.post('/catalog/materials', requireAdminPermission('pricing'), adminController.saveCatalogMaterial);
router.put('/catalog/materials/:id', requireAdminPermission('pricing'), adminController.saveCatalogMaterial);
router.get('/catalog/products', requireAdminPermission('pricing'), adminController.listCatalogProducts);
router.post('/catalog/products', requireAdminPermission('pricing'), adminController.saveCatalogProduct);
router.put('/catalog/products/:id', requireAdminPermission('pricing'), adminController.saveCatalogProduct);
router.get('/catalog/substrates', requireAdminPermission('pricing'), adminController.listCatalogSubstrates);
router.post('/catalog/substrates', requireAdminPermission('pricing'), adminController.saveCatalogSubstrate);
router.put('/catalog/substrates/:id', requireAdminPermission('pricing'), adminController.saveCatalogSubstrate);
router.get('/catalog/services', requireAdminPermission('pricing'), adminController.listCatalogServices);
router.post('/catalog/services', requireAdminPermission('pricing'), adminController.saveCatalogService);
router.put('/catalog/services/:id', requireAdminPermission('pricing'), adminController.saveCatalogService);
router.get('/catalog/coverage-rates', requireAdminPermission('pricing'), adminController.listCatalogCoverageRates);
router.post('/catalog/coverage-rates', requireAdminPermission('pricing'), adminController.saveCatalogCoverageRate);
router.put('/catalog/coverage-rates/:id', requireAdminPermission('pricing'), adminController.saveCatalogCoverageRate);
router.post('/catalog/upload-image', requireAdminPermission('pricing'), upload.single('image'), adminController.uploadCatalogImage);

// 8. Pricing Management
router.get('/pricing', requireAdminPermission('pricing'), adminController.getPricingConfig);
router.put('/pricing', requireAdminPermission('pricing'), adminController.updatePricingConfig);

// 9. Discounts Management
router.get('/discounts', requireAdminPermission('pricing'), adminController.getDiscountsOverview);
router.put('/discounts/default', requireAdminPermission('pricing'), adminController.updateDefaultContractorDiscount);
router.put('/discounts/contractors/:contractorId', requireAdminPermission('pricing'), adminController.setContractorIndividualDiscount);
router.post('/discounts/contractors/:contractorId/reset', requireAdminPermission('pricing'), adminController.resetContractorIndividualDiscount);
router.delete('/discounts/contractors/:contractorId', requireAdminPermission('pricing'), adminController.resetContractorIndividualDiscount);

// 10. System Settings & Information
router.get('/settings', requireAdminPermission('settings'), adminController.getSystemSettings);
router.put('/settings', requireAdminPermission('settings'), adminController.updateSystemSettings);

// Targeted Notifications Dispatcher
router.post('/notifications/dispatch', requireAdminPermission('settings'), adminController.dispatchNotification);
router.get('/notifications/history', requireAdminPermission('settings'), adminController.getNotificationHistory);

// 11. Permissions Matrix
router.get('/permissions', requireAdminPermission('settings'), adminController.getPermissionsMatrix);
router.put('/permissions', requireAdminPermission('settings'), adminController.savePermissionsMatrix);

// 12. Reports & Analytics
router.get('/reports/export', requireAdminPermission('reports'), adminController.exportReports);
router.get('/reports', requireAdminPermission('reports'), adminController.getReportsAnalytics);

// 13. Admin Profile & Hierarchy
router.get('/profile', adminController.getAdminProfile);
router.put('/profile', adminController.updateAdminProfile);
router.post('/profile/change-password', adminController.changeAdminPassword);
router.get('/hierarchy', adminController.getAdminHierarchy);
router.post('/child-admins', adminController.createChildAdmin);
router.delete('/child-admins/:id', adminController.deleteChildAdmin);

module.exports = router;
