/* App shell + routes. Landing at "/", public profile at "/:username" and "/:username/:onevue". */
const { useState: apUseState, useEffect: apUseEffect } = React;
const { HashRouter, Routes, Route, useParams, useNavigate, useLocation, Link, Navigate } = ReactRouterDOM;
const SP = window.OV.services;

/* ---------------- Centralized Route Resolver ---------------- */
const DASHBOARD_ROUTES = {
  student: '/app/student',
  professional: '/app/professional',
  freelancer: '/app/freelancer',
  creator: '/app/creator',
  business: '/app/business',
};

function resolveDashboardRoute(identity) {
  const id = String(identity || '').trim().toLowerCase();
  return DASHBOARD_ROUTES[id] || '/app/professional';
}

function loadHyperspeed() {
  if (window.Hyperspeed) return Promise.resolve(window.Hyperspeed);
  if (window.__onevueHyperspeedLoad) return window.__onevueHyperspeedLoad;
  window.__onevueHyperspeedLoad = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'dist/Hyperspeed.js?v=2';
    script.async = true;
    script.onload = () => window.Hyperspeed ? resolve(window.Hyperspeed) : reject(new Error('Hyperspeed component did not initialize.'));
    script.onerror = () => reject(new Error('Hyperspeed component could not be loaded.'));
    document.head.appendChild(script);
  });
  return window.__onevueHyperspeedLoad;
}

function LightTunnelBackdrop({ className = '' }) {
  if (!window.LightTunnel) return null;
  /* Colours are read from the live theme tokens so the canvas always matches
     the active palette (Forest Black surfaces, Sapphire accent). */
  const cssToken = (name, fallback) => {
    if (typeof window === 'undefined' || !window.getComputedStyle) return fallback;
    const v = window.getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
    return v || fallback;
  };
  return (
    <div className={`app-light-tunnel${className ? ` ${className}` : ''}`} aria-hidden="true">
      <window.LightTunnel
        cableColor={cssToken('text-1', '#FFFFFF')}
        pulseColor={cssToken('primary', '#0F52BA')}
        tunnelColor={cssToken('bg-0', '#0B1A14')}
        tunnelOpacity={0.16}
        speed={0.12}
        flowDirection="inward"
        pulseDensity={0.38}
        cableCount={56}
        brightness={0.75}
        opacity={0.42}
        colorVariance={false}
        mouseInteraction
        clickSurge
      />
    </div>
  );
}

/* ---------------- Route Guard ---------------- */
function ProtectedDashboardRoute({ expectedRole }) {
  const session = useSession();
  const location = ReactRouterDOM.useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const [verifiedSession, setVerifiedSession] = apUseState(null);
  const [checking, setChecking] = apUseState(true);

  apUseEffect(() => {
    let active = true;
    async function verifySession() {
      // Read from the browser store again after the route mounts. This avoids
      // rejecting a valid sign-in while React is still processing its update.
      // A route handoff from sign-in carries the freshly validated session;
      // don't let a stale hook snapshot override it during this transition.
      const current = location.state?.session || session || await SP.auth.getSession();
      if (!active) return;
      if (!current) {
        toast.push({ title: 'Please sign in', body: 'Your session could not be found. Sign in to continue.', tone: 'info' });
        navigate('/login', { replace: true });
        return;
      }
      setVerifiedSession(current);
      if (!current.user?.identity) {
        navigate('/onboarding/identity', { replace: true });
        return;
      }
      const userRole = current.user.identity.toLowerCase();
      if (userRole !== expectedRole) {
        toast.push({ title: 'Access Restricted', body: `You are signed in as a ${userRole}. Redirected to your dashboard.`, tone: 'info' });
        navigate(resolveDashboardRoute(userRole), { replace: true });
        return;
      }
      setChecking(false);
    }
    verifySession();
    return () => { active = false; };
  }, [session, location.state, expectedRole, navigate]);

  const activeSession = location.state?.session || verifiedSession || session;
  if (checking || !activeSession) {
    return (
      <main id="main" className="wrap" style={{ paddingTop: 120, minHeight: '80vh', display: 'grid', placeItems: 'center' }}>
        <GlassCard style={{ padding: 40, textAlign: 'center', maxWidth: 400 }}>
          <div className="spin" style={{ margin: '0 auto 16px', width: 28, height: 28 }} />
          <h3 className="h-card" style={{ fontSize: 20 }}>Verifying credentials...</h3>
          <p className="muted" style={{ fontSize: 14 }}>Connecting to your secure {expectedRole} dashboard.</p>
        </GlassCard>
      </main>
    );
  }

  return window.SharedIdentityDashboard
    ? <window.SharedIdentityDashboard identity={activeSession.user.identity.toLowerCase()} session={activeSession} />
    : null;
}

