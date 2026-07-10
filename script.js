/* ============================================
   DARK WORLD AIRWAYS — Deltarune Plane Tracker
   ============================================ */

(function () {
  'use strict';

  // --- Plane Data ---
  const planeData = {
    kris: {
      id: 'kris',
      name: 'KRIS-01  ✦  The Human',
      pilot: 'Kris Dreemurr',
      aircraft: 'SOUL Striker Mk.I',
      altitude: '35,000 ft (Dark World)',
      speed: '480 knots',
      heading: 'NE — 047°',
      status: '● IN FLIGHT',
      location: 'Over Castle Town',
      mission: 'Sealing the Dark Fountain',
      flavor: '* The plane flies silently. You feel a strange sense of determination.',
      themeClass: 'kris-theme',
    },
    ralsei: {
      id: 'ralsei',
      name: 'RALSEI-02  ✦  Prince of Darkness',
      pilot: 'Ralsei',
      aircraft: 'Scarfcloud Cruiser',
      altitude: '28,500 ft (Field of Hopes)',
      speed: '420 knots',
      heading: 'SW — 223°',
      status: '● IN FLIGHT',
      location: 'Near Field of Hopes & Dreams',
      mission: 'Delivering healing supplies',
      flavor: '* Ralsei waves from the cockpit. He baked cookies for the passengers.',
      themeClass: 'ralsei-theme',
    },
  };

  // --- Location list for proximity ---
  const locations = [
    { name: 'Castle Town', x: 0.15, y: 0.20 },
    { name: 'Cyber World', x: 0.70, y: 0.30 },
    { name: 'Card Kingdom', x: 0.40, y: 0.65 },
    { name: "Queen's Mansion", x: 0.85, y: 0.70 },
    { name: 'Field of Hopes & Dreams', x: 0.25, y: 0.80 },
  ];

  // --- DOM references ---
  const radarArea = document.getElementById('radar-area');
  const infoPanel = document.getElementById('info-panel');
  const infoClose = document.getElementById('info-close');
  const toast = document.getElementById('toast');
  const particlesContainer = document.getElementById('particles');

  const planeEls = {
    kris: document.getElementById('plane-kris'),
    ralsei: document.getElementById('plane-ralsei'),
  };

  // --- Initial plane positions (percentage of radar area) ---
  const planePositions = {
    kris: { x: 0.25, y: 0.30 },
    ralsei: { x: 0.65, y: 0.55 },
  };

  // --- State ---
  let dragState = null; // { planeKey, offsetX, offsetY }
  let currentInfoPlane = null;

  // --- Utilities ---
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function getRadarRect() {
    return radarArea.getBoundingClientRect();
  }

  function showToast(message, duration = 2200) {
    toast.textContent = message;
    toast.classList.remove('hidden');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.add('hidden'), duration);
  }

  // --- Particle System ---
  function createParticles() {
    const colors = ['#7b2d8e', '#b565d9', '#4a8aff', '#2ecc71', '#f5c542'];
    const count = 30;
    for (let i = 0; i < count; i++) {
      const p = document.createElement('div');
      p.classList.add('particle');
      const size = Math.random() * 3 + 1;
      const color = colors[Math.floor(Math.random() * colors.length)];
      p.style.width = size + 'px';
      p.style.height = size + 'px';
      p.style.background = color;
      p.style.boxShadow = `0 0 ${size * 2}px ${color}`;
      p.style.left = Math.random() * 100 + '%';
      p.style.top = Math.random() * 100 + 100 + '%';
      p.style.animationDuration = (Math.random() * 15 + 10) + 's';
      p.style.animationDelay = (Math.random() * 15) + 's';
      particlesContainer.appendChild(p);
    }
  }

  // --- Position Planes ---
  function positionPlane(planeKey) {
    const el = planeEls[planeKey];
    const pos = planePositions[planeKey];
    const rect = getRadarRect();
    const planeSize = el.offsetWidth || 60;
    const x = pos.x * rect.width - planeSize / 2;
    const y = pos.y * rect.height - planeSize / 2;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  }

  function positionAllPlanes() {
    positionPlane('kris');
    positionPlane('ralsei');
  }

  // --- Find nearest location ---
  function findNearestLocation(normX, normY) {
    let closest = locations[0];
    let closestDist = Infinity;
    for (const loc of locations) {
      const dx = normX - loc.x;
      const dy = normY - loc.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < closestDist) {
        closestDist = dist;
        closest = loc;
      }
    }
    return { location: closest, distance: closestDist };
  }

  // --- Compute heading from position ---
  function computeHeading(normX, normY) {
    // Simple compass based on position within the radar
    const cx = 0.5, cy = 0.5;
    const angle = Math.atan2(normX - cx, -(normY - cy)) * (180 / Math.PI);
    const deg = ((angle % 360) + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(deg / 45) % 8;
    return `${dirs[idx]} — ${Math.round(deg).toString().padStart(3, '0')}°`;
  }

  // --- Update plane data based on position ---
  function updatePlaneData(planeKey) {
    const pos = planePositions[planeKey];
    const data = planeData[planeKey];
    const nearest = findNearestLocation(pos.x, pos.y);

    if (nearest.distance < 0.12) {
      data.location = `At ${nearest.location.name}`;
    } else if (nearest.distance < 0.25) {
      data.location = `Near ${nearest.location.name}`;
    } else {
      data.location = `Over Dark World airspace`;
    }

    data.heading = computeHeading(pos.x, pos.y);

    // Fun altitude variation
    const alt = Math.round(25000 + pos.y * 15000);
    data.altitude = `${alt.toLocaleString()} ft`;

    // Speed variation
    const spd = Math.round(380 + Math.abs(pos.x - 0.5) * 200);
    data.speed = `${spd} knots`;
  }

  // --- Show Info Panel ---
  function showInfo(planeKey) {
    const data = planeData[planeKey];
    updatePlaneData(planeKey);
    currentInfoPlane = planeKey;

    document.getElementById('info-name').textContent = data.name;
    document.getElementById('info-name').className = 'info-name ' + data.themeClass;
    document.getElementById('info-pilot').textContent = data.pilot;
    document.getElementById('info-location').textContent = data.location;
    document.getElementById('info-altitude').textContent = data.altitude;
    document.getElementById('info-speed').textContent = data.speed;
    document.getElementById('info-heading').textContent = data.heading;
    document.getElementById('info-status').textContent = data.status;
    document.getElementById('info-mission').textContent = data.mission;
    document.getElementById('info-flavor').textContent = data.flavor;

    // Change soul color
    const soul = infoPanel.querySelector('.info-soul');
    soul.style.color = planeKey === 'kris' ? 'var(--yellow-soul)' : 'var(--green-ralsei)';
    soul.style.textShadow = planeKey === 'kris'
      ? '0 0 10px var(--yellow-soul)'
      : '0 0 10px var(--green-ralsei)';

    infoPanel.classList.remove('hidden');
    // Re-trigger animation
    infoPanel.style.animation = 'none';
    infoPanel.offsetHeight; // reflow
    infoPanel.style.animation = '';
  }

  function hideInfo() {
    infoPanel.classList.add('hidden');
    currentInfoPlane = null;
  }

  // --- Trail effect ---
  function spawnTrail(planeKey, x, y) {
    const trail = document.createElement('div');
    trail.className = 'trail-dot';
    const isKris = planeKey === 'kris';
    const color = isKris ? '#4a8aff' : '#2ecc71';
    trail.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: ${y}px;
      width: 4px;
      height: 4px;
      margin: -2px 0 0 -2px;
      border-radius: 50%;
      background: ${color};
      box-shadow: 0 0 6px ${color};
      pointer-events: none;
      z-index: 5;
      opacity: 0.7;
      transition: opacity 1.5s ease, transform 1.5s ease;
    `;
    radarArea.appendChild(trail);
    requestAnimationFrame(() => {
      trail.style.opacity = '0';
      trail.style.transform = 'scale(0.2)';
    });
    setTimeout(() => trail.remove(), 1600);
  }

  // --- Drag Handling ---
  function onPointerDown(e, planeKey) {
    e.preventDefault();
    const el = planeEls[planeKey];
    const rect = el.getBoundingClientRect();
    const radarRect = getRadarRect();

    dragState = {
      planeKey,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
    };

    el.classList.add('dragging');
    el.style.zIndex = 100;

    // If this is a quick click (mouseup fires shortly), we treat it as a click
    dragState._startX = e.clientX;
    dragState._startY = e.clientY;
    dragState._moved = false;
  }

  function onPointerMove(e) {
    if (!dragState) return;
    e.preventDefault();

    const { planeKey, offsetX, offsetY } = dragState;
    const el = planeEls[planeKey];
    const radarRect = getRadarRect();
    const planeSize = el.offsetWidth;

    // Check if we actually moved (for click detection)
    const dx = e.clientX - dragState._startX;
    const dy = e.clientY - dragState._startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragState._moved = true;
    }

    // Calculate new position relative to radar
    let newX = e.clientX - radarRect.left - offsetX;
    let newY = e.clientY - radarRect.top - offsetY;

    // Clamp within radar bounds
    newX = clamp(newX, 0, radarRect.width - planeSize);
    newY = clamp(newY, 0, radarRect.height - planeSize);

    el.style.left = newX + 'px';
    el.style.top = newY + 'px';

    // Update normalized position
    planePositions[planeKey].x = (newX + planeSize / 2) / radarRect.width;
    planePositions[planeKey].y = (newY + planeSize / 2) / radarRect.height;

    // Trail
    spawnTrail(planeKey, newX + planeSize / 2, newY + planeSize / 2);

    // Live update info panel if it's showing this plane
    if (currentInfoPlane === planeKey) {
      updatePlaneData(planeKey);
      const data = planeData[planeKey];
      document.getElementById('info-location').textContent = data.location;
      document.getElementById('info-altitude').textContent = data.altitude;
      document.getElementById('info-speed').textContent = data.speed;
      document.getElementById('info-heading').textContent = data.heading;
    }
  }

  function onPointerUp(e) {
    if (!dragState) return;

    const { planeKey, _moved } = dragState;
    const el = planeEls[planeKey];
    el.classList.remove('dragging');
    el.style.zIndex = 10;

    // If not moved much → treat as click → show info
    if (!_moved) {
      showInfo(planeKey);
      showToast(`* ${planeData[planeKey].pilot} selected!`);
    }

    dragState = null;
  }

  // --- Event Binding ---
  // Planes — pointer events
  Object.keys(planeEls).forEach((key) => {
    const el = planeEls[key];
    el.addEventListener('pointerdown', (e) => onPointerDown(e, key));
  });

  // Global move and up
  document.addEventListener('pointermove', onPointerMove);
  document.addEventListener('pointerup', onPointerUp);

  // Close info panel
  infoClose.addEventListener('click', hideInfo);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideInfo();
  });

  // Click on radar background closes info
  radarArea.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.plane')) {
      hideInfo();
    }
  });

  // Resize handling
  let resizeTimeout;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(positionAllPlanes, 100);
  });

  // --- Initialize ---
  function init() {
    createParticles();
    positionAllPlanes();
    showToast('* Welcome to the Dark World Airways!');
  }

  // Wait for fonts
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(init);
  } else {
    window.addEventListener('load', init);
  }

})();
