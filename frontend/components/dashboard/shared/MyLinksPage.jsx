const { useState: linksState, useEffect: linksEffect, useMemo: linksMemo } = React;
const { useNavigate: linksNavigate } = ReactRouterDOM;

function MyLinksPage({ basePath, session }) {
  const navigate = linksNavigate();
  const [links, setLinks] = linksState([]);
  const [resources, setResources] = linksState([]);
  const [query, setQuery] = linksState('');
  const [statusFilter, setStatusFilter] = linksState('all');
  const [sort, setSort] = linksState('updated');
  const [page, setPage] = linksState(1);
  const [form, setForm] = linksState({ destinationUrl: '', title: '', alias: '', sourceResourceId: '' });
  const [editing, setEditing] = linksState(null);
  const [status, setStatus] = linksState('loading');
  const [message, setMessage] = linksState('');
  const pageSize = 6;

  function load() {
    setStatus('loading');
    Promise.all([window.OV.services.analytics.getTrackedLinks(), window.OV.services.analytics.getResources({ type: 'all' })])
      .then(function (results) {
        const ownedLinks = (results[0] && results[0].links) || [];
        return Promise.all(ownedLinks.map(function (link) {
          return window.OV.services.analytics.getResource(link._id).then(function (report) {
            const totals = report && report.totals ? report.totals : {};
            return Object.assign({}, link, { clicks: totals.linkClicks || 0, visitors: totals.visitors || 0 });
          }).catch(function () { return Object.assign({}, link, { metricsUnavailable: true }); });
        })).then(function (measuredLinks) {
          setLinks(measuredLinks);
          setResources((results[1] && results[1].resources) || []);
          setStatus('ready');
        });
      })
      .catch(function (error) { setMessage(error.message || 'My Links could not be loaded.'); setStatus('error'); });
  }
  linksEffect(load, []);

  const filtered = linksMemo(function () {
    return links.filter(function (link) {
      const text = (link.title || '') + ' ' + link.alias + ' ' + link.destinationUrl;
      return (!query || text.toLowerCase().includes(query.toLowerCase())) && (statusFilter === 'all' || link.status === statusFilter);
    }).sort(function (a, b) {
      if (sort === 'clicks') return (b.clicks || 0) - (a.clicks || 0);
      if (sort === 'created') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    });
  }, [links, query, statusFilter, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  function submit(event) {
    event.preventDefault();
    setMessage('');
    const selectedResource = resources.find(function (resource) { return resource.resourceId === form.sourceResourceId; });
    const payload = Object.assign({}, form, selectedResource ? { sourceResourceType: selectedResource.resourceType } : {});
    const request = editing
      ? window.OV.services.analytics.updateTrackedLink(editing._id, payload)
      : window.OV.services.analytics.createTrackedLink(payload);
    request.then(function () {
      setForm({ destinationUrl: '', title: '', alias: '', sourceResourceId: '' });
      setEditing(null);
      setMessage(editing ? 'Link updated.' : 'Link created.');
      load();
    }).catch(function (error) { setMessage(error.message || 'Link could not be saved.'); });
  }
  function edit(link) {
    setEditing(link);
    setForm({ destinationUrl: link.destinationUrl || '', title: link.title || '', alias: link.alias || '', sourceResourceId: link.sourceResourceId || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function copy(link) {
    const url = window.location.origin + '/go/' + link.alias;
    navigator.clipboard.writeText(url).then(function () { setMessage('Short link copied.'); }).catch(function () { setMessage(url); });
  }
  function share(link) {
    const url = window.location.origin + '/go/' + link.alias;
    if (navigator.share) navigator.share({ title: link.title || link.alias, url: url }).catch(function () {});
    else copy(link);
  }
  function qr(link) {
    window.OV.services.analytics.getTrackedLinkQr(link._id).then(function (blob) {
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url; anchor.download = link.alias + '-qr.svg'; anchor.click();
      URL.revokeObjectURL(url);
    }).catch(function (error) { setMessage(error.message); });
  }
  function toggle(link) {
    window.OV.services.analytics.updateTrackedLink(link._id, { status: link.status === 'active' ? 'disabled' : 'active' }).then(load).catch(function (error) { setMessage(error.message); });
  }
  function remove(link) {
    if (!window.confirm('Deactivate this tracked link?')) return;
    window.OV.services.analytics.deleteTrackedLink(link._id).then(load).catch(function (error) { setMessage(error.message); });
  }

  const identity = String((session && session.user && session.user.identity) || 'professional').toLowerCase();
  const domain = window.analyticsDomainConfig ? window.analyticsDomainConfig(identity) : { label: 'My Links', description: 'Create measurable links for your OneVue presence.' };
  return <div className="my-links-page analytics-page" style={{ display: 'grid', gap: 20 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'end', flexWrap: 'wrap' }}>
      <div><span className="eyebrow">{domain.label}</span><h1 className="h-card" style={{ fontSize: 32, margin: '4px 0 6px' }}>My Links</h1><p className="muted" style={{ margin: 0 }}>{domain.description}</p></div>
      <button className="btn" type="button" onClick={function () { navigate(basePath + '/analytics'); }}>Back to analytics</button>
    </div>
    <form className="glass" style={{ display: 'grid', gap: 12, padding: 18 }} onSubmit={submit}>
      <strong>{editing ? 'Edit tracked link' : 'Create tracked link'}</strong>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
        <input required type="url" placeholder="Destination URL" value={form.destinationUrl} onChange={function (e) { setForm(Object.assign({}, form, { destinationUrl: e.target.value })); }} />
        <input type="text" placeholder="Title" value={form.title} onChange={function (e) { setForm(Object.assign({}, form, { title: e.target.value })); }} />
        <input type="text" pattern="[a-z0-9][a-z0-9_-]{2,63}" placeholder="Custom alias (optional)" value={form.alias} onChange={function (e) { setForm(Object.assign({}, form, { alias: e.target.value.toLowerCase() })); }} />
        <select value={form.sourceResourceId} onChange={function (e) { setForm(Object.assign({}, form, { sourceResourceId: e.target.value })); }}>
          <option value="">No resource association</option>
          {resources.filter(function (resource) { return resource.resourceType !== 'tracked_link'; }).map(function (resource) { return <option key={resource.resourceId} value={resource.resourceId}>{resource.displayName}</option>; })}
        </select>
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}><button className="btn btn-accent" type="submit">{editing ? 'Save changes' : 'Create short link'}</button>{editing && <button className="btn" type="button" onClick={function () { setEditing(null); setForm({ destinationUrl: '', title: '', alias: '', sourceResourceId: '' }); }}>Cancel</button>}<span className="muted">{message}</span></div>
    </form>
    <div className="glass" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', padding: 14 }}>
      <input type="search" placeholder="Search title, alias or destination" value={query} onChange={function (e) { setQuery(e.target.value); setPage(1); }} />
      <select value={statusFilter} onChange={function (e) { setStatusFilter(e.target.value); setPage(1); }}><option value="all">All statuses</option><option value="active">Active</option><option value="disabled">Disabled</option></select>
      <select value={sort} onChange={function (e) { setSort(e.target.value); }}><option value="updated">Recently updated</option><option value="created">Recently created</option><option value="clicks">Most clicks</option></select>
    </div>
    {status === 'loading' && <div className="glass" style={{ padding: 20 }}><p className="muted">Loading your links…</p></div>}
    {status === 'error' && <div className="glass" style={{ padding: 20 }}><p>{message}</p><button className="btn" onClick={load}>Retry</button></div>}
    {status === 'ready' && !visible.length && <div className="glass identity-empty-state" style={{ padding: 24 }}><strong>No tracked links match this view.</strong><span className="muted">Create a short link to start measuring clicks.</span></div>}
    {status === 'ready' && visible.map(function (link) {
      const shortUrl = window.location.origin + '/go/' + link.alias;
      return <article className="glass" key={link._id} style={{ padding: 18, display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><div><span className="eyebrow">{link.status}</span><h2 className="h-card" style={{ margin: '4px 0' }}>{link.title || link.alias}</h2><a href={shortUrl} target="_blank" rel="noreferrer">{shortUrl}</a><div className="muted" style={{ marginTop: 4 }}>{link.destinationUrl}</div></div><div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><button className="btn" onClick={function () { copy(link); }}>Copy</button><button className="btn" onClick={function () { share(link); }}>Share</button><button className="btn" onClick={function () { qr(link); }}>Download QR</button><button className="btn" onClick={function () { edit(link); }}>Edit</button></div></div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', borderTop: '1px solid var(--line)', paddingTop: 12 }}><span><strong>{link.metricsUnavailable ? '—' : (link.clicks || 0)}</strong> clicks</span><span><strong>{link.metricsUnavailable ? '—' : (link.visitors || 0)}</strong> estimated visitors</span><span className="muted">Created {link.createdAt ? new Date(link.createdAt).toLocaleDateString() : '—'}</span><button className="btn" onClick={function () { navigate(basePath + '/analytics/links/' + encodeURIComponent(link._id)); }}>View analytics</button><button className="btn" onClick={function () { toggle(link); }}>{link.status === 'active' ? 'Deactivate' : 'Activate'}</button><button className="btn" onClick={function () { remove(link); }}>Delete</button></div>
      </article>;
    })}
    {pageCount > 1 && <div style={{ display: 'flex', justifyContent: 'center', gap: 8 }}><button className="btn" disabled={page === 1} onClick={function () { setPage(page - 1); }}>Previous</button><span className="muted" style={{ padding: 8 }}>Page {page} of {pageCount}</span><button className="btn" disabled={page === pageCount} onClick={function () { setPage(page + 1); }}>Next</button></div>}
  </div>;
}

window.MyLinksPage = MyLinksPage;
