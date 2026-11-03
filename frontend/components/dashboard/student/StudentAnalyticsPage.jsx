/* Shared owner analytics overview. The legacy name is retained for existing script consumers. */
const { useState: analyticsUseState, useEffect: analyticsUseEffect, useMemo: analyticsUseMemo } = React;
const { useSearchParams: analyticsSearchParams } = ReactRouterDOM;

function StudentAnalyticsPage({ basePath = '/app/student', session }) {
  const [searchParams, setSearchParams] = analyticsSearchParams();
  const [overview, setOverview] = analyticsUseState(null);
  const [resources, setResources] = analyticsUseState([]);
  const [events, setEvents] = analyticsUseState(null);
  const [status, setStatus] = analyticsUseState('loading');
  const [error, setError] = analyticsUseState('');
  const timezone = analyticsUseMemo(function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }, []);
  const filters = {
    from: searchParams.get('from') || '',
    to: searchParams.get('to') || '',
    compare: searchParams.get('compare') !== 'false',
    type: searchParams.get('type') || 'all',
    resource: searchParams.get('resource') || '',
  };
  function updateFilters(patch) {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(function (item) { if (item[1] === '' || item[1] === undefined || item[1] === null) next.delete(item[0]); else next.set(item[0], String(item[1])); });
    setSearchParams(next);
  }
  function query() {
    const value = { timezone: timezone, compare: filters.compare ? 'true' : 'false', type: filters.type, resourceId: filters.resource || undefined };
    if (filters.from) value.from = filters.from;
    if (filters.to) value.to = filters.to;
    return value;
  }
  analyticsUseEffect(function () {
    let active = true;
    setStatus('loading');
    Promise.all([window.OV.services.analytics.getOverview(query()), window.OV.services.analytics.getResources(query())]).then(function (result) {
      if (!active) return;
      setOverview(result[0]);
      setResources((result[0] && result[0].resources) || (result[1] && result[1].resources) || []);
      setStatus('ready');
    }).catch(function (err) { if (active) { setError(err.message || 'Analytics could not be loaded.'); setStatus(err.status === 401 || err.status === 403 ? 'denied' : 'error'); } });
    return function () { active = false; };
  }, [filters.from, filters.to, filters.compare, filters.type, filters.resource, timezone]);
  analyticsUseEffect(function () {
    if (!filters.resource) { setEvents(null); return undefined; }
    let active = true;
    window.OV.services.analytics.getEvents(filters.resource, { timezone: timezone, from: filters.from || undefined, to: filters.to || undefined, page: 1, pageSize: 8 })
      .then(function (value) { if (active) setEvents(value); })
      .catch(function () { if (active) setEvents(null); });
    return function () { active = false; };
  }, [filters.resource, filters.from, filters.to, timezone]);

  const totals = overview && overview.totals;
  const empty = totals && totals.pageViews === 0 && totals.linkClicks === 0 && totals.downloads === 0 && totals.engagementEvents === 0;
  const identity = String((session && session.user && session.user.identity) || 'professional').toLowerCase();
  const domain = window.analyticsDomainConfig(identity);
  return <div className="analytics-page">
    <header className="analytics-header">
      <div><span className="analytics-overline">Signal / {identity}</span><h1>{domain.label}</h1><p>{domain.description}</p></div>
      <div className="analytics-header-actions"><span className="analytics-updated">Live from your event stream</span><a className="btn btn-accent" href={'#' + basePath + '/analytics/links'}>Manage links <span>↗</span></a></div>
    </header>
    <section className="analytics-toolbar" aria-label="Analytics filters">
      <div className="analytics-date-pills">{[7, 30, 90].map(function (days) { const active = filters.from === analyticsDate(-days + 1) && filters.to === analyticsDate(0); return <button key={days} className={'analytics-pill' + (active ? ' is-active' : '')} onClick={function () { updateFilters({ from: analyticsDate(-days + 1), to: analyticsDate(0) }); }}>{days} days</button>; })}</div>
      <label className="analytics-control"><span>From</span><input type="date" value={filters.from} onChange={function (e) { updateFilters({ from: e.target.value }); }} /></label>
      <label className="analytics-control"><span>To</span><input type="date" value={filters.to} onChange={function (e) { updateFilters({ to: e.target.value }); }} /></label>
      <label className="analytics-toggle"><input type="checkbox" checked={filters.compare} onChange={function (e) { updateFilters({ compare: e.target.checked ? 'true' : 'false' }); }} /><span />Compare</label>
      <label className="analytics-control"><span>Event type</span><select value={filters.type} onChange={function (e) { updateFilters({ type: e.target.value, resource: '' }); }}><option value="all">All events</option><option value="portfolio">Portfolio</option><option value="visiting_card">Visiting card</option><option value="tracked_link">Tracked links</option></select></label>
      <label className="analytics-control"><span>Resource</span><select value={filters.resource} onChange={function (e) { updateFilters({ resource: e.target.value }); }}><option value="">All owned resources</option>{resources.map(function (r) { return <option key={r.resourceId} value={r.resourceId}>{r.displayName}</option>; })}</select></label>
      <button className="btn btn-glass analytics-export" disabled={!filters.resource} onClick={function () { window.OV.services.analytics.exportReport(filters.resource, query()); }}>Export CSV</button>
    </section>
    {status === 'loading' && <div className="analytics-loading"><span className="skel" /><span className="skel" /><span className="skel wide" /></div>}
    {status === 'denied' && <div className="analytics-empty analytics-panel"><strong>Analytics access expired</strong><p>Sign in again to read your private event stream.</p></div>}
    {status === 'error' && <div className="analytics-empty analytics-panel"><strong>Analytics unavailable</strong><p>{error}</p><button className="btn" onClick={function () { updateFilters({ refresh: Date.now() }); }}>Retry</button></div>}
    {status === 'ready' && empty && <div className="analytics-empty analytics-panel"><span className="analytics-empty-glyph">∿</span><strong>Your signal starts here</strong><p>{domain.empty}</p></div>}
    {status === 'ready' && totals && !empty && <div className="analytics-content">
      <section className="analytics-kpi-grid"><AnalyticsMetric primary label={domain.primary} value={totals.pageViews} change={totals.changes && totals.changes.pageViews} detail="Recorded page-view events" /><AnalyticsMetric label="Estimated visitors" value={totals.visitors} change={totals.changes && totals.changes.visitors} /><AnalyticsMetric label="Sessions" value={totals.sessions} change={totals.changes && totals.changes.sessions} /><AnalyticsMetric label={domain.click} value={totals.linkClicks} change={totals.changes && totals.changes.linkClicks} /><AnalyticsMetric label="Downloads" value={totals.downloads} change={totals.changes && totals.changes.downloads} /><AnalyticsMetric label="Engagement rate" value={formatAnalyticsPercent(totals.engagementRate)} change={totals.changes && totals.changes.engagementRate} /><AnalyticsMetric label="Average engagement" value={formatAnalyticsDuration(totals.averageEngagementSeconds)} change={totals.changes && totals.changes.averageEngagementSeconds} /></section>
      <AnalyticsLineChart points={(overview.timeseries && overview.timeseries.points) || []} />
      <div className="analytics-intelligence-grid"><AnalyticsBreakdown title="Geography" rows={overview.audience && overview.audience.countries} accent="geo" /><AnalyticsBreakdown title="Devices" rows={overview.audience && overview.audience.devices} accent="device" /><AnalyticsBreakdown title="Browsers" rows={overview.audience && overview.audience.browsers} /><AnalyticsBreakdown title="Operating systems" rows={overview.audience && overview.audience.operatingSystems} /><AnalyticsBreakdown title="Traffic sources" rows={overview.sources && overview.sources.referrers} accent="source" /></div>
      <AnalyticsResourceTable identity={identity} resources={resources} onSelect={function (id) { updateFilters({ resource: id }); }} />
      {events && <AnalyticsActivity events={events.events || []} />}
    </div>}
  </div>;
}

function AnalyticsActivity({ events }) {
  return <section className="analytics-panel analytics-resource-panel"><div className="analytics-panel-head"><div><span className="analytics-overline">Resource activity</span><h2>Recent events</h2></div><span className="analytics-panel-count">{events.length}</span></div><div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>When</th><th>Event</th><th>Device</th><th>Location</th></tr></thead><tbody>{events.map(function (event) { return <tr key={event.eventId}><td>{event.occurredAt ? new Date(event.occurredAt).toLocaleString() : '—'}</td><td><span className="analytics-type">{event.eventType}</span></td><td>{event.deviceCategory || '—'} · {event.browserFamily || '—'}</td><td>{event.country || 'Unknown'}</td></tr>; })}</tbody></table>{!events.length && <p className="analytics-muted">No activity for this resource in the selected range.</p>}</div></section>;
}

function analyticsDate(offset) { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); }
function formatAnalyticsPercent(value) { return value === null || value === undefined ? '—' : Math.round(value * 1000) / 10 + '%'; }
function formatAnalyticsDuration(value) { return value === null || value === undefined ? '—' : value + 's'; }
window.StudentAnalyticsPage = StudentAnalyticsPage;