/* ---------------- Automatic Redirect Route (/dashboard) ---------------- */
function DashboardRedirect() {
  const session = useSession();
  const navigate = useNavigate();

  apUseEffect(() => {
    if (!session) {
      navigate('/');
    } else if (!session.user?.identity) {
      navigate('/onboarding/identity', { replace: true });
    } else {
      const destination = resolveDashboardRoute(session.user.identity);
      navigate(destination, { replace: true });
    }
  }, [session, navigate]);

  return null;
}

function OAuthRedirectHandler() {
  const navigate = useNavigate();
  const toast = useToast();
  const handled = React.useRef(false);

  apUseEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('oauth');
    if (!status) return;

    if (status === 'error') {
      const reason = params.get('reason');
      window.history.replaceState(window.history.state, document.title, window.location.pathname + window.location.hash);
      const failureMessages = {
        google_callback_google_code_exchange: 'Google rejected the callback. Check that the configured callback URL matches Google OAuth settings.',
        google_callback_google_identity_verification: 'The Google account response could not be verified. Please try again.',
        google_callback_database_connection: 'The backend could not connect to the account database.',
        google_callback_account_lookup: 'The backend could not look up the Google account.',
        google_callback_account_conflict: 'An account already uses this email. Sign in with that account, then link Google from account settings.',
        google_callback_account_creation: 'The account could not be created. If this email already has an account, sign in and link Google from account settings.',
        google_callback_account_linking: 'The Google account could not be linked.',
        google_callback_session_creation: 'Google was verified, but the backend could not create your session.',
        google_callback_state_validation: 'The sign-in request expired or could not be verified. Start Google sign-in again.',
        google_callback_google_configuration: 'Google sign-in is not configured correctly on the backend.',
      };
      const failureMessage = Object.prototype.hasOwnProperty.call(failureMessages, reason)
        ? failureMessages[reason]
        : 'Please try again. Check the backend log for a safe failure-stage diagnostic.';
      toast.push({
        title: 'Google sign-in failed',
        body: failureMessage,
        tone: 'error',
      });
      return;
    }
    if (status !== 'success' || handled.current) return;
    handled.current = true;

    window.OV.services.auth.waitForSessionRestore().then((restoredSession) => {
      window.history.replaceState(window.history.state, document.title, window.location.pathname + window.location.hash);
      if (!restoredSession) {
        toast.push({ title: 'Could not restore your session', body: 'Please sign in again.', tone: 'error' });
        return;
      }

      if (!restoredSession.user?.identity) {
        navigate('/onboarding/identity', { replace: true });
      } else if (!restoredSession.user?.onboarding?.surveyCompleted) {
        navigate('/onboarding/survey', { replace: true });
      } else {
        navigate(resolveDashboardRoute(restoredSession.user.identity), { replace: true });
      }
    }).catch(() => {
      window.history.replaceState(window.history.state, document.title, window.location.pathname + window.location.hash);
      toast.push({ title: 'Could not restore your session', body: 'Please sign in again.', tone: 'error' });
    });
  }, [navigate, toast]);

  return null;
}

// Attach helpers to window for other components
Object.assign(window, {
  DASHBOARD_ROUTES,
  resolveDashboardRoute,
  ProtectedDashboardRoute,
  DashboardRedirect,
});

