// =============================================
// Deck Estimator — Admin User Management Page
// =============================================
// Features:
// - 4 horizontal tabs: All Users, Customers, Contractors, User Activity
// - Search, Status filter, Role filter, Pagination
// - User Profile details modal with moderation history
// - Action dialogs: Activate / Deactivate, Block / Unblock with reason, Soft Delete with retention confirmation
// - Directly backed by MongoDB via adminApi

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../api/adminApi';
import { resolveAvatarUrl } from '../../../utils/imageOptimizer';

const TABS = [
  { id: 'all', label: 'All Users' },
  { id: 'customer', label: 'Customers' },
  { id: 'contractor', label: 'Contractors' },
  { id: 'activity', label: 'User Activity' },
  { id: 'requests', label: 'User Requests' },
];

export default function AdminUserManagementPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [users, setUsers] = useState(() => {
    try {
      const cached = localStorage.getItem('drp_admin_users_cache');
      return cached ? JSON.parse(cached) : [];
    } catch {
      return [];
    }
  });
  const [userRequests, setUserRequests] = useState([]);
  const [loading, setLoading] = useState(() => users.length === 0);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Responsive state
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 900 : false));
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [daysFilter, setDaysFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Multi-select & Bulk Actions
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState({
    open: false,
    isBulk: false,
    user: null,
    count: 0,
    name: '',
    reason: '',
  });

  // Modals & User Requests
  const [selectedUser, setSelectedUser] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [actionModal, setActionModal] = useState({ open: false, type: '', user: null, reason: '' });
  const [actionSubmitting, setActionSubmitting] = useState(false);
  const [requestModal, setRequestModal] = useState({ open: false, request: null, notes: '' });
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, [activeTab, statusFilter, daysFilter, page, pageSize]);

  // Live auto-filter search while typing (debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      fetchUsers();
    }, 280);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const matchesDaysFilter = (dateVal, filter) => {
    if (!filter || filter === 'all') return true;
    if (!dateVal) return false;
    const itemDate = new Date(dateVal).getTime();
    if (isNaN(itemDate)) return true;
    const now = Date.now();
    const diffMs = now - itemDate;
    if (diffMs < 0) return true;
    const diffHours = diffMs / (1000 * 60 * 60);
    if (filter === 'today') return diffHours <= 24;
    if (filter === '2d') return diffHours <= 48;
    if (filter === '7d') return diffHours <= 24 * 7;
    if (filter === '15d') return diffHours <= 24 * 15;
    if (filter === '30d') return diffHours <= 24 * 30;
    if (filter === '60d') return diffHours <= 24 * 60;
    return true;
  };

  const fetchUsers = async () => {
    // Instant stale-while-revalidate hydration from cache so tab switching never flashes a blocking spinner
    let hasCached = false;
    if (activeTab !== 'requests' && !searchTerm.trim() && statusFilter === 'all' && daysFilter === 'all' && page === 1) {
      try {
        const rawCache = localStorage.getItem('drp_admin_users_cache');
        if (rawCache) {
          const parsed = JSON.parse(rawCache);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const roleFiltered = activeTab === 'customer'
              ? parsed.filter((u) => (u.role || '').toLowerCase() === 'customer')
              : activeTab === 'contractor'
              ? parsed.filter((u) => (u.role || '').toLowerCase() === 'contractor')
              : parsed;
            setUsers(roleFiltered);
            setPagination({ page: 1, totalPages: Math.ceil(roleFiltered.length / pageSize) || 1, total: roleFiltered.length });
            hasCached = true;
          }
        }
      } catch {
        // Ignore cache parse error
      }
    }
    if (!hasCached) setLoading(true);
    setError(null);
    try {
      if (activeTab === 'requests') {
        const res = await adminApi.getUserRequests({
          page,
          limit: pageSize,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: searchTerm.trim() || undefined,
        });
        const reqList = res.data?.data || res.data || [];
        const filteredReqs = daysFilter !== 'all' ? reqList.filter((r) => matchesDaysFilter(r.createdAt, daysFilter)) : reqList;
        setUserRequests(filteredReqs);
        setPagination(res.data?.pagination || res.pagination || { page: 1, totalPages: Math.ceil(filteredReqs.length / pageSize) || 1, total: filteredReqs.length });
        return;
      }

      const params = {
        page,
        limit: pageSize,
        search: searchTerm.trim() || undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        registrationDate: daysFilter !== 'all' ? daysFilter : undefined,
      };

      if (activeTab === 'customer') params.role = 'customer';
      else if (activeTab === 'contractor') params.role = 'contractor';

      const res = await adminApi.getUsers(params);
      let userList = res.data || [];
      if (daysFilter !== 'all') {
        userList = userList.filter((u) => matchesDaysFilter(u.createdAt, daysFilter));
      }
      setUsers(userList);
      if (activeTab === 'all' && !searchTerm.trim() && statusFilter === 'all' && daysFilter === 'all' && page === 1) {
        try {
          localStorage.setItem('drp_admin_users_cache', JSON.stringify(userList));
        } catch {
          // Ignore
        }
      }
      setPagination(res.pagination || { page: 1, totalPages: Math.ceil(userList.length / pageSize) || 1, total: userList.length });
    } catch (err) {
      setError(err?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenStatusAction = (user, type) => {
    setActionModal({ open: true, type, user, reason: '' });
  };

  const handleConfirmAction = async () => {
    if (!actionModal.user) return;
    setActionSubmitting(true);
    setError(null);
    try {
      const targetId = actionModal.user._id || actionModal.user.id;
      const userName = actionModal.user.fullName || actionModal.user.name || 'User';
      const defaultReason = actionModal.type === 'block' ? 'Administrative account block' : 'Administrative account reinstatement';
      const reason = actionModal.reason.trim() || defaultReason;
      const newStatus = actionModal.type === 'block' ? 'blocked' : 'active';
      await adminApi.updateUserStatus(targetId, newStatus, reason);
      setSuccessMsg(`✓ User status updated to ${newStatus.toUpperCase()}`);
      setActionModal({ open: false, type: '', user: null, reason: '' });
      fetchUsers();
    } catch (err) {
      setError(err?.message || 'Failed to execute moderation action.');
    } finally {
      setActionSubmitting(false);
    }
  };

  const openUserProfile = (u) => {
    const userId = u?._id || u?.id;
    if (userId) {
      navigate(`/admin/users/${userId}`);
    } else {
      setSelectedUser(u);
      setIsProfileModalOpen(true);
    }
  };

  const handleResolveRequest = async (requestId, action) => {
    setRequestSubmitting(true);
    setError(null);
    try {
      await adminApi.resolveUserRequest(requestId, action, requestModal.notes);
      setSuccessMsg(`Appeal successfully ${action === 'approve' || action === 'unblock' ? 'approved and user account unblocked' : 'rejected'}.`);
      setRequestModal({ open: false, request: null, notes: '' });
      fetchUsers();
    } catch (err) {
      setError(err?.message || 'Failed to process user appeal.');
    } finally {
      setRequestSubmitting(false);
    }
  };

  // Selection & Bulk Handlers
  const toggleSelectUser = (id) => {
    setSelectedUserIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const isAllCurrentPageSelected = users.length > 0 && users.every((u) => selectedUserIds.includes(u._id || u.id));

  const toggleSelectAllCurrentPage = () => {
    if (isAllCurrentPageSelected) {
      const currentIds = new Set(users.map((u) => u._id || u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !currentIds.has(id)));
    } else {
      const currentIds = users.map((u) => u._id || u.id);
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...currentIds])));
    }
  };

  const handleExportSelected = (format = 'csv') => {
    const listToExport = selectedUserIds.length > 0
      ? users.filter((u) => selectedUserIds.includes(u._id || u.id))
      : users;

    if (listToExport.length === 0) {
      alert('No user records available to export.');
      return;
    }

    if (format === 'json') {
      const blob = new Blob([JSON.stringify(listToExport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['ID', 'Full Name', 'Email', 'Role', 'Status', 'Phone', 'Company', 'Joined Date'];
      const rows = listToExport.map((u) => [
        u._id || u.id || '',
        u.fullName || u.name || '',
        u.email || '',
        u.role || '',
        normalizeUserStatus(u.accountStatus || u.status),
        u.phone || '',
        u.contractorProfile?.companyName || '',
        u.createdAt ? new Date(u.createdAt).toISOString() : '',
      ]);
      const csvContent = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `users_export_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setSuccessMsg(`✓ Exported ${listToExport.length} user record(s).`);
  };

  const handleExportSingleUser = (u, format = 'csv') => {
    if (!u) return;
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(u, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_${(u.fullName || u.name || 'account').replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const headers = ['ID', 'Full Name', 'Email', 'Role', 'Status', 'Phone', 'Company', 'Joined Date'];
      const row = [
        u._id || u.id || '',
        u.fullName || u.name || '',
        u.email || '',
        u.role || '',
        normalizeUserStatus(u.accountStatus || u.status),
        u.phone || '',
        u.contractorProfile?.companyName || '',
        u.createdAt ? new Date(u.createdAt).toISOString() : '',
      ];
      const csvContent = [headers.join(','), row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `user_${(u.fullName || u.name || 'account').replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
    setSuccessMsg(`✓ Exported dossier for ${u.fullName || u.name || 'user'}.`);
  };

  const handleOpenBulkDeleteModal = () => {
    if (selectedUserIds.length === 0) return;
    setDeleteConfirmModal({
      open: true,
      isBulk: true,
      user: null,
      count: selectedUserIds.length,
      name: `${selectedUserIds.length} selected accounts`,
      reason: '',
    });
  };

  const handleOpenSingleDeleteModal = (u) => {
    setDeleteConfirmModal({
      open: true,
      isBulk: false,
      user: u,
      count: 1,
      name: u.fullName || u.name || 'this user',
      reason: '',
    });
  };

  const handleExecuteDelete = async () => {
    const { isBulk, user, reason } = deleteConfirmModal;
    setActionSubmitting(true);
    setError(null);
    try {
      if (isBulk) {
        await adminApi.bulkDeleteUsers(selectedUserIds, reason || 'Bulk administrative deletion');
        setSuccessMsg(`✓ Successfully deleted ${selectedUserIds.length} user account(s).`);
        setSelectedUserIds([]);
      } else if (user) {
        const targetId = user._id || user.id;
        await adminApi.softDeleteUser(targetId, reason || 'Administrative deletion');
        setSuccessMsg(`✓ User account for ${user.fullName || user.name || 'user'} has been deleted.`);
      }
      setDeleteConfirmModal({ open: false, isBulk: false, user: null, count: 0, name: '', reason: '' });
      fetchUsers();
    } catch (err) {
      setError(err?.message || 'Failed to complete account deletion.');
    } finally {
      setActionSubmitting(false);
    }
  };

  return (
    <div style={styles.container}>
      {/* Page Header */}
      <div style={styles.pageHeader}>
        <div>
          <h1 style={styles.title}>User Management</h1>
          <p style={styles.subtitle}>
            Oversee registered accounts, manage role permissions, moderate account standing, and review activity audits.
          </p>
        </div>
        <div style={styles.headerRight}>
          <div style={styles.statPill}>
            <span style={styles.statPillLabel}>Total Accounts:</span>
            <span style={styles.statPillVal}>{pagination.total || users.length}</span>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {successMsg && (
        <div style={styles.alertSuccess}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span style={{ marginLeft: 8 }}>{successMsg}</span>
          <button onClick={() => setSuccessMsg(null)} style={styles.alertCloseBtn}>✕</button>
        </div>
      )}

      {error && (
        <div style={styles.alertError}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span style={{ marginLeft: 8 }}>{error}</span>
          <button onClick={() => setError(null)} style={styles.alertCloseBtn}>✕</button>
        </div>
      )}

      {/* Tabs */}
      <div style={styles.tabContainer}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setPage(1);
              }}
              style={{
                ...styles.tabButton,
                ...(isActive ? styles.tabButtonActive : {}),
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Universal Auto-Search, Filter & Refresh Bar (Rendered for ALL Tabs) */}
      <div style={{ ...styles.filterBar, flexDirection: isMobile ? 'column' : 'row', alignItems: isMobile ? 'stretch' : 'center', gap: isMobile ? '10px' : '16px' }}>
        <div style={{ ...styles.searchBox, flex: isMobile ? '0 0 auto' : 1, width: isMobile ? '100%' : 'auto', maxWidth: isMobile ? '100%' : '480px' }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" style={{ flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder={
              activeTab === 'requests'
                ? "Search appeal requests by name, email, or message..."
                : activeTab === 'activity'
                ? "Search audit logs by name, email, or action..."
                : activeTab === 'customer'
                ? "Search customers by name, email, or phone..."
                : activeTab === 'contractor'
                ? "Search contractors by company, license, or name..."
                : "Search all users by name, email, phone, or company..."
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ ...styles.searchInput, width: '100%' }}
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '0 4px', fontSize: '14px', lineHeight: 1 }}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>

        <div style={{ ...styles.filterRight, width: isMobile ? '100%' : 'auto', justifyContent: isMobile ? 'space-between' : 'flex-end', flexWrap: 'wrap', gap: isMobile ? '8px' : '12px' }}>
          <label style={styles.filterLabel}>Status:</label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            style={styles.selectInput}
          >
            {activeTab === 'requests' ? (
              <>
                <option value="all">All Appeal Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </>
            ) : activeTab === 'activity' ? (
              <>
                <option value="all">All Moderation Actions</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </>
            ) : (
              <>
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="blocked">Blocked</option>
              </>
            )}
          </select>

          <label style={styles.filterLabel}>Days Range:</label>
          <select
            value={daysFilter}
            onChange={(e) => {
              setDaysFilter(e.target.value);
              setPage(1);
            }}
            style={styles.selectInput}
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="2d">Last 2 Days</option>
            <option value="7d">Last 7 Days</option>
            <option value="15d">Last 15 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="60d">Last 60 Days</option>
          </select>

          <button
            type="button"
            onClick={() => fetchUsers()}
            style={{ ...styles.refreshBtn, cursor: 'pointer', position: 'relative', zIndex: 2 }}
            title="Refresh list from database"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }}
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Bulk Action Bar (When users are selected) */}
      {selectedUserIds.length > 0 && activeTab !== 'activity' && (
        <div style={styles.bulkActionBar}>
          <div style={styles.bulkActionLeft}>
            <span style={styles.bulkSelectedCount}>
              <strong>{selectedUserIds.length}</strong> {selectedUserIds.length === 1 ? 'user' : 'users'} selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedUserIds([])}
              style={styles.bulkDeselectBtn}
            >
              Deselect All
            </button>
          </div>
          <div style={styles.bulkActionRight}>
            <button
              type="button"
              onClick={() => handleExportSelected('csv')}
              style={styles.bulkExportBtn}
              title="Download selected accounts as CSV"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportSelected('json')}
              style={styles.bulkExportBtn}
              title="Download selected accounts as JSON"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export JSON
            </button>
            <button
              type="button"
              onClick={handleOpenBulkDeleteModal}
              style={styles.bulkDeleteBtn}
              title="Bulk delete selected user accounts"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
              Delete Selected ({selectedUserIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Requests Tab View */}
      {activeTab === 'requests' ? (
        <div style={styles.card}>
          <div style={styles.cardHeaderFlex}>
            <div>
              <h3 style={styles.cardTitle}>User Reactivation &amp; Unblock Appeals</h3>
              <p style={styles.cardSub}>
                Blocked customers and contractors who have submitted requests to the Deck Restoration Plus Team.
              </p>
            </div>
          </div>

          <div style={styles.tableResponsive}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, width: '27%' }}>User / Account</th>
                  <th style={{ ...styles.th, width: '11%' }}>Role</th>
                  <th style={{ ...styles.th, width: '11%' }}>Status</th>
                  <th style={{ ...styles.th, width: '15%' }}>Submitted Date</th>
                  <th style={{ ...styles.th, width: '22%' }}>Appeal Summary</th>
                  <th style={{ ...styles.th, width: '14%', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {userRequests.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={styles.emptyTd}>No unblock appeal requests found.</td>
                  </tr>
                ) : (
                  userRequests.map((req) => (
                    <tr key={req._id || req.id} style={styles.tr}>
                      <td style={styles.td}>
                        <div style={styles.userCell}>
                          <div style={styles.avatarPill}>
                            {req.avatar && resolveAvatarUrl(req.avatar) ? (
                              <img
                                src={resolveAvatarUrl(req.avatar)}
                                alt={req.fullName || 'User'}
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                              />
                            ) : (
                              (req.fullName || 'U').charAt(0).toUpperCase()
                            )}
                          </div>
                          <div>
                            <div style={styles.userName}>{req.fullName}</div>
                            <div style={styles.userEmail}>{req.email}</div>
                            {req.phone && <div style={{ fontSize: '11px', color: '#64748b' }}>{req.phone}</div>}
                          </div>
                        </div>
                      </td>
                      <td style={styles.td}>
                        <span style={getRoleBadgeStyle(req.role)}>
                          {(req.role || 'user').toUpperCase()}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <span style={getStatusBadgeStyle(req.status)}>
                          {normalizeUserStatus(req.status)}
                        </span>
                      </td>
                      <td style={styles.td}>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {new Date(req.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td style={{ ...styles.td, maxWidth: '280px' }}>
                        <div style={{ fontSize: '12px', color: '#334155', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {req.message}
                        </div>
                      </td>
                      <td style={{ ...styles.td, textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => {
                            try {
                              const readUsers = JSON.parse(localStorage.getItem('drp_admin_read_users') || '[]');
                              const idKey = req._id || req.id;
                              if (idKey && !readUsers.includes(idKey)) {
                                readUsers.push(idKey);
                                localStorage.setItem('drp_admin_read_users', JSON.stringify(readUsers));
                                window.dispatchEvent(new CustomEvent('drp_admin_alerts_updated'));
                              }
                            } catch (_) {}
                            setRequestModal({ open: true, request: req, notes: req.adminNotes || '' });
                          }}
                          style={{
                            padding: '6px 12px',
                            backgroundColor: '#eff6ff',
                            border: '1px solid #bfdbfe',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: '700',
                            color: '#1d4ed8',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                            transition: 'all 0.15s ease',
                          }}
                          title="Review User Appeal"
                        >
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                          View Request
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'activity' ? (
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>Recent User Moderation & Security Logs</h3>
          <p style={styles.cardSub}>Audit trail of account approvals, status transitions, blocks, and data modifications.</p>
          <div style={styles.tableResponsive}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={{ ...styles.th, width: '18%' }}>Timestamp</th>
                  <th style={{ ...styles.th, width: '26%' }}>Target User</th>
                  <th style={{ ...styles.th, width: '14%' }}>Action / Status</th>
                  <th style={{ ...styles.th, width: '26%' }}>Admin Reason</th>
                  <th style={{ ...styles.th, width: '16%' }}>Changed By</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const activityRows = users.flatMap((u) => (u.moderationHistory || []).map((m, i) => ({ ...m, user: u, key: `${u._id}-${i}` })))
                    .filter((act) => {
                      if (statusFilter !== 'all') {
                        const targetNorm = normalizeUserStatus(act.newStatus);
                        if (targetNorm !== statusFilter.toUpperCase()) return false;
                      }
                      if (searchTerm.trim()) {
                        const q = searchTerm.toLowerCase();
                        const userName = (act.user?.fullName || act.user?.name || '').toLowerCase();
                        const userEmail = (act.user?.email || '').toLowerCase();
                        const action = (act.newStatus || '').toLowerCase();
                        const reason = (act.reason || '').toLowerCase();
                        return userName.includes(q) || userEmail.includes(q) || action.includes(q) || reason.includes(q);
                      }
                      return true;
                    });

                  if (activityRows.length === 0) {
                    return (
                      <tr>
                        <td colSpan="5" style={styles.emptyTd}>No recorded moderation activities found matching filters.</td>
                      </tr>
                    );
                  }

                  return activityRows.map((m) => (
                    <tr key={m.key} style={styles.tr}>
                      <td style={styles.td}>{new Date(m.changedAt || Date.now()).toLocaleString()}</td>
                      <td style={styles.td}><strong>{m.user.name || m.user.fullName}</strong> ({m.user.email})</td>
                      <td style={styles.td}>
                        <span style={getStatusBadgeStyle(m.newStatus)}>{normalizeUserStatus(m.newStatus)}</span>
                      </td>
                      <td style={styles.td}>{m.reason || 'Standard system action'}</td>
                      <td style={styles.td}>{m.changedBy || 'Admin System'}</td>
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>

          {/* User Table */}
          <div style={styles.card}>
            {loading ? (
              <div style={styles.loaderBox}>
                <div style={styles.spinner} />
                <span style={{ color: '#64748b', fontSize: '14px' }}>Loading registered users...</span>
              </div>
            ) : users.length === 0 ? (
              <div style={styles.emptyBox}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                </svg>
                <p style={styles.emptyTitle}>No users found</p>
                <p style={styles.emptySub}>Try adjusting your search criteria or status filter.</p>
              </div>
            ) : (
              <div style={styles.tableResponsive}>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={{ ...styles.th, width: '38px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isAllCurrentPageSelected}
                          onChange={toggleSelectAllCurrentPage}
                          style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                          title="Select all on this page"
                        />
                      </th>
                      <th style={{ ...styles.th, width: '27%' }}>User / Entity</th>
                      <th style={{ ...styles.th, width: '11%' }}>Role</th>
                      <th style={{ ...styles.th, width: '11%' }}>Status</th>
                      <th style={{ ...styles.th, width: '14%' }}>Contact Info</th>
                      <th style={{ ...styles.th, width: '12%' }}>Joined Date</th>
                      <th style={{ ...styles.th, width: '25%', textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u) => {
                      const userId = u._id || u.id;
                      const userName = u.fullName || u.name || 'Unnamed User';
                      const userStatus = u.accountStatus || u.status || 'ACTIVE';
                      const isSelected = selectedUserIds.includes(userId);
                      return (
                      <tr key={userId} style={{ ...styles.tr, backgroundColor: isSelected ? '#f8fafc' : undefined }}>
                        <td style={{ ...styles.td, width: '38px', textAlign: 'center' }}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectUser(userId)}
                            style={{ cursor: 'pointer', width: '16px', height: '16px' }}
                          />
                        </td>
                        <td style={styles.td}>
                          <div style={styles.userCell}>
                            <div style={styles.avatarPill}>
                              {u.avatar ? (
                                <img
                                  src={resolveAvatarUrl(u.avatar)}
                                  alt={userName}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                              ) : (
                                userName.charAt(0).toUpperCase()
                              )}
                            </div>
                            <div>
                              <div style={styles.userName}>{userName}</div>
                              <div style={styles.userEmail}>{u.email}</div>
                              {u.contractorProfile?.companyName && (
                                <div style={styles.companyBadge}>{u.contractorProfile.companyName}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td style={styles.td}>
                          <span style={getRoleBadgeStyle(u.role)}>
                            {u.role ? u.role.toUpperCase() : 'USER'}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <span style={getStatusBadgeStyle(userStatus)}>
                            {normalizeUserStatus(userStatus)}
                          </span>
                        </td>
                        <td style={styles.td}>
                          <div style={{ fontSize: '13px', color: '#334155' }}>{u.phone || '—'}</div>
                        </td>
                        <td style={styles.td}>
                          <div style={{ fontSize: '13px', color: '#64748b' }}>
                            {new Date(u.createdAt || Date.now()).toLocaleDateString()}
                          </div>
                        </td>
                        <td style={{ ...styles.td, textAlign: 'right' }}>
                          <div style={styles.actionButtonGroup}>
                            <button
                              onClick={() => openUserProfile(u)}
                              style={styles.actionBtnOutline}
                              title="View full account profile"
                            >
                              Profile
                            </button>
                            <button
                              onClick={() => handleExportSingleUser(u, 'csv')}
                              style={styles.actionBtnExport}
                              title="Export user dossier as CSV"
                            >
                              Export
                            </button>
                            {normalizeUserStatus(userStatus) === 'BLOCKED' ? (
                              <button
                                onClick={() => handleOpenStatusAction(u, 'unblock')}
                                style={styles.actionBtnSuccess}
                                title="Unblock user access"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                onClick={() => handleOpenStatusAction(u, 'block')}
                                style={styles.actionBtnWarning}
                                title="Block account access"
                              >
                                Block
                              </button>
                            )}
                            <button
                              onClick={() => handleOpenSingleDeleteModal(u)}
                              style={styles.actionBtnDanger}
                              title="Delete user account"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination with Range Selector */}
            <div style={styles.paginationBar}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={styles.paginationInfo}>
                  Showing {users.length > 0 ? (page - 1) * pageSize + 1 : 0} to {Math.min(page * pageSize, pagination.total || users.length)} of {pagination.total || users.length} records
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <label style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>Show:</label>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    style={{
                      padding: '4px 8px',
                      borderRadius: '6px',
                      border: '1px solid #cbd5e1',
                      fontSize: '12px',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    <option value={25}>25 per page</option>
                    <option value={50}>50 per page</option>
                    <option value={100}>100 per page</option>
                  </select>
                </div>
              </div>
              <div style={styles.paginationBtns}>
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={page <= 1 ? styles.pageBtnDisabled : styles.pageBtn}
                >
                  Previous
                </button>
                {Array.from({ length: Math.min(5, Math.ceil((pagination.total || users.length) / pageSize) || 1) }, (_, i) => {
                  const pNum = i + 1;
                  const isCurrent = page === pNum;
                  return (
                    <button
                      key={pNum}
                      onClick={() => setPage(pNum)}
                      style={isCurrent ? styles.pageBtnActive : styles.pageBtn}
                    >
                      {pNum}
                    </button>
                  );
                })}
                <button
                  disabled={page >= Math.ceil((pagination.total || users.length) / pageSize)}
                  onClick={() => setPage((p) => p + 1)}
                  style={page >= Math.ceil((pagination.total || users.length) / pageSize) ? styles.pageBtnDisabled : styles.pageBtn}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* USER PROFILE MODAL */}
      {isProfileModalOpen && selectedUser && (
        <div style={styles.modalOverlay} onClick={() => setIsProfileModalOpen(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>User Profile Details</h2>
                <p style={styles.modalSub}>Account record and moderation audit trail</p>
              </div>
              <button onClick={() => setIsProfileModalOpen(false)} style={styles.modalCloseBtn}>✕</button>
            </div>

            <div style={styles.modalBody}>
              <div style={styles.profileGrid}>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Full Name</span>
                  <span style={styles.fieldValue}>{selectedUser.name || '—'}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Email Address</span>
                  <span style={styles.fieldValue}>{selectedUser.email}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Role</span>
                  <span style={getRoleBadgeStyle(selectedUser.role)}>{selectedUser.role?.toUpperCase()}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Account Status</span>
                  <span style={getStatusBadgeStyle(selectedUser.status)}>{normalizeUserStatus(selectedUser.status)}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Phone</span>
                  <span style={styles.fieldValue}>{selectedUser.phone || '—'}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>User ID</span>
                  <span style={{ ...styles.fieldValue, fontFamily: 'monospace', fontSize: '12px' }}>{selectedUser._id}</span>
                </div>
              </div>

              {/* Contractor specifics if applicable */}
              {selectedUser.contractorProfile && (
                <div style={styles.contractorBox}>
                  <h4 style={styles.contractorBoxTitle}>Contractor Information</h4>
                  <div style={styles.profileGrid}>
                    <div style={styles.profileField}>
                      <span style={styles.fieldLabel}>Company Name</span>
                      <span style={styles.fieldValue}>{selectedUser.contractorProfile.companyName || '—'}</span>
                    </div>
                    <div style={styles.profileField}>
                      <span style={styles.fieldLabel}>Verification Status</span>
                      <span style={getStatusBadgeStyle(selectedUser.contractorProfile.verificationStatus)}>
                        {selectedUser.contractorProfile.verificationStatus?.toUpperCase() || 'UNVERIFIED'}
                      </span>
                    </div>
                    <div style={styles.profileField}>
                      <span style={styles.fieldLabel}>License Number</span>
                      <span style={styles.fieldValue}>{selectedUser.contractorProfile.licenseNumber || '—'}</span>
                    </div>
                    <div style={styles.profileField}>
                      <span style={styles.fieldLabel}>Custom Discount</span>
                      <span style={{ fontWeight: 600, color: '#1d4ed8' }}>
                        {selectedUser.contractorProfile.customDiscount !== undefined ? `${selectedUser.contractorProfile.customDiscount}%` : 'Default (10%)'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Moderation History */}
              <div style={{ marginTop: '20px' }}>
                <h4 style={styles.contractorBoxTitle}>Account Moderation History</h4>
                {selectedUser.moderationHistory && selectedUser.moderationHistory.length > 0 ? (
                  <div style={styles.historyList}>
                    {selectedUser.moderationHistory.map((h, i) => (
                      <div key={i} style={styles.historyItem}>
                        <div style={styles.historyDot} />
                        <div style={styles.historyContent}>
                          <div style={styles.historyTop}>
                            <strong>Status changed to {h.newStatus}</strong>
                            <span style={styles.historyDate}>{new Date(h.changedAt).toLocaleString()}</span>
                          </div>
                          {h.reason && <p style={styles.historyReason}>Reason: {h.reason}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic' }}>
                    No moderation actions have been recorded for this user.
                  </p>
                )}
              </div>
            </div>

            <div style={styles.modalFooter}>
              <button onClick={() => setIsProfileModalOpen(false)} style={styles.modalBtnSecondary}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION / REASON MODAL (BLOCK / UNBLOCK) */}
      {actionModal.open && actionModal.user && (
        <div style={styles.modalOverlay} onClick={() => setActionModal({ open: false, type: '', user: null, reason: '' })}>
          <div style={styles.modalContentSmall} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>
              {actionModal.type === 'block' ? 'Confirm Account Block' : 'Confirm Account Unblock'}
            </h3>
            <p style={styles.modalSub}>
              Are you sure you want to {actionModal.type === 'block' ? 'block platform access for' : 'reinstate and unblock'} <strong>{actionModal.user.fullName || actionModal.user.name || 'this user'}</strong>?
            </p>

            <div style={{ marginTop: '16px' }}>
              <label style={styles.inputLabel}>Reason / Audit Note (Optional):</label>
              <textarea
                rows={3}
                style={styles.modalTextarea}
                placeholder="Enter justification for administrative audit trail..."
                value={actionModal.reason}
                onChange={(e) => setActionModal({ ...actionModal, reason: e.target.value })}
              />
            </div>

            <div style={styles.modalFooter}>
              <button
                type="button"
                onClick={() => setActionModal({ open: false, type: '', user: null, reason: '' })}
                style={styles.modalBtnSecondary}
                disabled={actionSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                style={actionModal.type === 'block' ? styles.actionBtnWarning : styles.actionBtnPrimaryLg}
                disabled={actionSubmitting}
              >
                {actionSubmitting ? 'Processing...' : `Confirm ${actionModal.type === 'block' ? 'Block' : 'Unblock'}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION POPUP MODAL (Individual & Bulk Records) */}
      {deleteConfirmModal.open && (
        <div
          style={styles.modalOverlay}
          onClick={() => setDeleteConfirmModal({ open: false, isBulk: false, user: null, count: 0, name: '', reason: '' })}
        >
          <div
            style={{
              ...styles.modalContentSmall,
              maxWidth: '460px',
              padding: '24px',
              borderRadius: '12px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
              <div
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#dc2626',
                  flexShrink: 0,
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '17px', fontWeight: '700', color: '#0f172a' }}>
                  Confirm Account Deletion
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748b' }}>
                  {deleteConfirmModal.isBulk ? `Delete ${deleteConfirmModal.count} selected accounts` : `Delete ${deleteConfirmModal.name}`}
                </p>
              </div>
            </div>

            <p style={{ fontSize: '13px', color: '#475569', lineHeight: 1.5, marginBottom: '14px' }}>
              Are you sure you want to delete {deleteConfirmModal.isBulk ? `these ${deleteConfirmModal.count} selected user accounts` : `the user account for ${deleteConfirmModal.name}`}? This will revoke active login credentials and archive user data.
            </p>

            <div style={{ marginBottom: '16px' }}>
              <label style={styles.inputLabel}>Administrative Reason (Optional):</label>
              <textarea
                rows={2}
                style={styles.modalTextarea}
                placeholder="Optional audit justification..."
                value={deleteConfirmModal.reason}
                onChange={(e) => setDeleteConfirmModal((prev) => ({ ...prev, reason: e.target.value }))}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setDeleteConfirmModal({ open: false, isBulk: false, user: null, count: 0, name: '', reason: '' })}
                style={styles.modalBtnSecondary}
                disabled={actionSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                style={{
                  ...styles.actionBtnDangerLg,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
                disabled={actionSubmitting}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
                {actionSubmitting ? 'Deleting...' : deleteConfirmModal.isBulk ? `Yes, Delete Accounts (${deleteConfirmModal.count})` : 'Yes, Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* USER REQUEST DETAILS & APPEAL REVIEW MODAL */}
      {requestModal.open && requestModal.request && (
        <div style={styles.modalOverlay} onClick={() => setRequestModal({ open: false, request: null, notes: '' })}>
          <div style={{ ...styles.modalContent, maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <div>
                <h2 style={styles.modalTitle}>User Reactivation Appeal Details</h2>
                <p style={styles.modalSub}>Submitted by blocked user to Deck Restoration Plus Team</p>
              </div>
              <button onClick={() => setRequestModal({ open: false, request: null, notes: '' })} style={styles.modalCloseBtn}>✕</button>
            </div>

            <div style={styles.modalBody}>
              <div style={styles.profileGrid}>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Applicant Name</span>
                  <span style={styles.fieldValue}>{requestModal.request.fullName}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Registered Email</span>
                  <span style={styles.fieldValue}>{requestModal.request.email}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Account Role</span>
                  <span style={getRoleBadgeStyle(requestModal.request.role)}>{(requestModal.request.role || 'user').toUpperCase()}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Appeal Status</span>
                  <span style={getStatusBadgeStyle(requestModal.request.status)}>{(requestModal.request.status || 'pending').toUpperCase()}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Contact Phone</span>
                  <span style={styles.fieldValue}>{requestModal.request.phone || 'Not provided'}</span>
                </div>
                <div style={styles.profileField}>
                  <span style={styles.fieldLabel}>Submission Timestamp</span>
                  <span style={styles.fieldValue}>{new Date(requestModal.request.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div style={{ marginTop: '16px' }}>
                <span style={styles.fieldLabel}>Applicant's Explanation &amp; Appeal Message</span>
                <div style={styles.appealMessageBox}>
                  {requestModal.request.message}
                </div>
              </div>

              <div style={{ marginTop: '16px' }}>
                <label style={styles.fieldLabel}>Admin Resolution Notes</label>
                <textarea
                  rows={3}
                  value={requestModal.notes}
                  onChange={(e) => setRequestModal((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Enter optional notes explaining the approval or rejection decision..."
                  style={styles.modalTextarea}
                />
              </div>

              <div style={styles.appealModalFooter}>
                <button
                  type="button"
                  onClick={() => setRequestModal({ open: false, request: null, notes: '' })}
                  style={styles.appealBtnClose}
                >
                  Close
                </button>
                {requestModal.request.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button
                      type="button"
                      disabled={requestSubmitting}
                      onClick={() => handleResolveRequest(requestModal.request._id || requestModal.request.id, 'reject')}
                      style={styles.appealBtnReject}
                    >
                      {requestSubmitting ? 'Processing...' : 'Reject Appeal'}
                    </button>
                    <button
                      type="button"
                      disabled={requestSubmitting}
                      onClick={() => handleResolveRequest(requestModal.request._id || requestModal.request.id, 'approve')}
                      style={styles.appealBtnApprove}
                    >
                      {requestSubmitting ? 'Processing...' : '✓ Unblock Account & Approve'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Badge Helpers
function getRoleBadgeStyle(role) {
  const base = {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.04em',
  };
  if (role === 'admin') return { ...base, backgroundColor: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' };
  if (role === 'contractor') return { ...base, backgroundColor: '#eff6ff', color: '#1e40af', border: '1px solid #bfdbfe' };
  return { ...base, backgroundColor: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0' };
}

export function normalizeUserStatus(rawStatus) {
  const s = String(rawStatus || '').toLowerCase().trim();
  if (s === 'blocked' || s === 'suspended' || s === 'banned' || s === 'rejected') {
    return 'BLOCKED';
  }
  if (s === 'active' || s === 'approved' || s === 'verified' || s === 'resolved') {
    return 'ACTIVE';
  }
  return 'INACTIVE';
}

function getStatusBadgeStyle(status) {
  const base = {
    display: 'inline-block',
    padding: '3px 8px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: '700',
    letterSpacing: '0.04em',
  };
  const norm = normalizeUserStatus(status);
  if (norm === 'ACTIVE') return { ...base, backgroundColor: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' };
  if (norm === 'BLOCKED') return { ...base, backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca' };
  return { ...base, backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' };
}

// Component Styles
const styles = {
  bulkActionBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#eff6ff',
    border: '1.5px solid #bfdbfe',
    borderRadius: '8px',
    padding: '10px 16px',
    marginBottom: '16px',
    flexWrap: 'wrap',
    gap: '10px',
    boxShadow: '0 2px 6px rgba(37, 99, 235, 0.08)',
  },
  bulkActionLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  bulkSelectedCount: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#1e3a8a',
  },
  bulkDeselectBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#3b82f6',
    fontSize: '12px',
    cursor: 'pointer',
    textDecoration: 'underline',
    fontWeight: '600',
  },
  bulkActionRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap',
  },
  bulkExportBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  bulkDeleteBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 12px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fecaca',
    borderRadius: '6px',
    fontSize: '12px',
    fontWeight: '700',
    color: '#dc2626',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  pageBtnActive: {
    padding: '6px 12px',
    backgroundColor: '#1e3a8a',
    color: '#ffffff',
    border: '1px solid #1e3a8a',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  container: {
    padding: '24px 32px',
    backgroundColor: '#f8fafc',
    minHeight: '100%',
  },
  pageHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: '24px',
  },
  title: {
    margin: 0,
    fontSize: '24px',
    fontWeight: '700',
    color: '#0f172a',
  },
  subtitle: {
    margin: '6px 0 0',
    fontSize: '14px',
    color: '#64748b',
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  statPill: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '8px 16px',
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
    boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
  },
  statPillLabel: {
    fontSize: '13px',
    color: '#64748b',
  },
  statPillVal: {
    fontSize: '15px',
    fontWeight: '700',
    color: '#0f172a',
  },
  alertSuccess: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    color: '#065f46',
    border: '1px solid #a7f3d0',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  },
  alertError: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    color: '#991b1b',
    border: '1px solid #fecaca',
    padding: '12px 16px',
    borderRadius: '8px',
    marginBottom: '16px',
    fontSize: '14px',
  },
  alertCloseBtn: {
    marginLeft: 'auto',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'inherit',
    fontWeight: 'bold',
  },
  tabContainer: {
    display: 'flex',
    gap: '8px',
    marginBottom: '20px',
    paddingBottom: '2px',
    flexWrap: 'wrap',
  },
  tabButton: {
    padding: '10px 18px',
    background: 'none',
    border: 'none',
    borderBottom: '2.5px solid transparent',
    fontSize: '14px',
    fontWeight: '600',
    color: '#64748b',
    cursor: 'pointer',
    transition: 'color 0.22s ease, border-color 0.25s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.22s ease',
    borderRadius: '8px 8px 0 0',
  },
  tabButtonActive: {
    color: '#1d4ed8',
    borderBottom: '2.5px solid #1d4ed8',
    backgroundColor: 'rgba(29, 78, 216, 0.04)',
  },
  filterBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    gap: '16px',
    flexWrap: 'wrap',
  },
  searchForm: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flex: '1 1 320px',
  },
  searchBox: {
    display: 'flex',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '0 12px',
    flex: 1,
    height: '40px',
  },
  searchInput: {
    border: 'none',
    outline: 'none',
    padding: '0 8px',
    width: '100%',
    fontSize: '14px',
    color: '#0f172a',
  },
  searchBtn: {
    padding: '0 16px',
    height: '40px',
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontWeight: '600',
    fontSize: '13px',
    cursor: 'pointer',
  },
  filterRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  filterLabel: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#475569',
  },
  selectInput: {
    height: '40px',
    padding: '0 12px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    fontSize: '13px',
    color: '#0f172a',
    outline: 'none',
  },
  refreshBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    height: '40px',
    padding: '0 14px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  card: {
    backgroundColor: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
  },
  cardTitle: {
    margin: '0 0 4px',
    fontSize: '16px',
    fontWeight: '700',
    color: '#0f172a',
  },
  cardSub: {
    margin: '0 0 16px',
    fontSize: '13px',
    color: '#64748b',
  },
  tableResponsive: {
    width: '100%',
    overflowX: 'auto',
    WebkitOverflowScrolling: 'touch',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    tableLayout: 'auto',
  },
  th: {
    padding: '9px 8px',
    fontSize: '11px',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
    color: '#64748b',
    borderBottom: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #f1f5f9',
    transition: 'background-color 0.1s ease',
  },
  td: {
    padding: '10px 8px',
    fontSize: '13px',
    color: '#1e293b',
    verticalAlign: 'middle',
  },
  emptyTd: {
    padding: '32px',
    textAlign: 'center',
    color: '#94a3b8',
    fontSize: '14px',
  },
  userCell: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  avatarPill: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: '700',
    fontSize: '14px',
    flexShrink: 0,
    overflow: 'hidden',
    position: 'relative',
  },
  userName: {
    fontWeight: '600',
    color: '#0f172a',
    fontSize: '14px',
  },
  userEmail: {
    fontSize: '12px',
    color: '#64748b',
  },
  companyBadge: {
    fontSize: '11px',
    color: '#2563eb',
    backgroundColor: '#eff6ff',
    padding: '1px 6px',
    borderRadius: '4px',
    display: 'inline-block',
    marginTop: '3px',
    fontWeight: '500',
  },
  actionButtonGroup: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '4px',
    flexWrap: 'wrap',
  },
  actionBtnOutline: {
    padding: '4px 8px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  actionBtnExport: {
    padding: '4px 8px',
    backgroundColor: '#eff6ff',
    border: '1px solid #bfdbfe',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: '600',
    color: '#1d4ed8',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  actionBtnWarning: {
    padding: '4px 8px',
    backgroundColor: '#fffbeb',
    border: '1px solid #fcd34d',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: '600',
    color: '#b45309',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  actionBtnSuccess: {
    padding: '4px 8px',
    backgroundColor: '#ecfdf5',
    border: '1px solid #6ee7b7',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: '600',
    color: '#047857',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  actionBtnDanger: {
    padding: '4px 8px',
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    borderRadius: '6px',
    fontSize: '11.5px',
    fontWeight: '600',
    color: '#b91c1c',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  },
  paginationBar: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: '16px',
    paddingTop: '12px',
    borderTop: '1px solid #f1f5f9',
  },
  paginationInfo: {
    fontSize: '13px',
    color: '#64748b',
  },
  paginationBtns: {
    display: 'flex',
    gap: '8px',
  },
  pageBtn: {
    padding: '6px 14px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer',
  },
  pageBtnDisabled: {
    padding: '6px 14px',
    backgroundColor: '#f1f5f9',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    fontSize: '13px',
    color: '#94a3b8',
    cursor: 'not-allowed',
  },
  loaderBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '48px 0',
    gap: '12px',
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #e2e8f0',
    borderTopColor: '#1d4ed8',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
  },
  emptyBox: {
    textAlign: 'center',
    padding: '48px 0',
  },
  emptyTitle: {
    fontSize: '16px',
    fontWeight: '600',
    color: '#334155',
    margin: '12px 0 4px',
  },
  emptySub: {
    fontSize: '13px',
    color: '#94a3b8',
    margin: 0,
  },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
    padding: '16px',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '650px',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  modalContentSmall: {
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    width: '100%',
    maxWidth: '480px',
    padding: '24px',
    boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
  },
  modalHeader: {
    padding: '20px 24px',
    borderBottom: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    margin: 0,
    fontSize: '18px',
    fontWeight: '700',
    color: '#0f172a',
  },
  modalSub: {
    margin: '4px 0 0',
    fontSize: '13px',
    color: '#64748b',
  },
  modalCloseBtn: {
    background: 'none',
    border: 'none',
    fontSize: '18px',
    color: '#64748b',
    cursor: 'pointer',
  },
  modalBody: {
    padding: '24px',
  },
  profileGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
    gap: '16px',
  },
  profileField: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  },
  fieldLabel: {
    fontSize: '12px',
    color: '#64748b',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  fieldValue: {
    fontSize: '14px',
    color: '#0f172a',
    fontWeight: '500',
  },
  contractorBox: {
    marginTop: '20px',
    padding: '16px',
    backgroundColor: '#f8fafc',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
  },
  contractorBoxTitle: {
    margin: '0 0 12px',
    fontSize: '14px',
    fontWeight: '700',
    color: '#1e293b',
  },
  historyList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    paddingLeft: '8px',
  },
  historyItem: {
    display: 'flex',
    gap: '12px',
    position: 'relative',
  },
  historyDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    backgroundColor: '#1d4ed8',
    marginTop: '5px',
    flexShrink: 0,
  },
  historyContent: {
    flex: 1,
  },
  historyTop: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '13px',
    color: '#1e293b',
  },
  historyDate: {
    fontSize: '12px',
    color: '#94a3b8',
  },
  historyReason: {
    margin: '4px 0 0',
    fontSize: '12px',
    color: '#64748b',
  },
  modalFooter: {
    padding: '16px 24px',
    borderTop: '1px solid #e2e8f0',
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '12px',
    backgroundColor: '#f8fafc',
    borderBottomLeftRadius: '12px',
    borderBottomRightRadius: '12px',
  },
  modalBtnSecondary: {
    padding: '8px 16px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
    cursor: 'pointer',
  },
  actionBtnPrimaryLg: {
    padding: '8px 18px',
    backgroundColor: '#1d4ed8',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  actionBtnDangerLg: {
    padding: '8px 18px',
    backgroundColor: '#b91c1c',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  inputLabel: {
    display: 'block',
    fontSize: '13px',
    fontWeight: '600',
    color: '#334155',
    marginBottom: '6px',
  },
  modalTextarea: {
    width: '100%',
    padding: '10px',
    borderRadius: '6px',
    border: '1px solid #cbd5e1',
    fontSize: '13px',
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },

  modalHeaderTop: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
  },
  modalHeaderRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  popupExportBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 12px',
    fontSize: '12px',
    fontWeight: '600',
    color: '#2563eb',
    backgroundColor: '#ffffff',
    border: '1px solid #bfdbfe',
    borderRadius: '6px',
    textDecoration: 'none',
    cursor: 'pointer',
  },
  modalTabBar: {
    display: 'flex',
    backgroundColor: '#f8fafc',
    padding: '0 16px',
  },
  modalTabBtn: {
    padding: '10px 16px',
    fontSize: '13px',
    fontWeight: '500',
    color: '#64748b',
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2.5px solid transparent',
    cursor: 'pointer',
    transition: 'color 0.22s ease, border-color 0.25s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.22s ease',
  },
  modalTabBtnActive: {
    color: '#2563eb',
    fontWeight: '600',
    borderBottom: '2.5px solid #2563eb',
    backgroundColor: '#ffffff',
  },
  modalLoaderBox: {
    padding: '40px 0',
    textAlign: 'center',
  },
  sectionHeading: {
    fontSize: '13px',
    fontWeight: '700',
    color: '#0f172a',
    margin: '0 0 12px 0',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  modalStatsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
    gap: '10px',
    marginBottom: '16px',
  },
  statMetricCard: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '12px',
    textAlign: 'center',
  },
  statMetricVal: {
    fontSize: '18px',
    fontWeight: '700',
    color: '#0f172a',
  },
  statMetricLbl: {
    fontSize: '11px',
    color: '#64748b',
    marginTop: '2px',
  },
  subTable: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '12px',
    marginBottom: '16px',
  },
  subTh: {
    backgroundColor: '#f8fafc',
    padding: '8px 10px',
    fontWeight: '600',
    color: '#475569',
    borderBottom: '1px solid #e2e8f0',
    textAlign: 'left',
  },
  subTd: {
    padding: '9px 10px',
    borderBottom: '1px solid #f1f5f9',
    color: '#1e293b',
  },
  subStatusPill: {
    display: 'inline-block',
    padding: '2px 6px',
    fontSize: '10px',
    fontWeight: '700',
    borderRadius: '4px',
    backgroundColor: '#f1f5f9',
    color: '#475569',
  },
  subEmpty: {
    padding: '20px',
    textAlign: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: '6px',
    color: '#64748b',
    fontSize: '13px',
    marginBottom: '14px',
  },
  enquiriesList: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
  },
  enquiryCardItem: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '12px',
  },
  enquiryTopRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '6px',
  },
  enquiryLeadNum: {
    fontSize: '11px',
    fontFamily: 'monospace',
    fontWeight: '700',
    color: '#64748b',
  },
  enquirySourcePill: {
    padding: '2px 6px',
    fontSize: '11px',
    fontWeight: '600',
    borderRadius: '4px',
    backgroundColor: '#eff6ff',
    color: '#1d4ed8',
  },
  enquiryDateText: {
    fontSize: '11px',
    color: '#94a3b8',
    marginLeft: 'auto',
  },
  enquirySubjectText: {
    fontSize: '13px',
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: '4px',
  },
  enquiryMsgText: {
    fontSize: '12px',
    color: '#475569',
    lineHeight: '1.4',
  },
  modalFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '14px 24px',
    borderTop: '1px solid #e2e8f0',
    backgroundColor: '#f8fafc',
  },
  cardHeaderFlex: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '16px',
    borderBottom: '1px solid #f1f5f9',
    paddingBottom: '12px',
  },
  appealMessageBox: {
    backgroundColor: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '12px 14px',
    fontSize: '13px',
    color: '#1e293b',
    lineHeight: 1.5,
    marginTop: '6px',
    whiteSpace: 'pre-wrap',
  },
  actionBtnSuccessLg: {
    padding: '8px 18px',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
  },
  appealModalFooter: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px',
    marginTop: '24px',
    paddingTop: '16px',
    borderTop: '1px solid #e2e8f0',
    flexWrap: 'wrap',
  },
  appealBtnClose: {
    padding: '9px 18px',
    backgroundColor: '#ffffff',
    color: '#475569',
    border: '1.5px solid #cbd5e1',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },
  appealBtnReject: {
    padding: '9px 18px',
    backgroundColor: '#dc2626',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    boxShadow: '0 1px 3px rgba(220, 38, 38, 0.25)',
  },
  appealBtnApprove: {
    padding: '9px 20px',
    backgroundColor: '#16a34a',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all 0.15s ease',
    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
  },
};
