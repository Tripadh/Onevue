import * as THREE from 'three';

const globeReact = window.React;

/* Colours come from the live CSS custom properties so the globe always matches
   the active theme (Forest Black surfaces, Sapphire / soft-blue accent). */
function cssToken(name, fallback) {
  if (typeof window === 'undefined' || !window.getComputedStyle) return fallback;
  const v = window.getComputedStyle(document.documentElement).getPropertyValue('--' + name).trim();
  return v || fallback;
}

/* Canvas 2D needs literal colours: turn a hex token into rgba() at an alpha. */
function withAlpha(color, alpha) {
  const hex = String(color).trim().replace('#', '');
  const full = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return color;
  return 'rgba(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ', ' + alpha + ')';
}

function makeEarthTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const ocean = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  ocean.addColorStop(0, cssToken('bg-2', '#212F29'));
  ocean.addColorStop(.46, cssToken('bg-1', '#172520'));
  ocean.addColorStop(1, cssToken('bg-0', '#0B1A14'));
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // A compact equirectangular land mask keeps the globe self-contained and offline-ready.
  const continents = [
    [[-168,70],[-145,72],[-128,58],[-118,52],[-126,40],[-116,31],[-106,24],[-98,19],[-90,19],[-83,9],[-77,8],[-80,24],[-72,28],[-66,46],[-58,51],[-64,61],[-82,67],[-99,73],[-124,73]],
    [[-81,12],[-70,10],[-61,-1],[-51,-4],[-45,-15],[-50,-25],[-56,-34],[-67,-55],[-74,-47],[-76,-30],[-80,-8]],
    [[-11,36],[-9,51],[-4,58],[8,61],[18,55],[31,60],[39,54],[49,57],[58,52],[67,57],[79,52],[91,56],[105,51],[119,54],[132,48],[143,43],[151,50],[164,59],[178,55],[169,43],[155,37],[144,33],[135,25],[122,21],[116,8],[107,2],[100,11],[92,22],[79,8],[73,7],[69,24],[59,27],[50,40],[39,40],[29,35],[20,37],[12,35],[3,43],[-2,36]],
    [[-17,36],[1,37],[14,32],[26,31],[34,20],[42,12],[50,10],[44,-1],[41,-12],[34,-25],[26,-34],[17,-35],[12,-24],[7,-7],[1,5],[-8,5],[-16,15]],
    [[112,-11],[130,-10],[144,-15],[153,-27],[147,-39],[135,-44],[119,-35],[114,-24]],
    [[-53,60],[-42,63],[-20,75],[-26,82],[-47,82],[-59,73]],
    [[47,-13],[50,-17],[49,-25],[45,-24]],
    [[130,32],[139,35],[143,43],[138,45],[133,40]],
  ];
  const project = ([lon, lat]) => [(lon + 180) / 360 * canvas.width, (90 - lat) / 180 * canvas.height];
  const soft = cssToken('accent-text', '#7BA0D9');
  continents.forEach((shape, index) => {
    const points = shape.map(project);
    const land = ctx.createLinearGradient(0, points[0][1], 0, points[0][1] + 350);
    land.addColorStop(0, soft);
    land.addColorStop(.48, cssToken('primary', '#0F52BA'));
    land.addColorStop(1, cssToken('primary-lo', '#0E4188'));
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    ctx.fillStyle = land;
    ctx.shadowColor = withAlpha(soft, .48);
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = withAlpha(soft, index % 2 ? .68 : .62);
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Low-contrast latitude/longitude lines give the surface detail without clutter.
  ctx.strokeStyle = withAlpha(soft, .16);
  ctx.lineWidth = 1;
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = (90 - lat) / 180 * canvas.height;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const x = (lon + 180) / 360 * canvas.width;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }

  const cities = [[-122,37],[ -74,41],[-.1,51],[2.35,48],[12.5,41],[28.9,41],[31.2,30],[55.3,25],[72.9,19],[77.2,28],[103.8,1.3],[116.4,39],[121.5,31],[139.7,35],[-46.6,-23],[151.2,-33]];
  cities.forEach(([lon, lat], index) => {
    const [x, y] = project([lon, lat]);
    const radius = index % 4 === 0 ? 13 : 8;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
    glow.addColorStop(0, withAlpha(cssToken('text-1', '#FFFFFF'), .98));
    glow.addColorStop(.18, withAlpha(soft, .78));
    glow.addColorStop(1, withAlpha(soft, 0));
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function globePoint(lon, lat, radius = 1.205) {
  const longitude = THREE.MathUtils.degToRad(lon);
  const latitude = THREE.MathUtils.degToRad(lat);
  return new THREE.Vector3(
    -radius * Math.cos(latitude) * Math.sin(longitude),
    radius * Math.sin(latitude),
    radius * Math.cos(latitude) * Math.cos(longitude),
  );
}

function IdentityGlobe() {
  const canvasRef = globeReact.useRef(null);
  const [fallback, setFallback] = globeReact.useState(false);

  globeReact.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let renderer;
    let frame = 0;
    let alive = true;
    let resizeObserver;
    let staticRendered = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, .1, 30);
    camera.position.set(0, .08, 4.55);
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch (_) {
      setFallback(true);
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setClearColor(cssToken('bg-0', '#0B1A14'), 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.32;

    const globeGroup = new THREE.Group();
    globeGroup.rotation.y = -0.72;
    scene.add(globeGroup);
    const earthTexture = makeEarthTexture();
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1.16, 80, 64),
      new THREE.MeshPhongMaterial({ map: earthTexture, color: cssToken('text-1', '#FFFFFF'), specular: cssToken('accent-text', '#7BA0D9'), shininess: 28, emissive: cssToken('bg-1', '#172520'), emissiveIntensity: .34 }),
    );
    globeGroup.add(earth);

    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.19, 64, 48),
      new THREE.MeshBasicMaterial({ color: cssToken('primary', '#0F52BA'), transparent: true, opacity: .13, side: THREE.BackSide, blending: THREE.AdditiveBlending }),
    );
    globeGroup.add(atmosphere);
    scene.add(new THREE.AmbientLight(cssToken('accent-text', '#7BA0D9'), 1.25));
    const keyLight = new THREE.DirectionalLight(cssToken('text-1', '#FFFFFF'), 2.3);
    keyLight.position.set(-3, 2.4, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(cssToken('primary', '#0F52BA'), 34, 8, 2);
    rimLight.position.set(2.2, -.7, -1.8);
    scene.add(rimLight);

    const routes = [[-122,37,-.1,51],[-.1,51,72.9,19],[72.9,19,103.8,1.3],[40.7,-74,12.5,41],[31.2,30,77.2,28],[139.7,35,151.2,-33]];
    routes.forEach(([lonA, latA, lonB, latB], index) => {
      const start = globePoint(lonA, latA);
      const end = globePoint(lonB, latB);
      const middle = start.clone().add(end).multiplyScalar(.5).normalize().multiplyScalar(1.43 + (index % 3) * .06);
      const curve = new THREE.QuadraticBezierCurve3(start, middle, end);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(56));
      const material = new THREE.LineBasicMaterial({ color: index % 2 ? cssToken('accent-text', '#7BA0D9') : cssToken('text-1', '#FFFFFF'), transparent: true, opacity: .76, blending: THREE.AdditiveBlending });
      globeGroup.add(new THREE.Line(geometry, material));
    });
    const nodes = [[-122,37],[-74,41],[-.1,51],[2.35,48],[31.2,30],[55.3,25],[72.9,19],[77.2,28],[103.8,1.3],[116.4,39],[139.7,35],[151.2,-33]];
    const nodeGeometry = new THREE.SphereGeometry(.021, 10, 8);
    nodes.forEach(([lon, lat], index) => {
      const node = new THREE.Mesh(nodeGeometry, new THREE.MeshBasicMaterial({ color: index % 3 === 0 ? cssToken('text-1', '#FFFFFF') : cssToken('accent-text', '#7BA0D9') }));
      node.position.copy(globePoint(lon, lat, 1.215));
      globeGroup.add(node);
    });
    const orbitMaterial = new THREE.LineBasicMaterial({ color: cssToken('accent-text', '#7BA0D9'), transparent: true, opacity: .42 });
    [-.18,.2].forEach((tilt, index) => {
      const points = [];
      for (let i = 0; i <= 160; i++) {
        const angle = i / 160 * Math.PI * 2;
        const point = new THREE.Vector3(Math.cos(angle) * (1.38 + index * .13), Math.sin(angle) * .2, Math.sin(angle) * (1.38 + index * .13));
        point.applyEuler(new THREE.Euler(tilt + index * .36, index * .52, -.38));
        points.push(point);
      }
      globeGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), orbitMaterial.clone()));
    });

    const resize = () => {
      if (!alive) return;
      const bounds = canvas.parentElement.getBoundingClientRect();
      const width = Math.max(1, bounds.width);
      const height = Math.max(1, bounds.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.position.z = width < 520 ? 4.9 : 4.55;
      camera.updateProjectionMatrix();
      if (reducedMotion) { renderer.render(scene, camera); staticRendered = true; }
    };
    const render = () => {
      if (!alive) return;
      if (!reducedMotion && document.visibilityState === 'visible') {
        globeGroup.rotation.y += .0018;
        globeGroup.rotation.x = Math.sin(performance.now() * .00017) * .045;
      }
      renderer.render(scene, camera);
      if (!reducedMotion) frame = window.requestAnimationFrame(render);
      else if (!staticRendered) staticRendered = true;
    };
    resize();
    render();
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas.parentElement);
    document.addEventListener('visibilitychange', render);
    return () => {
      alive = false;
      window.cancelAnimationFrame(frame);
      resizeObserver?.disconnect();
      document.removeEventListener('visibilitychange', render);
      earth.geometry.dispose(); earth.material.dispose(); earthTexture.dispose();
      atmosphere.geometry.dispose(); atmosphere.material.dispose();
      scene.traverse(object => {
        if (object.isLine) { object.geometry.dispose(); object.material.dispose(); }
        if (object.isMesh && object !== earth && object !== atmosphere) { object.geometry.dispose(); object.material.dispose(); }
      });
      renderer.dispose();
    };
  }, []);

  return <div className={`identity-live-globe${fallback ? ' is-fallback' : ''}`} aria-hidden="true">
    <canvas ref={canvasRef} className="identity-live-globe-canvas" />
    {fallback && <div className="identity-live-globe-fallback"><span /><i /><i /><i /></div>}
  </div>;
}

window.IdentityGlobe = IdentityGlobe;
export default IdentityGlobe;