function Landing() {
  const [onevue, setOnevue] = apUseState('recruiter');
  const [introStage, setIntroStage] = apUseState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'card-reveal' : 'hyperspeed');
  const [orbArrival, setOrbArrival] = apUseState({ x: 50, y: 50 });
  const [hyperspeedReady, setHyperspeedReady] = apUseState(() => Boolean(window.Hyperspeed));
  const session = useSession();
  const navigate = useNavigate();
  apUseEffect(() => { SP.analytics.track('landing_view'); }, []);
  apUseEffect(() => {
    if (introStage !== 'hyperspeed' || hyperspeedReady) return undefined;
    let active = true;
    loadHyperspeed().then(() => { if (active) setHyperspeedReady(true); }).catch(() => {
      if (active) setIntroStage('card-reveal');
    });
    return () => { active = false; };
  }, [introStage, hyperspeedReady]);
  apUseEffect(() => {
    if (introStage === 'hyperspeed' && hyperspeedReady) {
      const timer = window.setTimeout(() => setIntroStage('card-reveal'), 3200);
      return () => window.clearTimeout(timer);
    }
    if (introStage === 'card-reveal') {
      const timer = window.setTimeout(() => {
        setIntroStage('done');
        if (session) navigate('/dashboard', { replace: true });
      }, 2250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [introStage, hyperspeedReady, session, navigate]);
  const onPickOnevue = (label) => {
    const id = label.toLowerCase();
    if (['recruiter', 'client', 'college'].includes(id)) { setOnevue(id); scrollToId('views'); }
    else window.location.hash = '#/amara/' + id;
  };
  if (introStage !== 'done') {
    const showingCard = introStage === 'card-reveal';
    return (
      <main id="main" className={`onevue-opening is-${introStage}`} aria-label="Onevue opening animation">
        <div className="onevue-opening-speed" aria-hidden="true">
          {hyperspeedReady && window.Hyperspeed && <window.Hyperspeed curve="winding" curvature={1} speed={1} boost={3} fov={90} boostFov={130} lanes={3} roadWidth={10} medianWidth={2} density={40} trailLength={1} lightSize={1} poles={20} dust={100} glow={0.6} reflections={0.5} roadOpacity={0.1} steer={0.35} interactive introOrb={introStage === 'hyperspeed'} onIntroOrbArrive={(point) => { if (point) setOrbArrival(point); setIntroStage('card-reveal'); }} />}
        </div>
        <div className="onevue-opening-vignette" aria-hidden="true" />
        {showingCard && <div className="onevue-reveal-rays" aria-hidden="true">{Array.from({ length: 12 }, (_, index) => <span key={index} />)}</div>}
        <div className={`onevue-reveal-card${showingCard ? ' is-card-reveal' : ''}`} style={{ '--orb-x': `${orbArrival.x}%`, '--orb-y': `${orbArrival.y}%` }} aria-hidden={!showingCard}>
          <div className="onevue-reveal-card-sheen" aria-hidden="true" />
          <window.OneVueLogo tagline className="onevue-intro-logo onevue-reveal-full-logo" />
        </div>
        {introStage === 'hyperspeed' && <p className="onevue-startup-caption">Hold to accelerate <span>·</span> Onevue is coming into view</p>}
      </main>
    );
  }
  const StoryExperience = window.ScrollStoryExperience;
  const replay = () => window.dispatchEvent(new Event('onevue:replay-entrance'));
  const returnToTop = () => window.onevueLenis
    ? window.onevueLenis.scrollTo('#top', { duration: 1.1 })
    : window.scrollTo({ top: 0, behavior: 'smooth' });
  const storyContent = (
    <main id="main" className="landing-reveal-content">
      <Hero onPickOnevue={onPickOnevue} />
      <PinnedScenes />
      <window.ChapterSection id="tools" chapter="CHAPTER 03 // TOOLS" title="One identity. Everything to carry it forward.">
        <Problem />
        <HowItWorks />
        <ProfileTypes />
        <window.StoryToolGrid />
      </window.ChapterSection>
      <window.ChapterSection id="experience" chapter="CHAPTER 04 // EXPERIENCE" title="A clearer view, for every person who meets your work.">
        <AudienceDemo onevue={onevue} setOnevue={setOnevue} />
        <window.StoryParallaxShowcase />
        <CredentialsShowcase />
        <Testimonials />
        <FAQ />
      </window.ChapterSection>
      <window.ChapterSection id="join" chapter="CHAPTER 05 // JOIN" title="Put your next chapter in motion.">
        <QRShare />
        <ClosingCTA />
        <window.StoryEndState onReplay={replay} onTop={returnToTop} />
      </window.ChapterSection>
    </main>
  );
  return <>
    <LightTunnelBackdrop className="landing-route-light-tunnel" />
    {StoryExperience ? <StoryExperience>{storyContent}</StoryExperience> : storyContent}
  </>;
}

function PublicProfile() {
  const { username, onevue } = useParams();
  const routeLocation = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { data: profile, loading } = useAsync(() => SP.profile.getProfileByUsername(username), [username]);
  const { data: onevues } = useAsync(() => SP.onevues.listOnevues(), []);
  const [view, setView] = apUseState(null);
  const active = onevue || 'recruiter';
  apUseEffect(() => { window.scrollTo(0, 0); }, [username]);
  apUseEffect(() => {
    if (!profile) return; let alive = true;
    SP.onevues.renderOnevue(profile, active).then(v => alive && setView(v));
    const hashQuery = window.location.hash.includes('?') ? window.location.hash.slice(window.location.hash.indexOf('?')) : '';
    const campaign = new URLSearchParams(window.location.search || hashQuery);
    const source = campaign.get('utm_source') || '';
    SP.analytics.track('profile_view', { username, onevue: active, source, medium: campaign.get('utm_medium') || '' });
    if (source === 'qr') {
      SP.analytics.track('portfolio_qr_open', { username, onevue: active, source, medium: campaign.get('utm_medium') || '' });
      try { sessionStorage.setItem('ov:qr-attribution:' + username, String(Date.now() + 30 * 60 * 1000)); } catch (_) {}
    }
    return () => { alive = false; };
  }, [profile, active, routeLocation.search]);
  apUseEffect(() => {
    const root = document.querySelector('.pub');
    if (!root) return undefined;
    let attributed = false;
    try { attributed = Number(sessionStorage.getItem('ov:qr-attribution:' + username) || 0) > Date.now(); } catch (_) {}
    if (!attributed) return undefined;
    const onInteraction = (event) => {
      const control = event.target && event.target.closest && event.target.closest('a, button, [role="tab"]');
      if (!control || !root.contains(control)) return;
      const action = (control.getAttribute('aria-label') || control.textContent || control.getAttribute('href') || 'profile interaction').trim().slice(0, 80);
      SP.analytics.track('portfolio_qr_interaction', { username, action });
    };
    root.addEventListener('click', onInteraction);
    return () => root.removeEventListener('click', onInteraction);
  }, [username, profile, routeLocation.pathname]);

  if (loading) return <main id="main" className="wrap pub"><GlassCard className="pub-card"><Skeleton w={72} h={72} r={72} /><Skeleton w="40%" h={28} style={{ marginTop: 20 }} /><Skeleton h={120} style={{ marginTop: 24 }} /></GlassCard></main>;
  if (!profile) return (
    <main id="main" className="wrap pub">
      <GlassCard className="pub-card"><EmptyState title={'onevue.id/' + username + ' is unclaimed'} body="Nobody owns this name yet. It could be yours in a minute." action={<Button onClick={() => navigate('/')}>Back to Onevue</Button>} /></GlassCard>
    </main>
  );

  const empty = view && view.sections.length === 0;
  const url = SP.shares.buildUrl(profile.username, active);
  return (
    <main id="main" className="wrap pub">
      <div className="pub-bar">
        <Link to="/" className="btn btn-ghost" style={{ paddingLeft: 0 }}>← Onevue</Link>
        <Button size="sm" variant="glass" icon={<Icon.copy />} onClick={async () => { await copyText(url.startsWith('http') ? url : 'https://' + url); toast.push({ title: 'Link copied', body: url, tone: 'success' }); }}>Copy link</Button>
      </div>
      {onevues && <div className="pub-tabs"><Tabs items={onevues.map(f => ({ value: f.id, label: f.label }))} value={active} onChange={v => navigate('/' + profile.username + '/' + v)} label="Audience view" idBase="pub" /></div>}
      <GlassCard className="pub-card" role="tabpanel" id="pub-panel" aria-labelledby={'pub-tab-' + active}>
        {view ? (empty ? <EmptyState title="Nothing shared here yet" body={profile.name + ' hasn’t added any sections to this view.'} /> : <OnevueView view={view} />) : <Skeleton h={200} />}
      </GlassCard>
      <p className="faint mono" style={{ textAlign: 'center', fontSize: 12.5, marginTop: 20 }}>{url}</p>
    </main>
  );
}

function App() {
  const location = ReactRouterDOM.useLocation();
  const lastRoutePath = React.useRef(location.pathname);
  const isAuthRoute = ['/login', '/signup', '/forgot-password'].includes(location.pathname);
  const showAuthTunnel = ['/login', '/signup'].includes(location.pathname);
  apUseEffect(() => {
    if (lastRoutePath.current === location.pathname) return undefined;
    lastRoutePath.current = location.pathname;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const page = document.querySelector('#root main');
    if (!page || typeof page.animate !== 'function') return undefined;
    const transition = page.animate(
      [{ opacity: 0.72 }, { opacity: 1 }],
      { duration: 320, easing: 'cubic-bezier(.2,.8,.2,1)' },
    );
    return () => transition.cancel();
  }, [location.pathname]);
  apUseEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return undefined;
    const observed = new WeakSet();
    const reveal = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('scroll-depth-visible');
        reveal.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -7% 0px' });
    const scan = (node) => {
      if (!(node instanceof Element)) return;
      // GSAP's pinned landing chapters must keep an untransformed ancestor chain.
      if (node.closest('.story-experience')) return;
      const selector = 'main section, main .glass, main .card, main .identity-main-grid > *, main [data-scroll-reveal]';
      if (node.matches(selector) && !observed.has(node)) {
        observed.add(node);
        node.classList.add('scroll-depth-ready');
        reveal.observe(node);
      }
      node.querySelectorAll(selector).forEach((element) => {
        if (element.closest('.story-experience')) return;
        if (observed.has(element)) return;
        observed.add(element);
        element.classList.add('scroll-depth-ready');
        reveal.observe(element);
      });
    };
    scan(document.body);
    const mutations = new MutationObserver((records) => records.forEach((record) => record.addedNodes.forEach(scan)));
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => { mutations.disconnect(); reveal.disconnect(); };
  }, [location.pathname]);
  return (
    <>
      <ToastProvider>
        {showAuthTunnel && <LightTunnelBackdrop />}
        <AppProvider>
          <OAuthRedirectHandler />
          {!isAuthRoute && <Navbar />}
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<AuthLoginPage />} />
            <Route path="/signup" element={<AuthSignupPage />} />
            <Route path="/forgot-password" element={<AuthForgotPasswordPage />} />
            <Route path="/onboarding/identity" element={<IdentityOnboardingPage />} />
            <Route path="/onboarding/survey" element={<SurveyOnboardingPage />} />
            <Route path="/dashboard" element={<DashboardRedirect />} />
            <Route path="/app/student" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/profile" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/identity" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/visiting-card" element={<Navigate to="/app/student/visiting-card/overview" replace />} />
            <Route path="/app/student/visiting-card/overview" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/visiting-card/templates" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/visiting-card/studio/new" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/visiting-card/studio/:cardId" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/visiting-card/studio" element={<Navigate to="/app/student/visiting-card/overview" replace />} />
            <Route path="/app/student/analytics" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/website" element={<ProtectedDashboardRoute expectedRole="student" />} />
            <Route path="/app/student/website/preview" element={<ProtectedDashboardRoute expectedRole="student" />} />
            {['professional', 'freelancer', 'creator', 'business'].flatMap((role) => {
              const base = `/app/${role}`;
              const dashboard = <ProtectedDashboardRoute expectedRole={role} />;
              const cardsHome = <Navigate to={`${base}/visiting-card/overview`} replace />;
              return [
                <Route key={base} path={base} element={dashboard} />,
                <Route key={`${base}/profile`} path={`${base}/profile`} element={dashboard} />,
                <Route key={`${base}/identity`} path={`${base}/identity`} element={dashboard} />,
                <Route key={`${base}/visiting-card`} path={`${base}/visiting-card`} element={cardsHome} />,
                <Route key={`${base}/visiting-card/overview`} path={`${base}/visiting-card/overview`} element={dashboard} />,
                <Route key={`${base}/visiting-card/templates`} path={`${base}/visiting-card/templates`} element={dashboard} />,
                <Route key={`${base}/visiting-card/studio/new`} path={`${base}/visiting-card/studio/new`} element={dashboard} />,
                <Route key={`${base}/visiting-card/studio/:cardId`} path={`${base}/visiting-card/studio/:cardId`} element={dashboard} />,
                <Route key={`${base}/visiting-card/studio`} path={`${base}/visiting-card/studio`} element={cardsHome} />,
                <Route key={`${base}/analytics`} path={`${base}/analytics`} element={dashboard} />,
                <Route key={`${base}/website`} path={`${base}/website`} element={dashboard} />,
                <Route key={`${base}/website/preview`} path={`${base}/website/preview`} element={dashboard} />,
              ];
            })}
            <Route path="/card/:username" element={<PublicVisitingCard />} />
            <Route path="/v/:username" element={<PublicVisitingCard />} />
            <Route path="/:username" element={<PublicProfile />} />
            <Route path="/:username/:onevue" element={<PublicProfile />} />
          </Routes>

          {!isAuthRoute && <Footer />}
        </AppProvider>
      </ToastProvider>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <HashRouter><App /></HashRouter>
);
