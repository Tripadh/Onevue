/* Core data plumbing shared by every service. Components never import this. */
(function () {
  'use strict';
  const env = window.OV_ENV || { API_BASE: '/__local-data', STORAGE_PREFIX: 'onevue:' };
  const prefix = env.STORAGE_PREFIX || 'onevue:';
  const mem = {};
  const ls = (() => {
    try { const k = '__ov_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
    catch (e) { return null; }
  })();

  /** Tiny document store over localStorage (in-memory fallback). */
  const db = {
    get(key, fallback) {
      try {
        const raw = Object.prototype.hasOwnProperty.call(mem, key)
          ? mem[key]
          : (ls && ls.getItem(prefix + key));
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      // Keep a same-tab copy even when localStorage appears available. Browsers
      // can pass the storage probe and still reject later writes (quota/privacy
      // settings); session reads must then fall back to this copy.
      mem[key] = raw;
      try { if (ls) ls.setItem(prefix + key, raw); } catch (e) {}
      return value;
    },
    remove(key) { mem[key] = null; try { if (ls) ls.removeItem(prefix + key); } catch (e) {} },
    list(collection) { return db.get('c:' + collection, []); },
    insert(collection, record) {
      const all = db.list(collection); all.push(record); db.set('c:' + collection, all); return record;
    },
    update(collection, id, patch) {
      const all = db.list(collection); const i = all.findIndex(r => r.id === id);
      if (i < 0) return null; all[i] = { ...all[i], ...patch }; db.set('c:' + collection, all); return all[i];
    },
    find(collection, pred) { return db.list(collection).find(pred) || null; },
    filter(collection, pred) { return db.list(collection).filter(pred); },
  };

  class ServiceError extends Error {
    constructor(code, message) { super(message); this.code = code; }
  }

  const apiBase = String(env.API_BASE || '').replace(/\/$/, '');
  const isLive = () => String(env.DATA_MODE || 'local').toLowerCase() === 'backend';
  async function http(method, path, body, options = {}) {
    if (!isLive()) throw new ServiceError('offline_only', 'Backend requests are disabled in local demo mode.');
    if (!apiBase || apiBase.includes('/__local-data')) throw new ServiceError('configuration_error', 'Set API_BASE to the backend API address in config/env.js.');
    const session = db.get('session', null);
    const headers = new Headers(options.headers || {});
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    headers.set('Accept', 'application/json');
    if (session?.token && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${session.token}`);
    if (body !== undefined && !isForm && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    const csrf = typeof document !== 'undefined' ? document.cookie.match(/(?:^|;\s*)onevue_csrf=([^;]+)/) : null;
    if (method !== 'GET' && method !== 'HEAD' && csrf && !headers.has('X-CSRF-Token')) headers.set('X-CSRF-Token', decodeURIComponent(csrf[1]));
    let response;
    try {
      response = await fetch(apiBase + (path.startsWith('/') ? path : '/' + path), {
        method,
        headers,
        credentials: options.credentials || 'include',
        body: body === undefined ? undefined : (isForm ? body : JSON.stringify(body)),
        signal: options.signal,
      });
    } catch (error) {
      throw new ServiceError('network_error', 'Could not connect to the Onevue backend. Check the API address and try again.');
    }
    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await response.json().catch(() => ({})) : await response.text();
    if (!response.ok) {
      const message = data && typeof data === 'object' ? data.message || data.error : data;
      throw new ServiceError(data?.code || `http_${response.status}`, message || `Request failed (${response.status}).`);
    }
    return data;
  }
  async function refreshAccessToken() { return http('POST', '/auth/refresh'); }

  // Browser-only services already read local data synchronously. Avoid fake
  // network delays so navigation, previews, and account flows stay immediate.
  const latency = () => Promise.resolve();
  const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

  window.OV = window.OV || {};
  window.OV.core = { env, db, http, latency, uid, isLive, refreshAccessToken, ServiceError };
  window.OV.services = window.OV.services || {};

  // Frontend data requests are answered from this browser's local store.
  if (!isLive() && env.API_BASE) {
    const nativeFetch = window.fetch.bind(window);
    const jsonResponse = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
    const slug = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const defaults = () => ({ username: '', selectedTemplateId: 'magicui-portfolio', selectedTemplateVersion: '1.0.0', customization: { themeMode: 'system', accentColor: '#0F52BA', visibleSections: ['about', 'education', 'projects', 'skills', 'achievements', 'contact'], sectionOrder: ['about', 'education', 'projects', 'skills', 'achievements', 'contact'] }, status: 'draft', activeRevisionNumber: 0 });
    window.fetch = async function (input, init = {}) {
      const rawUrl = typeof input === 'string' ? input : input.url;
      if (!String(rawUrl).startsWith(String(env.API_BASE).replace(/\/$/, ''))) return nativeFetch(input, init);
      const url = new URL(rawUrl, window.location.href);
      const base = String(env.API_BASE).replace(/\/$/, '');
      const path = url.pathname.slice(new URL(base, window.location.href).pathname.replace(/\/$/, '').length) || '/';
      const method = String(init.method || (input && input.method) || 'GET').toUpperCase();
      let body = {};
      const form = typeof FormData !== 'undefined' && init.body instanceof FormData ? init.body : null;
      try { if (!form) body = JSON.parse(init.body || '{}'); } catch (error) {}
      const fileDataUrl = file => new Promise((resolve, reject) => {
        if (!file || typeof FileReader === 'undefined') return reject(new Error('File reading is unavailable.'));
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read the selected file.'));
        reader.readAsDataURL(file);
      });
      const current = db.get('session', null);
      const userId = current && current.user && current.user.id || 'visitor';
      const keyed = key => db.get('mock-api:' + userId + ':' + key, null);
      const put = (key, value) => db.set('mock-api:' + userId + ':' + key, value);
      const profile = () => keyed('student-profile') || { userId, name: current?.user?.name || 'Onevue Member', education: [], experience: [], projects: [], skills: [], certificates: [], achievements: [], links: [] };
      const config = () => keyed('website-config') || defaults();
      const revisions = () => keyed('website-revisions') || [];
      const success = data => jsonResponse(data);

      if (path === '/auth/register' || path === '/auth/login') return jsonResponse({ message: 'Use the local account form.' }, 400);
      if (path === '/auth/set-identity') return success({ user: current?.user || {}, token: current?.token || 'local' });
      if (path === '/profile' && method === 'GET') return success({ user: current?.user || {} });
      if (path === '/profile' && method === 'PATCH') {
        const updated = { ...(current?.user || {}), ...body };
        const record = db.find('c:users', item => item.id === userId);
        if (record) db.update('c:users', userId, body);
        db.set('session', { ...current, user: updated });
        return success({ user: updated });
      }
      if (path === '/profile/photo' && method === 'POST') {
        const file = form?.get('file');
        if (!file) return jsonResponse({ message: 'Choose a photo to upload.' }, 400);
        try {
          const profilePhotoUrl = await fileDataUrl(file);
          const profilePhotoUpdatedAt = new Date().toISOString();
          const user = { ...(current?.user || {}), profilePhotoKey: 'local-photo', profilePhotoUrl, profilePhotoUpdatedAt };
          const record = db.find('c:users', item => item.id === userId);
          if (record) db.update('c:users', userId, { profilePhotoKey: 'local-photo', profilePhotoUrl, profilePhotoUpdatedAt });
          db.set('session', { ...current, user });
          return success({ profilePhotoKey: 'local-photo', profilePhotoUrl, profilePhotoUpdatedAt });
        } catch (error) { return jsonResponse({ message: error.message }, 400); }
      }
      if (path === '/profile/photo' && method === 'DELETE') {
        const user = { ...(current?.user || {}), profilePhotoKey: null, profilePhotoUrl: null, profilePhotoUpdatedAt: null };
        const record = db.find('c:users', item => item.id === userId);
        if (record) db.update('c:users', userId, { profilePhotoKey: null, profilePhotoUrl: null, profilePhotoUpdatedAt: null });
        db.set('session', { ...current, user });
        return success({ success: true });
      }
      if (path === '/profile/change-password' && method === 'POST') {
        const hash = value => { let h = 5381; for (let i = 0; i < value.length; i++) h = ((h << 5) + h + value.charCodeAt(i)) | 0; return 'h' + (h >>> 0).toString(36); };
        const user = db.find('c:users', item => item.id === userId);
        if (!user || user.passwordHash !== hash(String(body.currentPassword || ''))) return jsonResponse({ message: 'Your current password is incorrect.' }, 400);
        if (!body.newPassword || String(body.newPassword).length < 8 || body.newPassword !== body.confirmPassword) return jsonResponse({ message: 'Use at least 8 characters and confirm the new password.' }, 400);
        db.update('c:users', userId, { passwordHash: hash(String(body.newPassword)) });
        return success({ success: true, message: 'Password updated for this browser account.' });
      }
      if (path === '/student/profile') {
        if (method === 'GET') return success({ profile: profile() });
        const saved = { ...profile(), ...body, userId };
        put('student-profile', saved); return success({ profile: saved });
      }
      if (/^\/(professional|freelancer|creator|business)\/profile$/.test(path)) {
        const identity = path.split('/')[1];
        const key = identity + '-profile';
        if (method === 'GET') return success({ profile: (keyed(key) || {}).profile || {} });
        const existing = keyed(key) || {};
        const saved = { ...existing, profile: { ...(existing.profile || {}), ...body }, userId, identity };
        put(key, saved); return success(saved);
      }
      if (path === '/templates') return success({ success: true, templates: window.OV.createCustomize.listTemplates() });
      if (path === '/website/contract') {
        const identity = url.searchParams.get('identity') || current?.user?.identity || 'student';
        return success({ success: true, contracts: [{ identity, defaultSections: { visible: ['about', 'education', 'projects', 'skills', 'achievements', 'contact'], order: ['about', 'education', 'projects', 'skills', 'achievements', 'contact'] } }] });
      }
      if (path === '/student/website/config') {
        if (method === 'GET') return success({ success: true, config: keyed('website-config') });
        const saved = { ...config(), ...body, customization: { ...config().customization, ...(body.customization || {}) }, username: body.username ? slug(body.username) : config().username, updatedAt: new Date().toISOString() };
        if (saved.username && saved.username.length < 3) return jsonResponse({ message: 'Username must be at least 3 characters.' }, 400);
        put('website-config', saved); return success({ success: true, config: saved, template: window.OV.createCustomize.getTemplate(saved.selectedTemplateId) || window.OV.createCustomize.getTemplate('magicui-portfolio') });
      }
      if (path === '/student/website/history') return success({ success: true, revisions: revisions().map(item => ({ ...item, isActive: item.id === config().activeRevisionId })), activeRevisionId: config().activeRevisionId || null, activeRevisionNumber: config().activeRevisionNumber || 0 });
      if (path === '/student/website/preview') {
        const c = config(); const p = profile();
        return success({ success: true, config: c, identity: current?.user?.identity || 'student', contract: { identity: current?.user?.identity || 'student', defaultSections: { visible: c.customization.visibleSections, order: c.customization.sectionOrder } }, dto: p, summary: { draft: { sections: c.customization.visibleSections || [] }, active: { sections: [] } }, activeRevision: { revisionNumber: c.activeRevisionNumber || 0 } });
      }
      if (path === '/student/website/publish') {
        const currentConfig = config(); const list = revisions(); const createdAt = new Date().toISOString();
        const revision = { id: uid('rev'), revisionNumber: list.length + 1, createdAt, publishedAt: createdAt, status: 'published', templateId: currentConfig.selectedTemplateId || 'magicui-portfolio', templateVersion: currentConfig.selectedTemplateVersion || '1.0.0', customization: currentConfig.customization };
        list.unshift(revision); put('website-revisions', list); const c = { ...config(), status: 'published', activeRevisionId: revision.id, activeRevisionNumber: revision.revisionNumber, publishedAt: revision.createdAt }; put('website-config', c);
        return success({ success: true, config: c, revision });
      }
      if (path === '/student/website/rollback') {
        const match = revisions().find(item => item.revisionNumber === Number(body.revisionNumber));
        if (!match) return jsonResponse({ message: 'Revision not found.' }, 404);
        const c = { ...config(), selectedTemplateId: match.templateId || config().selectedTemplateId, selectedTemplateVersion: match.templateVersion || config().selectedTemplateVersion, customization: match.customization || config().customization, activeRevisionId: match.id, activeRevisionNumber: match.revisionNumber, status: 'published' }; put('website-config', c); return success({ success: true, revision: match, config: c });
      }
      if (path === '/student/card' || path === '/student/card/publish' || path === '/student/card/unpublish' || path === '/student/card/upload' || path.startsWith('/public/card/')) {
        const cardsKey = 'visiting-cards'; let cards = keyed(cardsKey) || [];
        if (path.startsWith('/public/card/')) {
          const username = decodeURIComponent(path.split('/').pop()).toLowerCase();
          const publicCard = db.find('c:public-visiting-cards', card => String(card.username || '').toLowerCase() === username);
          return publicCard ? success({ success: true, card: publicCard }) : jsonResponse({ message: 'No public card found.' }, 404);
        }
        if (path.endsWith('/upload')) {
          const file = form?.get('file');
          if (!file) return jsonResponse({ message: 'Choose an image to upload.' }, 400);
          try { return success({ asset: { id: uid('asset'), publicUrl: await fileDataUrl(file), mimeType: file.type || 'application/octet-stream', name: file.name || 'image' } }); }
          catch (error) { return jsonResponse({ message: error.message }, 400); }
        }
        if (method === 'GET') return success({ success: true, cards, card: cards[0] || null, templates: window.OV.services.visitingCard.listTemplates() });
        const cardId = url.searchParams.get('cardId') || body.cardId;
        if (method === 'DELETE') { cards = cards.filter(card => card.id !== cardId); }
        else if (path.endsWith('/publish') || path.endsWith('/unpublish')) cards = cards.map(card => card.id === (cardId || cards[0]?.id) ? { ...card, published: path.endsWith('/publish') } : card);
        else if (method === 'POST' && body.action === 'duplicate') { const source = cards.find(card => card.id === body.sourceCardId) || cards[0]; if (source) cards.push({ ...source, id: uid('card'), name: (source.name || 'Card') + ' copy', published: false }); }
        else if (method === 'POST') {
          const id = uid('card');
          const templateId = body.templateId || 'academic-classic';
          const designDocument = window.generateDefaultCardDesign ? window.generateDefaultCardDesign(templateId, current?.user || {}) : {};
          cards.push({ id, _id: id, name: body.designName || 'My visiting card', designName: body.designName || 'My visiting card', templateId, selectedTemplateId: templateId, designDocument, published: false });
        }
        else if (method === 'PUT') { const idx = cards.findIndex(card => card.id === (body.id || cardId)); if (idx >= 0) cards[idx] = { ...cards[idx], ...body }; else cards.push({ id: body.id || uid('card'), ...body }); }
        cards = cards.map(card => ({ ...card, _id: card._id || card.id }));
        put(cardsKey, cards);
        const selectedCard = cards.find(card => card.id === cardId || card.id === body.cardId) || cards[cards.length - 1] || null;
        if (path.endsWith('/publish') && selectedCard) {
          const publicCards = db.list('c:public-visiting-cards').filter(card => card.id !== selectedCard.id);
          db.set('c:public-visiting-cards', [...publicCards, { ...selectedCard, username: selectedCard.username || current?.user?.username, ownerId: userId, published: true }]);
        } else if (path.endsWith('/unpublish')) {
          const targetId = cardId || body.cardId || cards[0]?.id;
          db.set('c:public-visiting-cards', db.list('c:public-visiting-cards').filter(card => card.id !== targetId));
        }
        return success({ success: true, cards, card: selectedCard });
      }
      if (path.startsWith('/student/certificates')) {
        if (method === 'POST' && path.endsWith('/verify')) return success({ certificate: { id: path.split('/')[3], status: 'PENDING' } });
        if (method === 'POST') return success({ certificate: { id: uid('cert'), status: 'PENDING', url: body.url } });
        return success({ certificates: profile().certificates || [] });
      }
      if (path.endsWith('/resume/extract')) return success({ rows: [] });
      if (path.endsWith('/resume/apply')) return success({ profile: profile(), skipped: [] });
      if (path.includes('/resume/reviews/')) return success({ success: true });
      if (path === '/analytics/events' && method === 'POST') {
        const owners = db.list('c:public-visiting-cards');
        const owner = owners.find(card => String(card.id) === String(body.resourceId));
        const eventUserId = owner?.ownerId || userId;
        const key = 'mock-api:' + eventUserId + ':analytics-events';
        const events = db.get(key, []);
        events.push({ ...body, eventId: body.eventId || uid('event'), occurredAt: new Date().toISOString() });
        db.set(key, events.slice(-5000));
        return success({ success: true });
      }
      if (path === '/analytics/resources' || path === '/analytics/overview') {
        const cards = keyed('visiting-cards') || [];
        const website = keyed('website-config');
        const resources = [
          ...cards.map(card => ({ resourceId: card.id, resourceType: 'visiting_card', displayName: card.designName || card.name || 'Visiting card', publicationStatus: card.published ? 'published' : 'draft' })),
          ...(website ? [{ resourceId: website.id || website.activeRevisionId || 'portfolio', resourceType: 'portfolio', displayName: website.username ? `onevue.id/${website.username}` : 'Portfolio', publicationStatus: website.status || 'draft' }] : []),
        ];
        const selected = url.searchParams.get('resourceId');
        const owned = selected ? resources.filter(item => item.resourceId === selected) : resources;
        const allowed = new Set(owned.map(item => String(item.resourceId)));
        const allEvents = db.get('mock-api:' + userId + ':analytics-events', []).filter(event => !event.resourceId || allowed.has(String(event.resourceId)));
        const views = allEvents.filter(event => event.eventType === 'page_view');
        const clicks = allEvents.filter(event => event.eventType === 'link_click');
        const downloads = allEvents.filter(event => event.eventType === 'download');
        const engagements = allEvents.filter(event => event.eventType === 'engagement_time');
        const totals = { pageViews: views.length, uniqueVisitors: new Set(views.map(event => event.visitorId).filter(Boolean)).size, linkClicks: clicks.length, downloads: downloads.length, engagementEvents: engagements.length, averageEngagementSeconds: engagements.length ? Math.round(engagements.reduce((sum, event) => sum + Number(event.engagementMs || 0), 0) / engagements.length / 1000) : 0 };
        const points = Array.from({ length: 14 }, (_, index) => {
          const day = new Date(); day.setDate(day.getDate() - (13 - index));
          const date = day.toISOString().slice(0, 10);
          const pageViews = views.filter(event => String(event.occurredAt || '').slice(0, 10) === date).length;
          return { date, pageViews, previousPageViews: 0 };
        });
        if (path === '/analytics/resources') return success({ resources: resources.map(resource => ({ ...resource, pageViews: allEvents.filter(event => String(event.resourceId) === String(resource.resourceId) && event.eventType === 'page_view').length })) });
        return success({ totals, timeseries: { points }, audience: { devices: [], browsers: [] }, sources: { referrers: [], campaigns: [] } });
      }
      if (path.startsWith('/analytics/resources/')) {
        const parts = path.split('/'); const resourceId = decodeURIComponent(parts[3] || '');
        const rows = db.get('mock-api:' + userId + ':analytics-events', []).filter(event => String(event.resourceId) === resourceId);
        if (path.endsWith('/export')) {
          const csv = ['occurredAt,eventType,path', ...rows.map(event => [event.occurredAt, event.eventType, event.path].map(value => `"${String(value || '').replace(/"/g, '""')}"`).join(','))].join('\n');
          return new Response(csv, { headers: { 'Content-Type': 'text/csv' } });
        }
        if (path.endsWith('/events')) {
          const page = Math.max(1, Number(url.searchParams.get('page') || 1)); const pageSize = Math.max(1, Number(url.searchParams.get('pageSize') || 8));
          return success({ events: rows.slice().reverse().slice((page - 1) * pageSize, page * pageSize), total: rows.length, page, pageSize });
        }
        return success({ resource: { resourceId }, timeseries: { points: [] }, audience: { devices: [], browsers: [] }, sources: { referrers: [], campaigns: [] }, events: rows, total: rows.length });
      }
      if (path === '/assets' || path === '/assets/private/' || path.startsWith('/assets/private/')) return success({ assets: [] });
      return jsonResponse({ success: false, message: `Local demo route is not implemented: ${method} ${path}` }, 404);
    };
  }
})();
