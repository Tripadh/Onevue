const { useState: apUseState } = React;

const ANALYTICS_DOMAIN_CONFIG = {
  student: {
    label: 'Student analytics',
    description: 'See how your portfolio, projects, resume and academic identity are being discovered.',
    empty: 'Publish your portfolio or share a tracked link to begin measuring academic opportunities.',
    resourceLabels: { portfolio: 'Portfolio', visiting_card: 'Visiting card', tracked_link: 'Shared link' },
    primary: 'Portfolio views',
    click: 'Social-link clicks',
  },
  freelancer: {
    label: 'Freelancer analytics',
    description: 'Understand which services, projects and client-facing links create momentum.',
    empty: 'Publish your services or share a tracked link to begin measuring client interest.',
    resourceLabels: { portfolio: 'Service portfolio', visiting_card: 'Visiting card', tracked_link: 'Client link' },
    primary: 'Portfolio views',
    click: 'Project clicks',
  },
  business: {
    label: 'Business analytics',
    description: 'Measure attention across your company presence, offerings and customer-facing links.',
    empty: 'Publish your company presence or share a tracked link to begin measuring business interest.',
    resourceLabels: { portfolio: 'Company website', visiting_card: 'Business card', tracked_link: 'Campaign link' },
    primary: 'Company website visits',
    click: 'Offering clicks',
  },
  professional: {
    label: 'Professional analytics',
    description: 'See how your portfolio, work history, resume and professional presence perform.',
    empty: 'Publish your professional presence or share a tracked link to begin measuring engagement.',
    resourceLabels: { portfolio: 'Professional portfolio', visiting_card: 'Visiting card', tracked_link: 'Resume link' },
    primary: 'Portfolio views',
    click: 'Project interactions',
  },
  creator: {
    label: 'Creator analytics',
    description: 'Understand how your media kit, featured content and social presence reach your audience.',
    empty: 'Publish your creator presence or share a tracked link to begin measuring audience interest.',
    resourceLabels: { portfolio: 'Creator portfolio', visiting_card: 'Visiting card', tracked_link: 'Platform link' },
    primary: 'Creator portfolio visits',
    click: 'Social platform clicks',
  },
};

function analyticsDomainConfig(identity) {
  return ANALYTICS_DOMAIN_CONFIG[identity] || ANALYTICS_DOMAIN_CONFIG.professional;
}

function AnalyticsMetric({ label, value, change, detail, primary }) {
  const hasChange = change !== null && change !== undefined;
  return <article className={'analytics-kpi' + (primary ? ' analytics-kpi-primary' : '')}>
    <span className="analytics-kpi-label">{label}</span>
    <strong>{value === null || value === undefined ? '—' : value}</strong>
    <span className={'analytics-kpi-meta' + (hasChange && change > 0 ? ' is-positive' : '')}>{hasChange ? formatAnalyticsChange(change) : detail || 'No prior period available'}</span>
  </article>;
}

