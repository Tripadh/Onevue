/* Hooks and Router bindings */
const { useState: sUseState, useEffect: sUseEffect, useMemo: sUseMemo, useRef: sUseRef, useCallback: sUseCallback } = React;
const { useLocation: sUseLocation, useNavigate: sUseNavigate, Link: sLink } = ReactRouterDOM;


/* =========================================================================
   PAGE 5B: Dedicated Full-Page Website Preview Workspace (Separate Page)
   ========================================================================= */
function StudentWebsiteFullPreviewPage({ session, studentProfile, basePath = '/app/student' }) {
  const navigate = sUseNavigate();
  const toast = useToast();
  const [loading, setLoading] = sUseState(true);
  const [previewData, setPreviewData] = sUseState(null);
  const [viewport, setViewport] = sUseState('desktop'); // 'desktop' | 'mobile'
  const [publishing, setPublishing] = sUseState(false);

  const apiBase = (window.OV_ENV && window.OV_ENV.API_BASE) || '/__local-data';
  const token = session?.token || (window.OV?.core?.db?.get('session')?.token);

  const fetchPreview = sUseCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/student/website/preview`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          setPreviewData(data);
        }
      }
    } catch (err) {
      console.warn('Could not load preview in separate page:', err);
    } finally {
      setLoading(false);
    }
  }, [apiBase, token]);

  sUseEffect(() => {
    fetchPreview();
  }, [fetchPreview]);

  const handlePublish = async () => {
    if (!token) return;
    setPublishing(true);
    try {
      const res = await fetch(`${apiBase}/student/website/publish`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.push({ title: 'Publication failed', body: data.message || 'Could not publish website.', tone: 'error' });
        return;
      }
      toast.push({
        title: 'Website Published!',
        body: `Revision #${data.revision?.revisionNumber || ''} is now active and live.`,
        tone: 'success',
      });
      await fetchPreview();
    } catch {
      toast.push({ title: 'Could not publish', body: 'Please try again.', tone: 'error' });
    } finally {
      setPublishing(false);
    }
  };

  const username = previewData?.config?.username || session?.user?.username || 'student';
  const publicLiveUrl = `${window.location.origin}/#/${username}`;
  const themeMode = previewData?.config?.customization?.themeMode || 'system';
  const dto = previewData?.dto;

  if (loading) {
    return (
      <div className="website-lattice-loading website-lattice-loading-full">
        <LatticeLoader label="Loading website preview" color="var(--text-1)" style={{ '--ll-color': 'var(--accent-text)' }} />
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>Fetching your latest saved identity records and template presentation.</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Floating Preview Control Bar */}
      <div
        className="glass"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          padding: '12px 24px',
          borderRadius: 16,
          marginBottom: 20,
          border: '1px solid var(--line)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <window.SpecularButton
            onClick={() => navigate(`${basePath}/website`)}
            className="btn btn-glass btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: 6 }}
          >
            ← Back to Dashboard
          </window.SpecularButton>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              className="badge"
              style={{
                background: 'color-mix(in oklab, var(--text-2) 15%, transparent)',
                color: 'var(--accent-text)',
                border: '1px solid var(--accent-text)',
                fontSize: 12,
              }}
            >
              PREVIEW MODE (Draft Data)
            </span>
            <span className="mono muted" style={{ fontSize: 12 }}>
              Target URL: /#/{username}
            </span>
          </div>
        </div>

        {/* Viewport & Publish Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              background: 'color-mix(in oklab, var(--bg-0) 50%, transparent)',
              borderRadius: 10,
              padding: 3,
              border: '1px solid var(--line)',
            }}
          >
            <window.SpecularButton
              type="button"
              onClick={() => setViewport('desktop')}
              className={'tab ' + (viewport === 'desktop' ? 'is-active' : '')}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: viewport === 'desktop' ? 'var(--primary)' : 'transparent',
                color: viewport === 'desktop' ? 'var(--on-primary)' : 'var(--text-2)',
                border: 0,
                cursor: 'pointer',
              }}
            >
              <WebsiteIcons.desktop /> Desktop
            </window.SpecularButton>
            <window.SpecularButton
              type="button"
              onClick={() => setViewport('mobile')}
              className={'tab ' + (viewport === 'mobile' ? 'is-active' : '')}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                fontSize: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: viewport === 'mobile' ? 'var(--primary)' : 'transparent',
                color: viewport === 'mobile' ? 'var(--on-primary)' : 'var(--text-2)',
                border: 0,
                cursor: 'pointer',
              }}
            >
              <WebsiteIcons.mobile /> Mobile
            </window.SpecularButton>
          </div>

          <Button
            size="sm"
            variant="glass"
            icon={<WebsiteIcons.external />}
            onClick={() => window.open(publicLiveUrl, '_blank')}
          >
            Open Live Site
          </Button>

          <Button
            size="sm"
            variant="primary"
            loading={publishing}
            icon={<WebsiteIcons.publish />}
            onClick={handlePublish}
          >
            Publish Website
          </Button>
        </div>
      </div>

      {/* Main Preview Canvas Area */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: viewport === 'mobile' ? 390 : '100%',
            maxWidth: viewport === 'mobile' ? 390 : 920,
            borderRadius: viewport === 'mobile' ? 28 : 16,
            border: viewport === 'mobile' ? '5px solid var(--surface-3)' : '1px solid var(--line)',
            boxShadow: '0 25px 60px color-mix(in oklab, var(--shade) 54.88%, transparent)',
            background: themeMode === 'light' ? 'var(--text-1)' : 'var(--bg-0)',
            color: themeMode === 'light' ? 'var(--bg-0)' : 'var(--text-1)',
            overflow: 'hidden',
            transition: 'width .25s ease',
            minHeight: '80vh',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          {/* Simulated Browser Chrome Top Bar */}
          <div
            style={{
              padding: '10px 16px',
              background: themeMode === 'light' ? 'var(--text-2)' : 'var(--bg-1)',
              borderBottom: '1px solid color-mix(in oklab, var(--text-1) 6%, transparent)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: themeMode === 'light' ? 'var(--bg-2)' : 'var(--text-1)' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: themeMode === 'light' ? 'var(--bg-2)' : 'var(--text-1)', opacity: 0.7 }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: themeMode === 'light' ? 'var(--bg-2)' : 'var(--text-1)', opacity: 0.45 }} />
            </div>
            <div
              className="mono"
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 12,
                color: themeMode === 'light' ? 'var(--bg-2)' : 'var(--text-3)',
                background: themeMode === 'light' ? 'var(--text-1)' : 'color-mix(in oklab, var(--text-1) 5%, transparent)',
                borderRadius: 8,
                padding: '4px 12px',
              }}
            >
              https:///#/{username} [DRAFT PREVIEW]
            </div>
          </div>

          <PortfolioPreviewFrame
            dto={dto}
            username={username}
            customization={previewData?.config?.customization}
            templateId={previewData?.config?.selectedTemplateId}
            templateVersion={previewData?.config?.selectedTemplateVersion}
            height={viewport === 'mobile' ? 680 : 820}
          />
        </div>
      </div>
    </div>
  );
}


window.StudentWebsiteFullPreviewPage = StudentWebsiteFullPreviewPage;
