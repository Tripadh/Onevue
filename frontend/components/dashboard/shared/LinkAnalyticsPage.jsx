const { useState: linkAnalyticsState, useEffect: linkAnalyticsEffect } = React;
const { useNavigate: linkAnalyticsNavigate, useParams: linkAnalyticsParams } = ReactRouterDOM;

function LinkAnalyticsPage({ basePath, session }) {
  const { linkId } = linkAnalyticsParams();
  const navigate = linkAnalyticsNavigate();
  const [data, setData] = linkAnalyticsState(null);
  const [status, setStatus] = linkAnalyticsState('loading');
  const [error, setError] = linkAnalyticsState('');
  linkAnalyticsEffect(function () {
    let active = true;
    Promise.all([
      window.OV.services.analytics.getResource(linkId),
      window.OV.services.analytics.getTimeseries(linkId),
      window.OV.services.analytics.getAudience(linkId),
      window.OV.services.analytics.getSources(linkId),
      window.OV.services.analytics.getEvents(linkId, { page: 1, pageSize: 10 }),
    ]).then(function (result) {
      if (!active) return;
      setData({ summary: result[0], timeseries: result[1], audience: result[2], sources: result[3], events: result[4] });
      setStatus('ready');
    }).catch(function (err) { if (active) { setError(err.message || 'Link analytics could not be loaded.'); setStatus('error'); } });
    return function () { active = false; };
  }, [linkId]);
  if (status === 'loading') return <div className="analytics-page"><div className="analytics-loading"><span className="skel" /><span className="skel wide" /></div></div>;
  if (status === 'error') return <div className="analytics-page"><div className="analytics-empty analytics-panel"><strong>Link analytics unavailable</strong><p>{error}</p><button className="btn" onClick={function () { navigate(basePath + '/analytics/links'); }}>Back to My Links</button></div></div>;
  const resource = data.summary.resource || {};
  const totals = data.summary.totals || {};
  const identity = String((session && session.user && session.user.identity) || 'professional').toLowerCase();
  const domain = window.analyticsDomainConfig ? window.analyticsDomainConfig(identity) : { label: 'Analytics' };
  return <div className="analytics-page">
    <header className="analytics-header analytics-detail-header"><div><button className="analytics-back" onClick={function () { navigate(basePath + '/analytics/links'); }}>← My Links</button><span className="analytics-overline">{domain.label} / tracked link</span><h1>{resource.displayName || 'Tracked link'}</h1><p>{resource.publicPath || 'Private redirect'} · {resource.publicationStatus || '—'}</p></div><button className="btn btn-glass" onClick={function () { window.OV.services.analytics.exportReport(linkId, {}); }}>Export CSV</button></header>
    <section className="analytics-kpi-grid analytics-detail-kpis"><AnalyticsMetric primary label="Total clicks" value={totals.linkClicks || 0} detail="Canonical link_click events" /><AnalyticsMetric label="Estimated visitors" value={totals.visitors || 0} detail="Hashed visitor identities" /><AnalyticsMetric label="Sessions" value={totals.sessions || 0} detail="Observed sessions" /><AnalyticsMetric label="Engagement rate" value={totals.engagementRate == null ? '—' : Math.round(totals.engagementRate * 1000) / 10 + '%'} detail="No fabricated history" /></section>
    <AnalyticsLineChart points={(data.timeseries.timeseries && data.timeseries.timeseries.points) || []} />
    <div className="analytics-intelligence-grid"><AnalyticsBreakdown title="Geography" rows={data.audience.audience && data.audience.audience.countries} accent="geo" /><AnalyticsBreakdown title="Devices" rows={data.audience.audience && data.audience.audience.devices} accent="device" /><AnalyticsBreakdown title="Browsers" rows={data.audience.audience && data.audience.audience.browsers} /><AnalyticsBreakdown title="Operating systems" rows={data.audience.audience && data.audience.audience.operatingSystems} /><AnalyticsBreakdown title="Referrers" rows={data.sources.sources && data.sources.sources.referrers} accent="source" /></div>
    <section className="analytics-panel analytics-resource-panel"><div className="analytics-panel-head"><div><span className="analytics-overline">Activity</span><h2>Recent events</h2></div></div><div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>When</th><th>Event</th><th>Device</th><th>Location</th></tr></thead><tbody>{((data.events && data.events.events) || []).map(function (event) { return <tr key={event.eventId}><td>{event.occurredAt ? new Date(event.occurredAt).toLocaleString() : '—'}</td><td><span className="analytics-type">{event.eventType}</span></td><td>{event.deviceCategory || '—'} · {event.browserFamily || '—'}</td><td>{event.country || 'Unknown'}</td></tr>; })}</tbody></table>{!(data.events && data.events.events && data.events.events.length) && <p className="analytics-muted">No events recorded for this link yet.</p>}</div></section>
  </div>;
}

window.LinkAnalyticsPage = LinkAnalyticsPage;