function AnalyticsLineChart({ points, compact }) {
  const [active, setActive] = apUseState(null);
  const width = 900;
  const height = compact ? 150 : 260;
  const data = points || [];
  const max = Math.max(1, ...data.map(function (p) { return Math.max(p.pageViews || 0, p.previousPageViews || 0, p.linkClicks || 0); }));
  const step = data.length > 1 ? width / (data.length - 1) : width;
  const x = function (i) { return data.length > 1 ? i * step : width / 2; };
  const y = function (value) { return height - 20 - ((value || 0) / max) * (height - 42); };
  const line = function (key) { return data.map(function (p, i) { return x(i) + ',' + y(p[key]); }).join(' '); };
  const label = function (bucket) {
    if (!bucket) return '';
    const date = new Date(bucket);
    return Number.isNaN(date.getTime()) ? bucket : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
  };
  return <section className={'analytics-panel analytics-chart-panel' + (compact ? ' is-compact' : '')}>
    <div className="analytics-panel-head"><div><span className="analytics-overline">Traffic intelligence</span><h2>Attention, over time</h2></div><span className="analytics-hover-readout">{active === null ? 'Hover a point' : label(data[active].bucket) + ' · ' + (data[active].pageViews || 0) + ' views'}</span></div>
    <div className="analytics-legend"><span><i className="legend-dot views" />Views</span><span><i className="legend-dot previous" />Previous period</span><span><i className="legend-dot clicks" />Clicks</span></div>
    {!data.length && <div className="analytics-chart-empty"><span className="analytics-empty-glyph">∿</span><strong>Waiting for signal</strong><p>Published visits and tracked-link clicks will appear here.</p></div>}
    {data.length > 0 && <svg className="analytics-chart" viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label="Traffic over time">
      {[0, .5, 1].map(function (ratio) { return <line key={ratio} x1="0" x2={width} y1={y(max * ratio)} y2={y(max * ratio)} className="analytics-grid-line" />; })}
      <polyline points={line('previousPageViews')} className="analytics-line previous-line" />
      <polyline points={line('pageViews')} className="analytics-line views-line" />
      <polyline points={line('linkClicks')} className="analytics-line clicks-line" />
      {data.map(function (point, i) { return <g key={point.bucket || i} className="analytics-point" tabIndex="0" role="button" aria-label={label(point.bucket) + ': ' + (point.pageViews || 0) + ' views'} onMouseEnter={function () { setActive(i); }} onFocus={function () { setActive(i); }}>
        <line x1={x(i)} x2={x(i)} y1="8" y2={height - 20} className={'analytics-hover-line' + (active === i ? ' is-active' : '')} />
        <circle cx={x(i)} cy={y(point.pageViews)} r={active === i ? 5 : 3.5} className="analytics-point-dot" />
        {(i === 0 || i === data.length - 1 || i % Math.max(1, Math.ceil(data.length / 5)) === 0) && <text x={x(i)} y={height - 2} textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}>{label(point.bucket)}</text>}
      </g>; })}
    </svg>}
  </section>;
}

function AnalyticsBreakdown({ title, rows, accent }) {
  const list = (rows || []).slice(0, 6);
  const max = Math.max(1, ...list.map(function (row) { return row.count || row.visits || 0; }));
  return <section className="analytics-panel analytics-breakdown"><div className="analytics-panel-head"><div><span className="analytics-overline">Audience intelligence</span><h2>{title}</h2></div><span className="analytics-panel-count">{list.length || 0}</span></div>
    {!list.length && <p className="analytics-muted">No data in this range.</p>}
    {list.map(function (row) { const count = row.count || row.visits || 0; return <div className="analytics-bar-row" key={row.label || row.source || 'unknown'}><div className="analytics-bar-label"><span>{row.label || row.source || 'Direct'}</span><strong>{count}</strong></div><div className="analytics-bar-track"><i className={accent || ''} style={{ width: Math.max(4, count / max * 100) + '%' }} /></div></div>; })}
  </section>;
}

function AnalyticsResourceTable({ resources, onSelect, identity }) {
  const config = analyticsDomainConfig(identity);
  return <section className="analytics-panel analytics-resource-panel"><div className="analytics-panel-head"><div><span className="analytics-overline">Owned surfaces</span><h2>Resource performance</h2></div><span className="analytics-panel-count">{(resources || []).length}</span></div>
    {!resources || !resources.length ? <div className="analytics-muted">No published resources yet.</div> : <div className="analytics-table-wrap"><table className="analytics-table"><thead><tr><th>Resource</th><th>Type</th><th>Views</th><th>Clicks</th><th>Status</th><th /></tr></thead><tbody>{resources.map(function (resource) { return <tr key={resource.resourceId}><td><button className="analytics-table-link" onClick={function () { onSelect(resource.resourceId); }}>{resource.displayName}</button></td><td><span className="analytics-type">{config.resourceLabels[resource.resourceType] || resource.resourceType.replace('_', ' ')}</span></td><td>{resource.pageViews || 0}</td><td>{resource.linkClicks || 0}</td><td><span className={'analytics-status ' + (resource.publicationStatus === 'published' ? 'is-live' : '')}>{resource.publicationStatus || '—'}</span></td><td><button className="icon-btn" onClick={function () { onSelect(resource.resourceId); }} aria-label={'View ' + resource.displayName}>↗</button></td></tr>; })}</tbody></table></div>}
  </section>;
}

function formatAnalyticsChange(value) { return (value > 0 ? '+' : '') + Math.round(value * 1000) / 10 + '% vs previous'; }

window.AnalyticsMetric = AnalyticsMetric;
window.AnalyticsLineChart = AnalyticsLineChart;
window.AnalyticsBreakdown = AnalyticsBreakdown;
window.AnalyticsResourceTable = AnalyticsResourceTable;
window.analyticsDomainConfig = analyticsDomainConfig;
