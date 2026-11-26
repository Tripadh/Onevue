/**
 * OneVue — Security & Operations Monitoring Center
 * Upgraded Enterprise Security Audit, Threat Detection & Platform-Wide Activity Monitoring
 * Mounted at #/admin/logs
 */
(function () {
  'use strict';
  const { useState, useEffect, useMemo } = React;

  const TABS = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'all_events', label: 'All Events', icon: '📋' },
    { id: 'user_activity', label: 'User Activity', icon: '👤' },
    { id: 'admin_activity', label: 'Admin Activity', icon: '🛡️' },
    { id: 'auth_sessions', label: 'Authentication & Sessions', icon: '🔐' },
    { id: 'security_alerts', label: 'Security Alerts', icon: '🚨' },
    { id: 'system_events', label: 'System Events', icon: '⚙️' },
    { id: 'audit_explorer', label: 'Audit Explorer', icon: '🔍' },
    { id: 'export_reports', label: 'Export & Reports', icon: '📥' },
    { id: 'retention_settings', label: 'Retention Settings', icon: '🗄️' },
  ];

  const SEVERITY_COLORS = {
    critical: { bg: 'rgba(239, 68, 68, 0.15)', text: '#f87171', border: 'rgba(239, 68, 68, 0.35)' },
    warning: { bg: 'rgba(245, 158, 11, 0.15)', text: '#fbbf24', border: 'rgba(245, 158, 11, 0.35)' },
    info: { bg: 'rgba(59, 130, 246, 0.15)', text: '#60a5fa', border: 'rgba(59, 130, 246, 0.35)' },
  };

  const CATEGORY_TAGS = {
    AUTHENTICATION: { color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.12)' },
    AUTHORIZATION: { color: '#f472b6', bg: 'rgba(244, 114, 182, 0.12)' },
    USER_MANAGEMENT: { color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)' },
    ADMIN_OPERATION: { color: '#818cf8', bg: 'rgba(129, 140, 248, 0.12)' },
    SECURITY_RBAC: { color: '#fb923c', bg: 'rgba(251, 146, 60, 0.12)' },
    SESSION_MANAGEMENT: { color: '#34d399', bg: 'rgba(52, 211, 153, 0.12)' },
    TEMPLATE_MANAGEMENT: { color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.12)' },
    DOMAIN_MANAGEMENT: { color: '#cbd5e1', bg: 'rgba(203, 213, 225, 0.12)' },
    SYSTEM_INFRASTRUCTURE: { color: '#e879f9', bg: 'rgba(232, 121, 249, 0.12)' },
    COMPLIANCE: { color: '#4ade80', bg: 'rgba(74, 222, 128, 0.12)' },
    API_SECURITY: { color: '#f87171', bg: 'rgba(248, 113, 113, 0.12)' },
  };

  function AdminAuditLogsPage() {
    const [activeTab, setActiveTab] = useState('overview');
    const [toastMsg, setToastMsg] = useState(null);

    // Global Stats state
    const [stats, setStats] = useState(null);
    const [loadingStats, setLoadingStats] = useState(true);

    // Events state
    const [logs, setLogs] = useState([]);
    const [totalLogs, setTotalLogs] = useState(0);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [loadingLogs, setLoadingLogs] = useState(false);
    const [domains, setDomains] = useState([]);
    const [selectedEvent, setSelectedEvent] = useState(null);

    // Filters for All Events & Explorer
    const [severityFilter, setSeverityFilter] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [domainFilter, setDomainFilter] = useState('');
    const [actorTypeFilter, setActorTypeFilter] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [sortOrder, setSortOrder] = useState('desc');

    // User Timeline state
    const [timelineEmail, setTimelineEmail] = useState('');
    const [timelineCategory, setTimelineCategory] = useState('');
    const [timelineData, setTimelineData] = useState(null);
    const [loadingTimeline, setLoadingTimeline] = useState(false);

    // Security Alerts state
    const [alerts, setAlerts] = useState([]);
    const [alertCounts, setAlertCounts] = useState({ open: 0, investigating: 0, resolved: 0 });
    const [alertStatusFilter, setAlertStatusFilter] = useState('');
    const [loadingAlerts, setLoadingAlerts] = useState(false);
    const [selectedAlert, setSelectedAlert] = useState(null);
    const [newAlertNote, setNewAlertNote] = useState('');
    const [submittingNote, setSubmittingNote] = useState(false);

    // Retention & Integrity state
    const [retentionData, setRetentionData] = useState(null);
    const [loadingRetention, setLoadingRetention] = useState(false);
    const [purgeDays, setPurgeDays] = useState(90);
    const [purgeConfirmText, setPurgeConfirmText] = useState('');
    const [purging, setPurging] = useState(false);
    const [integrityStatus, setIntegrityStatus] = useState(null);
    const [verifyingIntegrity, setVerifyingIntegrity] = useState(false);

    // Export state
    const [exportFormat, setExportFormat] = useState('csv');
    const [exporting, setExporting] = useState(false);

    const showToast = (msg) => {
      setToastMsg(msg);
      setTimeout(() => setToastMsg(null), 3500);
    };

    // 1. Fetch Overview Stats
    const fetchStats = async () => {
      setLoadingStats(true);
      try {
        const res = await window.OV.services.admin.getAuditStats();
        if (res.success) {
          setStats(res);
        }
      } catch (err) {
        showToast('Stats fetch error: ' + err.message);
      } finally {
        setLoadingStats(false);
      }
    };

    // 2. Fetch Events (respects active tab restrictions)
    const fetchEvents = async (targetPage = 1, overrideFilters = {}) => {
      setLoadingLogs(true);
      try {
        let cat = overrideFilters.category !== undefined ? overrideFilters.category : categoryFilter;
        let actorType = overrideFilters.actorType !== undefined ? overrideFilters.actorType : actorTypeFilter;

        // Specialized tab filter defaults
        if (activeTab === 'admin_activity') {
          cat = cat || 'ADMIN_OPERATION,SECURITY_RBAC,DOMAIN_MANAGEMENT,TEMPLATE_MANAGEMENT';
          actorType = 'ADMIN';
        } else if (activeTab === 'auth_sessions') {
          cat = cat || 'AUTHENTICATION,SESSION_MANAGEMENT';
        } else if (activeTab === 'system_events') {
          cat = cat || 'SYSTEM_INFRASTRUCTURE,API_SECURITY';
        }

        const res = await window.OV.services.admin.getAuditLogs({
          page: targetPage,
          limit: 25,
          category: cat || undefined,
          severity: overrideFilters.severity || severityFilter || undefined,
          status: overrideFilters.status || statusFilter || undefined,
          domain: overrideFilters.domain || domainFilter || undefined,
          actorType: actorType || undefined,
          search: (overrideFilters.search !== undefined ? overrideFilters.search : searchQuery).trim() || undefined,
          startDate: overrideFilters.startDate || startDate || undefined,
          endDate: overrideFilters.endDate || endDate || undefined,
          sort: overrideFilters.sort || sortOrder,
        });

        if (res.success) {
          setLogs(res.logs || []);
          setTotalLogs(res.total || 0);
          setPage(res.page || 1);
          setTotalPages(res.totalPages || 1);
        }
      } catch (err) {
        showToast('Logs fetch error: ' + err.message);
      } finally {
        setLoadingLogs(false);
      }
    };

    // 3. Fetch Security Alerts
    const fetchAlerts = async () => {
      setLoadingAlerts(true);
      try {
        const res = await window.OV.services.admin.getSecurityAlerts({
          status: alertStatusFilter || undefined,
          limit: 30,
        });
        if (res.success) {
          setAlerts(res.alerts || []);
          setAlertCounts(res.counts || { open: 0, investigating: 0, resolved: 0 });
        }
      } catch (err) {
        showToast('Alerts error: ' + err.message);
      } finally {
        setLoadingAlerts(false);
      }
    };

    // 4. Fetch Retention Data
    const fetchRetention = async (days = purgeDays) => {
      setLoadingRetention(true);
      try {
        const res = await window.OV.services.admin.getRetentionConfig(days);
        if (res.success) {
          setRetentionData(res);
        }
      } catch (err) {
        showToast('Retention config error: ' + err.message);
      } finally {
        setLoadingRetention(false);
      }
    };

    // 5. Fetch User Timeline
    const fetchUserTimeline = async (emailToSearch) => {
      const email = emailToSearch || timelineEmail;
      if (!email || !email.trim()) {
        showToast('Please enter a user email to inspect timeline.');
        return;
      }
      setLoadingTimeline(true);
      try {
        const res = await window.OV.services.admin.getUserTimeline({
          email: email.trim(),
          category: timelineCategory || undefined,
        });
        if (res.success) {
          setTimelineData(res);
        }
      } catch (err) {
        showToast('Timeline error: ' + err.message);
      } finally {
        setLoadingTimeline(false);
      }
    };

    // Verify Hash Chain Integrity
    const handleVerifyIntegrity = async () => {
      setVerifyingIntegrity(true);
      try {
        const res = await window.OV.services.admin.verifyAuditIntegrity();
        if (res.success) {
          setIntegrityStatus(res);
          showToast(res.isChainValid ? '✓ Cryptographic hash chain verified valid.' : '⚠️ Hash chain mismatch detected!');
        }
      } catch (err) {
        showToast('Verification failed: ' + err.message);
      } finally {
        setVerifyingIntegrity(false);
      }
    };

    // Trigger Retention Purge
    const handleExecutePurge = async () => {
      if (purgeConfirmText !== 'CONFIRM_PURGE') {
        alert("Please type 'CONFIRM_PURGE' exactly to execute deletion.");
        return;
      }
      setPurging(true);
      try {
        const res = await window.OV.services.admin.executeRetentionPurge({
          olderThanDays: purgeDays,
          archiveFirst: true,
          confirmationText: purgeConfirmText,
        });
        if (res.success) {
          showToast(`✓ Purged ${res.purgedCount} records (${res.archivedCount} archived).`);
          setPurgeConfirmText('');
          fetchRetention(purgeDays);
          fetchStats();
        }
      } catch (err) {
        alert(err.message);
      } finally {
        setPurging(false);
      }
    };

    // Export Logs
    const handleExport = async () => {
      setExporting(true);
      try {
        await window.OV.services.admin.exportAuditLogs({
          format: exportFormat,
          category: categoryFilter || undefined,
          severity: severityFilter || undefined,
          status: statusFilter || undefined,
          domain: domainFilter || undefined,
          search: searchQuery.trim() || undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        });
        showToast(`✓ Audit export (${exportFormat.toUpperCase()}) generated and downloaded.`);
        fetchStats();
      } catch (err) {
        showToast('Export failed: ' + err.message);
      } finally {
        setExporting(false);
      }
    };

    // Update Alert Status
    const handleUpdateAlertStatus = async (alertId, status) => {
      try {
        const res = await window.OV.services.admin.updateSecurityAlert(alertId, { status });
        if (res.success) {
          showToast(`✓ Alert updated to ${status}`);
          fetchAlerts();
          if (selectedAlert && selectedAlert.alertId === alertId) {
            setSelectedAlert(res.alert);
          }
        }
      } catch (err) {
        showToast('Failed to update alert: ' + err.message);
      }
    };

    // Assign Alert to Self
    const handleAssignToMe = async (alertId) => {
      try {
        const res = await window.OV.services.admin.updateSecurityAlert(alertId, { assignToMe: true });
        if (res.success) {
          showToast('✓ Alert assigned to your administrator account.');
          fetchAlerts();
          if (selectedAlert && selectedAlert.alertId === alertId) {
            setSelectedAlert(res.alert);
          }
        }
      } catch (err) {
        showToast('Failed to assign alert: ' + err.message);
      }
    };

    // Add Note to Alert
    const handleAddAlertNote = async (e) => {
      e.preventDefault();
      if (!newAlertNote.trim() || !selectedAlert) return;
      setSubmittingNote(true);
      try {
        const res = await window.OV.services.admin.addAlertNote(selectedAlert.alertId, newAlertNote.trim());
        if (res.success) {
          setNewAlertNote('');
          setSelectedAlert(res.alert);
          fetchAlerts();
          showToast('✓ Investigation note appended.');
        }
      } catch (err) {
        showToast('Note addition failed: ' + err.message);
      } finally {
        setSubmittingNote(false);
      }
    };

    // Initial Loading
    useEffect(() => {
      window.OV.services.admin.getDomains().then(setDomains).catch(() => {});
      fetchStats();
    }, []);

    // Tab Switching Effect
    useEffect(() => {
      if (activeTab === 'overview') {
        fetchStats();
      } else if (activeTab === 'security_alerts') {
        fetchAlerts();
      } else if (activeTab === 'retention_settings') {
        fetchRetention(purgeDays);
      } else if (['all_events', 'admin_activity', 'auth_sessions', 'system_events', 'audit_explorer'].includes(activeTab)) {
        fetchEvents(1);
      }
    }, [activeTab, severityFilter, categoryFilter, statusFilter, domainFilter, sortOrder, alertStatusFilter]);

    return (
      <div style={{ paddingBottom: 60, color: '#f8fafc' }}>
        {/* Toast Alert Banner */}
        {toastMsg && (
          <div style={{
            position: 'fixed',
            top: 24,
            right: 24,
            background: '#10b981',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: 10,
            fontWeight: 600,
            fontSize: 14,
            zIndex: 9999,
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Header Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <h1 style={{ fontSize: 26, fontWeight: 700, margin: 0, color: '#fff' }}>
                Security & Operations Monitoring Center
              </h1>
              <span style={{
                fontSize: 11,
                fontWeight: 700,
                color: '#34d399',
                background: 'rgba(52, 211, 153, 0.12)',
                border: '1px solid rgba(52, 211, 153, 0.25)',
                padding: '3px 8px',
                borderRadius: 20,
                letterSpacing: '0.4px',
              }}>
                ENTERPRISE AUDIT LIVE
              </span>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 14, color: '#94a3b8' }}>
              Centralized platform audit trail, automated threat detection, and forensic activity monitoring.
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => {
                if (activeTab === 'overview') fetchStats();
                else if (activeTab === 'security_alerts') fetchAlerts();
                else if (activeTab === 'retention_settings') fetchRetention(purgeDays);
                else fetchEvents(page);
                showToast('Refreshed data from MongoDB.');
              }}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                background: 'rgba(255, 255, 255, 0.05)',
                color: '#fff',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                cursor: 'pointer',
              }}
            >
              ↻ Refresh
            </button>
            <button
              onClick={() => setActiveTab('export_reports')}
              style={{
                padding: '8px 14px',
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                background: 'rgba(99, 102, 241, 0.15)',
                color: '#c7d2fe',
                border: '1px solid rgba(99, 102, 241, 0.3)',
                cursor: 'pointer',
              }}
            >
              📥 Export Data
            </button>
          </div>
        </div>

        {/* 10 Navigation Tabs */}
        <div style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          paddingBottom: 4,
          marginBottom: 24,
          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        }}>
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 15px',
                  borderRadius: '8px 8px 0 0',
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 500,
                  color: isActive ? '#fff' : '#94a3b8',
                  background: isActive ? 'rgba(99, 102, 241, 0.15)' : 'transparent',
                  border: 'none',
                  borderBottom: isActive ? '2px solid #6366f1' : '2px solid transparent',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.id === 'security_alerts' && alertCounts.open > 0 && (
                  <span style={{
                    fontSize: 10,
                    fontWeight: 700,
                    background: '#ef4444',
                    color: '#fff',
                    padding: '1px 6px',
                    borderRadius: 10,
                  }}>
                    {alertCounts.open}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENT RENDERING */}

        {/* 1. OVERVIEW DASHBOARD */}
        {activeTab === 'overview' && (
          <div>
            {loadingStats ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <div className="spin" style={{ width: 28, height: 28, margin: '0 auto 12px' }} />
                <div style={{ color: '#94a3b8', fontSize: 13 }}>Aggregating security metrics from MongoDB Atlas...</div>
              </div>
            ) : (
              <div>
                {/* Metrics Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 24 }}>
                  {[
                    { label: 'Total Events', val: stats?.metrics?.totalEvents || 0, icon: '📊', color: '#818cf8', hint: 'Platform-wide' },
                    { label: 'Events Today', val: stats?.metrics?.eventsToday || 0, icon: '📅', color: '#38bdf8', hint: 'Since midnight' },
                    { label: 'Failed Logins', val: stats?.metrics?.failedLogins || 0, icon: '🔒', color: '#f87171', hint: 'Password & lockouts' },
                    { label: 'Critical Events', val: stats?.metrics?.criticalEvents || 0, icon: '⚠️', color: '#fbbf24', hint: 'High-severity alerts' },
                    { label: 'Active Threat Alerts', val: stats?.metrics?.activeAlerts || 0, icon: '🚨', color: stats?.metrics?.activeAlerts > 0 ? '#ef4444' : '#34d399', hint: 'Requires investigation' },
                    { label: 'Unique Active Actors', val: stats?.metrics?.uniqueActorsCount || 0, icon: '👥', color: '#a78bfa', hint: 'Distinct accounts' },
                    { label: 'Admin Actions', val: stats?.metrics?.adminActions || 0, icon: '🛡️', color: '#c084fc', hint: 'Privileged operations' },
                    { label: 'System Failures', val: stats?.metrics?.systemFailures || 0, icon: '⚙️', color: '#f43f5e', hint: 'Operational errors' },
                  ].map((card, idx) => (
                    <div
                      key={idx}
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 12,
                        padding: 16,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>{card.label}</span>
                        <span style={{ fontSize: 18 }}>{card.icon}</span>
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 700, color: card.color, marginTop: 6 }}>
                        {card.val.toLocaleString()}
                      </div>
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>{card.hint}</div>
                    </div>
                  ))}
                </div>

                {/* Distributions & 7-Day Trend Section */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, marginBottom: 24 }}>
                  {/* Category Breakdown */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 12,
                    padding: 18,
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, color: '#fff' }}>
                      Event Distribution by Category
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {stats?.categoryDistribution?.slice(0, 7).map((item) => {
                        const tag = CATEGORY_TAGS[item.category] || { color: '#94a3b8', bg: 'rgba(255,255,255,0.05)' };
                        const percent = stats?.metrics?.totalEvents ? Math.round((item.count / stats.metrics.totalEvents) * 100) : 0;
                        return (
                          <div key={item.category}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                              <span style={{ color: tag.color, fontWeight: 600 }}>{item.category}</span>
                              <span style={{ color: '#94a3b8' }}>{item.count} ({percent}%)</span>
                            </div>
                            <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                              <div style={{ background: tag.color, width: `${percent}%`, height: '100%', borderRadius: 4 }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 7-Day Activity Trend Bar Breakdown */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 12,
                    padding: 18,
                  }}>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14, color: '#fff' }}>
                      7-Day Audit Trend (MongoDB Real Stream)
                    </div>
                    {stats?.timeline?.length === 0 ? (
                      <div style={{ padding: 40, textAlign: 'center', color: '#64748b', fontSize: 13 }}>No recent activity records.</div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {stats?.timeline?.map((day) => (
                          <div key={day.date} style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12 }}>
                            <span style={{ width: 85, color: '#94a3b8', fontFamily: 'monospace' }}>{day.date}</span>
                            <div style={{ flex: 1, background: 'rgba(255,255,255,0.06)', borderRadius: 4, height: 16, display: 'flex', overflow: 'hidden' }}>
                              <div style={{
                                width: `${Math.min(100, (day.total / Math.max(...stats.timeline.map(t => t.total), 1)) * 100)}%`,
                                background: '#6366f1',
                                height: '100%',
                              }} />
                            </div>
                            <span style={{ width: 45, textAlign: 'right', fontWeight: 600, color: '#cbd5e1' }}>{day.total}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent High-Signal Highlights */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
                  {/* Recent Security Incidents */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 12,
                    padding: 18,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Recent Security Incidents</span>
                      <button
                        onClick={() => { setSeverityFilter('critical'); setActiveTab('all_events'); }}
                        style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: 12, cursor: 'pointer' }}
                      >
                        View All Critical →
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {stats?.recentSecurityEvents?.length === 0 ? (
                        <div style={{ color: '#64748b', fontSize: 13, padding: 16, textAlign: 'center' }}>Zero security incidents reported.</div>
                      ) : (
                        stats?.recentSecurityEvents?.map((ev, i) => (
                          <div key={i} style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, marginBottom: 4 }}>
                              <span style={{ color: ev.severity === 'critical' ? '#f87171' : '#fbbf24', fontWeight: 700, textTransform: 'uppercase' }}>
                                {ev.severity} &bull; {ev.eventType}
                              </span>
                              <span style={{ color: '#64748b' }}>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <div style={{ fontSize: 12, color: '#f1f5f9' }}>{ev.actionSummary}</div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>Actor: {ev.actor?.email}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Recent Administrative Actions */}
                  <div style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                    borderRadius: 12,
                    padding: 18,
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: '#fff' }}>Recent Admin Governance Operations</span>
                      <button
                        onClick={() => setActiveTab('admin_activity')}
                        style={{ background: 'none', border: 'none', color: '#818cf8', fontSize: 12, cursor: 'pointer' }}
                      >
                        View Admin Stream →
                      </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {stats?.recentAdminActivity?.length === 0 ? (
                        <div style={{ color: '#64748b', fontSize: 13, padding: 16, textAlign: 'center' }}>No recent admin operations.</div>
                      ) : (
                        stats?.recentAdminActivity?.map((ev, i) => (
                          <div key={i} style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, marginBottom: 4 }}>
                              <span style={{ color: '#818cf8', fontWeight: 700 }}>{ev.eventType}</span>
                              <span style={{ color: '#64748b' }}>{new Date(ev.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <div style={{ fontSize: 12, color: '#f1f5f9' }}>{ev.actionSummary}</div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>Operator: {ev.actor?.email}</div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. ALL EVENTS / 4. ADMIN ACTIVITY / 5. AUTH SESSIONS / 7. SYSTEM EVENTS / 8. AUDIT EXPLORER */}
        {['all_events', 'admin_activity', 'auth_sessions', 'system_events', 'audit_explorer'].includes(activeTab) && (
          <div>
            {/* Filter Bar */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 14,
              padding: '16px 20px',
              marginBottom: 20,
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              {/* Severity Quick Pills */}
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { val: '', label: 'All Severities' },
                  { val: 'info', label: 'Info' },
                  { val: 'warning', label: 'Warnings' },
                  { val: 'critical', label: 'Critical' },
                ].map((s) => (
                  <button
                    key={s.val}
                    onClick={() => { setSeverityFilter(s.val); }}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      background: severityFilter === s.val ? '#6366f1' : 'rgba(255, 255, 255, 0.05)',
                      color: severityFilter === s.val ? '#fff' : '#94a3b8',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Filters Dropdowns */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                {activeTab !== 'admin_activity' && (
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      background: '#0f1420',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#fff',
                      fontSize: 12,
                    }}
                  >
                    <option value="">All Categories</option>
                    <option value="AUTHENTICATION">Authentication</option>
                    <option value="SESSION_MANAGEMENT">Sessions</option>
                    <option value="USER_MANAGEMENT">User Management</option>
                    <option value="ADMIN_OPERATION">Admin Operations</option>
                    <option value="SECURITY_RBAC">Security & RBAC</option>
                    <option value="TEMPLATE_MANAGEMENT">Templates</option>
                    <option value="DOMAIN_MANAGEMENT">Domains</option>
                    <option value="SYSTEM_INFRASTRUCTURE">System & Infra</option>
                    <option value="API_SECURITY">API Security</option>
                    <option value="COMPLIANCE">Compliance & GDPR</option>
                  </select>
                )}

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: '#0f1420',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#fff',
                    fontSize: 12,
                  }}
                >
                  <option value="">All Statuses</option>
                  <option value="SUCCESS">Success</option>
                  <option value="FAILURE">Failure</option>
                </select>

                <select
                  value={domainFilter}
                  onChange={(e) => setDomainFilter(e.target.value)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: 8,
                    background: '#0f1420',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#fff',
                    fontSize: 12,
                  }}
                >
                  <option value="">All Domains</option>
                  {domains.map((d) => (
                    <option key={d.domainKey} value={d.domainKey}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <form
                  onSubmit={(e) => { e.preventDefault(); fetchEvents(1); }}
                  style={{ display: 'flex', gap: 6 }}
                >
                  <input
                    type="text"
                    placeholder="Search actor, event, correlation..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#fff',
                      fontSize: 12,
                      minWidth: 180,
                    }}
                  />
                  <button
                    type="submit"
                    style={{
                      padding: '7px 12px',
                      borderRadius: 8,
                      background: '#6366f1',
                      color: '#fff',
                      border: 'none',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Search
                  </button>
                </form>
              </div>
            </div>

            {/* Events List Feed */}
            {loadingLogs ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <div className="spin" style={{ width: 28, height: 28, margin: '0 auto 10px' }} />
                <div style={{ color: '#94a3b8', fontSize: 13 }}>Loading structured security events...</div>
              </div>
            ) : logs.length === 0 ? (
              <div style={{
                padding: 60,
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 14,
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                color: '#94a3b8',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>🛡️</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>No Matching Security Events</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>No events found for the active filter set.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {logs.map((log) => {
                  const badge = SEVERITY_COLORS[log.severity] || SEVERITY_COLORS.info;
                  const catTag = CATEGORY_TAGS[log.category] || { color: '#94a3b8', bg: 'rgba(255,255,255,0.05)' };

                  return (
                    <div
                      key={log.eventId || log._id}
                      onClick={() => setSelectedEvent(log)}
                      style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255, 255, 255, 0.08)',
                        borderRadius: 12,
                        padding: '14px 18px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(99, 102, 241, 0.35)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)'}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                            <span style={{
                              padding: '2px 7px',
                              borderRadius: 5,
                              fontSize: 10,
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              background: badge.bg,
                              color: badge.text,
                              border: `1px solid ${badge.border}`,
                            }}>
                              {log.severity}
                            </span>

                            <span style={{
                              padding: '2px 7px',
                              borderRadius: 5,
                              fontSize: 10,
                              fontWeight: 600,
                              background: catTag.bg,
                              color: catTag.color,
                            }}>
                              {log.category || 'SECURITY_RBAC'}
                            </span>

                            <code style={{ fontSize: 11, color: '#c7d2fe', background: 'rgba(99, 102, 241, 0.12)', padding: '2px 7px', borderRadius: 4 }}>
                              {log.eventType}
                            </code>

                            <span style={{
                              fontSize: 10,
                              fontWeight: 700,
                              color: log.status === 'SUCCESS' ? '#34d399' : '#f87171',
                            }}>
                              [{log.status}]
                            </span>
                          </div>

                          <div style={{ fontSize: 13.5, fontWeight: 600, color: '#f8fafc', marginBottom: 4 }}>
                            {log.actionSummary}
                          </div>

                          <div style={{ fontSize: 11.5, color: '#64748b', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                            <span>Actor: <strong style={{ color: '#cbd5e1' }}>{log.actor?.email}</strong> ({log.actor?.type || 'USER'})</span>
                            {log.actor?.ipAddress && <span>IP: <code style={{ color: '#38bdf8' }}>{log.actor.ipAddress}</code></span>}
                            {log.correlationId && <span>CID: <code style={{ color: '#94a3b8' }}>{log.correlationId.slice(0, 8)}...</code></span>}
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 11.5, color: '#94a3b8', fontFamily: 'monospace' }}>
                            {new Date(log.timestamp).toLocaleString()}
                          </div>
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedEvent(log); }}
                            style={{
                              marginTop: 6,
                              padding: '3px 8px',
                              borderRadius: 6,
                              background: 'rgba(255, 255, 255, 0.05)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              color: '#a5b4fc',
                              fontSize: 11,
                              cursor: 'pointer',
                            }}
                          >
                            Inspect Details 🔍
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 18 }}>
                    <button
                      disabled={page <= 1}
                      onClick={() => fetchEvents(page - 1)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: 8,
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: page <= 1 ? '#475569' : '#fff',
                        border: 'none',
                        cursor: page <= 1 ? 'not-allowed' : 'pointer',
                        fontSize: 12,
                      }}
                    >
                      ← Previous
                    </button>
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>
                      Page {page} of {totalPages} ({totalLogs} events)
                    </span>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => fetchEvents(page + 1)}
                      style={{
                        padding: '7px 14px',
                        borderRadius: 8,
                        background: 'rgba(255, 255, 255, 0.06)',
                        color: page >= totalPages ? '#475569' : '#fff',
                        border: 'none',
                        cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                        fontSize: 12,
                      }}
                    >
                      Next →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 3. USER ACTIVITY TIMELINE */}
        {activeTab === 'user_activity' && (
          <div>
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 14,
              padding: 20,
              marginBottom: 20,
            }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>Individual User Activity & Timeline Inspector</h3>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 16px' }}>
                Search any platform user to view their complete end-to-end audit trail (authentications, account updates, sessions, and security actions).
              </p>

              <form
                onSubmit={(e) => { e.preventDefault(); fetchUserTimeline(); }}
                style={{ display: 'flex', gap: 10, maxWidth: 500 }}
              >
                <input
                  type="email"
                  placeholder="Enter user email (e.g. user@gmail.com)..."
                  value={timelineEmail}
                  onChange={(e) => setTimelineEmail(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: 8,
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#fff',
                    fontSize: 13,
                  }}
                />
                <button
                  type="submit"
                  disabled={loadingTimeline}
                  style={{
                    padding: '9px 18px',
                    borderRadius: 8,
                    background: '#6366f1',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {loadingTimeline ? 'Searching...' : 'Inspect Timeline'}
                </button>
              </form>
            </div>

            {timelineData && (
              <div>
                {/* User Card */}
                {timelineData.user && (
                  <div style={{
                    background: 'rgba(99, 102, 241, 0.08)',
                    border: '1px solid rgba(99, 102, 241, 0.25)',
                    borderRadius: 12,
                    padding: 16,
                    marginBottom: 20,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>{timelineData.user.name || timelineData.user.email}</div>
                      <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
                        Email: {timelineData.user.email} &bull; Identity: {timelineData.user.identity || 'unassigned'} &bull; Status: <strong style={{ color: '#34d399' }}>{timelineData.user.status || 'ACTIVE'}</strong>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>Last Known IP</div>
                      <code style={{ fontSize: 12, color: '#38bdf8' }}>{timelineData.user.lastLoginIp || '127.0.0.1'}</code>
                    </div>
                  </div>
                )}

                {/* Timeline Items */}
                <div style={{ position: 'relative', paddingLeft: 24, borderLeft: '2px solid rgba(99,102,241,0.3)', marginLeft: 12 }}>
                  {timelineData.events?.length === 0 ? (
                    <div style={{ color: '#94a3b8', fontSize: 13, padding: '20px 0' }}>No activity records recorded for this user yet.</div>
                  ) : (
                    timelineData.events?.map((ev, idx) => (
                      <div key={idx} style={{ marginBottom: 20, position: 'relative' }}>
                        {/* Dot */}
                        <div style={{
                          position: 'absolute',
                          left: -31,
                          top: 4,
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          background: ev.status === 'SUCCESS' ? '#34d399' : '#f87171',
                          border: '2px solid #0f1420',
                        }} />
                        <div style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: 10,
                          padding: '12px 16px',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, marginBottom: 4 }}>
                            <span style={{ fontWeight: 700, color: '#818cf8' }}>{ev.eventType}</span>
                            <span style={{ color: '#64748b' }}>{new Date(ev.timestamp).toLocaleString()}</span>
                          </div>
                          <div style={{ fontSize: 13, color: '#f8fafc' }}>{ev.actionSummary}</div>
                          {ev.source?.ipAddress && (
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                              IP: <code style={{ color: '#38bdf8' }}>{ev.source.ipAddress}</code>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 6. SECURITY ALERTS & THREAT DETECTION QUEUE */}
        {activeTab === 'security_alerts' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { val: '', label: `All Alerts (${alerts.length})` },
                  { val: 'OPEN', label: `Open (${alertCounts.open})` },
                  { val: 'INVESTIGATING', label: `Investigating (${alertCounts.investigating})` },
                  { val: 'RESOLVED', label: `Resolved (${alertCounts.resolved})` },
                ].map((s) => (
                  <button
                    key={s.val}
                    onClick={() => setAlertStatusFilter(s.val)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      border: 'none',
                      cursor: 'pointer',
                      background: alertStatusFilter === s.val ? '#ef4444' : 'rgba(255, 255, 255, 0.05)',
                      color: alertStatusFilter === s.val ? '#fff' : '#94a3b8',
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Automated heuristic rules running on incoming security events
              </div>
            </div>

            {loadingAlerts ? (
              <div style={{ padding: 60, textAlign: 'center' }}>
                <div className="spin" style={{ width: 28, height: 28, margin: '0 auto 10px' }} />
                <div style={{ color: '#94a3b8', fontSize: 13 }}>Analyzing active threat alerts...</div>
              </div>
            ) : alerts.length === 0 ? (
              <div style={{
                padding: 60,
                textAlign: 'center',
                background: 'rgba(255, 255, 255, 0.02)',
                borderRadius: 14,
                border: '1px dashed rgba(255, 255, 255, 0.1)',
                color: '#94a3b8',
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>🎉</div>
                <div style={{ fontSize: 16, fontWeight: 600, color: '#fff' }}>No Active Threat Alerts</div>
                <div style={{ fontSize: 13, marginTop: 4 }}>The automated threat detection engine detected zero anomalous security spikes.</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {alerts.map((alt) => (
                  <div
                    key={alt.alertId}
                    style={{
                      background: alt.status === 'OPEN' ? 'rgba(239, 68, 68, 0.04)' : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${alt.status === 'OPEN' ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
                      borderRadius: 12,
                      padding: 18,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                          <span style={{
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 10,
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            background: alt.severity === 'critical' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                            color: alt.severity === 'critical' ? '#f87171' : '#fbbf24',
                          }}>
                            {alt.severity} &bull; {alt.ruleId}
                          </span>
                          <span style={{
                            padding: '2px 8px',
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background: alt.status === 'OPEN' ? '#ef4444' : alt.status === 'INVESTIGATING' ? '#f59e0b' : '#10b981',
                            color: '#fff',
                          }}>
                            {alt.status}
                          </span>
                          <span style={{ fontSize: 11, color: '#94a3b8' }}>
                            Events: <strong>{alt.eventCount}</strong>
                          </span>
                        </div>

                        <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 4 }}>
                          {alt.title}
                        </div>
                        <div style={{ fontSize: 13, color: '#cbd5e1', marginBottom: 8 }}>
                          {alt.description}
                        </div>

                        <div style={{ fontSize: 12, color: '#94a3b8', display: 'flex', gap: 14, flexWrap: 'wrap' }}>
                          {alt.affectedActor?.email && <span>Actor: <strong style={{ color: '#fff' }}>{alt.affectedActor.email}</strong></span>}
                          {alt.affectedActor?.ipAddress && <span>Host IP: <code style={{ color: '#38bdf8' }}>{alt.affectedActor.ipAddress}</code></span>}
                          {alt.assignedAdmin?.email && <span>Assigned: <strong style={{ color: '#a5b4fc' }}>{alt.assignedAdmin.email}</strong></span>}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
                        <div style={{ fontSize: 11, color: '#64748b' }}>
                          Detected: {new Date(alt.lastDetectedAt).toLocaleTimeString()}
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {alt.status === 'OPEN' && (
                            <button
                              onClick={() => handleAssignToMe(alt.alertId)}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                background: 'rgba(99, 102, 241, 0.15)',
                                color: '#a5b4fc',
                                border: '1px solid rgba(99, 102, 241, 0.3)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Assign to Me
                            </button>
                          )}
                          <button
                            onClick={() => setSelectedAlert(alt)}
                            style={{
                              padding: '5px 10px',
                              borderRadius: 6,
                              background: 'rgba(255, 255, 255, 0.05)',
                              color: '#fff',
                              border: '1px solid rgba(255, 255, 255, 0.12)',
                              fontSize: 12,
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            Investigate 📝
                          </button>
                          {alt.status !== 'RESOLVED' && (
                            <button
                              onClick={() => handleUpdateAlertStatus(alt.alertId, 'RESOLVED')}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 6,
                                background: 'rgba(16, 185, 129, 0.15)',
                                color: '#34d399',
                                border: '1px solid rgba(16, 185, 129, 0.3)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                              }}
                            >
                              Mark Resolved ✓
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 9. EXPORT & REPORTS */}
        {activeTab === 'export_reports' && (
          <div>
            <div style={{
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: 14,
              padding: 24,
              maxWidth: 650,
            }}>
              <h3 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 8px' }}>Security Audit Log & Incident Export</h3>
              <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 20px' }}>
                Generate authorized, sanitized forensic exports for external compliance, SOC auditing, or incident review. Every export action is logged with an immutable checksum.
              </p>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#cbd5e1' }}>Export Format:</label>
                <div style={{ display: 'flex', gap: 12 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="exportFmt"
                      checked={exportFormat === 'csv'}
                      onChange={() => setExportFormat('csv')}
                    />
                    <span>CSV (Spreadsheets / SIEM Ingestion)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="exportFmt"
                      checked={exportFormat === 'json'}
                      onChange={() => setExportFormat('json')}
                    />
                    <span>JSON (Structured Forensic Data)</span>
                  </label>
                </div>
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#cbd5e1' }}>Applied Query Filters:</label>
                <div style={{ fontSize: 12, color: '#94a3b8', background: 'rgba(0,0,0,0.25)', padding: 12, borderRadius: 8 }}>
                  <div>Category: <strong>{categoryFilter || 'All Categories'}</strong></div>
                  <div>Severity: <strong>{severityFilter || 'All Severities'}</strong></div>
                  <div>Status: <strong>{statusFilter || 'All Statuses'}</strong></div>
                  <div>Domain: <strong>{domainFilter || 'All Domains'}</strong></div>
                  <div>Search Query: <strong>{searchQuery || 'None'}</strong></div>
                </div>
              </div>

              <button
                onClick={handleExport}
                disabled={exporting}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: 8,
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: exporting ? 'not-allowed' : 'pointer',
                }}
              >
                {exporting ? 'Generating Signed Export...' : `Download ${exportFormat.toUpperCase()} Report`}
              </button>
            </div>
          </div>
        )}

        {/* 10. RETENTION SETTINGS & CRYPTOGRAPHIC INTEGRITY */}
        {activeTab === 'retention_settings' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
              {/* Purge & Archival Control */}
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: 20,
              }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: '#f87171' }}>
                  Log Retention & Storage Lifecycle
                </h3>
                <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 16px' }}>
                  Configure automated retention thresholds. Critical security alerts and compliance events are protected from routine purge.
                </p>

                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: '#cbd5e1' }}>
                    Purge Records Older Than (Days):
                  </label>
                  <input
                    type="number"
                    min="7"
                    max="365"
                    value={purgeDays}
                    onChange={(e) => {
                      const d = parseInt(e.target.value, 10) || 90;
                      setPurgeDays(d);
                      fetchRetention(d);
                    }}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#fff',
                      fontSize: 13,
                    }}
                  />
                </div>

                {/* Dry Run Preview Box */}
                {retentionData?.dryRunPreview && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: 14, borderRadius: 8, marginBottom: 16 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: '#f87171', marginBottom: 4 }}>Dry-Run Purge Impact Preview:</div>
                    <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                      Eligible Non-Critical Records: <strong>{retentionData.dryRunPreview.eligibleForPurgeCount}</strong>
                    </div>
                    <div style={{ fontSize: 12, color: '#34d399', marginTop: 2 }}>
                      Protected Critical Incidents: <strong>{retentionData.dryRunPreview.protectedCriticalCount} (Preserved)</strong>
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                      Estimated MongoDB Space Freed: ~{retentionData.dryRunPreview.estimatedStorageFreedKb} KB
                    </div>
                  </div>
                )}

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 11, fontWeight: 600, color: '#cbd5e1', marginBottom: 6 }}>
                    Type 'CONFIRM_PURGE' to authorize execution:
                  </label>
                  <input
                    type="text"
                    placeholder="CONFIRM_PURGE"
                    value={purgeConfirmText}
                    onChange={(e) => setPurgeConfirmText(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 8,
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#fff',
                      fontSize: 13,
                    }}
                  />
                </div>

                <button
                  onClick={handleExecutePurge}
                  disabled={purging || purgeConfirmText !== 'CONFIRM_PURGE'}
                  style={{
                    width: '100%',
                    padding: '10px',
                    borderRadius: 8,
                    background: purgeConfirmText === 'CONFIRM_PURGE' ? '#ef4444' : 'rgba(239, 68, 68, 0.2)',
                    color: '#fff',
                    border: 'none',
                    fontWeight: 600,
                    cursor: purgeConfirmText === 'CONFIRM_PURGE' ? 'pointer' : 'not-allowed',
                    fontSize: 13,
                  }}
                >
                  {purging ? 'Archiving & Purging...' : 'Execute Authorized Purge'}
                </button>
              </div>

              {/* Cryptographic Tamper-Evident Hash Chain Integrity */}
              <div style={{
                background: 'rgba(255, 255, 255, 0.03)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                borderRadius: 14,
                padding: 20,
              }}>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 6px', color: '#38bdf8' }}>
                  Audit Integrity & Cryptographic Verifier
                </h3>
                <p style={{ fontSize: 13, color: '#94a3b8', margin: '0 0 16px' }}>
                  OneVue audit records are chained using deterministic SHA-256 integrity hashes. Validate that no historical log entry has been altered, forged, or deleted out of sequence.
                </p>

                <button
                  onClick={handleVerifyIntegrity}
                  disabled={verifyingIntegrity}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    background: 'rgba(56, 189, 248, 0.15)',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.3)',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                    marginBottom: 16,
                  }}
                >
                  {verifyingIntegrity ? 'Computing SHA-256 Chain...' : 'Verify Cryptographic Integrity'}
                </button>

                {integrityStatus && (
                  <div style={{
                    background: integrityStatus.isChainValid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                    border: `1px solid ${integrityStatus.isChainValid ? 'rgba(16, 185, 129, 0.25)' : 'rgba(239, 68, 68, 0.25)'}`,
                    borderRadius: 10,
                    padding: 14,
                  }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: integrityStatus.isChainValid ? '#34d399' : '#f87171' }}>
                      {integrityStatus.isChainValid ? '✓ Hash Chain Integrity Valid' : '⚠️ Tamper Discrepancy Detected'}
                    </div>
                    <div style={{ fontSize: 12, color: '#cbd5e1', marginTop: 4 }}>
                      Verified Chained Events: <strong>{integrityStatus.validCount}</strong> / {integrityStatus.verifiedCount}
                    </div>
                    {integrityStatus.legacyCount > 0 && (
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                        Legacy Records (Pre-chaining migration): {integrityStatus.legacyCount}
                      </div>
                    )}
                    <div style={{ fontSize: 10, color: '#64748b', marginTop: 4 }}>
                      Timestamp: {new Date(integrityStatus.verifiedAt).toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODAL 1: EVENT INSPECTION PANEL */}
        {selectedEvent && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
            padding: 20,
          }}>
            <div style={{
              background: '#0f172a',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 680,
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 24,
              color: '#fff',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>Security Event Forensics</h3>
                <button
                  onClick={() => setSelectedEvent(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 18, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.03)', padding: 14, borderRadius: 10, marginBottom: 14 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{selectedEvent.actionSummary}</div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
                  EventType: <code style={{ color: '#c7d2fe' }}>{selectedEvent.eventType}</code> &bull; Category: {selectedEvent.category || 'SECURITY_RBAC'}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14, fontSize: 12 }}>
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: 10, borderRadius: 8 }}>
                  <span style={{ color: '#94a3b8' }}>Actor Email:</span>
                  <div style={{ fontWeight: 600, color: '#fff', marginTop: 2 }}>{selectedEvent.actor?.email}</div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Role: {selectedEvent.actor?.role} ({selectedEvent.actor?.type || 'USER'})</div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.02)', padding: 10, borderRadius: 8 }}>
                  <span style={{ color: '#94a3b8' }}>Origin IP & Network:</span>
                  <div style={{ fontWeight: 600, color: '#38bdf8', marginTop: 2, fontFamily: 'monospace' }}>
                    {selectedEvent.actor?.ipAddress || selectedEvent.source?.ipAddress || '127.0.0.1'}
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b' }}>Status: {selectedEvent.status}</div>
                </div>
              </div>

              {selectedEvent.correlationId && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: 10, borderRadius: 8, marginBottom: 14, fontSize: 12 }}>
                  <span style={{ color: '#94a3b8' }}>Request Correlation ID:</span>
                  <div style={{ fontFamily: 'monospace', color: '#a5b4fc', marginTop: 2 }}>{selectedEvent.correlationId}</div>
                </div>
              )}

              {selectedEvent.integrityHash && (
                <div style={{ background: 'rgba(56, 189, 248, 0.05)', border: '1px solid rgba(56, 189, 248, 0.15)', padding: 10, borderRadius: 8, marginBottom: 14, fontSize: 11 }}>
                  <span style={{ color: '#38bdf8', fontWeight: 600 }}>SHA-256 Tamper-Evident Hash:</span>
                  <div style={{ fontFamily: 'monospace', color: '#94a3b8', wordBreak: 'break-all', marginTop: 2 }}>{selectedEvent.integrityHash}</div>
                </div>
              )}

              {selectedEvent.changes && (
                <div style={{ marginBottom: 14 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1' }}>State / Payload Differences:</span>
                  <pre style={{
                    background: '#060910',
                    border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: 8,
                    padding: 12,
                    fontSize: 11,
                    fontFamily: 'monospace',
                    color: '#38bdf8',
                    overflowX: 'auto',
                    maxHeight: 180,
                  }}>
                    {JSON.stringify(selectedEvent.changes, null, 2)}
                  </pre>
                </div>
              )}

              <button
                onClick={() => setSelectedEvent(null)}
                style={{
                  width: '100%',
                  padding: '9px',
                  borderRadius: 8,
                  background: '#6366f1',
                  color: '#fff',
                  border: 'none',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Close Inspection
              </button>
            </div>
          </div>
        )}

        {/* MODAL 2: ALERT INVESTIGATION & NOTES */}
        {selectedAlert && (
          <div style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.8)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
            padding: 20,
          }}>
            <div style={{
              background: '#0f172a',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: 16,
              width: '100%',
              maxWidth: 620,
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: 24,
              color: '#fff',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0, color: '#f87171' }}>
                  Incident Investigation: {selectedAlert.alertId}
                </h3>
                <button
                  onClick={() => setSelectedAlert(null)}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 18, cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{selectedAlert.title}</div>
              <p style={{ fontSize: 13, color: '#cbd5e1', margin: '0 0 14px' }}>{selectedAlert.description}</p>

              {/* Investigation Notes History */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#a5b4fc', marginBottom: 8 }}>
                  Investigation Notes ({selectedAlert.investigationNotes?.length || 0}):
                </div>
                {selectedAlert.investigationNotes?.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#64748b', fontStyle: 'italic' }}>No notes recorded yet.</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 160, overflowY: 'auto' }}>
                    {selectedAlert.investigationNotes?.map((n, i) => (
                      <div key={i} style={{ background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8, fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', color: '#94a3b8', fontSize: 11, marginBottom: 3 }}>
                          <strong>{n.adminEmail}</strong>
                          <span>{new Date(n.timestamp).toLocaleTimeString()}</span>
                        </div>
                        <div style={{ color: '#f1f5f9' }}>{n.note}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddAlertNote} style={{ marginBottom: 16 }}>
                <textarea
                  rows="3"
                  placeholder="Append forensic findings or investigation notes..."
                  value={newAlertNote}
                  onChange={(e) => setNewAlertNote(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 8,
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    color: '#fff',
                    fontSize: 12,
                    marginBottom: 8,
                    resize: 'vertical',
                  }}
                />
                <button
                  type="submit"
                  disabled={submittingNote || !newAlertNote.trim()}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    background: '#6366f1',
                    color: '#fff',
                    border: 'none',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: submittingNote || !newAlertNote.trim() ? 'not-allowed' : 'pointer',
                  }}
                >
                  {submittingNote ? 'Saving...' : 'Add Note'}
                </button>
              </form>

              <div style={{ display: 'flex', gap: 10 }}>
                {selectedAlert.status !== 'RESOLVED' && (
                  <button
                    onClick={() => handleUpdateAlertStatus(selectedAlert.alertId, 'RESOLVED')}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: 8,
                      background: 'rgba(16, 185, 129, 0.2)',
                      border: '1px solid rgba(16, 185, 129, 0.4)',
                      color: '#34d399',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Mark as Resolved ✓
                  </button>
                )}
                {selectedAlert.status !== 'FALSE_POSITIVE' && (
                  <button
                    onClick={() => handleUpdateAlertStatus(selectedAlert.alertId, 'FALSE_POSITIVE')}
                    style={{
                      flex: 1,
                      padding: '9px',
                      borderRadius: 8,
                      background: 'rgba(255, 255, 255, 0.06)',
                      border: '1px solid rgba(255, 255, 255, 0.12)',
                      color: '#94a3b8',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Mark False Positive
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  window.AdminAuditLogsPage = AdminAuditLogsPage;
})();
