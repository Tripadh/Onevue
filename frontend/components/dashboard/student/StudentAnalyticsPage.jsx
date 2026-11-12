/* Owner analytics for published portfolios and visiting cards. */
const { useState: anUseState, useEffect: anUseEffect, useMemo: anUseMemo } = React;
const { useSearchParams: anUseSearchParams } = ReactRouterDOM;

function StudentAnalyticsPage({ session }) {
  const [searchParams, setSearchParams] = anUseSearchParams();
  const [analytics, setAnalytics] = anUseState(null);
  const [status, setStatus] = anUseState('loading');
  const [error, setError] = anUseState('');
  const requestedDays = Number(searchParams.get('days') || 30);
  const days = [7, 30, 90].includes(requestedDays) ? requestedDays : 30;
  const username = session?.user?.username || '';
  const [lastUpdated, setLastUpdated] = anUseState(null);

  anUseEffect(function () {
    let alive = true;
    let firstLoad = true;
    const refresh = function () {
      if (firstLoad) setStatus('loading');
      window.OV.services.analytics.getPortfolioAnalytics(username, { days: days }).then(function (data) {
        if (!alive) return;
        setAnalytics(data);
        setLastUpdated(new Date());
        setStatus('ready');
        setError('');
      }).catch(function (err) {
        if (!alive) return;
        setError(err.message || 'Portfolio analytics could not be loaded.');
        setStatus(err.status === 401 || err.status === 403 ? 'denied' : 'error');
      }).finally(function () { firstLoad = false; });
    };
    refresh();
    const timer = window.setInterval(refresh, 30000);
    return function () { alive = false; window.clearInterval(timer); };
  }, [username, days]);

  function selectRange(value) {
    const next = new URLSearchParams(searchParams);
    next.set('days', String(value));
    setSearchParams(next);
  }

  return (
    <div style={{ display: 'grid', gap: 24 }}>
      <header style={{ display: 'flex', alignItems: 'end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div><span className="eyebrow">Portfolio performance</span><h1 className="h-card" style={{ fontSize: 34, margin: '5px 0 7px' }}>Analytics</h1><p className="muted">Website views and activity from your profile QR code.</p></div>
        <div style={{ display: 'flex', gap: 7 }}>
          {[7, 30, 90].map(function (range) { return <window.SpecularButton key={range} type="button" className={'btn btn-sm ' + (days === range ? 'btn-primary' : 'btn-glass')} onClick={function () { selectRange(range); }}>{range} days</window.SpecularButton>; })}
        </div>
      </header>

      {status === 'loading' && <div className="glass" style={{ padding: 22 }}><p className="muted">Loading portfolio activity…</p></div>}
      {(status === 'error' || status === 'denied') && <div className="glass" style={{ padding: 22 }}><p>{status === 'denied' ? 'Sign in to view portfolio analytics.' : error}</p></div>}
      {status === 'ready' && !username && <div className="glass" style={{ padding: 24 }}><h2 style={{ fontSize: 22, marginBottom: 8 }}>Claim your public link</h2><p className="muted">Portfolio views and QR activity will appear after you set a username and share your profile.</p></div>}
      {status === 'ready' && username && analytics && <>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
          <AnalyticsStat label="Portfolio views" value={analytics.totals.pageViews} detail={'Past ' + days + ' days'} />
          <AnalyticsStat label="QR code opens" value={analytics.totals.qrScans} detail="Visits that started from your QR" />
          <AnalyticsStat label="QR interactions" value={analytics.totals.qrInteractions} detail="Actions after a QR visit" />
        </div>
        <PortfolioViewsChart points={analytics.points} days={days} updatedAt={lastUpdated} />
      </>}
    </div>
  );
}

function AnalyticsStat({ label, value, detail }) {
  return <div className="glass" style={{ padding: '20px 22px', display: 'grid', gap: 8 }}><span className="faint" style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase' }}>{label}</span><strong style={{ color: 'var(--text-1)', font: '500 34px/1 Cormorant Garamond,serif' }}>{Number(value || 0).toLocaleString()}</strong><span className="muted" style={{ fontSize: 12 }}>{detail}</span></div>;
}

function PortfolioViewsChart({ points = [], days, updatedAt }) {
  const width = 900;
  const height = 280;
  const padX = 38;
  const padY = 24;
  const max = Math.max(1, ...points.map(point => Number(point.pageViews) || 0));
  const coords = points.map((point, index) => ({
    x: points.length > 1 ? padX + index * (width - padX * 2) / (points.length - 1) : width / 2,
    y: height - padY - ((Number(point.pageViews) || 0) / max) * (height - padY * 2),
  }));
  const polyline = coords.map(point => `${point.x},${point.y}`).join(' ');
  const area = coords.length ? `${coords[0].x},${height - padY} ${polyline} ${coords[coords.length - 1].x},${height - padY}` : '';
  const labelIndexes = points.length < 5 ? points.map((_, index) => index) : [0, Math.round((points.length - 1) / 4), Math.round((points.length - 1) / 2), Math.round((points.length - 1) * .75), points.length - 1];
  return (
    <section className="glass" style={{ padding: '22px clamp(16px, 3vw, 30px) 18px', display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 12, flexWrap: 'wrap' }}>
        <div><h2 style={{ fontSize: 24, marginBottom: 5 }}>Portfolio views</h2><p className="muted" style={{ fontSize: 13 }}>Daily visits to your published OneVue website.</p></div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-2)', fontSize: 11 }}><i style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--text-1)', boxShadow: '0 0 12px var(--text-1)' }} />Live · updates every 30 seconds</span>
      </div>
      <svg role="img" viewBox={`0 0 ${width} ${height}`} width="100%" height="clamp(180px, 30vw, 280px)" aria-label={`Portfolio views over the past ${days} days`} preserveAspectRatio="none">
        <defs><linearGradient id="portfolio-views-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="var(--accent-text)" stopOpacity=".3" /><stop offset="100%" stopColor="var(--accent-text)" stopOpacity="0" /></linearGradient></defs>
        {[0, 1, 2, 3].map(row => <line key={row} x1={padX} x2={width - padX} y1={padY + row * (height - padY * 2) / 3} y2={padY + row * (height - padY * 2) / 3} stroke="var(--line)" strokeDasharray="3 7" />)}
        {coords.length > 1 && <polygon points={area} fill="url(#portfolio-views-fill)" />}
        {coords.length > 1 && <polyline points={polyline} fill="none" stroke="var(--accent-text)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
        {coords.map((point, index) => (index === coords.length - 1 || coords.length < 10) && <circle key={index} cx={point.x} cy={point.y} r={index === coords.length - 1 ? 5 : 3} fill="var(--bg-0)" stroke="var(--accent-text)" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-3)', fontSize: 11, paddingInline: 4 }}>
        {labelIndexes.map(index => <span key={index}>{points[index]?.date || ''}</span>)}
      </div>
      <p className="faint" style={{ fontSize: 11, textAlign: 'right' }}>{updatedAt ? 'Last updated ' + updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Waiting for activity'}</p>
    </section>
  );
}

function calendarDay(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  const parts = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const read = function (type) { return (parts.find(function (part) { return part.type === type; }) || {}).value || ''; };
  return read('year') + '-' + read('month') + '-' + read('day');
}

function shiftDays(offset) { return calendarDay(offset); }

function formatPercent(value) { return value == null ? '—' : Math.round(value * 1000) / 10 + '%'; }
function formatDuration(value) { return value == null ? '—' : value + 's'; }
function formatChange(value) { return value == null ? 'No prior data' : (value > 0 ? '+' : '') + Math.round(value * 1000) / 10 + '%'; }

function Metric(props) {
  return (
    <div className="glass" style={{ padding: 14 }} title={props.hint || ''}>
      <div className="faint" style={{ fontSize: 12 }}>{props.label}</div>
      <div style={{ fontSize: 26, fontWeight: 650 }}>{props.value}</div>
      <div className="muted" style={{ fontSize: 12 }}>{formatChange(props.change)}</div>
    </div>
  );
}

function TrafficChart(props) {
  const points = props.points || [];
  const width = 640;
  const height = 180;
  const max = Math.max(1, ...points.map(function (point) { return Math.max(point.pageViews || 0, point.previousPageViews || 0); }));
  const step = points.length > 1 ? width / (points.length - 1) : width;
  const line = function (key) {
    return points.map(function (point, index) {
      const x = index * step;
      const y = height - ((point[key] || 0) / max) * (height - 16) - 8;
      return x + ',' + y;
    }).join(' ');
  };
  return (
    <div className="glass" style={{ padding: 14 }}>
      <svg role="img" viewBox={'0 0 ' + width + ' ' + height} width="100%" height="180" aria-label="Page views over time">
        <title>Page views over time</title>
        <polyline fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" points={line('previousPageViews')} />
        <polyline fill="none" stroke="var(--accent-text)" strokeWidth="2.5" points={line('pageViews')} />
      </svg>
    </div>
  );
}

function BreakdownList(props) {
  const rows = props.rows || [];
  return (
    <div className="glass" style={{ padding: 14 }}>
      <strong>{props.title}</strong>
      {rows.length === 0 && <p className="muted">No data in this range.</p>}
      {rows.map(function (row) { return <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}><span>{row.label}</span><span>{row.count}</span></div>; })}
    </div>
  );
}

function ResourceTable(props) {
  return (
    <div className="glass" style={{ padding: 14, overflowX: 'auto' }}>
      <strong>Resources</strong>
      <table style={{ width: '100%', marginTop: 8 }}>
        <tbody>
          {(props.resources || []).map(function (resource) {
            return (
              <tr key={resource.resourceId}>
                <td><window.SpecularButton className="btn" type="button" onClick={function () { props.onSelect(resource.resourceId); }}>{resource.displayName}</window.SpecularButton></td>
                <td>{resource.resourceType}</td>
                <td>{resource.pageViews} views</td>
                <td>{resource.publicationStatus}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CampaignTable(props) {
  const rows = props.campaigns || [];
  if (!rows.length) return null;
  return (
    <div className="glass" style={{ padding: 14 }}>
      <strong>Campaigns</strong>
      {rows.map(function (row) {
        return <div key={row.source + row.medium + row.campaign + row.resourceId}>{row.source} / {row.medium} / {row.campaign}: {row.visits} visits, {row.conversions} conversions</div>;
      })}
    </div>
  );
}

function ActivityTable(props) {
  const pages = Math.max(1, Math.ceil((props.total || 0) / (props.pageSize || 8)));
  return (
    <div className="glass" style={{ padding: 14 }}>
      <strong>Recent activity</strong>
      {(props.events || []).map(function (event) {
        return <div key={event.eventId}>{event.occurredAt} · {event.eventType} · {event.path}</div>;
      })}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <window.SpecularButton className="btn" type="button" disabled={props.page <= 1} onClick={function () { props.onPage(props.page - 1); }}>Previous</window.SpecularButton>
        <span className="muted">Page {props.page} of {pages}</span>
        <window.SpecularButton className="btn" type="button" disabled={props.page >= pages} onClick={function () { props.onPage(props.page + 1); }}>Next</window.SpecularButton>
      </div>
    </div>
  );
}

window.StudentAnalyticsPage = StudentAnalyticsPage;
