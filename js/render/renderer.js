/* Dungeons and Degenerates — js/render/renderer.js
 * World renderer (ARCHITECTURE §7.2). DPR-aware full-window canvas + rAF loop, camera (pan / zoom / fit /
 * gentle follow), picking, and every world layer: theme backdrop + ambient particles, terrain blocks (cached
 * per-terrain top textures, elevation side faces, animated liquids), surfaces, overlay highlights (incl. v2 threat
 * shading and one enemy's reach), boss WIND-UPS (red pulsing hatch, ⏳ label + damage badges; shown in step with FX
 * playback), objects, units (DD.Sprites with a fallback figure, the acting unit's turn ring), HP/Block/status/AP
 * widgets, occlusion silhouettes, light glows, then the DD.FXRender world + screen layers.
 * Scenes: 'combat' | 'title' | 'gallery' | 'none'.
 * Reads DD.Combat.state (or DD.Render.stateOverride) and DD.Render.overlay; never mutates game state.
 * World drawing happens in world px (ctx transform = camera); widgets are drawn in screen px.
 * Map rotation (purely visual): everything world-side is drawn through the current DD.Iso view (the battlefield's yaw;
 * yaw 0 is the classic view and pixel-identical to the pre-rotation renderer). Painter's order = depth groups
 * (DD.Iso.depth), picking = view rays through tile columns, faces / contact shadows / rims follow the visible sides,
 * textures are baked per yaw, content ground painters are warped onto the rotated tile, billboards stay upright.
 * N / W border walls sink and border props fade as those borders turn toward the camera (never at yaw 0). The live
 * yaw (getYaw / setYaw / rotateBy / turn / resetView / rotate drags; turns ease over 250 ms) keeps the board-area
 * centre's ground point in place, is announced as 'render:view' { yaw, moving } and remembered in settings.viewYaw;
 * debug param rot=<deg>. While the view turns, frames draw at a cheaper level of detail (texture bake buckets,
 * half-resolution silhouettes); exact bakes follow under a per-frame budget once it settles, and a Q / R / Home turn
 * bakes the view it lands on while it animates. Built-in blocks (and content objects with def.yawAware) turn with the
 * board through the yawAware painter; other object painters are billboards.
 * V3: act-4 theme looks (bg, tint, walls, the DM's table overhead), ambients pollen / stars / notes (unknown kinds fall
 * back), content zones from state.data.zones (E8: tinted tiles, a chest-height line, a label; nothing when absent) and
 * the 17th campfire seat. h19: seats for the 18th to 20th heroes (each hero keyed to the seat at his display-order
 * index).
 */
(function () {
  'use strict';
  const DD = window.DD;
  const U = DD.util;
  const Iso = DD.Iso;

  const HW = 32, HH = 16, STEP = 16;
  const TAU = Math.PI * 2;
  const FONT = '"Trebuchet MS", Verdana, Arial, sans-serif';
  const SLAB = 1.25;            // board slab thickness below h = 0 (levels)
  const MIN_ZOOM = 0.4, MAX_ZOOM = 2.75;
  const HUD_MARGIN = { left: 230, bottom: 250, top: 60, right: 24 };
  const TEX_PAD = 3;            // world px of padding around cached tile textures

  // ---- theme looks (fallbacks when DD.Themes lacks bg/ambient) ----------------------------------------
  const THEME_LOOK = {
    cellar: { bg: ['#2b1d15', '#0c0705'], ambient: 'dust', tint: '#ffb35a' },
    sewer: { bg: ['#14251f', '#050a08'], ambient: 'spores', tint: '#8fd16a' },
    warren: { bg: ['#2b1e12', '#0a0604'], ambient: 'spores', tint: '#d8b36a' },
    hauntwood: { bg: ['#1a2333', '#05070c'], ambient: 'fog', tint: '#9fb6e8' },
    academy: { bg: ['#221a36', '#07050e'], ambient: 'dust', tint: '#c3a6ff' },
    graveyard: { bg: ['#1c222b', '#06070a'], ambient: 'fog', tint: '#b8c6d8' },
    hellscape: { bg: ['#3e130f', '#0e0303'], ambient: 'embers', tint: '#ff7a3a' },
    hoard: { bg: ['#36280f', '#0d0903'], ambient: 'dust', tint: '#ffd36a' },
    dm_table: { bg: ['#2c2019', '#0a0705'], ambient: 'dust', tint: '#ffcf8a' },
    title: { bg: ['#1b2440', '#06070f'], ambient: 'fireflies', tint: '#ffb35a' },
    // V3 act IV "Under the Table" (plan §6.3). Extras: ambientColor (recolours the ambient kind of this look only),
    // backdrop ('table': the underside of the DM's table across the top of the screen; 'table_far': far overhead)
    a4_conservatory: { bg: ['#18321f', '#050b07'], ambient: 'pollen', tint: '#b6e07a' },
    a4_lair: { bg: ['#1c0f28', '#06030a'], ambient: 'embers', tint: '#b98cff' },
    a4_observatory: { bg: ['#0e1240', '#02030a'], ambient: 'stars', tint: '#a8c8ff' },
    a4_cottage: { bg: ['#1d2a1a', '#070a06'], ambient: 'fog', ambientColor: '#a6d08e', tint: '#c6e28a' },
    a4_barn: { bg: ['#2a1210', '#070302'], ambient: 'dust', ambientColor: '#ffd98a', tint: '#ffbf6a', backdrop: 'table_far' },
    a4_underfloor: { bg: ['#2a1a10', '#070403'], ambient: 'dust', tint: '#ffcf6a', backdrop: 'table' },
  };
  const DEFAULT_LOOK = { bg: ['#221a22', '#08060a'], ambient: 'dust', tint: '#ffd9a0' };
  // an ambient kind this renderer doesn't draw falls back to the theme's ambientFallback, else this, else dust
  const AMBIENT_FALLBACK = { pollen: 'fireflies', stars: 'dust', notes: 'dust' };

  // Wall looks per theme (the canonical 'wall' terrain is themed; content walls use their own colors).
  const WALLS = {
    default: { top: '#8a8580', left: '#6c6762', right: '#57534f', mortar: '#3b3835', face: 'brick' },
    cellar: { top: '#8e7c66', left: '#705f4c', right: '#5b4d3d', mortar: '#3a3027', face: 'brick' },
    sewer: { top: '#6f7e6b', left: '#56644f', right: '#475342', mortar: '#2b3428', face: 'brick', slime: '#86c443' },
    warren: { top: '#806446', left: '#664d34', right: '#533e29', mortar: '#3c2b1b', face: 'earth', roots: '#3e2a1a' },
    hauntwood: { top: '#5f675a', left: '#485044', right: '#3b4137', mortar: '#262b23', face: 'brick', moss: '#4f7a3a' },
    academy: { top: '#736c89', left: '#59536e', right: '#48435a', mortar: '#2f2b3b', face: 'brick', trim: '#b9a2e8' },
    graveyard: { top: '#7d7e85', left: '#616269', right: '#4f5056', mortar: '#34353a', face: 'brick', moss: '#5c7347' },
    hellscape: { top: '#3f2c30', left: '#2e1f23', right: '#23171a', mortar: '#140c0e', face: 'obsidian', glow: '#ff6a1a' },
    hoard: { top: '#e2dcd2', left: '#c4bcb0', right: '#a89f93', mortar: '#8a8276', face: 'marble', trim: '#e3b341' },
    dm_table: { top: '#7c3030', left: '#5f2525', right: '#4c1e1e', mortar: '#ece2c6', face: 'books' },
    title: { top: '#7f7a70', left: '#625e56', right: '#504c46', mortar: '#34312c', face: 'brick', moss: '#4f7a3a' },
    // V3 act IV: a greenhouse's brass-trimmed low wall gone mossy · black marble with League-green trim · white
    // marble with gold star-chart trim · gingerbread with icing for mortar · barn-red boards · the DM's walnut
    a4_conservatory: { top: '#8c9a8a', left: '#6d7b6b', right: '#5a6658', mortar: '#3a4538', face: 'brick', trim: '#c9a24a', moss: '#4f7a3a' },
    a4_lair: { top: '#33293d', left: '#261e2e', right: '#1d1724', mortar: '#0f0b14', face: 'marble', trim: '#9be22d' },
    a4_observatory: { top: '#e4e2ee', left: '#c3c1d0', right: '#a8a6b8', mortar: '#8a889a', face: 'marble', trim: '#e3b341' },
    a4_cottage: { top: '#b57a42', left: '#956232', right: '#7b5029', mortar: '#f6efe2', face: 'brick', trim: '#f2a9c0' },
    a4_barn: { top: '#93402f', left: '#7c3224', right: '#65281c', mortar: '#2a120c', face: 'wood', trim: '#ece2cc' },
    a4_underfloor: { top: '#5a3a24', left: '#462d1b', right: '#382415', mortar: '#1a0f08', face: 'wood' },
  };

  // ---- canonical terrain looks (ARCHITECTURE §3.7). side: face style; tex: cached top painter ----------
  const TERRAIN = {
    stone: { top: '#7c808b', left: '#5d616b', right: '#4b4e57', side: 'stone', tex: 'stone', flip: true },
    cobble: { top: '#5a534b', left: '#5f584f', right: '#4c463f', side: 'stone', tex: 'cobble', flip: true, stone: '#8a8174' },
    dirt: { top: '#87613f', left: '#6b4b30', right: '#573d27', side: 'earth', tex: 'dirt', flip: true },
    grass: { top: '#5a9341', left: '#6b4b30', right: '#573d27', side: 'earth', lip: '#4c8437', tex: 'grass', flip: true },
    wood: { top: '#9b6b3d', left: '#77522e', right: '#614226', side: 'wood', tex: 'wood' },
    sand: { top: '#d5b87b', left: '#b2955b', right: '#977b49', side: 'earth', tex: 'sand', flip: true },
    moss: { top: '#4f7444', left: '#5d5b49', right: '#4b493a', side: 'stone', lip: '#476b3c', tex: 'moss', flip: true },
    crypt: { top: '#5f5c6a', left: '#484551', right: '#393742', side: 'stone', tex: 'crypt' },
    obsidian: { top: '#2f2634', left: '#231c27', right: '#1b151e', side: 'obsidian', tex: 'obsidian', flip: true },
    felt: { top: '#2f7e50', left: '#5b3b23', right: '#492f1c', side: 'table', tex: 'felt', flip: true },
    paper: { top: '#f0eadb', left: '#dcd4bb', right: '#c6bda1', side: 'paper', tex: 'paper' },
    gold: { top: '#b88a26', left: '#9b7521', right: '#806019', side: 'gold', tex: 'gold', flip: true },
    carpet: { top: '#8f2c3c', left: '#5f4b3b', right: '#4e3d30', side: 'stone', tex: 'carpet' },
    grate: { top: '#15191c', left: '#4b5057', right: '#3c4046', side: 'metal', tex: 'grate' },
    marble: { top: '#e3ded6', left: '#c0b9af', right: '#a69f95', side: 'marble', tex: 'marble', flip: true },
    wall: { top: '#8a8580', left: '#6c6762', right: '#57534f', side: 'brick', tex: 'wallcap', wall: true, tall: 1.5 },
    pit: { top: '#0d090b', left: '#3b3137', right: '#2d262b', side: 'stone', pit: true },
    water: { top: '#2e7ea6', left: '#5d616b', right: '#4b4e57', side: 'stone', tex: 'water', liquid: 'water', flip: true },
    deep_water: { top: '#1b4b82', left: '#4b4e57', right: '#3c3f47', side: 'stone', tex: 'deep', liquid: 'deep', flip: true },
    lava: { top: '#ff6a1f', left: '#3b2523', right: '#2d1b1a', side: 'lava', tex: 'lava', liquid: 'lava', flip: true },
    mud: { top: '#644732', left: '#5b4131', right: '#4b3527', side: 'earth', tex: 'mud', flip: true },
    ice: { top: '#c3e8f3', left: '#91c4d7', right: '#78afc4', side: 'ice', tex: 'ice', flip: true },
    rubble: { top: '#7e7469', left: '#60584f', right: '#4d4740', side: 'stone', tex: 'rubble', flip: true },
    bridge: { top: '#1d1512', left: '#6f4b2b', right: '#5b3d23', side: 'wood', tex: 'bridge' },
  };

  // ---- shared module state -----------------------------------------------------------------------------
  let canvas = null, ctx = null;
  let W = 1280, H = 720, DPR = 1;
  let time = 0;                   // seconds since init (animation clock)
  let running = false, rafId = 0, lastTs = 0;
  let scene = 'none';
  let lastStateRef = null;        // detects a new combat (auto-fit)
  let userMoved = false;          // camera moved by the player since the last fit
  let zoomAnchor = null;          // { sx, sy, wx, wy } keeps a world point under the cursor while zooming
  let camEase = null;             // { tau, until } a slower camera ease while it follows the acting unit (R.follow)
  let renderErrorShown = {};
  let liveYaw = 0;                // the battlefield's view yaw in degrees (rotation plan §2.2; 0 = the classic view)
  let lodOff = false;             // offscreen renders (renderTo) always draw at full detail
  let offscreen = 0;              // > 0 while renderTo draws (hudMargins(w, h, { live: false }))
  /** Cheaper level of detail while the view turns (texture bake buckets, half-res silhouettes); live frames only. */
  function viewMoving() { return !lodOff && isViewMoving(); }
  const camera = { x: 0, y: 0, zoom: 1 };
  const camTarget = { x: 0, y: 0, zoom: 1 };
  const brokenPainters = {};      // def ids whose custom painter threw once -> default painter
  const sceneHandlers = {};       // registerScene(id, { draw(view), enter(), leave() })

  // ---- tiny helpers -------------------------------------------------------------------------------------
  // Ground helpers follow the current view (DD.Iso.view(): the live yaw, or the yaw a bake / renderTo runs under).
  // HW / HH stay the yaw-0 footprint units; V.hx / V.hy are the rotated quad's screen half-extents.
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rgba(c, a) { return U.rgba(c, a); }
  function shade(c, a) { return U.shade(c, a); }
  /** Ground offset (u along +x, v along +y, in tiles) -> tile-local px at the current view. */
  function P(u, v) {
    const V = Iso.view();
    return V.legacy ? [(u - v) * HW, (u + v) * HH] : [V.ax * u + V.bx * v, V.ay * u + V.by * v];
  }
  /** The yaw-0 offset (billboards keep the classic look at every yaw). */
  function P0(u, v) { return [(u - v) * HW, (u + v) * HH]; }
  function pulse(speed, phase) { return 0.5 + 0.5 * Math.sin(time * speed + (phase || 0)); }
  /** Colour between a (t = 0) and b (t = 1); returns a / b themselves at the ends (quarter views stay exact). */
  function mix(a, b, t) {
    if (t <= 0) return a;
    if (t >= 1) return b;
    const A = U.parseColor(a), B = U.parseColor(b);
    if (!A || !B) return t < 0.5 ? a : b;
    const m = function (k) { return Math.round(A[k] + (B[k] - A[k]) * t); };
    return 'rgb(' + m('r') + ',' + m('g') + ',' + m('b') + ')';
  }

  /** Run fn in uv space of a tile (origin = tile top center): rects become the tile quad, circles flat ellipses. */
  function inUV(c, fn) {
    const V = Iso.view();
    c.save();
    c.transform(V.ax, V.ay, V.bx, V.by, 0, 0);
    fn();
    c.restore();
  }
  function uvSeg(c, u1, v1, u2, v2) {
    const a = P(u1, v1), b = P(u2, v2);
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
  }
  /** A ground square of the current view (the tile quad scaled like a (hw, hh) diamond). */
  function diamond(c, cx, cy, hw, hh) { Iso.quadPath(c, cx, cy, hw, hh); }
  function fillDiamond(c, cx, cy, color, hw, hh) {
    c.beginPath(); diamond(c, cx, cy, hw || HW, hh || HH); c.fillStyle = color; c.fill();
  }
  /** Points [[x, y], ...] offset by (cx, cy) and scaled by k as an open subpath. */
  function chainPath(c, pts, cx, cy, k) {
    for (let i = 0; i < pts.length; i++) {
      const x = cx + pts[i][0] * k, y = cy + pts[i][1] * k;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
  }

  /** Byte-capped LRU of canvases (texture bakes, face images): a hit moves the entry to the back. */
  function canvasLru(maxBytes, onEvict) {
    const map = new Map();
    let bytes = 0;
    const size = function (cv) { return cv.width * cv.height * 4; };
    return {
      get: function (k) { const v = map.get(k); if (v) { map.delete(k); map.set(k, v); } return v; },
      has: function (k) { return map.has(k); },
      set: function (k, cv) {
        if (map.has(k)) bytes -= size(map.get(k));
        map.delete(k); map.set(k, cv); bytes += size(cv);
        while (bytes > maxBytes && map.size > 1) {
          const old = map.keys().next().value, ov = map.get(old);
          map.delete(old); bytes -= size(ov);
          if (onEvict) onEvict(old);
        }
      },
      clear: function () { map.clear(); bytes = 0; },
      get size() { return map.size; },
      get bytes() { return bytes; },
    };
  }
  /**
   * Rotation counters for tests / perf runs (DD.Render._rot): warped draws, bakes, budget fallbacks, and budgetMax = the
   * most budgeted (odd-angle) bake painting one frame did, in ms; prefetched = bakes done ahead for a turn's target.
   */
  // silPaints: silhouettes painted (exact or kept repaints) · silKept: kept ones reused · bodyPaints: turning-view bodies painted
  const ROT = { warpDraws: 0, texBakes: 0, faceBakes: 0, fallbacks: 0, texMs: 0, budgetMax: 0, prefetched: 0, silPaints: 0, silKept: 0, bodyPaints: 0 };
  /** Times texture bakes (tests swap in a fake clock: the harness clock is virtual). */
  let bakeClock = function () { return performance.now(); };

  /** Report a renderer failure once per message (keeps the rAF loop alive). */
  function renderError(label, err) {
    const msg = label + ': ' + (err && err.message ? err.message : err);
    if (renderErrorShown[msg]) return;
    renderErrorShown[msg] = true;
    DD.warn('Error in render ' + msg + (err && err.stack ? '\n' + err.stack : ''));
  }

  /** Call a content painter safely; a painter that throws once is disabled (falls back to the default). */
  function safePaint(key, label, fn, thisArg, args) {
    if (brokenPainters[key]) return false;
    let ok = true;
    DD.safe(label, function () {
      try { fn.apply(thisArg, args); } catch (e) { ok = false; brokenPainters[key] = true; throw e; }
    });
    return ok;
  }

  function settings() {
    const m = DD.Meta && DD.Meta.data;
    return (m && m.settings) || {};
  }

  function themeLook(theme) {
    const base = THEME_LOOK[theme] || DEFAULT_LOOK;
    const def = DD.Themes && DD.Themes[theme];
    const bg = def && def.bg && def.bg.top ? [def.bg.top, def.bg.bottom || base.bg[1]] : base.bg;
    const asked = def && def.ambient !== undefined ? def.ambient : base.ambient;
    const ambient = ambientKind(asked, def && def.ambientFallback);
    // a look's ambientColor belongs to its own ambient kind (a theme def may bring its own)
    const ambientColor = (def && def.ambientColor) || (ambient === base.ambient ? base.ambientColor : null) || null;
    const backdrop = def && def.backdrop !== undefined ? def.backdrop : base.backdrop || null;
    return { id: theme, bg: bg, ambient: ambient, ambientColor: ambientColor, backdrop: backdrop, tint: base.tint, wall: WALLS[theme] || WALLS.default };
  }
  /** The ambient kind actually drawn: a known kind, else the theme's fallback, else the kind's own fallback, else dust. */
  function ambientKind(kind, fallback) {
    if (!kind) return null;
    if (AMBIENT_N[kind]) return kind;
    if (fallback && AMBIENT_N[fallback]) return fallback;
    const f = AMBIENT_FALLBACK[kind];
    return f && AMBIENT_N[f] ? f : 'dust';
  }

  // ---- glyph cache (emoji / short labels rendered once per size) -----------------------------------------
  const glyphs = new Map();
  function glyph(str, px) {
    px = Math.max(6, Math.round(px));
    const key = str + '|' + px;
    let cv = glyphs.get(key);
    if (cv) return cv;
    if (glyphs.size > 600) glyphs.clear();
    cv = document.createElement('canvas');
    const s = Math.ceil(px * 1.5);
    cv.width = s; cv.height = s;
    const c = cv.getContext('2d');
    c.font = px + 'px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.fillText(str, s / 2, s / 2 + px * 0.06);
    glyphs.set(key, cv);
    return cv;
  }
  /** Draw a cached glyph centered at (x, y) with a CSS-px size (screen space). */
  function drawGlyph(c, str, x, y, size) {
    if (!str) return;
    const cv = glyph(String(str), size * DPR);
    const s = cv.width / DPR;
    c.drawImage(cv, x - s / 2, y - s / 2, s, s);
  }

  /** Outlined text in screen space. */
  function label(c, str, x, y, size, color, opts) {
    opts = opts || {};
    c.font = (opts.weight || 'bold') + ' ' + size + 'px ' + (opts.font || FONT);
    c.textAlign = opts.align || 'center';
    c.textBaseline = opts.baseline || 'middle';
    if (opts.stroke !== false) {
      c.lineJoin = 'round';
      c.lineWidth = opts.strokeWidth || Math.max(2, size * 0.28);
      c.strokeStyle = opts.stroke || 'rgba(12,6,8,0.92)';
      c.strokeText(str, x, y);
    }
    c.fillStyle = color || '#ffffff';
    c.fillText(str, x, y);
  }

  function roundRect(c, x, y, w, h, r) { Iso.roundRectPath(c, x, y, w, h, r); }

  // ======================================================================================================
  // Terrain styles + cached top textures
  // ======================================================================================================
  const styleCache = new Map();

  /** Look of a terrain id (canonical table, themed walls, or the def's colors for content terrain). */
  function terrainStyle(id, theme) {
    const key = id === 'wall' ? 'wall|' + theme : id;
    let s = styleCache.get(key);
    if (s) return s;
    const def = DD.getTerrain ? DD.getTerrain(id) : null;
    const canon = TERRAIN[id];
    if (canon) {
      s = Object.assign({}, canon);
      if (canon.wall) {
        const wl = WALLS[theme] || WALLS.default;
        s.top = wl.top; s.left = wl.left; s.right = wl.right; s.side = wl.face; s.wallLook = wl;
        s.tall = def && def.tall > 0 ? def.tall : canon.tall;
      }
    } else {
      const col = (def && def.colors) || {};
      const top = col.top || (def && def.color) || '#7a7470';
      s = {
        top: top, left: col.left || shade(top, -0.22), right: col.right || shade(top, -0.38),
        side: 'plain', tex: def && def.liquid ? 'liquid' : 'generic', flip: true,
        pit: !!(def && def.pit), liquid: (def && def.liquid) || null, tall: (def && def.tall) || 0,
      };
      s.wall = s.tall >= 1;
      if (s.wall) s.wallLook = { top: s.top, left: s.left, right: s.right, mortar: shade(s.left, -0.35), face: 'brick' };
    }
    s.id = id;
    s.key = key;
    s.def = def;
    s.levels = Iso.levels(s.tall || 0);
    styleCache.set(key, s);
    return s;
  }

  function texScale(zoom) {
    const z = zoom * DPR;
    return z <= 0.6 ? 0.6 : z <= 1 ? 1 : z <= 1.5 ? 1.5 : z <= 2 ? 2 : z <= 3 ? 3 : 4;
  }
  // Top textures are baked per view yaw (painted under Iso.withYaw: floor art turns with the floor, tufts / coins
  // stay upright). texYaws: base key -> yaws baked so far (the nearest-bake fallback when the frame budget is spent).
  const texYaws = new Map();
  /** Yaw of a view key ('q1' -> 90, 'y30.000' -> 30). */
  function keyYaw(vk) { return vk.charAt(0) === 'q' ? +vk.slice(1) * 90 : +vk.slice(1); }
  const texCache = canvasLru(32 << 20, function (key) {
    const cut = key.lastIndexOf('~');
    const set = texYaws.get(cut < 0 ? key : key.slice(0, cut));
    if (set) set.delete(cut < 0 ? 0 : keyYaw(key.slice(cut + 1)));
  });
  const UPRIGHT_TEX = { grass: 1, gold: 1, rubble: 1 };   // painters that add upright details (re-baked per yaw)
  const TEX_BUDGET_MS = 2.5;
  let texBudget = Infinity;      // ms of budgeted bake painting left in this frame (offscreen renders: unlimited)
  let frameBakeMs = 0;           // budgeted bake painting done in this frame so far (ROT.budgetMax)
  /** A new frame's bake budget (live frames) or none (offscreen renders bake everything at once). */
  function resetBakeBudget(ms) { texBudget = ms; frameBakeMs = 0; }
  function texBase(style, variant, S, grid) { return style.key + '#' + variant + '@' + S + (grid ? 'g' : ''); }
  function texKey(base, BV) { return BV.legacy ? base : base + '~' + BV.key; }
  function topTexture(style, variant, S, grid, bakeYaw) {
    const BV = Iso.makeView(bakeYaw || 0);
    const base = texBase(style, variant, S, grid), key = texKey(base, BV);
    let cv = texCache.get(key);
    if (cv) return cv;
    const t0 = bakeClock();
    cv = document.createElement('canvas');
    cv.width = Math.ceil((HW + TEX_PAD) * 2 * S);
    cv.height = Math.ceil((HH + TEX_PAD) * 2 * S);
    const c = cv.getContext('2d');
    c.setTransform(S, 0, 0, S, (HW + TEX_PAD) * S, (HH + TEX_PAD) * S);
    Iso.withYaw(BV, function () { paintTop(c, style, variant, grid); });
    texCache.set(key, cv);
    let set = texYaws.get(base);
    if (!set) texYaws.set(base, set = new Set());
    set.add(BV.yaw);
    const ms = bakeClock() - t0;
    ROT.texBakes++; ROT.texMs += ms;
    if (BV.quarter < 0) {
      // odd-angle bakes share the frame's budget; quarter sets are mandatory (once per quarter)
      texBudget -= ms;
      frameBakeMs += ms;
      if (frameBakeMs > ROT.budgetMax) ROT.budgetMax = frameBakeMs;
    }
    return cv;
  }
  function yawGap(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
  /**
   * The yaw to draw a top texture from for target yaw `target` (rotation plan R9): a quarter view bakes on demand;
   * a settled odd angle bakes at 0.1 deg ("budgeted": while the frame's bake budget lasts; otherwise the nearest
   * cached bake within 15 deg, else the quarter). While the view turns, upright styles (tufts, coins) use budgeted
   * 7.5 deg buckets (they lean at most 7.5 deg) and flat styles the nearest quarter's set (drawn through the exact
   * residual warp); the exact bakes follow once it settles.
   */
  function bakeYawFor(s, variant, S, grid, target) {
    if (target % 90 === 0) return target;   // quarter views (their yaws are exact multiples of 90)
    let want;
    if (!viewMoving()) want = Iso.normYaw(Math.round(target * 10) / 10);
    else if (UPRIGHT_TEX[s.tex]) want = Iso.normYaw(Math.round(target / 7.5) * 7.5);
    else return Iso.normYaw(Math.round(target / 90) * 90);
    const base = texBase(s, variant, S, grid);
    if (texBudget > 0 || texCache.has(texKey(base, Iso.makeView(want)))) return want;
    ROT.fallbacks++;
    let best = null, gap = 15 + 1e-9;
    const set = texYaws.get(base);
    if (set) set.forEach(function (y) { const g = yawGap(y, target); if (g <= gap) { gap = g; best = y; } });
    return best !== null ? best : Iso.normYaw(Math.round(target / 90) * 90);
  }

  /**
   * Prefetch (rotation plan C7.4): while a Q / R / Home / snap turn animates, the frame's leftover bake budget paints
   * the textures and faces of the view it will land on, so the landing frame has nothing left to bake.
   */
  function prefetchYaw() {
    return yawAnim && viewMoving() && texBudget > 0 ? Iso.normYaw(Math.round(yawAnim.to * 10) / 10) : null;
  }
  function spendBake(t0) {
    const ms = bakeClock() - t0;
    texBudget -= ms; frameBakeMs += ms;
    if (frameBakeMs > ROT.budgetMax) ROT.budgetMax = frameBakeMs;
    ROT.prefetched++;
  }
  function prefetchTop(s, variant, S, grid, target) {
    if (texCache.has(texKey(texBase(s, variant, S, grid), Iso.makeView(target)))) return;
    const t0 = bakeClock(), was = texBudget, wasMs = frameBakeMs;
    topTexture(s, variant, S, grid, target);
    texBudget = was; frameBakeMs = wasMs;   // an odd-angle bake books itself: count it once, here
    spendBake(t0);
  }
  function prefetchFaces(F, s, t, target) {
    const VT = Iso.makeView(target);
    if (VT.quarter < 0) return;   // odd-angle faces are bare images, baked on demand
    Iso.withYaw(VT, function () {
      const top = topLevel(F, t);
      for (let i = 0; i < VT.faces.length && texBudget > 0; i++) {
        const e = VT.faces[i];
        const d = Math.round((top - faceBottom(F, t.x + e.dx, t.y + e.dy, top)) * STEP * 2) / 2;
        if (!(d > 0.01)) continue;
        const variant = Iso.hash(t.x, t.y, FACE_SALT[e.dir]) & 3, roleLeft = e.frame === 'L';
        if (faceCache.has(faceKey(s, roleLeft, d, variant, F.texS, e.dir))) continue;
        const t0 = bakeClock();
        faceImage(s, roleLeft, d, variant, F.texS, e.dir);
        spendBake(t0);
      }
    });
  }

  function paintTop(c, s, variant, grid) {
    const V = Iso.view();
    // slightly expanded base hides hairline seams between neighbours
    c.beginPath();
    const q = V.order.map(function (i) { return V.corners[i]; });
    if (V.quarter >= 0) {
      // top, right, bottom, left: today's offsets by screen position
      c.moveTo(q[0][0], q[0][1] - 0.3); c.lineTo(q[1][0] + 0.9, q[1][1]); c.lineTo(q[2][0], q[2][1] + 1.1); c.lineTo(q[3][0] - 0.9, q[3][1]);
    } else {
      for (let i = 0; i < 4; i++) {
        const k = 1 + 0.9 / (Math.hypot(q[i][0], q[i][1]) || 1), x = q[i][0] * k, y = q[i][1] * k + 0.2;
        if (i) c.lineTo(x, y); else c.moveTo(x, y);
      }
    }
    c.closePath();
    c.fillStyle = s.top;
    c.fill();
    c.save();
    c.beginPath(); diamond(c, 0, 0, HW, HH); c.clip();
    const rnd = Iso.stream((U.hash(s.key) ^ Math.imul(variant + 1, 0x9e3779b1)) >>> 0);
    const fn = TEX[s.tex] || TEX.generic;
    try { fn(c, rnd, variant, s); } catch (e) { renderError('texture ' + s.id, e); }
    c.restore();
    c.lineWidth = 1;
    // lit rim along the upper (back) edges, dark rim along the lower (front) ones
    c.beginPath(); rimPath(c, V.backChain);
    c.strokeStyle = 'rgba(255,255,255,' + (s.pit ? 0 : 0.14) + ')';
    c.stroke();
    c.beginPath(); rimPath(c, V.frontChain);
    c.strokeStyle = 'rgba(0,0,0,0.26)';
    c.stroke();
    if (grid) {
      // optional tactical grid (settings.showGrid), baked in so it costs nothing per frame
      c.beginPath(); diamond(c, 0, 0, HW - 0.6, HH - 0.3);
      c.strokeStyle = 'rgba(10,6,8,0.22)'; c.lineWidth = 0.9; c.stroke();
    }
  }
  /** A rim chain pulled inside the tile: ends 1 px inward on x, inner corners 0.5 px toward the centre on y. */
  function rimPath(c, chain) {
    const n = chain.length - 1;
    for (let i = 0; i <= n; i++) {
      const p = chain[i];
      const x = i === 0 ? p[0] + 1 : i === n ? p[0] - 1 : p[0];
      const y = i === 0 || i === n ? p[1] : p[1] < 0 ? p[1] + 0.5 : p[1] - 0.5;
      if (i) c.lineTo(x, y); else c.moveTo(x, y);
    }
  }

  // ---- texture primitives (tile-local px, origin = tile top center) -----------------------------------
  function rp(r) { return P(r() - 0.5, r() - 0.5); }
  function specks(c, r, n, color, size) {
    c.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const p = rp(r), s = size * (0.5 + r());
      c.fillRect(p[0] - s / 2, p[1] - s / 4, s, s * 0.5 + 0.35);
    }
  }
  function blobs(c, r, n, color, rmin, rmax) {
    inUV(c, function () {
      c.fillStyle = color;
      for (let i = 0; i < n; i++) {
        c.beginPath();
        c.arc(r() - 0.5, r() - 0.5, rmin + r() * (rmax - rmin), 0, TAU);
        c.fill();
      }
    });
  }
  function stroke(c, color, width) { c.strokeStyle = color; c.lineWidth = width; c.stroke(); }
  function pebble(c, x, y, rx, color) {
    c.beginPath(); c.ellipse(x, y + 0.6, rx, rx * 0.55, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fill();
    c.beginPath(); c.ellipse(x, y, rx, rx * 0.55, 0, 0, TAU); c.fillStyle = color; c.fill();
    c.beginPath(); c.ellipse(x - rx * 0.3, y - rx * 0.18, rx * 0.4, rx * 0.2, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
  }

  const TEX = {
    stone: function (c, r, v, s) {
      const sv = (r() - 0.5) * 0.3, su1 = (r() - 0.5) * 0.4, su2 = (r() - 0.5) * 0.4;
      const cells = v === 3 ? [[-0.5, -0.5, 0.5, 0.5]] :
        [[-0.5, -0.5, su1, sv], [su1, -0.5, 0.5, sv], [-0.5, sv, su2, 0.5], [su2, sv, 0.5, 0.5]];
      inUV(c, function () {
        for (let i = 0; i < cells.length; i++) {
          const k = cells[i];
          c.fillStyle = shade(s.top, (r() - 0.5) * 0.16);
          c.fillRect(k[0], k[1], k[2] - k[0], k[3] - k[1]);
        }
      });
      if (v !== 3) {
        c.beginPath();
        uvSeg(c, -0.5, sv, 0.5, sv); uvSeg(c, su1, -0.5, su1, sv); uvSeg(c, su2, sv, su2, 0.5);
        stroke(c, rgba(shade(s.top, -0.5), 0.9), 1.1);
        c.beginPath();
        uvSeg(c, -0.5, sv + 0.025, 0.5, sv + 0.025);
        stroke(c, 'rgba(255,255,255,0.08)', 0.8);
      } else {
        c.beginPath();
        const a = rp(r), b = rp(r);
        c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b[0]) / 2 + 4, (a[1] + b[1]) / 2 - 3, b[0], b[1]);
        stroke(c, rgba(shade(s.top, -0.5), 0.55), 0.7);
      }
      specks(c, r, 8, rgba(shade(s.top, -0.45), 0.6), 1.3);
      specks(c, r, 5, 'rgba(255,255,255,0.12)', 1.2);
    },
    cobble: function (c, r, v, s) {
      inUV(c, function () {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) {
            const u = -0.5 + (i + 0.5) / 3 + (r() - 0.5) * 0.07;
            const w = -0.5 + (j + 0.5) / 3 + (r() - 0.5) * 0.07;
            const rad = 0.125 + r() * 0.035;
            c.beginPath(); c.arc(u + 0.012, w + 0.012, rad, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
            c.beginPath(); c.arc(u, w, rad, 0, TAU); c.fillStyle = shade(s.stone, (r() - 0.5) * 0.24); c.fill();
            c.beginPath(); c.arc(u - rad * 0.28, w - rad * 0.28, rad * 0.5, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.11)'; c.fill();
          }
        }
      });
      specks(c, r, 6, 'rgba(0,0,0,0.25)', 1);
    },
    dirt: function (c, r, v, s) {
      blobs(c, r, 3, rgba(shade(s.top, -0.25), 0.22), 0.1, 0.22);
      blobs(c, r, 2, rgba(shade(s.top, 0.18), 0.16), 0.08, 0.18);
      specks(c, r, 16, rgba(shade(s.top, -0.42), 0.7), 1.3);
      specks(c, r, 8, rgba(shade(s.top, 0.25), 0.55), 1.1);
      const n = 1 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) { const p = rp(r); pebble(c, p[0], p[1], 1.6 + r() * 1.4, shade('#8a7a68', (r() - 0.5) * 0.3)); }
      if (v === 2) {
        const a = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[0] + 6, a[1] - 3, a[0] + 11, a[1] + 1);
        stroke(c, rgba(shade(s.top, -0.5), 0.6), 0.8);
      }
    },
    grass: function (c, r, v, s) {
      blobs(c, r, 4, rgba(shade(s.top, -0.18), 0.28), 0.1, 0.2);
      blobs(c, r, 3, rgba(shade(s.top, 0.16), 0.22), 0.08, 0.16);
      specks(c, r, 10, rgba(shade(s.top, -0.35), 0.45), 1.1);
      const tufts = 6 + Math.floor(r() * 4);
      c.lineCap = 'round';
      for (let i = 0; i < tufts; i++) {
        const p = rp(r);
        const tall = 2.6 + r() * 2.4;
        c.beginPath();
        c.moveTo(p[0] - 1.6, p[1]); c.lineTo(p[0] - 2.4, p[1] - tall * 0.8);
        c.moveTo(p[0], p[1]); c.lineTo(p[0] + 0.3, p[1] - tall);
        c.moveTo(p[0] + 1.6, p[1]); c.lineTo(p[0] + 2.6, p[1] - tall * 0.75);
        stroke(c, rgba(shade(s.top, i % 2 ? 0.3 : -0.25), 0.9), 0.9);
      }
      if (r() < 0.45) {
        const p = rp(r);
        const col = ['#f4f0e6', '#ffd84a', '#c99bff', '#ff8fb1'][Math.floor(r() * 4)];
        for (let k = 0; k < 4; k++) {
          const a = k * TAU / 4;
          c.beginPath(); c.ellipse(p[0] + Math.cos(a) * 1.2, p[1] + Math.sin(a) * 0.6, 1, 0.6, 0, 0, TAU); c.fillStyle = col; c.fill();
        }
        c.beginPath(); c.arc(p[0], p[1], 0.6, 0, TAU); c.fillStyle = '#e8a51c'; c.fill();
      }
    },
    wood: function (c, r, v, s) {
      inUV(c, function () {
        for (let i = 0; i < 4; i++) {
          c.fillStyle = shade(s.top, (r() - 0.5) * 0.16 + (i % 2 ? -0.05 : 0.03));
          c.fillRect(-0.5, -0.5 + i * 0.25, 1, 0.25);
        }
      });
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        for (let k = 0; k < 2; k++) {
          const w = -0.5 + i * 0.25 + 0.05 + r() * 0.15, u0 = -0.5 + r() * 0.4;
          uvSeg(c, u0, w, Math.min(0.5, u0 + 0.25 + r() * 0.5), w + (r() - 0.5) * 0.02);
        }
      }
      stroke(c, rgba(shade(s.top, -0.38), 0.4), 0.6);
      c.beginPath();
      for (let i = 1; i < 4; i++) uvSeg(c, -0.5, -0.5 + i * 0.25, 0.5, -0.5 + i * 0.25);
      stroke(c, rgba(shade(s.top, -0.6), 0.95), 1.1);
      for (let i = 0; i < 4; i++) {
        if (r() < 0.55) {
          const ju = -0.38 + r() * 0.76, w0 = -0.5 + i * 0.25;
          c.beginPath(); uvSeg(c, ju, w0, ju, w0 + 0.25); stroke(c, rgba(shade(s.top, -0.6), 0.9), 1);
          c.fillStyle = 'rgba(30,20,12,0.75)';
          const n1 = P(ju - 0.05, w0 + 0.125), n2 = P(ju + 0.05, w0 + 0.125);
          c.fillRect(n1[0] - 0.6, n1[1] - 0.4, 1.2, 0.8); c.fillRect(n2[0] - 0.6, n2[1] - 0.4, 1.2, 0.8);
        }
      }
      if (v === 1) {
        const p = P((r() - 0.5) * 0.6, -0.5 + 0.125 + Math.floor(r() * 4) * 0.25);
        c.beginPath(); c.ellipse(p[0], p[1], 2.4, 1, 0, 0, TAU); c.fillStyle = rgba(shade(s.top, -0.5), 0.7); c.fill();
      }
    },
    sand: function (c, r, v, s) {
      for (let i = 0; i < 4; i++) {
        const w = -0.42 + i * 0.26 + (r() - 0.5) * 0.06;
        const a = P(-0.5, w), b = P(0.5, w + 0.08), m = P(0, w + (r() - 0.5) * 0.2);
        c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1] - 3, b[0], b[1]);
        stroke(c, 'rgba(255,255,255,0.22)', 0.9);
        c.beginPath(); c.moveTo(a[0], a[1] + 1.2); c.quadraticCurveTo(m[0], m[1] - 1.8, b[0], b[1] + 1.2);
        stroke(c, rgba(shade(s.top, -0.3), 0.3), 0.8);
      }
      specks(c, r, 18, rgba(shade(s.top, -0.35), 0.5), 0.9);
      if (v === 3) {
        const p = rp(r);
        c.beginPath(); c.arc(p[0], p[1], 1.8, Math.PI, 0); c.fillStyle = '#f3d9c8'; c.fill();
        stroke(c, 'rgba(120,80,60,0.6)', 0.5);
      }
    },
    moss: function (c, r, v, s) {
      for (let i = 0; i < 2; i++) { const p = rp(r); pebble(c, p[0], p[1], 3 + r() * 2.5, '#7d7a70'); }
      blobs(c, r, 7, rgba(shade(s.top, -0.12), 0.85), 0.08, 0.17);
      blobs(c, r, 5, rgba(shade(s.top, 0.18), 0.75), 0.05, 0.12);
      specks(c, r, 12, rgba(shade(s.top, 0.35), 0.5), 0.9);
    },
    crypt: function (c, r, v, s) {
      inUV(c, function () {
        c.fillStyle = shade(s.top, 0.05 + (r() - 0.5) * 0.06);
        c.fillRect(-0.44, -0.44, 0.88, 0.88);
      });
      c.beginPath();
      uvSeg(c, -0.36, -0.36, 0.36, -0.36); uvSeg(c, 0.36, -0.36, 0.36, 0.36);
      uvSeg(c, 0.36, 0.36, -0.36, 0.36); uvSeg(c, -0.36, 0.36, -0.36, -0.36);
      stroke(c, rgba(shade(s.top, -0.45), 0.6), 0.8);
      const ctr = P(0, 0);
      if (v === 0) {
        c.beginPath(); c.ellipse(ctr[0], ctr[1] - 0.6, 3.6, 2.4, 0, 0, TAU); stroke(c, rgba(shade(s.top, -0.5), 0.55), 0.8);
        c.fillStyle = rgba(shade(s.top, -0.55), 0.6);
        c.fillRect(ctr[0] - 2, ctr[1] - 1.2, 1.3, 0.9); c.fillRect(ctr[0] + 0.7, ctr[1] - 1.2, 1.3, 0.9);
      } else if (v === 1) {
        c.beginPath(); uvSeg(c, -0.14, 0, 0.14, 0); uvSeg(c, 0, -0.14, 0, 0.14);
        stroke(c, rgba('#b9a2e8', 0.35), 1);
      } else if (v === 2) {
        const a = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + 4, a[1] + 1.5); c.lineTo(a[0] + 7, a[1] - 0.5); c.lineTo(a[0] + 11, a[1] + 1);
        stroke(c, rgba(shade(s.top, -0.55), 0.7), 0.7);
      }
      specks(c, r, 10, 'rgba(0,0,0,0.25)', 1);
      specks(c, r, 5, 'rgba(255,255,255,0.08)', 1);
    },
    obsidian: function (c, r, v, s) {
      for (let i = 0; i < 3; i++) {
        const a = rp(r), b = rp(r), d = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath();
        c.fillStyle = rgba('#8a6aa8', 0.08 + r() * 0.08); c.fill();
      }
      for (let i = 0; i < 2; i++) {
        const p = rp(r);
        c.beginPath(); c.moveTo(p[0] - 4, p[1] + 1); c.lineTo(p[0] + 4, p[1] - 1);
        stroke(c, 'rgba(255,255,255,0.22)', 0.6);
      }
      if (v === 0 || v === 2) {
        const a = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]);
        let x = a[0], y = a[1];
        for (let k = 0; k < 4; k++) { x += 3 + r() * 4; y += (r() - 0.5) * 4; c.lineTo(x, y); }
        c.save(); c.shadowColor = '#ff5a1a'; c.shadowBlur = 4;
        stroke(c, '#ff5a1a', 1.2); c.restore();
        stroke(c, '#ffc070', 0.45);
      }
    },
  };

  Object.assign(TEX, {
    felt: function (c, r, v, s) {
      blobs(c, r, 3, rgba(shade(s.top, -0.12), 0.35), 0.12, 0.26);
      blobs(c, r, 2, rgba(shade(s.top, 0.1), 0.25), 0.1, 0.2);
      for (let i = 0; i < 160; i++) {
        const p = rp(r);
        c.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
        c.fillRect(p[0], p[1], 0.9, 0.9);
      }
      c.beginPath();
      for (let i = -3; i <= 3; i++) { uvSeg(c, -0.5, i / 8, 0.5, i / 8); uvSeg(c, i / 8, -0.5, i / 8, 0.5); }
      stroke(c, 'rgba(0,0,0,0.06)', 0.6);
      if (v === 2) {
        // somebody put a sweaty soda can down here
        const p = rp(r);
        c.beginPath(); c.ellipse(p[0], p[1], 6, 3, 0, 0, TAU); stroke(c, 'rgba(15,35,15,0.28)', 1.4);
      } else if (v === 1 || v === 3) {
        for (let i = 0; i < 4; i++) { const p = rp(r); c.fillStyle = i % 2 ? '#ff9a1f' : '#e07a10'; c.fillRect(p[0], p[1], 1.4, 1); }
      }
    },
    paper: function (c, r, v, s) {
      c.beginPath();
      for (let i = 1; i < 4; i++) { uvSeg(c, -0.5, -0.5 + i * 0.25, 0.5, -0.5 + i * 0.25); uvSeg(c, -0.5 + i * 0.25, -0.5, -0.5 + i * 0.25, 0.5); }
      stroke(c, 'rgba(80,135,220,0.33)', 0.55);
      c.beginPath();
      uvSeg(c, -0.5, -0.5, 0.5, -0.5); uvSeg(c, -0.5, -0.5, -0.5, 0.5);
      stroke(c, 'rgba(60,110,210,0.5)', 0.9);
      const p = P((r() - 0.5) * 0.5, (r() - 0.5) * 0.5);
      const pencil = 'rgba(70,70,80,0.55)';
      if (v === 0) {
        c.beginPath(); c.moveTo(p[0] - 2.5, p[1] - 1.5); c.lineTo(p[0] + 2.5, p[1] + 1.5);
        c.moveTo(p[0] + 2.5, p[1] - 1.5); c.lineTo(p[0] - 2.5, p[1] + 1.5); stroke(c, pencil, 0.8);
      } else if (v === 1) {
        // a tiny stick-figure doodle of the party's fighter, probably
        c.beginPath(); c.arc(p[0], p[1] - 4, 1.4, 0, TAU);
        c.moveTo(p[0], p[1] - 2.6); c.lineTo(p[0], p[1] + 0.5);
        c.moveTo(p[0] - 2, p[1] - 1.6); c.lineTo(p[0] + 2, p[1] - 1.6);
        c.moveTo(p[0], p[1] + 0.5); c.lineTo(p[0] - 1.5, p[1] + 2.6);
        c.moveTo(p[0], p[1] + 0.5); c.lineTo(p[0] + 1.5, p[1] + 2.6);
        c.moveTo(p[0] + 2, p[1] - 1.6); c.lineTo(p[0] + 4.5, p[1] - 4.5);
        stroke(c, pencil, 0.7);
      } else if (v === 2) {
        c.beginPath(); c.ellipse(p[0], p[1], 7, 3.6, 0, 0, TAU); stroke(c, 'rgba(130,80,35,0.22)', 1.5);
        c.beginPath(); c.ellipse(p[0] + 0.5, p[1] + 0.3, 6.2, 3.1, 0, 0.4, 2.6); stroke(c, 'rgba(130,80,35,0.18)', 0.8);
      } else {
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = k * TAU / 6 - Math.PI / 2;
          const x = p[0] + Math.cos(a) * 3.2, y = p[1] + Math.sin(a) * 2.6;
          if (k) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.closePath();
        c.moveTo(p[0], p[1] - 2.6); c.lineTo(p[0] - 2.2, p[1] + 1.3); c.lineTo(p[0] + 2.2, p[1] + 1.3); c.closePath();
        stroke(c, 'rgba(180,50,50,0.45)', 0.6);
      }
    },
    gold: function (c, r, v, s) {
      const coins = [];
      for (let i = 0; i < 17; i++) coins.push(rp(r).concat([2.6 + r() * 1.6, r()]));
      coins.sort(function (a, b) { return a[1] - b[1]; });
      for (let i = 0; i < coins.length; i++) {
        const k = coins[i];
        const stack = k[3] < 0.15 ? 3 : k[3] < 0.3 ? 2 : 1;
        for (let j = 0; j < stack; j++) {
          const y = k[1] - j * 1.4;
          c.beginPath(); c.ellipse(k[0], y + 0.7, k[2], k[2] * 0.5, 0, 0, TAU); c.fillStyle = '#7a5410'; c.fill();
          c.beginPath(); c.ellipse(k[0], y, k[2], k[2] * 0.5, 0, 0, TAU); c.fillStyle = shade('#f0c040', (k[3] - 0.5) * 0.18); c.fill();
          c.beginPath(); c.ellipse(k[0], y, k[2] * 0.62, k[2] * 0.3, 0, 0, TAU); stroke(c, 'rgba(150,100,20,0.6)', 0.5);
        }
        if (k[3] > 0.9) {
          c.beginPath(); c.ellipse(k[0] - k[2] * 0.3, k[1] - k[2] * 0.15 - (stack - 1) * 1.4, k[2] * 0.35, k[2] * 0.15, 0, 0, TAU);
          c.fillStyle = 'rgba(255,255,230,0.75)'; c.fill();
        }
      }
    },
    carpet: function (c, r, v, s) {
      c.beginPath();
      for (let i = -2; i <= 2; i++) { uvSeg(c, -0.5, i * 0.25 + 0.125, 0.5, i * 0.25 + 0.125); uvSeg(c, i * 0.25 + 0.125, -0.5, i * 0.25 + 0.125, 0.5); }
      stroke(c, rgba(shade(s.top, -0.35), 0.55), 1.2);
      c.fillStyle = 'rgba(232,184,74,0.75)';
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        const q = P(i * 0.25 + 0.125, j * 0.25 + 0.125);
        c.fillRect(q[0] - 0.7, q[1] - 0.4, 1.4, 0.8);
      }
      const m = P(0, 0);
      c.beginPath(); diamond(c, m[0], m[1], 7, 3.5); c.fillStyle = 'rgba(232,184,74,0.85)'; c.fill();
      c.beginPath(); diamond(c, m[0], m[1], 4, 2); c.fillStyle = '#2b3a6e'; c.fill();
      specks(c, r, 20, 'rgba(0,0,0,0.12)', 0.9);
    },
    grate: function (c, r, v, s) {
      blobs(c, r, 4, 'rgba(110,190,70,0.16)', 0.08, 0.2);
      const metal = '#5b6169';
      inUV(c, function () {
        c.fillStyle = metal;
        for (let i = 1; i < 4; i++) { c.fillRect(-0.5 + i * 0.25 - 0.03, -0.5, 0.06, 1); c.fillRect(-0.5, -0.5 + i * 0.25 - 0.03, 1, 0.06); }
        c.fillStyle = shade(metal, 0.1);
        c.fillRect(-0.5, -0.5, 1, 0.07); c.fillRect(-0.5, -0.5, 0.07, 1);
        c.fillRect(-0.5, 0.43, 1, 0.07); c.fillRect(0.43, -0.5, 0.07, 1);
      });
      c.beginPath();
      for (let i = 1; i < 4; i++) { uvSeg(c, -0.5, -0.5 + i * 0.25 - 0.03, 0.5, -0.5 + i * 0.25 - 0.03); uvSeg(c, -0.5 + i * 0.25 - 0.03, -0.5, -0.5 + i * 0.25 - 0.03, 0.5); }
      stroke(c, 'rgba(255,255,255,0.14)', 0.5);
      c.fillStyle = '#9aa1a8';
      [[-0.46, -0.46], [0.46, -0.46], [0.46, 0.46], [-0.46, 0.46]].forEach(function (q) { const p = P(q[0], q[1]); c.fillRect(p[0] - 0.8, p[1] - 0.5, 1.6, 1); });
      specks(c, r, 8, 'rgba(160,90,40,0.35)', 1.2);
    },
    marble: function (c, r, v, s) {
      blobs(c, r, 3, 'rgba(120,115,130,0.07)', 0.12, 0.25);
      for (let i = 0; i < 3; i++) {
        const a = P(-0.5, (r() - 0.5)), b = P(0.5, (r() - 0.5));
        const m1 = rp(r), m2 = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.bezierCurveTo(m1[0], m1[1], m2[0], m2[1], b[0], b[1]);
        stroke(c, i ? 'rgba(130,125,140,0.22)' : 'rgba(110,105,120,0.42)', i ? 0.5 : 0.8);
      }
      c.beginPath(); c.moveTo(-14, -8); c.lineTo(-4, -12); c.lineTo(10, 4); c.lineTo(0, 8); c.closePath();
      c.fillStyle = 'rgba(255,255,255,0.10)'; c.fill();
    },
    wallcap: function (c, r, v, s) {
      const wl = s.wallLook || WALLS.default;
      inUV(c, function () { c.fillStyle = shade(s.top, 0.07); c.fillRect(-0.4, -0.4, 0.8, 0.8); });
      const su = (r() - 0.5) * 0.3;
      c.beginPath(); uvSeg(c, su, -0.5, su, 0.5); stroke(c, rgba(wl.mortar, 0.8), 1);
      c.beginPath();
      uvSeg(c, -0.4, -0.4, 0.4, -0.4); uvSeg(c, -0.4, -0.4, -0.4, 0.4);
      stroke(c, 'rgba(255,255,255,0.12)', 0.8);
      specks(c, r, 9, 'rgba(0,0,0,0.22)', 1.1);
      if (wl.moss) blobs(c, r, 4, rgba(wl.moss, 0.75), 0.05, 0.13);
      if (wl.slime) blobs(c, r, 3, rgba(wl.slime, 0.45), 0.04, 0.1);
      if (wl.trim) {
        c.beginPath();
        uvSeg(c, -0.47, -0.47, 0.47, -0.47); uvSeg(c, 0.47, -0.47, 0.47, 0.47);
        uvSeg(c, 0.47, 0.47, -0.47, 0.47); uvSeg(c, -0.47, 0.47, -0.47, -0.47);
        stroke(c, rgba(wl.trim, 0.7), 0.9);
      }
      if (wl.glow) {
        const a = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + 5, a[1] + 2); c.lineTo(a[0] + 9, a[1] - 1);
        c.save(); c.shadowColor = wl.glow; c.shadowBlur = 4; stroke(c, wl.glow, 1); c.restore();
      }
      if (wl.face === 'books') {
        // the top of a stack of rulebooks: cover with gilt title lines
        inUV(c, function () { c.fillStyle = shade(s.top, -0.05); c.fillRect(-0.46, -0.46, 0.92, 0.92); });
        c.beginPath(); uvSeg(c, -0.25, -0.1, 0.25, -0.1); uvSeg(c, -0.18, 0.05, 0.18, 0.05);
        stroke(c, 'rgba(240,200,90,0.85)', 1);
      }
      if (wl.face === 'marble') TEX.marble(c, r, v, s);
    },
    water: function (c, r, v, s) {
      inUV(c, function () {
        c.fillStyle = rgba(shade(s.top, -0.25), 0.5); c.fillRect(-0.36, -0.36, 0.72, 0.72);
        c.fillStyle = rgba(shade(s.top, -0.4), 0.4); c.fillRect(-0.22, -0.22, 0.44, 0.44);
      });
      for (let i = 0; i < 3; i++) {
        const p = rp(r);
        c.beginPath(); c.ellipse(p[0], p[1], 4 + r() * 4, 1.4, 0, 0, Math.PI); stroke(c, 'rgba(200,240,255,0.12)', 0.7);
      }
    },
    deep: function (c, r, v, s) {
      inUV(c, function () {
        c.fillStyle = rgba(shade(s.top, -0.3), 0.6); c.fillRect(-0.38, -0.38, 0.76, 0.76);
        c.fillStyle = rgba(shade(s.top, -0.5), 0.5); c.fillRect(-0.2, -0.2, 0.4, 0.4);
      });
    },
    liquid: function (c, r, v, s) {
      inUV(c, function () { c.fillStyle = rgba(shade(s.top, -0.25), 0.45); c.fillRect(-0.3, -0.3, 0.6, 0.6); });
    },
    lava: function (c, r, v, s) {
      blobs(c, r, 4, 'rgba(255,220,90,0.55)', 0.08, 0.18);
      const n = 3 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const p = rp(r), rad = 3 + r() * 4.5;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = k * TAU / 6 + r() * 0.5, rr = rad * (0.7 + r() * 0.5);
          const x = p[0] + Math.cos(a) * rr, y = p[1] + Math.sin(a) * rr * 0.5;
          if (k) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.closePath();
        c.fillStyle = shade('#3a1a12', (r() - 0.5) * 0.3); c.fill();
        stroke(c, 'rgba(255,150,60,0.9)', 0.8);
      }
    },
    mud: function (c, r, v, s) {
      blobs(c, r, 4, rgba(shade(s.top, -0.35), 0.45), 0.1, 0.2);
      blobs(c, r, 3, rgba(shade(s.top, 0.12), 0.3), 0.05, 0.12);
      for (let i = 0; i < 3; i++) {
        const p = rp(r);
        c.beginPath(); c.ellipse(p[0], p[1], 2.5 + r() * 2, 0.8, 0, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.13)'; c.fill();
      }
      specks(c, r, 12, rgba(shade(s.top, -0.45), 0.6), 1.2);
    },
    ice: function (c, r, v, s) {
      for (let i = 0; i < 3; i++) {
        const a = rp(r), b = rp(r), d = rp(r);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.closePath();
        c.fillStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.15) + ')'; c.fill();
      }
      for (let i = 0; i < 2; i++) {
        const a = rp(r);
        let x = a[0], y = a[1];
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (r() - 0.3) * 8; y += (r() - 0.5) * 4; c.lineTo(x, y);
          if (r() < 0.4) { c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 6, y + (r() - 0.5) * 3); c.moveTo(x, y); }
        }
        stroke(c, 'rgba(255,255,255,0.7)', 0.6);
      }
      specks(c, r, 10, 'rgba(255,255,255,0.5)', 0.8);
    },
    rubble: function (c, r, v, s) {
      blobs(c, r, 3, rgba(shade(s.top, -0.2), 0.3), 0.1, 0.2);
      specks(c, r, 12, rgba(shade(s.top, -0.4), 0.6), 1.2);
      const n = 4 + Math.floor(r() * 3);
      const chunks = [];
      for (let i = 0; i < n; i++) chunks.push(rp(r).concat([2 + r() * 3.2, r()]));
      chunks.sort(function (a, b) { return a[1] - b[1]; });
      for (let i = 0; i < chunks.length; i++) {
        const k = chunks[i], w = k[2], hgt = 1.2 + k[3] * 2;
        const col = shade(s.top, (k[3] - 0.5) * 0.3);
        c.beginPath();
        c.moveTo(k[0] - w, k[1]); c.lineTo(k[0], k[1] + w * 0.5); c.lineTo(k[0] + w, k[1]);
        c.lineTo(k[0] + w, k[1] - hgt); c.lineTo(k[0] - w, k[1] - hgt); c.closePath();
        c.fillStyle = shade(col, -0.3); c.fill();
        c.beginPath(); Iso.diamondPath(c, k[0], k[1] - hgt, w, w * 0.5); c.fillStyle = shade(col, 0.1); c.fill();
        stroke(c, 'rgba(0,0,0,0.35)', 0.5);
      }
    },
    bridge: function (c, r, v, s) {
      inUV(c, function () {
        const g = c.createLinearGradient(0, -0.5, 0, 0.5);
        g.addColorStop(0, '#2a2018'); g.addColorStop(1, '#0d0907');
        c.fillStyle = g; c.fillRect(-0.5, -0.5, 1, 1);
        for (let i = 0; i < 5; i++) {
          c.fillStyle = shade('#8a5f36', (r() - 0.5) * 0.25);
          c.fillRect(-0.5 + i * 0.2 + 0.015, -0.44, 0.17, 0.88);
        }
        c.fillStyle = '#4a3220';
        c.fillRect(-0.5, -0.5, 1, 0.07); c.fillRect(-0.5, 0.43, 1, 0.07);
      });
      c.beginPath();
      for (let i = 0; i < 5; i++) { uvSeg(c, -0.5 + i * 0.2 + 0.03, -0.44, -0.5 + i * 0.2 + 0.03, 0.44); }
      stroke(c, 'rgba(255,230,190,0.12)', 0.5);
      c.fillStyle = 'rgba(30,20,12,0.8)';
      for (let i = 0; i < 5; i++) {
        const a = P(-0.5 + i * 0.2 + 0.1, -0.38), b = P(-0.5 + i * 0.2 + 0.1, 0.38);
        c.fillRect(a[0] - 0.6, a[1] - 0.4, 1.2, 0.8); c.fillRect(b[0] - 0.6, b[1] - 0.4, 1.2, 0.8);
      }
    },
    generic: function (c, r, v, s) {
      blobs(c, r, 3, rgba(shade(s.top, -0.2), 0.25), 0.1, 0.22);
      blobs(c, r, 2, rgba(shade(s.top, 0.15), 0.2), 0.08, 0.16);
      specks(c, r, 14, rgba(shade(s.top, -0.4), 0.55), 1.2);
      specks(c, r, 6, rgba(shade(s.top, 0.3), 0.45), 1);
    },
  });

  // ======================================================================================================
  // Tile blocks: side faces, tops, pits, animated liquids
  // ======================================================================================================
  function gridTile(F, x, y) { return x >= 0 && y >= 0 && x < F.gw && y < F.gh ? F.tiles[y * F.gw + x] : null; }

  /**
   * Border cutaway weight (0..1, render-only) of a tile on the N (y = 0) or W (x = 0) border: how far that border's
   * outward edge has turned toward the camera. Mapgen dresses those borders with tall walls / trees, which would wall
   * the board off at 90-270 deg. Always 0 at yaw 0 (those edges face away there).
   */
  function cutK(t) {
    if (t.y !== 0 && t.x !== 0) return 0;
    const E = Iso.view().edges;
    return Math.max(t.y === 0 ? E.N.cut : 0, t.x === 0 ? E.W.cut : 0);
  }
  /**
   * Visual top elevation (levels) of a tile: h plus wall height; a tall tile on the N / W border sinks toward half a
   * level as that border turns to face the camera (quantised to 1/4 level so face images do not churn). Faces, contact
   * shadows, picking, bounds and widgets all read this, so what is drawn is what is picked.
   */
  function topLevel(F, t) {
    const lv = terrainStyle(t.t, F.theme).levels;
    if (lv > 0.5 && (t.y === 0 || t.x === 0)) {
      const k = cutK(t);
      if (k > 0.001) return (t.h || 0) + Math.max(0.5, Math.round(lv * (1 - 0.8 * k) * 4) / 4);
    }
    return (t.h || 0) + lv;
  }

  // ---- painter's order (rotation plan §1.7) -------------------------------------------------------------------
  // Cells sorted back to front by Iso.depth; cells of equal depth form a GROUP (an x + y diagonal at yaw 0 and every
  // quarter view's analogue, usually a single tile at odd angles), members by x then y. A column that can hide another
  // always has the larger depth, whatever the heights. Per group: tile blocks, objects + surface volumes, then units.
  const orderMemo = new Map();
  function depthOrder(gw, gh) {
    const V = Iso.view();
    const key = gw + 'x' + gh + '|' + V.key;
    let o = orderMemo.get(key);
    if (o) return o;
    const n = gw * gh, idx = new Array(n), dep = new Float64Array(n);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; idx[i] = i; dep[i] = Iso.depth(x, y); }
    idx.sort(function (a, b) { return dep[a] - dep[b] || a - b; });
    const groups = [], depthOf = [], groupOf = new Int32Array(n);
    let grp = null, first = -Infinity;
    for (let k = 0; k < n; k++) {
      const i = idx[k];
      if (!grp || dep[i] - first > 1e-7) { grp = []; groups.push(grp); depthOf.push(dep[i]); first = dep[i]; }
      grp.push(i);
      groupOf[i] = groups.length - 1;
    }
    groups.forEach(function (g) { if (g.length > 1) g.sort(function (a, b) { return (a % gw) - (b % gw) || a - b; }); });
    o = { key: key, gw: gw, gh: gh, groups: groups, groupOf: groupOf, depthOf: depthOf };
    orderMemo.set(key, o);
    if (orderMemo.size > 24) orderMemo.delete(orderMemo.keys().next().value);
    return o;
  }
  function orderOf(F) { return F.order || (F.order = depthOrder(F.gw, F.gh)); }
  /**
   * Group a unit is drawn with: at yaw 0 today's ceil(x + y - 0.02); elsewhere the front-most group among the cells its
   * (moving) feet may overlap, so a walker is never painted under the tile it is stepping onto.
   */
  function unitGroup(F, x, y) {
    if (!F.gw || !F.gh) return 0;
    if (Iso.view().legacy) return clamp(Math.ceil(x + y - 0.02), 0, F.gw + F.gh - 2);
    const o = orderOf(F);
    const xs = [Math.floor(x + 0.02), Math.ceil(x - 0.02)], ys = [Math.floor(y + 0.02), Math.ceil(y - 0.02)];
    let g = -1;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        if (xs[i] >= 0 && ys[j] >= 0 && xs[i] < F.gw && ys[j] < F.gh) g = Math.max(g, o.groupOf[ys[j] * F.gw + xs[i]]);
      }
    }
    if (g < 0) g = o.groupOf[clamp(Math.round(y), 0, F.gh - 1) * F.gw + clamp(Math.round(x), 0, F.gw - 1)];
    return g;
  }

  /** Elevation a tile's side face drops to on one side: the front neighbour's (visual) top or the board slab. */
  function faceBottom(F, nx, ny, selfTop) {
    const n = gridTile(F, nx, ny);
    if (!n) return -SLAB;
    const ns = terrainStyle(n.t, F.theme);
    if (ns.pit) return Math.min(selfTop, n.h || 0); // pits paint their own inner walls
    return topLevel(F, n);
  }

  function edgeAt(x0, y0, x1, y1, u) { return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]; }
  function courses(c, x0, y0, x1, y1, d, sp, off) {
    for (let k = off === undefined ? sp : off; k < d - 0.5; k += sp) { c.moveTo(x0, y0 + k); c.lineTo(x1, y1 + k); }
  }
  function joints(c, x0, y0, x1, y1, d, sp, n) {
    let row = 0;
    for (let k = 0; k < d - 0.5; k += sp, row++) {
      for (let i = 0; i < n; i++) {
        const u = (i + (row % 2 ? 0.5 : 0) + 0.25) / n;
        if (u <= 0.04 || u >= 0.96) continue;
        const p = edgeAt(x0, y0, x1, y1, u);
        c.moveTo(p[0], p[1] + k); c.lineTo(p[0], p[1] + Math.min(d, k + sp));
      }
    }
  }
  function lipBand(c, color, x0, y0, x1, y1, r) {
    c.beginPath(); c.moveTo(x0, y0 - 0.5);
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const p = edgeAt(x0, y0, x1, y1, i / n);
      c.lineTo(p[0], p[1] + (i % 2 ? 4.5 + r() * 1.5 : 2.2));
    }
    c.lineTo(x1, y1 - 0.5); c.closePath();
    c.fillStyle = color; c.fill();
    stroke(c, 'rgba(0,0,0,0.25)', 0.6);
  }
  function drips(c, color, x0, y0, x1, y1, d, r, n) {
    c.strokeStyle = color; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const p = edgeAt(x0, y0, x1, y1, 0.12 + r() * 0.76), len = Math.min(d - 1, 3 + r() * 9);
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] + len); c.lineWidth = 1.6 + r(); c.stroke();
      c.beginPath(); c.arc(p[0], p[1] + len, 1.1, 0, TAU); c.fillStyle = color; c.fill();
    }
  }

  // Side-face detail painters: (c, style, x0,y0 -> x1,y1 top edge, depth px, rng, spines: the S / W side of a book stack)
  const FACE = {
    stone: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 10); joints(c, x0, y0, x1, y1, d, 10, 2);
      stroke(c, 'rgba(0,0,0,0.3)', 0.9);
      c.beginPath(); courses(c, x0, y0 + 1, x1, y1 + 1, d, 10); stroke(c, 'rgba(255,255,255,0.06)', 0.7);
      if (s.liquid) waterline(c, s, x0, y0, x1, y1);
      if (s.lip) lipBand(c, s.lip, x0, y0, x1, y1, r);
    },
    brick: function (c, s, x0, y0, x1, y1, d, r) {
      const wl = s.wallLook || WALLS.default;
      for (let i = 0; i < 5; i++) {
        const row = Math.floor(r() * Math.max(1, d / 7)), u = Math.floor(r() * 3) / 3;
        const a = edgeAt(x0, y0, x1, y1, u), b = edgeAt(x0, y0, x1, y1, u + 1 / 3);
        c.beginPath(); c.moveTo(a[0], a[1] + row * 7); c.lineTo(b[0], b[1] + row * 7); c.lineTo(b[0], b[1] + row * 7 + 7); c.lineTo(a[0], a[1] + row * 7 + 7); c.closePath();
        c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'; c.fill();
      }
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 7); joints(c, x0, y0, x1, y1, d, 7, 3);
      stroke(c, rgba(wl.mortar, 0.85), 1);
      c.beginPath(); courses(c, x0, y0 + 1, x1, y1 + 1, d, 7); stroke(c, 'rgba(255,255,255,0.07)', 0.6);
      c.beginPath(); c.moveTo(x0, y0 + 3); c.lineTo(x1, y1 + 3); stroke(c, 'rgba(255,255,255,0.1)', 2.5);
      if (wl.trim) { c.beginPath(); c.moveTo(x0, y0 + 5); c.lineTo(x1, y1 + 5); stroke(c, rgba(wl.trim, 0.55), 1.1); }
      if (wl.moss) drips(c, rgba(wl.moss, 0.85), x0, y0, x1, y1, d, r, 3);
      if (wl.slime) drips(c, rgba(wl.slime, 0.75), x0, y0, x1, y1, d, r, 4);
    },
    earth: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath();
      for (let k = 7 + r() * 4; k < d - 2; k += 9 + r() * 6) {
        c.moveTo(x0, y0 + k);
        for (let i = 1; i <= 4; i++) { const p = edgeAt(x0, y0, x1, y1, i / 4); c.lineTo(p[0], p[1] + k + (r() - 0.5) * 3); }
      }
      stroke(c, 'rgba(0,0,0,0.22)', 1);
      for (let i = 0; i < Math.min(6, 1 + d / 10); i++) {
        const p = edgeAt(x0, y0, x1, y1, 0.1 + r() * 0.8);
        pebble(c, p[0], p[1] + 4 + r() * (d - 6), 1.2 + r() * 1.6, 'rgba(150,135,115,0.8)');
      }
      const wl = s.wallLook;
      if (wl && wl.roots) {
        c.beginPath();
        for (let i = 0; i < 2; i++) {
          const p = edgeAt(x0, y0, x1, y1, 0.2 + r() * 0.6);
          c.moveTo(p[0], p[1]); c.bezierCurveTo(p[0] + 4, p[1] + d * 0.3, p[0] - 5, p[1] + d * 0.5, p[0] + 2, p[1] + d * 0.8);
        }
        stroke(c, rgba(wl.roots, 0.9), 1.4);
      }
      if (s.liquid) waterline(c, s, x0, y0, x1, y1);
      if (s.lip) lipBand(c, s.lip, x0, y0, x1, y1, r);
    },
    wood: function (c, s, x0, y0, x1, y1, d) {
      c.beginPath(); joints(c, x0, y0, x1, y1, d, d + 1, 4);
      courses(c, x0, y0, x1, y1, d, 12, 4);
      stroke(c, 'rgba(0,0,0,0.32)', 0.9);
      c.fillStyle = 'rgba(30,20,10,0.7)';
      for (let i = 1; i < 4; i++) { const p = edgeAt(x0, y0, x1, y1, i / 4 - 0.06); c.fillRect(p[0] - 0.6, p[1] + 2, 1.2, 1.2); }
    },
    metal: function (c, s, x0, y0, x1, y1, d) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 6, 3); stroke(c, 'rgba(0,0,0,0.35)', 1);
      c.fillStyle = 'rgba(210,215,220,0.6)';
      for (let i = 1; i < 6; i++) { const p = edgeAt(x0, y0, x1, y1, i / 6); c.fillRect(p[0] - 0.7, p[1] + 1.5, 1.4, 1.2); }
      c.beginPath(); c.moveTo(x0, y0 + 0.8); c.lineTo(x1, y1 + 0.8); stroke(c, 'rgba(255,255,255,0.18)', 1);
    },
    gold: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 3.5, 2); stroke(c, 'rgba(90,60,10,0.45)', 0.8);
      c.beginPath(); courses(c, x0, y0 + 1, x1, y1 + 1, d, 3.5, 2); stroke(c, 'rgba(255,230,140,0.3)', 0.6);
      c.fillStyle = 'rgba(255,250,210,0.75)';
      for (let i = 0; i < 4; i++) { const p = edgeAt(x0, y0, x1, y1, r()); c.fillRect(p[0] - 1, p[1] + 2 + r() * (d - 4), 2, 1); }
    },
    paper: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 2, 1.5); stroke(c, 'rgba(150,140,115,0.45)', 0.5);
      const covers = ['#2d5aa8', '#a83232', '#3d8a4a', '#6b3fa0'];
      for (let k = 6 + r() * 6; k < d - 1; k += 9 + r() * 9) {
        c.beginPath(); c.moveTo(x0, y0 + k); c.lineTo(x1, y1 + k); stroke(c, covers[Math.floor(r() * covers.length)], 1.8);
      }
    },
    table: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 3 + r() * 2, 4); stroke(c, 'rgba(0,0,0,0.18)', 0.6);
      c.beginPath(); c.moveTo(x0, y0 + 1.2); c.lineTo(x1, y1 + 1.2); stroke(c, '#d9b46a', 1.4);
      c.beginPath(); c.moveTo(x0, y0 + 3.2); c.lineTo(x1, y1 + 3.2); stroke(c, 'rgba(0,0,0,0.35)', 0.8);
    },
    ice: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath();
      for (let i = 0; i < 4; i++) { const p = edgeAt(x0, y0, x1, y1, 0.1 + r() * 0.8); c.moveTo(p[0], p[1] + 2); c.lineTo(p[0] + (r() - 0.5) * 3, p[1] + d * (0.4 + r() * 0.5)); }
      stroke(c, 'rgba(255,255,255,0.4)', 0.8);
      c.beginPath(); c.moveTo(x0, y0 + 1); c.lineTo(x1, y1 + 1); stroke(c, 'rgba(255,255,255,0.5)', 1.2);
    },
    lava: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 9); stroke(c, 'rgba(0,0,0,0.3)', 0.8);
      c.beginPath();
      for (let i = 0; i < 2; i++) {
        let p = edgeAt(x0, y0, x1, y1, 0.15 + r() * 0.7), y = p[1] + 2;
        c.moveTo(p[0], y);
        for (let k = 0; k < 4 && y < p[1] + d; k++) { y += 3 + r() * 5; c.lineTo(p[0] + (r() - 0.5) * 5, y); }
      }
      stroke(c, 'rgba(255,90,20,0.35)', 2.6);
      stroke(c, '#ffb050', 0.7);
      c.beginPath(); c.moveTo(x0, y0 + 1); c.lineTo(x1, y1 + 1); stroke(c, 'rgba(255,120,40,0.85)', 2);
    },
    obsidian: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath();
      for (let i = 0; i < 3; i++) { const p = edgeAt(x0, y0, x1, y1, r()); c.moveTo(p[0], p[1] + 2 + r() * d * 0.5); c.lineTo(p[0] + 2, p[1] + 6 + r() * d * 0.5); }
      stroke(c, 'rgba(190,160,230,0.22)', 0.8);
      const wl = s.wallLook;
      if (wl && wl.glow) {
        c.beginPath();
        const p = edgeAt(x0, y0, x1, y1, 0.3 + r() * 0.4);
        c.moveTo(p[0], p[1] + 3); c.lineTo(p[0] + 3, p[1] + d * 0.35); c.lineTo(p[0] - 1, p[1] + d * 0.7);
        stroke(c, rgba(wl.glow, 0.35), 2.6); stroke(c, '#ffb050', 0.7);
      }
    },
    marble: function (c, s, x0, y0, x1, y1, d, r) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 16); stroke(c, 'rgba(90,85,95,0.25)', 0.8);
      c.beginPath();
      const p = edgeAt(x0, y0, x1, y1, r());
      c.moveTo(p[0], p[1]); c.bezierCurveTo(p[0] + 6, p[1] + d * 0.3, p[0] - 6, p[1] + d * 0.6, p[0] + 3, p[1] + d);
      stroke(c, 'rgba(110,105,120,0.3)', 0.7);
      const wl = s.wallLook;
      if (wl && wl.trim) { c.beginPath(); c.moveTo(x0, y0 + 2.5); c.lineTo(x1, y1 + 2.5); stroke(c, wl.trim, 1.6); }
    },
    books: function (c, s, x0, y0, x1, y1, d, r, spines) {
      const cols = ['#7c3030', '#2d4f8a', '#3b6b3f', '#6a4a8c', '#8a6a2a', '#2f2f3a'];
      let k = 0;
      while (k < d - 0.5) {
        const th = 5 + Math.floor(r() * 4);
        const col = cols[Math.floor(r() * cols.length)];
        const b0 = Math.min(d, k + th);
        c.beginPath(); c.moveTo(x0, y0 + k); c.lineTo(x1, y1 + k); c.lineTo(x1, y1 + b0); c.lineTo(x0, y0 + b0); c.closePath();
        if (spines) {
          c.fillStyle = col; c.fill();
          c.beginPath();
          const a = edgeAt(x0, y0, x1, y1, 0.3 + r() * 0.2);
          c.moveTo(a[0], a[1] + k + th / 2); c.lineTo(a[0] + 8, a[1] + 4 + k + th / 2);
          stroke(c, 'rgba(240,200,90,0.8)', 0.9);
        } else {
          c.fillStyle = '#ece2c6'; c.fill();
          c.beginPath(); courses(c, x0, y0 + k, x1, y1 + k, b0 - k, 1.6, 1.2); stroke(c, 'rgba(150,135,100,0.45)', 0.4);
          c.beginPath(); c.moveTo(x0, y0 + k + 0.6); c.lineTo(x1, y1 + k + 0.6); stroke(c, col, 1.2);
        }
        k = b0;
      }
    },
    plain: function (c, s, x0, y0, x1, y1, d) {
      c.beginPath(); courses(c, x0, y0, x1, y1, d, 12); stroke(c, 'rgba(0,0,0,0.2)', 0.8);
      if (s.liquid) waterline(c, s, x0, y0, x1, y1);
    },
  };
  function waterline(c, s, x0, y0, x1, y1) {
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + 3); c.lineTo(x0, y0 + 3); c.closePath();
    c.fillStyle = rgba(s.top, 0.85); c.fill();
  }

  // Side faces are cached as images per (style, physical side, role, depth, variant, scale): clip + detail strokes +
  // gradient per face per frame was the single most expensive part of the world pass. A face is painted in its ROLE
  // frame (the left- or right-hand face on screen, today's two shapes) with the pattern of its PHYSICAL side (N/E/S/W:
  // salt + rng stream), so a wall keeps its bricks when the view turns. Quarter views draw them at identity (yaw 0 =
  // today's S = left, E = right); odd angles shear them onto the real top edge and cross-fade the two role colours.
  const FACE_SALT = { N: 13, E: 12, S: 11, W: 14 }, FACE_ADD = { N: 9, E: 5, S: 1, W: 13 };
  const faceCache = canvasLru(24 << 20);
  const FACE_PAD = 2;
  function faceRng(s, dir, variant) { return Iso.stream(U.hash(s.key) ^ Math.imul(variant + FACE_ADD[dir], 0x85ebca6b)); }
  function faceCanvas(roleLeft, d, S) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil((HW + FACE_PAD * 2) * S);
    cv.height = Math.ceil((HH + d + FACE_PAD * 2) * S);
    cv.getContext('2d').setTransform(S, 0, 0, S, (roleLeft ? HW + FACE_PAD : FACE_PAD) * S, FACE_PAD * S);
    return cv;
  }
  /** Quarter-view face image: role frame + role colour + role strokes (today's look), physical-side pattern. */
  function faceKey(s, roleLeft, d, variant, S, dir) { return s.key + '|' + (roleLeft ? 'L' : 'R') + dir + d + '#' + variant + '@' + S; }
  function faceImage(s, roleLeft, d, variant, S, dir) {
    const key = faceKey(s, roleLeft, d, variant, S, dir);
    let cv = faceCache.get(key);
    if (cv) return cv;
    cv = faceCanvas(roleLeft, d, S);
    paintFace(cv.getContext('2d'), s, 0, 0, d, roleLeft, faceRng(s, dir, variant), dir === 'S' || dir === 'W', null, false);
    faceCache.set(key, cv);
    ROT.faceBakes++;
    return cv;
  }
  function drawFace(F, c, s, t, cx, cy, d, roleLeft, dir) {
    d = Math.round(d * 2) / 2;
    const img = faceImage(s, roleLeft, d, Iso.hash(t.x, t.y, FACE_SALT[dir]) & 3, F.texS, dir);
    c.drawImage(img, cx - (roleLeft ? HW + FACE_PAD : FACE_PAD), cy - FACE_PAD, img.width / F.texS, img.height / F.texS);
  }
  /**
   * One face in its role frame (top edge (-HW, 0) -> (0, HH) when roleLeft, else (0, HH) -> (HW, 0)). spines: the
   * DM's rulebook stacks show spines (S / W sides) or pages. color: the fill (default: the role's colour). bare: no
   * outer vertical / front-corner strokes (odd angles draw those per frame), the bottom edge stays.
   */
  function paintFace(c, s, cx, cy, d, isLeft, rng, spines, color, bare) {
    const x0 = isLeft ? cx - HW : cx, y0 = isLeft ? cy : cy + HH;
    const x1 = isLeft ? cx : cx + HW, y1 = isLeft ? cy + HH : cy;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + d); c.lineTo(x0, y0 + d); c.closePath();
    c.fillStyle = color || (isLeft ? s.left : s.right);
    c.fill();
    c.save();
    c.clip();
    const fd = FACE[s.side] || FACE.plain;
    try { fd(c, s, x0, y0, x1, y1, d, rng, spines); } catch (e) { renderError('face ' + s.id, e); }
    const g = c.createLinearGradient(0, Math.min(y0, y1), 0, Math.max(y0, y1) + d);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,' + Math.min(0.5, 0.12 + d / 170) + ')');
    c.fillStyle = g;
    c.fillRect(Math.min(x0, x1) - 1, Math.min(y0, y1) - 1, HW + 2, HH + d + 2);
    c.restore();
    c.lineWidth = 1;
    c.beginPath();
    if (bare) { c.moveTo(x0, y0 + d); c.lineTo(x1, y1 + d); }
    else if (isLeft) { c.moveTo(x0, y0); c.lineTo(x0, y0 + d); c.lineTo(x1, y1 + d); }
    else { c.moveTo(x1, y1); c.lineTo(x1, y1 + d); c.lineTo(x0, y0 + d); }
    c.strokeStyle = 'rgba(8,4,6,0.5)';
    c.stroke();
    if (bare) return;
    c.beginPath();
    c.moveTo(cx, cy + HH + 0.5); c.lineTo(cx, cy + HH + d);
    c.strokeStyle = 'rgba(255,255,255,0.07)';
    c.stroke();
  }
  /** Odd-angle face image: the bare face of a physical side in its current role frame, in one role colour ('L' | 'R'). */
  function faceImageV(s, e, end, d, variant, S) {
    const key = s.key + '|v' + e.dir + e.frame + end + d + '#' + variant + '@' + S;
    let cv = faceCache.get(key);
    if (cv) return cv;
    const isL = e.frame === 'L';
    cv = faceCanvas(isL, d, S);
    paintFace(cv.getContext('2d'), s, 0, 0, d, isL, faceRng(s, e.dir, variant), e.dir === 'S' || e.dir === 'W', end === 'L' ? s.left : s.right, true);
    faceCache.set(key, cv);
    ROT.faceBakes++;
    return cv;
  }
  /**
   * A face at an odd angle: the role-frame image mapped onto the real top edge pa -> pb (verticals stay vertical, the
   * courses follow the edge), the left colour cross-faded into the right one by the face's angle in view.
   */
  function drawFaceV(F, c, s, t, cx, cy, d, e) {
    const ex = e.pb[0] - e.pa[0], ey = e.pb[1] - e.pa[1];
    if (ex < 0.25) return;   // edge-on sliver
    const isL = e.frame === 'L';
    const q0x = isL ? -HW : 0, q0y = isL ? 0 : HH, dqy = isL ? HH : -HH;
    const a = ex / HW, b = (ey - dqy) / HW;
    const variant = Iso.hash(t.x, t.y, FACE_SALT[e.dir]) & 3, S = F.texS;
    c.save();
    c.translate(cx, cy);
    c.transform(a, b, 0, 1, e.pa[0] - a * q0x, e.pa[1] - q0y - b * q0x);
    ROT.warpDraws++;
    const ox = -(isL ? HW + FACE_PAD : FACE_PAD), oy = -FACE_PAD;
    if (e.shade < 0.996) { const img = faceImageV(s, e, 'L', d, variant, S); c.drawImage(img, ox, oy, img.width / S, img.height / S); }
    if (e.shade > 0.004) {
      const img = faceImageV(s, e, 'R', d, variant, S);
      if (e.shade < 0.996) c.globalAlpha *= e.shade;
      c.drawImage(img, ox, oy, img.width / S, img.height / S);
    }
    c.restore();
  }
  /** Every visible face of a column at an odd angle + its silhouette verticals and front-corner highlight. */
  function drawFacesV(F, c, s, t, cx, cy, top, V) {
    const fs = V.faces, ds = [];
    for (let i = 0; i < fs.length; i++) {
      const e = fs[i];
      const d = Math.round((top - faceBottom(F, t.x + e.dx, t.y + e.dy, top)) * STEP * 2) / 2;
      ds.push(d);
      if (d > 0.01) drawFaceV(F, c, s, t, cx, cy, d, e);
    }
    if (!fs.length) return;
    const n = fs.length - 1;
    c.fillStyle = 'rgba(8,4,6,0.5)';
    if (ds[0] > 0.01) c.fillRect(cx + fs[0].pa[0] - 0.5, cy + fs[0].pa[1], 1, ds[0]);
    if (ds[n] > 0.01) c.fillRect(cx + fs[n].pb[0] - 0.5, cy + fs[n].pb[1], 1, ds[n]);
    if (n === 1 && Math.max(ds[0], ds[1]) > 0.6) {
      c.fillStyle = 'rgba(255,255,255,0.07)';
      c.fillRect(cx + fs[0].pb[0] - 0.5, cy + fs[0].pb[1] + 0.5, 1, Math.max(ds[0], ds[1]) - 0.5);
    }
  }

  // contact-shadow strips per edge in uv (two rects each), drawn W, N, E, S: alpha fills are order-dependent
  const SHADOW_ORDER = ['W', 'N', 'E', 'S'];
  const SHADOW_STRIPS = {
    W: [-0.5, -0.5, 0.2, 1, -0.5, -0.5, 0.1, 1], N: [-0.5, -0.5, 1, 0.2, -0.5, -0.5, 1, 0.1],
    E: [0.3, -0.5, 0.2, 1, 0.4, -0.5, 0.1, 1], S: [-0.5, 0.3, 1, 0.2, -0.5, 0.4, 1, 0.1],
  };
  function drawTop(F, c, t, s, cx, cy) {
    const V = Iso.view();
    const variant = Iso.hash(t.x, t.y, 77) & 3;
    const grid = F.showGrid && !s.wall;
    const flip = !!(s.flip && (Iso.hash(t.x, t.y, 91) & 1));
    // a mirrored variant at yaw θ is the screen mirror of the bake at -θ (S_x·A(-θ) = A(θ)·(u <-> v))
    const target = flip ? Iso.normYaw(-V.yaw) : V.yaw;
    const by = bakeYawFor(s, variant, F.texS, grid, target);
    const tex = topTexture(s, variant, F.texS, grid, by);
    const tw = (HW + TEX_PAD) * 2, th = (HH + TEX_PAD) * 2;
    if (!flip && by === target) {
      c.drawImage(tex, cx - HW - TEX_PAD, cy - HH - TEX_PAD, tw, th);
    } else {
      c.save(); c.translate(cx, cy);
      if (flip) c.scale(-1, 1);
      if (by !== target) {
        // a nearby bake through the exact residual warp W(target - bake)
        const w = Iso.makeView(target - by).warp;
        c.transform(w[0], w[1], w[2], w[3], 0, 0);
        ROT.warpDraws++;
      }
      c.drawImage(tex, -HW - TEX_PAD, -HH - TEX_PAD, tw, th);
      c.restore();
    }
    const pf = prefetchYaw();
    if (pf !== null) prefetchTop(s, variant, F.texS, grid, flip ? Iso.normYaw(-pf) : pf);
    if (t.h > 0 && !s.wall) fillDiamond(c, cx, cy, 'rgba(255,236,210,' + Math.min(0.12, t.h * 0.03) + ')');
    if (s.levels > 0.5 && (t.y === 0 || t.x === 0)) {
      // a cut-away border wall shows its section: a darker cap and a light inset rim
      const k = cutK(t);
      if (k > 0.001) {
        fillDiamond(c, cx, cy, 'rgba(24,14,12,' + (0.42 * k) + ')');
        c.beginPath(); diamond(c, cx, cy, HW - 4, HH - 2); stroke(c, 'rgba(255,230,200,' + (0.35 * k) + ')', 1.2);
      }
    }
    // contact shadow cast by taller neighbours behind (weighted by how far each edge faces away from the viewer)
    if (!s.wall) {
      const top = topLevel(F, t);
      let strips = null;
      for (let i = 0; i < 4; i++) {
        const e = V.edges[SHADOW_ORDER[i]];
        if (!(e.shadowW > 0)) continue;
        const n = gridTile(F, t.x + e.dx, t.y + e.dy);
        const dh = n ? topLevel(F, n) - top : 0;
        if (dh > 0.01) (strips = strips || []).push(e, dh);
      }
      if (strips) {
        c.save(); c.translate(cx, cy);
        inUV(c, function () {
          for (let i = 0; i < strips.length; i += 2) {
            const e = strips[i], r = SHADOW_STRIPS[e.dir];
            c.fillStyle = 'rgba(0,0,0,' + Math.min(0.3, 0.12 + strips[i + 1] * 0.06) * e.shadowW + ')';
            c.fillRect(r[0], r[1], r[2], r[3]); c.fillRect(r[4], r[5], r[6], r[7]);
          }
        });
        c.restore();
      }
    }
    if (s.liquid) drawLiquid(F, c, t, s, cx, cy);
    else if (s.id === 'ice') drawIceGlint(F, c, t, cx, cy);
    if (s.def && typeof s.def.draw === 'function' && !TERRAIN[s.id]) {
      c.save(); c.translate(cx, cy);
      // content terrain painters draw ground art in yaw-0 tile px: the exact ground warp lays it onto this view's quad
      if (!V.legacy) { c.transform(V.warp[0], V.warp[1], V.warp[2], V.warp[3], 0, 0); ROT.warpDraws++; }
      safePaint('terrain:' + s.id, 'terrain draw ' + s.id, s.def.draw, s.def, [Iso.painter(c, { t: time, tile: t, pal: s.def.colors || {} }), t, time]);
      c.restore();
    }
  }

  // Animated liquid layer. Everything stays inside the tile analytically (no clip: clips are costly): the diamond at
  // the quarter views, the inscribed ellipse at odd angles.
  function drawLiquid(F, c, t, s, cx, cy) {
    const ph = Iso.rand(t.x, t.y, 5) * TAU;
    if (s.liquid === 'lava') {
      c.beginPath(); diamond(c, cx, cy, HW, HH);
      c.fillStyle = 'rgba(255,220,80,' + (0.08 + 0.12 * pulse(1.6, ph)) + ')';
      c.fill();
      for (let i = 0; i < 2; i++) {
        const k = (time * 0.45 + i * 0.5 + ph / TAU) % 1;
        const bx = cx + Math.sin(ph * 3 + i * 2.1) * 13, by = cy + Math.cos(ph * 2 + i * 1.7) * 5;
        const br = 0.8 + k * 3;
        c.beginPath(); c.ellipse(bx, by - k * 1.5, br, br * 0.6, 0, 0, TAU);
        c.fillStyle = 'rgba(255,240,150,' + (0.85 * (1 - k)) + ')'; c.fill();
      }
      F.lights.push({ x: cx, y: cy, r: 46, color: '#ff6a1a', a: 0.16 + 0.05 * pulse(2.2, ph) });
      return;
    }
    const V = Iso.view();
    const deep = s.liquid === 'deep';
    c.strokeStyle = deep ? 'rgba(170,210,255,0.18)' : 'rgba(225,245,255,0.32)';
    c.lineWidth = 1;
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const k = (time * (deep ? 0.12 : 0.22) + i / 3 + ph / TAU) % 1;
      let y, half;
      if (V.quarter >= 0) {
        y = cy - HH + 4 + k * (HH * 2 - 8);
        half = (1 - Math.abs(y - cy) / HH) * HW * 0.55;
      } else {
        y = cy - V.eb + 3 + k * (V.eb * 2 - 6);
        const q = (y - cy) / V.eb;
        half = Math.sqrt(Math.max(0, 1 - q * q)) * V.ea * 0.55;
      }
      const x = cx + Math.sin(time * 0.9 + i * 2 + ph) * 6 * (half / (HW * 0.55));
      c.moveTo(x - half * 0.6, y); c.quadraticCurveTo(x, y - 1.6, x + half * 0.6, y);
    }
    c.stroke();
    const tw = pulse(3.1, ph * 2);
    if (!deep && tw > 0.8) {
      const sx = cx + Math.cos(ph * 5) * 12, sy = cy + Math.sin(ph * 7) * 5;
      c.fillStyle = 'rgba(255,255,255,' + ((tw - 0.8) * 4) + ')';
      c.fillRect(sx - 1.5, sy - 0.3, 3, 0.6); c.fillRect(sx - 0.3, sy - 1.2, 0.6, 2.4);
    }
  }

  /** A glint sweeping across an icy tile; corners sit on the tile edge (or its inscribed ellipse) so no clip is needed. */
  function drawIceGlint(F, c, t, cx, cy) {
    const k = (time * 0.18 + Iso.rand(t.x, t.y, 6)) % 1.6;
    if (k > 1) return;
    const V = Iso.view();
    let half, x;
    if (V.quarter >= 0) {
      half = function (px) { return HH * Math.max(0, 1 - Math.abs(px - cx) / HW); };
      x = cx - HW + 8 + k * (HW * 2 - 16);
    } else {
      half = function (px) { const q = (px - cx) / V.ea; return V.eb * Math.sqrt(Math.max(0, 1 - q * q)); };
      x = cx - V.ea + 8 + k * (V.ea * 2 - 16);
    }
    const a = x + 3, b = x - 5, d = x - 9;
    c.beginPath();
    c.moveTo(x, cy - half(x)); c.lineTo(a, cy - half(a)); c.lineTo(b, cy + half(b)); c.lineTo(d, cy + half(d)); c.closePath();
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fill();
  }

  /**
   * A pit: dark hole, the inner walls under every back edge (the neighbour's side seen from inside: shaded like a face
   * with the opposite normal), a depth gradient, rims along the back / front chains, and the occasional pair of eyes.
   */
  function drawPitTop(F, c, t, cx, cy) {
    const V = Iso.view();
    c.save();
    c.beginPath(); diamond(c, cx, cy, HW, HH); c.clip();
    c.fillStyle = '#060405';
    c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
    const D = 26;
    const back = V.edgeList.filter(function (e) { return e.back; })
      .sort(function (a, b) { return (a.pa[0] + a.pb[0]) - (b.pa[0] + b.pb[0]); });
    for (let i = 0; i < back.length; i++) {
      const e = back[i];
      const nb = gridTile(F, t.x + e.dx, t.y + e.dy), ns = nb && terrainStyle(nb.t, F.theme);
      if (!ns || ns.pit) continue;
      const a = e.pa[0] <= e.pb[0] ? e.pa : e.pb, b = a === e.pa ? e.pb : e.pa;   // the edge, left -> right
      c.beginPath(); c.moveTo(cx + a[0], cy + a[1]); c.lineTo(cx + b[0], cy + b[1]); c.lineTo(cx + b[0], cy + b[1] + D); c.lineTo(cx + a[0], cy + a[1] + D); c.closePath();
      c.fillStyle = mix(shade(ns.left, -0.1), shade(ns.right, -0.25), e.opp.shade); c.fill();
      c.beginPath(); courses(c, cx + a[0], cy + a[1], cx + b[0], cy + b[1], D, 8); stroke(c, 'rgba(0,0,0,0.35)', 0.8);
    }
    const g = c.createLinearGradient(0, cy - V.hy, 0, cy + V.hy);
    g.addColorStop(0, 'rgba(4,2,3,0)');
    g.addColorStop(0.55, 'rgba(4,2,3,0.85)');
    g.addColorStop(1, 'rgba(4,2,3,1)');
    c.fillStyle = g;
    c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
    // something lives down there (and it is judging you)
    if (Iso.rand(t.x, t.y, 13) < 0.35) {
      const cyc = (time * 0.23 + Iso.rand(t.x, t.y, 14) * 7) % 7;
      if (cyc > 4.6 && cyc < 6.6 && Math.abs(cyc - 5.6) > 0.08) {
        const ex = cx + (Iso.rand(t.x, t.y, 15) - 0.5) * 14, ey = cy + 5;
        c.fillStyle = 'rgba(255,214,90,0.9)';
        c.beginPath(); c.ellipse(ex - 2.6, ey, 1.2, 0.8, 0, 0, TAU); c.ellipse(ex + 2.6, ey, 1.2, 0.8, 0, 0, TAU); c.fill();
      }
    }
    c.restore();
    c.beginPath(); chainPath(c, V.backChain, cx, cy, 1);
    stroke(c, 'rgba(0,0,0,0.6)', 1.2);
    c.beginPath(); chainPath(c, V.frontChain, cx, cy, 1);
    stroke(c, 'rgba(255,255,255,0.1)', 1);
  }

  /** Full block for one tile: visible faces, top, flat surface layer, overlay + telegraph highlights. */
  function drawTile(F, c, t) {
    const s = terrainStyle(t.t, F.theme);
    const top = topLevel(F, t);
    const wp = Iso.toWorld(t.x, t.y, top);
    const cx = wp.x, cy = wp.y;
    const V = Iso.view();
    if (V.quarter >= 0) {
      for (let i = 0; i < V.faces.length; i++) {
        const e = V.faces[i];
        const d = (top - faceBottom(F, t.x + e.dx, t.y + e.dy, top)) * STEP;
        if (d > 0.01) drawFace(F, c, s, t, cx, cy, d, e.frame === 'L', e.dir);
      }
    } else drawFacesV(F, c, s, t, cx, cy, top, V);
    const pf = prefetchYaw();
    if (pf !== null) prefetchFaces(F, s, t, pf);
    if (s.pit) drawPitTop(F, c, t, cx, cy);
    else drawTop(F, c, t, s, cx, cy);
    if (t.surface && !s.wall) drawSurfaceFlat(F, c, t, cx, cy);
    drawTileOverlay(F, c, t, cx, cy, top);
  }

  // ======================================================================================================
  // Surfaces (flat layer clipped to the tile top + optional volume layer drawn with objects)
  // ======================================================================================================
  function uvBlob(c, cx, cy, u, v, r, color) {
    c.save(); c.translate(cx, cy);
    inUV(c, function () { c.beginPath(); c.arc(u, v, r, 0, TAU); c.fillStyle = color; c.fill(); });
    c.restore();
  }
  function flame(c, x, y, w, h, sway, a) {
    const g = c.createLinearGradient(0, y, 0, y - h);
    g.addColorStop(0, 'rgba(255,240,170,' + a + ')');
    g.addColorStop(0.35, 'rgba(255,150,40,' + a * 0.9 + ')');
    g.addColorStop(1, 'rgba(220,40,10,0)');
    c.beginPath();
    c.moveTo(x - w, y);
    c.quadraticCurveTo(x - w * 1.1, y - h * 0.45, x + sway, y - h);
    c.quadraticCurveTo(x + w * 1.1, y - h * 0.45, x + w, y);
    c.quadraticCurveTo(x, y + w * 0.5, x - w, y);
    c.fillStyle = g;
    c.fill();
  }
  function puff(F, c, cx, cy, ph, color, alpha, n, speed, size) {
    for (let i = 0; i < n; i++) {
      const k = (time * speed + i / n + ph) % 1;
      const x = cx + Math.sin(i * 2.3 + ph) * 12 + Math.sin(time * 0.8 + i) * 3;
      const y = cy - 2 - k * 30;
      const r = size * (0.55 + k * 0.9);
      c.beginPath(); c.arc(x, y, r, 0, TAU);
      c.fillStyle = rgba(color, alpha * Math.sin(Math.PI * Math.min(1, k * 1.15)));
      c.fill();
    }
  }

  const SURF = {
    fire: {
      flat: function (F, c, cx, cy) {
        const g = c.createRadialGradient(cx, cy, 2, cx, cy, HW);
        g.addColorStop(0, 'rgba(255,200,70,0.72)');
        g.addColorStop(0.6, 'rgba(255,95,20,0.48)');
        g.addColorStop(1, 'rgba(150,25,8,0.3)');
        c.fillStyle = g; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
      },
      vol: function (F, c, cx, cy, ph, t) {
        const r = Iso.stream(Iso.hash(t.x, t.y, 41));
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const p = P((r() - 0.5) * 0.7, (r() - 0.5) * 0.7);
          const f = 0.72 + 0.28 * Math.sin(time * (8 + i) + ph + i);
          flame(c, cx + p[0], cy + p[1], 3 + r() * 2.2, (9 + r() * 8) * f, Math.sin(time * 4 + i * 1.7 + ph) * 2.2, 0.75);
        }
        for (let i = 0; i < 3; i++) {
          const k = (time * 0.8 + i * 0.33 + ph) % 1;
          c.fillStyle = 'rgba(255,200,90,' + (1 - k) + ')';
          c.fillRect(cx + Math.sin(i * 3 + ph + time * 2) * 9, cy - 4 - k * 28, 1.4, 1.4);
        }
        c.restore();
        F.lights.push({ x: cx, y: cy - 6, r: 58, color: '#ff8a2a', a: 0.26 + 0.07 * pulse(11, ph) });
      },
    },
    poison: {
      flat: function (F, c, cx, cy, ph) {
        uvBlob(c, cx, cy, -0.1, 0.05, 0.3, 'rgba(105,190,55,0.5)');
        uvBlob(c, cx, cy, 0.14, -0.08, 0.24, 'rgba(105,190,55,0.5)');
        uvBlob(c, cx, cy, 0.02, 0.02, 0.16, 'rgba(55,125,25,0.45)');
        for (let i = 0; i < 3; i++) {
          const k = (time * 0.6 + i * 0.37 + ph) % 1;
          const bx = cx + Math.sin(ph * 2 + i * 2.4) * 11, by = cy + Math.cos(ph + i * 1.9) * 5;
          c.beginPath(); c.ellipse(bx, by, 0.6 + k * 2.6, (0.6 + k * 2.6) * 0.7, 0, 0, TAU);
          c.fillStyle = 'rgba(160,240,100,' + 0.35 * (1 - k) + ')'; c.fill();
          c.strokeStyle = 'rgba(210,255,160,' + 0.8 * (1 - k) + ')'; c.lineWidth = 0.6; c.stroke();
        }
        c.beginPath(); c.ellipse(cx - 6, cy - 3, 4, 1, -0.2, 0, TAU); c.fillStyle = 'rgba(230,255,200,0.25)'; c.fill();
      },
      vol: function (F, c, cx, cy, ph) { puff(F, c, cx, cy, ph, '#9be26a', 0.12, 2, 0.18, 6); },
    },
    water: {
      flat: function (F, c, cx, cy, ph) {
        uvBlob(c, cx, cy, -0.06, 0.04, 0.3, 'rgba(90,170,235,0.42)');
        uvBlob(c, cx, cy, 0.14, -0.1, 0.22, 'rgba(90,170,235,0.42)');
        const k = (time * 0.45 + ph) % 1;
        c.beginPath(); c.ellipse(cx, cy, 3 + k * 13, (3 + k * 13) * 0.5, 0, 0, TAU);
        c.strokeStyle = 'rgba(225,245,255,' + 0.45 * (1 - k) + ')'; c.lineWidth = 0.8; c.stroke();
        c.beginPath(); c.ellipse(cx - 5, cy - 3, 5, 1.2, -0.2, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.22)'; c.fill();
      },
    },
    oil: {
      flat: function (F, c, cx, cy, ph) {
        uvBlob(c, cx, cy, -0.05, 0.05, 0.32, 'rgba(22,17,12,0.74)');
        uvBlob(c, cx, cy, 0.16, -0.12, 0.22, 'rgba(22,17,12,0.74)');
        const sh = Math.sin(time * 0.7 + ph) * 10;
        const g = c.createLinearGradient(cx - 18 + sh, cy - 6, cx + 18 + sh, cy + 6);
        g.addColorStop(0, 'rgba(255,60,200,0)'); g.addColorStop(0.3, 'rgba(255,60,200,0.22)');
        g.addColorStop(0.5, 'rgba(60,220,255,0.22)'); g.addColorStop(0.7, 'rgba(255,230,60,0.2)'); g.addColorStop(1, 'rgba(255,230,60,0)');
        c.beginPath(); c.ellipse(cx, cy, 18, 6, -0.25, 0, TAU); c.fillStyle = g; c.fill();
      },
    },
    ice: {
      flat: function (F, c, cx, cy, ph, t) {
        c.beginPath(); diamond(c, cx, cy, HW - 4, HH - 2); c.fillStyle = 'rgba(205,238,255,0.58)'; c.fill();
        const r = Iso.stream(Iso.hash(t.x, t.y, 43));
        c.beginPath();
        for (let i = 0; i < 3; i++) {
          const p = P((r() - 0.5) * 0.7, (r() - 0.5) * 0.7);
          c.moveTo(cx + p[0], cy + p[1]); c.lineTo(cx + p[0] + (r() - 0.5) * 14, cy + p[1] + (r() - 0.5) * 6);
        }
        stroke(c, 'rgba(255,255,255,0.75)', 0.6);
        drawIceGlint(F, c, t, cx, cy);
      },
    },
    blood: {
      flat: function (F, c, cx, cy, ph, t) {
        const r = Iso.stream(Iso.hash(t.x, t.y, 44));
        for (let i = 0; i < 4; i++) uvBlob(c, cx, cy, (r() - 0.5) * 0.5, (r() - 0.5) * 0.5, 0.08 + r() * 0.16, 'rgba(120,6,14,0.82)');
        c.fillStyle = 'rgba(120,6,14,0.85)';
        for (let i = 0; i < 6; i++) { const p = rp(r); c.beginPath(); c.ellipse(cx + p[0], cy + p[1], 1 + r(), 0.6 + r() * 0.5, 0, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(cx - 4, cy - 2, 3, 0.9, -0.2, 0, TAU); c.fillStyle = 'rgba(255,190,190,0.25)'; c.fill();
      },
    },
    web: {
      flat: function (F, c, cx, cy, ph, t) {
        const r = Iso.stream(Iso.hash(t.x, t.y, 45));
        const ox = cx + (r() - 0.5) * 8, oy = cy + (r() - 0.5) * 4;
        const spokes = [];
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + r() * 0.3; spokes.push([Math.cos(a) * 30, Math.sin(a) * 15]); }
        c.beginPath();
        for (let i = 0; i < 8; i++) { c.moveTo(ox, oy); c.lineTo(ox + spokes[i][0], oy + spokes[i][1]); }
        for (let ring = 1; ring <= 3; ring++) {
          const f = ring * 0.28;
          for (let i = 0; i <= 8; i++) {
            const s = spokes[i % 8], x = ox + s[0] * f, y = oy + s[1] * f;
            if (i === 0) c.moveTo(x, y);
            else { const pr = spokes[(i - 1) % 8]; c.quadraticCurveTo(ox + (pr[0] + s[0]) * f * 0.42, oy + (pr[1] + s[1]) * f * 0.42, x, y); }
          }
        }
        stroke(c, 'rgba(240,240,248,0.62)', 0.55);
        c.beginPath(); c.arc(ox + 3, oy - 1, 1.2, 0, TAU); c.fillStyle = '#1c1418'; c.fill();
      },
    },
    steam: {
      flat: function (F, c, cx, cy) { c.fillStyle = 'rgba(235,240,245,0.22)'; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2); },
      vol: function (F, c, cx, cy, ph) { puff(F, c, cx, cy, ph, '#f2f6fa', 0.42, 5, 0.32, 8); },
    },
    smoke: {
      flat: function (F, c, cx, cy) { c.fillStyle = 'rgba(55,55,62,0.32)'; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2); },
      vol: function (F, c, cx, cy, ph) { puff(F, c, cx, cy, ph, '#54545c', 0.5, 5, 0.2, 10); },
    },
    holy: {
      flat: function (F, c, cx, cy, ph) {
        const g = c.createRadialGradient(cx, cy, 1, cx, cy, HW);
        g.addColorStop(0, 'rgba(255,236,160,0.6)'); g.addColorStop(1, 'rgba(255,220,120,0.08)');
        c.fillStyle = g; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
        for (let i = 0; i < 4; i++) {
          const tw = pulse(4 + i, ph + i * 1.3);
          if (tw < 0.6) continue;
          const p = P(Math.sin(ph + i * 2) * 0.35, Math.cos(ph * 1.3 + i) * 0.35);
          c.fillStyle = 'rgba(255,255,230,' + (tw - 0.6) * 2.4 + ')';
          c.fillRect(cx + p[0] - 2, cy + p[1] - 0.3, 4, 0.6); c.fillRect(cx + p[0] - 0.3, cy + p[1] - 2, 0.6, 4);
        }
      },
      vol: function (F, c, cx, cy, ph) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const x = cx + (i - 1) * 10 + Math.sin(time + i + ph) * 2, hgt = 30 + 8 * pulse(2, i + ph);
          const g = c.createLinearGradient(0, cy, 0, cy - hgt);
          g.addColorStop(0, 'rgba(255,236,170,0.32)'); g.addColorStop(1, 'rgba(255,236,170,0)');
          c.fillStyle = g; c.fillRect(x - 2.2, cy - hgt, 4.4, hgt);
        }
        c.restore();
        F.lights.push({ x: cx, y: cy - 4, r: 44, color: '#ffe08a', a: 0.14 });
      },
    },
    electric: {
      flat: function (F, c, cx, cy, ph, t) {
        c.fillStyle = 'rgba(110,170,255,0.2)'; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
        const r = Iso.stream(Iso.hash(t.x, t.y, Math.floor(time * 12)));
        c.save(); c.globalCompositeOperation = 'lighter';
        c.beginPath();
        for (let i = 0; i < 2; i++) {
          let p = rp(r); c.moveTo(cx + p[0], cy + p[1]);
          for (let k = 0; k < 4; k++) { p = [p[0] + (r() - 0.5) * 16, p[1] + (r() - 0.5) * 8]; c.lineTo(cx + p[0], cy + p[1]); }
        }
        stroke(c, 'rgba(140,200,255,0.9)', 1.4);
        stroke(c, 'rgba(255,255,255,0.95)', 0.5);
        c.restore();
        F.lights.push({ x: cx, y: cy, r: 34, color: '#7ab8ff', a: 0.1 + 0.12 * r() });
      },
    },
    cheeto: {
      flat: function (F, c, cx, cy, ph, t) {
        c.fillStyle = 'rgba(255,150,40,0.16)'; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
        const r = Iso.stream(Iso.hash(t.x, t.y, 46));
        for (let i = 0; i < 26; i++) { const p = rp(r); c.fillStyle = i % 3 ? '#ff9a1f' : '#d9700e'; c.fillRect(cx + p[0], cy + p[1], 1.1, 0.8); }
        c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const p = P((r() - 0.5) * 0.6, (r() - 0.5) * 0.6), x = cx + p[0], y = cy + p[1];
          c.beginPath(); c.moveTo(x - 4, y); c.quadraticCurveTo(x - 1, y - 3 - r() * 2, x + 4, y - 1);
          c.strokeStyle = '#c45f0a'; c.lineWidth = 3.2; c.stroke();
          c.strokeStyle = '#ff9f2a'; c.lineWidth = 2.2; c.stroke();
        }
      },
    },
  };

  function drawSurfaceFlat(F, c, t, cx, cy) {
    const sf = t.surface;
    if (!sf || !sf.id) return;
    const p = SURF[sf.id];
    const ph = Iso.rand(t.x, t.y, 31) * TAU;
    c.save();
    c.beginPath(); diamond(c, cx, cy, HW - 0.5, HH - 0.25); c.clip();
    c.globalAlpha = sf.turns === 1 ? 0.7 : 1;
    if (p) {
      try { p.flat(F, c, cx, cy, ph, t); } catch (e) { renderError('surface ' + sf.id, e); }
    } else {
      const def = DD.getSurface ? DD.getSurface(sf.id) : null;
      let drawn = false;
      if (def && typeof def.draw === 'function') {
        c.translate(cx, cy);
        // unwarped (marbles stay round, caltrops upright) in the quad clip; g.diamond is the view's tile quad
        drawn = safePaint('surface:' + sf.id, 'surface draw ' + sf.id, def.draw, def, [Iso.painter(c, { t: time, tile: t, ground: true }), sf, time]);
        c.translate(-cx, -cy);
      }
      if (!drawn) {
        const col = (def && def.color) || 'rgba(255,255,255,0.3)';
        c.fillStyle = col; c.fillRect(cx - HW, cy - HH, HW * 2, HH * 2);
        c.globalAlpha *= 0.25 + 0.2 * pulse(2.4, ph);
        c.beginPath(); diamond(c, cx, cy, HW * 0.55, HH * 0.55); c.fillStyle = '#ffffff'; c.fill();
      }
    }
    c.restore();
  }
  /**
   * The unclipped volume layer, drawn with the objects of its diagonal (so units further back are covered by it):
   * flames, steam, smoke, holy light; content surfaces may add `def.drawVolume(g, surface, t)` (origin = tile top
   * center, world px) for clouds that billow above the tile, e.g. Josiah's Plague Miasma.
   */
  function drawSurfaceVolume(F, c, t, cx, cy) {
    const sf = t.surface;
    if (!sf || !sf.id) return;
    const p = SURF[sf.id];
    if (p) {
      if (!p.vol) return;
      c.save();
      c.globalAlpha = sf.turns === 1 ? 0.7 : 1;
      try { p.vol(F, c, cx, cy, Iso.rand(t.x, t.y, 31) * TAU, t); } catch (e) { renderError('surface ' + sf.id, e); }
      c.restore();
      return;
    }
    const def = DD.getSurface ? DD.getSurface(sf.id) : null;
    if (!def || typeof def.drawVolume !== 'function') return;
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = sf.turns === 1 ? 0.7 : 1;
    safePaint('surfaceVol:' + sf.id, 'surface drawVolume ' + sf.id, def.drawVolume, def, [Iso.painter(c, { t: time, tile: t, zoom: F.zoom }), sf, time]);
    c.restore();
  }

  // ======================================================================================================
  // Per-tile overlay highlights (drawn under objects/units so they stay readable)
  // ======================================================================================================
  const hatchCache = new WeakMap();
  /** Moving diagonal hatch: 'now' (red), 'later' (amber) or 'tape' (cream + red danger tape: reads on red floors too). */
  function hatchPattern(c, delayed, kind) {
    let pats = hatchCache.get(c);
    if (!pats) {
      pats = {};
      [['now', 'rgba(255,90,70,0.85)'], ['later', 'rgba(255,190,70,0.75)'], ['tape', 'rgba(255,238,214,0.9)', 'rgba(150,10,10,0.75)']].forEach(function (d) {
        const cv = document.createElement('canvas');
        cv.width = 12; cv.height = 12;
        const k = cv.getContext('2d');
        k.lineWidth = 2.2;
        if (d[2]) {
          k.strokeStyle = d[2]; k.beginPath();
          for (let i = -12; i <= 24; i += 6) { k.moveTo(i + 3, 12); k.lineTo(i + 15, 0); }
          k.stroke();
        }
        k.strokeStyle = d[1];
        k.beginPath();
        for (let i = -12; i <= 24; i += 6) { k.moveTo(i, 12); k.lineTo(i + 12, 0); }
        k.stroke();
        pats[d[0]] = c.createPattern(cv, 'repeat');
      });
      hatchCache.set(c, pats);
    }
    const pat = pats[kind || (delayed ? 'later' : 'now')];
    if (pat && pat.setTransform && typeof DOMMatrix === 'function') {
      try { pat.setTransform(new DOMMatrix([1, 0, 0, 1, (time * 9) % 12, 0])); } catch (e) { /* older engines: static hatch */ }
    }
    return pat;
  }

  /**
   * Threat shading's still texture: a staggered grid of cream dots ringed in umber. Dots line up with no plank, tile
   * edge or wind-up tape at any view, so the shading shows on light, dark and busy floors alike.
   */
  const threatPatCache = new WeakMap();
  function threatPattern(c) {
    if (threatPatCache.has(c)) return threatPatCache.get(c);
    const cv = document.createElement('canvas');
    cv.width = 10; cv.height = 10;
    const k = cv.getContext('2d');
    [[2.5, 2.5], [7.5, 7.5]].forEach(function (p) {
      k.beginPath(); k.arc(p[0], p[1], 1.8, 0, TAU);
      k.fillStyle = 'rgba(255,238,210,0.98)'; k.fill();
      k.lineWidth = 1.1; k.strokeStyle = 'rgba(70,16,0,0.85)'; k.stroke();
    });
    const pat = c.createPattern(cv, 'repeat');
    threatPatCache.set(c, pat);
    return pat;
  }
  function inSet(F, set, x, y, top) {
    if (x < 0 || y < 0 || x >= F.gw || y >= F.gh) return false;
    if (!set[y * F.gw + x]) return false;
    return Math.abs(topLevel(F, F.tiles[y * F.gw + x]) - top) < 0.01;
  }
  /** Stroke the physical edges (N, E, S, W) of a tile quad scaled by k for which open(edge) holds (merged outlines). */
  function quadEdges(c, cx, cy, k, open) {
    const V = Iso.view(), q = V.corners;
    for (let i = 0; i < 4; i++) {
      const e = V.edgeList[i];
      if (!open(e)) continue;
      c.moveTo(cx + q[e.sa][0] * k, cy + q[e.sa][1] * k);
      c.lineTo(cx + q[e.sb][0] * k, cy + q[e.sb][1] * k);
    }
  }
  /** Fill a tile and stroke only the edges on the region's boundary (merged outline). */
  function regionTile(F, c, t, cx, cy, top, set, fill, line, width) {
    c.beginPath(); diamond(c, cx, cy, HW, HH); c.fillStyle = fill; c.fill();
    c.beginPath();
    quadEdges(c, cx, cy, (HW - 2.5) / HW, function (e) { return !inSet(F, set, t.x + e.dx, t.y + e.dy, top); });
    c.lineCap = 'round';
    stroke(c, line, width || 1.8);
  }

  /**
   * Rules run (moving through allies): an ally's tile that a move walks through but can't end on. Part of the move
   * region (its outline runs round it, no hole), a lighter fill and a dashed inner ring: "through, not to".
   */
  function passTile(F, c, t, cx, cy, top) {
    regionTile(F, c, t, cx, cy, top, F.ov.moveAll, 'rgba(60,140,255,0.13)', 'rgba(150,205,255,0.95)');
    c.save();
    c.beginPath(); diamond(c, cx, cy, HW - 8, HH - 4);
    c.setLineDash([4, 3]);
    stroke(c, 'rgba(176,218,255,0.85)', 1.3);
    c.restore();
  }
  /**
   * Rules run (swap): an adjacent ally the mover can trade places with — a blue ring round its feet made of two arcs
   * chasing each other (⇄), drawn under the sprite like the selection ring; brighter while hovered (hot).
   */
  function swapRing(c, x, y, s, hot) {
    const rx = 18 * s, ry = 9 * s, a0 = hot ? time * 2.2 : 0.35;
    c.save();
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU);
    c.fillStyle = 'rgba(80,160,255,' + (hot ? 0.2 : 0.1) + ')'; c.fill();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < 2; i++) {
      const a = a0 + i * Math.PI, b = a + Math.PI * 0.72;
      c.beginPath(); c.ellipse(x, y, rx, ry, 0, a, b);
      c.lineWidth = 3.6; c.strokeStyle = 'rgba(8,18,40,0.7)'; c.stroke();
      c.lineWidth = 1.9; c.strokeStyle = hot ? '#e2f2ff' : 'rgba(170,215,255,0.95)'; c.stroke();
      // the arrow head at the arc's end, along the ellipse's tangent
      const ex = x + rx * Math.cos(b), ey = y + ry * Math.sin(b);
      const tx = -rx * Math.sin(b), ty = ry * Math.cos(b), tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl, uy = ty / tl, k = 4.6 * s;
      c.beginPath();
      c.moveTo(ex + ux * k, ey + uy * k);
      c.lineTo(ex - ux * k * 0.6 - uy * k * 0.8, ey - uy * k * 0.6 + ux * k * 0.8);
      c.lineTo(ex - ux * k * 0.6 + uy * k * 0.8, ey - uy * k * 0.6 - ux * k * 0.8);
      c.closePath();
      c.fillStyle = hot ? '#e2f2ff' : 'rgba(170,215,255,0.95)'; c.fill();
      c.lineWidth = 0.9; c.strokeStyle = 'rgba(8,18,40,0.7)'; c.stroke();
    }
    c.restore();
  }

  /**
   * A wind-up tile: red pulsing fill + moving hatch (calmer for one landing in 2+ of its owner's turns). A tinted one
   * (intent.data.tint) pulses in its own colour under the same red-and-cream danger tape.
   */
  function telegraphFill(F, c, cx, cy, info) {
    const a = info.a;
    const later = info.delayed && !info.now;
    c.beginPath(); diamond(c, cx, cy, HW, HH);
    const p = later ? 0.75 + 0.25 * pulse(3) : 0.62 + 0.38 * pulse(5.5);
    const wash = Math.min(0.6, ((later ? 0.2 : 0.3) + 0.09 * Math.min(2, info.n - 1)) * p) * a;
    if (info.tint) {
      c.save(); c.globalAlpha = Math.min(1, wash * 1.4); c.fillStyle = info.tint; c.fill(); c.restore();
    } else {
      c.fillStyle = 'rgba(255,38,28,' + wash + ')';
      c.fill();
    }
    const pat = hatchPattern(c, false, 'tape');
    if (pat) {
      c.save(); c.globalAlpha = a * (later ? 0.32 : 0.42 + 0.2 * pulse(5.5)); c.fillStyle = pat; c.fill(); c.restore();
    }
  }

  /** Threat shading (v2, hold Alt): orange-red by the damage enemies could deal there before the hero's next turn;
   *  tiles where it would drop the hero get the red hatch. */
  function threatFill(F, c, t, cx, cy, top, i) {
    const ov = F.ov;
    const k = clamp(ov.threatD[i] / ov.threatRef, 0, 1);
    // reads on any floor (warm wood and red carpet too): a stronger orange wash, a still dot texture across every
    // threatened tile (it does not crawl like the wind-up tape), and a dark-backed outline round the region
    c.beginPath(); diamond(c, cx, cy, HW, HH);
    c.fillStyle = 'rgba(255,90,30,' + (0.22 + 0.32 * k) + ')'; c.fill();
    const pat = threatPattern(c);
    if (pat) { c.save(); c.globalAlpha = 0.55 + 0.3 * k; c.fillStyle = pat; c.fill(); c.restore(); }
    c.beginPath();
    quadEdges(c, cx, cy, (HW - 2.5) / HW, function (e) { return !inSet(F, ov.threatSet, t.x + e.dx, t.y + e.dy, top); });
    c.lineCap = 'round';
    stroke(c, 'rgba(36,8,0,0.78)', 3.6);
    stroke(c, 'rgba(255,186,112,0.96)', 1.7);
    if (ov.threatL[i]) {
      c.beginPath(); diamond(c, cx, cy, HW, HH);
      c.fillStyle = 'rgba(150,0,20,0.22)'; c.fill();
      const pat = hatchPattern(c, false);
      if (pat) { c.save(); c.globalAlpha = 0.45; c.fillStyle = pat; c.fill(); c.restore(); }
    }
  }

  function drawTileOverlay(F, c, t, cx, cy, top) {
    const ov = F.ov;
    if (!ov) return;
    const i = t.y * F.gw + t.x;
    if (F.zones) for (let k = 0; k < F.zones.length; k++) if (F.zones[k].set && F.zones[k].set[i]) zoneFill(F, c, t, cx, cy, top, F.zones[k]);
    if (ov.deploy[i]) regionTile(F, c, t, cx, cy, top, ov.deploy, 'rgba(80,220,120,' + (0.18 + 0.07 * pulse(2.5)) + ')', 'rgba(150,255,170,0.9)');
    if (ov.move[i] || (ov.swapSet && ov.swapSet[i])) regionTile(F, c, t, cx, cy, top, ov.moveAll, 'rgba(60,140,255,0.27)', 'rgba(150,205,255,0.95)');
    else if (ov.pass && ov.pass[i]) passTile(F, c, t, cx, cy, top);
    if (ov.threatSet && ov.threatSet[i]) threatFill(F, c, t, cx, cy, top, i);
    if (ov.reach && ov.reach[i]) regionTile(F, c, t, cx, cy, top, ov.reach, 'rgba(255,70,60,' + (0.08 + 0.05 * pulse(3)) + ')', 'rgba(255,128,112,0.9)', 1.5);
    if (ov.interact[i]) {
      regionTile(F, c, t, cx, cy, top, ov.interact, 'rgba(255,215,60,' + (0.16 + 0.12 * pulse(4)) + ')', 'rgba(255,225,110,0.95)', 1.6);
    }
    if (F.tele && F.tele[i]) telegraphFill(F, c, cx, cy, F.tele[i]);
    if (ov.target[i]) {
      c.beginPath(); diamond(c, cx, cy, HW, HH); c.fillStyle = 'rgba(255,245,200,0.1)'; c.fill();
      c.beginPath(); diamond(c, cx, cy, HW - 4, HH - 2);
      stroke(c, 'rgba(255,226,120,' + (0.55 + 0.4 * pulse(5)) + ')', 1.6);
    }
    if (ov.area[i]) regionTile(F, c, t, cx, cy, top, ov.area, 'rgba(255,135,30,0.42)', 'rgba(255,196,96,1)', 2);
  }

  // ======================================================================================================
  // Objects. Painters draw in world px with the origin at the tile top center (+y down), using the
  // painter helper g (DD.Iso.painter). E = { F, cx, cy, tile } gives world coords for lights/occluders.
  // ======================================================================================================
  const OUT = '#1a1014';
  const OBJ_H = {
    crate: 24, barrel: 26, barrel_explosive: 28, keg: 22, pillar: 64, rock: 20, tree: 78, dead_tree: 66,
    bush: 18, mushroom: 18, gravestone: 26, coffin: 12, statue: 58, lever: 22, pressure_plate: 3, chest: 20,
    fountain: 28, brazier: 34, spikes: 10, totem: 54, bookshelf: 56, candles: 20, mirror: 44, d20: 36,
    soda_can: 48, pencil: 10, gold_pile: 16, bones: 6, fence: 22, pipe: 36, valve: 22,
  };
  const OBJ_W = { tree: 26, dead_tree: 22, fountain: 22, bookshelf: 21, statue: 17, pillar: 16 };

  function light(E, dx, dy, r, color, a) {
    const k = E.k || 1;
    E.F.lights.push({ x: E.cx + dx * k, y: E.cy + dy * k, r: r * k, color: color, a: a });
  }
  function shadowBlob(g, rx, ry, a) { g.ellipse(0, 1.5, rx, ry, 'rgba(0,0,0,' + (a || 0.3) + ')'); }
  function objFlag(obj, names) {
    const d = obj.data || {};
    for (let i = 0; i < names.length; i++) if (d[names[i]] !== undefined) return !!d[names[i]];
    for (let i = 0; i < names.length; i++) if (obj[names[i]] !== undefined) return !!obj[names[i]];
    return false;
  }
  function themeIs(E, ids) { return ids.indexOf(E.F.theme) >= 0; }
  function stoneFor(E) {
    if (themeIs(E, ['hoard'])) return { top: '#ece6dc', left: '#cfc7bb', right: '#b1a99d' };
    if (themeIs(E, ['academy'])) return { top: '#8d86a3', left: '#6f6987', right: '#5a556e' };
    if (themeIs(E, ['hellscape'])) return { top: '#4a383c', left: '#382a2e', right: '#2b2023' };
    return { top: '#9a968f', left: '#7b7771', right: '#64605b' };
  }
  function hoops(g, rx, ry, ys, color) {
    const c = g.ctx;
    for (let i = 0; i < ys.length; i++) {
      c.beginPath(); c.ellipse(0, ys[i], rx + 0.4, ry + 0.2, 0, 0, Math.PI);
      c.strokeStyle = color; c.lineWidth = 2; c.stroke();
    }
  }
  function staves(g, rx, ry, h) {
    const c = g.ctx;
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
      const x = i * rx * 0.4, yb = ry * Math.sqrt(Math.max(0, 1 - (x * x) / (rx * rx)));
      c.moveTo(x, yb - h + ry * 0.2); c.lineTo(x, yb);
    }
    c.strokeStyle = 'rgba(40,22,10,0.35)'; c.lineWidth = 0.7; c.stroke();
  }
  function skull(g, x, y, s, bone) {
    g.circle(x, y, 3.6 * s, bone || '#f1ead8', OUT);
    g.rect(x - 2 * s, y + 2 * s, 4 * s, 2.4 * s, bone || '#f1ead8', OUT, 0.8);
    g.circle(x - 1.4 * s, y - 0.2 * s, 1 * s, OUT);
    g.circle(x + 1.4 * s, y - 0.2 * s, 1 * s, OUT);
  }

  // ---- built-in blocks in face space (rotation plan C7.3) ------------------------------------------------------
  // These painters get a yawAware painter (g.box / g.diamond on the view's ground quad, g.faces / g.on / g.quad), so
  // the block turns with the board. Details that belong to one side (a lock, a totem's face, a plinth label) stay on
  // the physical south side (the front-left face at yaw 0) and hide while it faces away. Yaw 0 draws exactly as before.
  const YAW_OBJ = { crate: 1, chest: 1, bookshelf: 1, totem: 1, pillar: 1, statue: 1, lever: 1, pressure_plate: 1, spikes: 1 };
  function seg(c, a, b) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
  /**
   * A point given in yaw-0 px on the south (front-left) face of a block standing on the square (cx, cy, hw, hh): the
   * same point (exactly [px, py]) at yaw 0, the same spot of that face at other views, null while it faces away.
   */
  function southPt(g, cx, cy, hw, hh, px, py) {
    if (Iso.view().legacy) return [px, py];
    const S = g.faces(cx, cy, hw, hh).filter(function (f) { return f.dir === 'S'; })[0];
    if (!S) return null;
    const s = (px - (cx - hw)) / hw;
    return S.at(s, cy + hh * s - py);
  }
  function crateV(g) {
    const c = g.ctx, V = Iso.view();
    shadowBlob(g, 21, 10);
    g.box(0, 0, 18, 9, 22, { top: '#c08f52', left: '#a0713a', right: '#83592b' }, OUT);
    const fs = g.faces(0, 0, 18, 9);
    c.beginPath();
    fs.forEach(function (f) { [7.3, 14.6].forEach(function (k) { seg(c, f.at(0, k), f.at(1, k)); }); });
    c.strokeStyle = 'rgba(60,35,15,0.55)'; c.lineWidth = 0.8; c.stroke();
    c.beginPath();
    fs.forEach(function (f) { seg(c, f.at(0.056, 21), f.at(0.944, 1)); seg(c, f.at(0.056, 1.5), f.at(0.944, 20.5)); });
    c.strokeStyle = '#6b4520'; c.lineWidth = 2.6; c.stroke();
    c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 0.7; c.stroke();
    c.beginPath();
    seg(c, g.on(0, -22, 18, 9, -0.5, 0), g.on(0, -22, 18, 9, 0.5, 0));   // the lid seam runs along x
    chainPath(c, V.frontChain, 0, -22, 18 / HW);
    c.strokeStyle = 'rgba(70,40,15,0.45)'; c.lineWidth = 0.8; c.stroke();
  }
  function chestV(g, obj, t, E, open, wood) {
    const c = g.ctx, V = Iso.view();
    g.box(0, 0, 14, 7, 11, wood, OUT);
    const fs = g.faces(0, 0, 14, 7);
    c.beginPath();
    fs.forEach(function (f) { seg(c, f.at(0, 4), f.at(1, 4)); seg(c, f.at(0.5, 11), f.at(0.5, 7)); });
    c.strokeStyle = '#d9a83a'; c.lineWidth = 1.6; c.stroke();
    if (open) {
      g.diamond(0, -11, 12, 6, '#2a1a10');
      c.save(); c.beginPath(); Iso.quadPath(c, 0, -11, 12, 6); c.clip();
      [[-4, -11], [3, -12], [0, -9], [5, -10], [-2, -13]].forEach(function (p) { g.ellipse(p[0], p[1], 3, 1.5, '#f0c040', 'rgba(120,80,10,0.8)'); });
      c.restore();
      // the lid stands open along the back edges of the top
      const q = g.quad(0, -11, 14, 7);
      const back = V.edgeList.filter(function (e) { return e.back; }).map(function (e) {
        const a = q[e.a], b = q[e.b];
        return a[0] <= b[0] ? [a, b] : [b, a];
      }).sort(function (m, n) { return (m[0][0] + m[1][0]) - (n[0][0] + n[1][0]); });
      back.forEach(function (e) {
        const a = e[0], b = e[1], left = a[0] + b[0] < 0;
        g.poly([[a[0], a[1]], [b[0], b[1]], [b[0], b[1] - 14], [a[0], a[1] - 14]], left ? '#7a4a24' : '#5e3a1c', OUT);
        g.line(a[0], a[1] - 7, b[0], b[1] - 7, '#d9a83a', 1.4);
      });
      g.glow(0, -14, 20, '#ffd65a', 0.4 + 0.1 * pulse(3));
      light(E, 0, -14, 34, '#ffd65a', 0.1);
      return;
    }
    g.box(0, -11, 15, 7.5, 6, { top: '#b07238', left: '#8e5a2c', right: '#734622' }, OUT);
    g.faces(0, -11, 15, 7.5).forEach(function (f) { const a = f.at(0, 3), b = f.at(1, 3); g.line(a[0], a[1], b[0], b[1], '#d9a83a', 1.6); });
    const lock = southPt(g, 0, 0, 14, 7, -9.5, -9.5), hole = southPt(g, 0, 0, 14, 7, -7, -7.5);
    if (lock) { g.rect(lock[0], lock[1], 5, 5.5, '#e8b84a', OUT, 1); g.circle(hole[0], hole[1], 0.9, OUT); }
    const tw = pulse(2.2, t.x * 3 + t.y);
    if (tw > 0.85) { c.fillStyle = 'rgba(255,255,220,' + (tw - 0.85) * 6 + ')'; c.fillRect(8, -19, 4, 0.8); c.fillRect(9.6, -21, 0.8, 4); }
  }
  function bookshelfV(g, obj, t, wood, cols) {
    const c = g.ctx;
    g.box(0, 0, 20, 10, 54, wood, OUT);
    g.faces(0, 0, 20, 10).forEach(function (f) {
      // one book stream per physical side: a side keeps its books when it changes role
      const r = Iso.stream(Iso.hash(t.x, t.y, 27 + FACE_SALT[f.dir]));
      for (let s = 0; s < 3; s++) {
        const base = 4 + s * 17, top = base + 13;
        let p = [f.at(0, base), f.at(1, base), f.at(1, top), f.at(0, top)];
        c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); c.lineTo(p[2][0], p[2][1]); c.lineTo(p[3][0], p[3][1]); c.closePath();
        c.fillStyle = 'rgba(20,10,5,0.75)'; c.fill();
        let u = 0.06;
        while (u < 0.94) {
          const w = 0.06 + r() * 0.06, hgt = 9 + r() * 4, u1 = Math.min(0.94, u + w);
          p = [f.at(u, base), f.at(u1, base), f.at(u1, base + hgt), f.at(u, base + hgt)];
          c.beginPath(); c.moveTo(p[0][0], p[0][1]); c.lineTo(p[1][0], p[1][1]); c.lineTo(p[2][0], p[2][1]); c.lineTo(p[3][0], p[3][1]); c.closePath();
          c.fillStyle = shade(cols[Math.floor(r() * cols.length)], -0.2 * f.shade); c.fill();
          c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.5; c.stroke();
          u += w + 0.01;
        }
        c.beginPath(); seg(c, f.at(0, base), f.at(1, base)); c.strokeStyle = '#3a2414'; c.lineWidth = 1.6; c.stroke();
      }
    });
  }

  const OBJ = {
    crate: function (g) {
      if (!Iso.view().legacy) { crateV(g); return; }
      shadowBlob(g, 21, 10);
      g.box(0, 0, 18, 9, 22, { top: '#c08f52', left: '#a0713a', right: '#83592b' }, OUT);
      const c = g.ctx;
      c.beginPath();
      [7.3, 14.6].forEach(function (k) { c.moveTo(-18, -k); c.lineTo(0, 9 - k); c.lineTo(18, -k); });
      c.strokeStyle = 'rgba(60,35,15,0.55)'; c.lineWidth = 0.8; c.stroke();
      c.beginPath();
      c.moveTo(-17, -20.5); c.lineTo(-1, 7.5); c.moveTo(-17, -1); c.lineTo(-1, -12);
      c.moveTo(1, -12); c.lineTo(17, -1); c.moveTo(1, 7.5); c.lineTo(17, -20.5);
      c.strokeStyle = '#6b4520'; c.lineWidth = 2.6; c.stroke();
      c.strokeStyle = 'rgba(255,220,170,0.25)'; c.lineWidth = 0.7; c.stroke();
      c.beginPath(); c.moveTo(-9, -26.5); c.lineTo(9, -17.5); c.moveTo(-18, -22); c.lineTo(0, -13); c.lineTo(18, -22);
      c.strokeStyle = 'rgba(70,40,15,0.45)'; c.lineWidth = 0.8; c.stroke();
    },
    barrel: function (g) {
      shadowBlob(g, 15, 7.5);
      g.cylinder(0, 0, 12, 6, 25, '#a06d3b', '#7d522a', OUT);
      staves(g, 12, 6, 25);
      hoops(g, 12, 6, [-5, -19], '#3f3d42');
      g.ellipse(0, -25, 8.5, 4.2, null, 'rgba(60,35,15,0.7)');
    },
    barrel_explosive: function (g, obj, t, E) {
      shadowBlob(g, 15, 7.5);
      g.cylinder(0, 0, 12, 6, 25, '#b9342b', '#8e2219', OUT);
      const c = g.ctx;
      c.save();
      c.beginPath(); c.rect(-12.5, -16, 25, 7); c.clip();
      c.fillStyle = '#f2c230'; c.fillRect(-13, -17, 26, 9);
      c.fillStyle = '#1d1416';
      for (let x = -14; x < 14; x += 5) { c.beginPath(); c.moveTo(x, -9); c.lineTo(x + 3, -9); c.lineTo(x + 6, -16); c.lineTo(x + 3, -16); c.closePath(); c.fill(); }
      c.restore();
      hoops(g, 12, 6, [-4, -21], '#3a2a2a');
      skull(g, -4, -12.5, 0.85);
      g.ellipse(0, -25, 8.5, 4.2, null, 'rgba(60,15,10,0.7)');
      g.line(3, -26, 6, -32, '#3a2a20', 1.4);
      const f = pulse(16);
      g.glow(6, -32.5, 5 + 2 * f, '#ffb040', 0.9);
      g.circle(6, -32.5, 1.2, '#fff6c0');
      light(E, 6, -32, 22, '#ff9a3a', 0.08 + 0.05 * f);
    },
    keg: function (g) {
      shadowBlob(g, 14, 7);
      g.cylinder(0, 0, 11, 5.5, 20, '#b8823f', '#8c5e2b', OUT);
      staves(g, 11, 5.5, 20);
      hoops(g, 11, 5.5, [-3, -16], '#c9a03a');
      g.ellipse(0, -20, 7.5, 3.6, null, 'rgba(80,50,20,0.6)');
      g.circle(3, -20.4, 1.4, '#6a4523', OUT);
      g.text('ALE', 4, -10, 4.4, 'rgba(60,30,10,0.8)');
      // brass spigot: round mount, spout bending down, little black handle
      g.line(-6, -10.5, -6, -14.5, OUT, 2.4); g.line(-6, -10.5, -6, -14.5, '#2a1a10', 1.2);
      g.circle(-6, -9, 2.3, '#d9b44a', OUT);
      g.line(-6.5, -9, -10.5, -8, OUT, 2.8); g.line(-6.5, -9, -10.5, -8, '#e3c35a', 1.5);
      g.line(-10.5, -8, -10.8, -5.6, OUT, 2.6); g.line(-10.5, -8, -10.8, -5.6, '#e3c35a', 1.3);
      const k = (time * 0.6) % 1;
      g.ellipse(-10.8, -4.6 + k * 4.5, 0.9, 1.2, 'rgba(255,238,190,' + (1 - k) + ')');
    },
    pillar: function (g, obj, t, E) {
      const st = stoneFor(E);
      shadowBlob(g, 19, 9.5);
      g.box(0, 0, 16, 8, 6, st, OUT);
      g.cylinder(0, -6, 10, 5, 50, st.left, st.top, OUT);
      const c = g.ctx;
      c.beginPath();
      [-6, -2, 2, 6].forEach(function (x) { const yb = -6 + 5 * Math.sqrt(1 - (x * x) / 100); c.moveTo(x, yb - 48); c.lineTo(x, yb - 1); });
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 0.8; c.stroke();
      g.box(0, -56, 15, 7.5, 6, st, OUT);
      if (themeIs(E, ['hauntwood', 'graveyard', 'warren'])) {
        c.beginPath(); c.moveTo(-3, -30); c.lineTo(0, -24); c.lineTo(-2, -18); c.lineTo(1, -12);
        c.strokeStyle = 'rgba(30,25,25,0.6)'; c.lineWidth = 0.8; c.stroke();
        g.ellipse(-7, -3, 5, 2.5, 'rgba(80,120,60,0.8)');
      }
    },
    rock: function (g, obj, t, E) {
      shadowBlob(g, 17, 8);
      const base = themeIs(E, ['hellscape']) ? '#4a3b3a' : themeIs(E, ['warren', 'sewer']) ? '#6f665c' : '#837d74';
      g.poly([[-15, 1], [-14, -8], [-7, -16], [4, -18], [13, -11], [15, -2], [8, 5], [-7, 5]], base, OUT);
      g.poly([[-14, -8], [-7, -16], [4, -18], [13, -11], [3, -9], [-6, -7]], shade(base, 0.18));
      g.poly([[13, -11], [15, -2], [8, 5], [3, -9]], shade(base, -0.22));
      g.line(-6, -7, 3, -9, 'rgba(0,0,0,0.25)', 0.8);
      if (themeIs(E, ['hauntwood', 'graveyard', 'warren', 'title'])) g.ellipse(-4, -14, 6, 2.5, 'rgba(90,140,70,0.85)');
      if (themeIs(E, ['hellscape'])) { g.line(-8, -4, -2, -1, '#ff6a1a', 1); g.line(-2, -1, 2, 3, '#ff6a1a', 0.8); }
    },
    tree: function (g, obj, t, E) {
      shadowBlob(g, 24, 11, 0.32);
      const dark = themeIs(E, ['hauntwood', 'graveyard']);
      const leaf = dark ? '#2f5a3c' : '#3f8a3e';
      const sway = Math.sin(time * 0.8 + Iso.rand(t.x, t.y, 21) * TAU) * 1.3;
      g.poly([[-5, 1], [5, 1], [3, -26], [2.5, -34], [-2.5, -34], [-3, -26]], '#6b4a2b', OUT);
      g.poly([[1, 1], [5, 1], [3, -26], [2.5, -34], [0.5, -34]], 'rgba(0,0,0,0.22)');
      g.line(-5, 1, -9, 3, '#5a3d22', 2); g.line(5, 1, 9, 3.5, '#5a3d22', 2);
      const blobs2 = [[-11 + sway * 0.6, -38, 12], [11 + sway * 0.6, -39, 12], [0 + sway, -47, 16], [2 + sway * 1.2, -60, 11]];
      blobs2.forEach(function (b) { g.circle(b[0] + 1.5, b[1] + 2, b[2], shade(leaf, -0.35), OUT); });
      blobs2.forEach(function (b) { g.circle(b[0], b[1], b[2], leaf); });
      blobs2.forEach(function (b) { g.circle(b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, b[2] * 0.45, rgba(shade(leaf, 0.25), 0.8)); });
      if (!dark && Iso.rand(t.x, t.y, 22) < 0.5) { g.circle(-6 + sway, -44, 1.8, '#e0473a'); g.circle(7 + sway, -52, 1.8, '#e0473a'); }
    },
    dead_tree: function (g, obj, t) {
      shadowBlob(g, 18, 8);
      const bark = '#5d4c40';
      g.poly([[-6, 1], [6, 1], [3, -18], [4, -34], [1, -46], [-2, -44], [-3, -30], [-4, -16]], bark, OUT);
      const c = g.ctx;
      c.lineCap = 'round';
      [[[0, -30], [-14, -42], 3], [[-14, -42], [-20, -40], 1.6], [[-14, -42], [-16, -52], 1.4], [[1, -38], [13, -50], 2.6],
        [[13, -50], [20, -49], 1.4], [[13, -50], [12, -60], 1.2], [[2, -44], [4, -58], 1.8]].forEach(function (b) {
        c.beginPath(); c.moveTo(b[0][0], b[0][1]); c.lineTo(b[1][0], b[1][1]);
        c.strokeStyle = OUT; c.lineWidth = b[2] + 1.6; c.stroke();
        c.strokeStyle = bark; c.lineWidth = b[2]; c.stroke();
      });
      g.ellipse(-0.5, -22, 2.2, 3.4, '#1a120e');
      if (Iso.rand(t.x, t.y, 23) < 0.4) { g.circle(-1.6, -22.5, 0.7, '#ffd65a'); g.circle(0.6, -22.5, 0.7, '#ffd65a'); }
    },
    bush: function (g, obj, t, E) {
      shadowBlob(g, 16, 7);
      const leaf = themeIs(E, ['hauntwood', 'graveyard']) ? '#355e38' : '#3f7d38';
      const parts = [[-7, -6, 7.5], [7, -6, 7.5], [0, -11, 8.5]];
      parts.forEach(function (b) { g.circle(b[0] + 1, b[1] + 1.5, b[2], shade(leaf, -0.35), OUT); });
      parts.forEach(function (b) { g.circle(b[0], b[1], b[2], leaf); });
      parts.forEach(function (b) { g.circle(b[0] - 2.5, b[1] - 3, b[2] * 0.4, rgba(shade(leaf, 0.3), 0.8)); });
      if (Iso.rand(t.x, t.y, 24) < 0.6) [[-6, -9], [4, -12], [8, -5]].forEach(function (p) { g.circle(p[0], p[1], 1.4, '#c43a52'); });
    },
    mushroom: function (g, obj, t, E) {
      shadowBlob(g, 14, 6);
      const glowy = themeIs(E, ['warren', 'hauntwood', 'sewer']);
      const cap = glowy ? '#9a6ae0' : '#c0392b';
      [[-7, 2, 0.75], [6, 1, 0.65], [0, -1, 1]].sort(function (a, b) { return a[1] - b[1]; }).forEach(function (m) {
        const s = m[2], x = m[0], y = m[1];
        g.rect(x - 2.2 * s, y - 11 * s, 4.4 * s, 11 * s, '#efe4cf', OUT, 1.5 * s);
        g.ctx.beginPath(); g.ctx.ellipse(x, y - 11 * s, 9 * s, 6.5 * s, 0, Math.PI, 0); g.ctx.closePath();
        g.ctx.fillStyle = cap; g.ctx.fill(); g.ctx.strokeStyle = OUT; g.ctx.lineWidth = 1.2; g.ctx.stroke();
        g.ellipse(x, y - 11 * s, 9 * s, 1.6 * s, shade(cap, -0.3));
        g.circle(x - 3.5 * s, y - 14 * s, 1.3 * s, '#fff4e6'); g.circle(x + 2.5 * s, y - 15.5 * s, 1.1 * s, '#fff4e6'); g.circle(x + 0.5 * s, y - 12.5 * s, 0.9 * s, '#fff4e6');
      });
      if (glowy) light(E, 0, -10, 26, '#b48cff', 0.1 + 0.05 * pulse(1.7, t.x));
    },
    gravestone: function (g, obj, t) {
      const c = g.ctx;
      shadowBlob(g, 15, 7);
      g.ellipse(0, 3, 14, 6, '#4a3a2c');
      g.ellipse(0, 2, 11, 4.6, '#5a4634');
      c.save();
      c.rotate((Iso.rand(t.x, t.y, 25) - 0.5) * 0.16);
      const stoneC = '#8f9096';
      c.beginPath(); c.moveTo(-6, 4); c.lineTo(-6, -15); c.arc(3, -15, 9, Math.PI, 0); c.lineTo(12, -3); c.closePath();
      c.fillStyle = shade(stoneC, -0.3); c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      c.beginPath(); c.moveTo(-9, 3); c.lineTo(-9, -16); c.arc(0, -16, 9, Math.PI, 0); c.lineTo(9, 3); c.closePath();
      c.fillStyle = stoneC; c.fill(); c.stroke();
      const v = Iso.hash(t.x, t.y, 26) % 3;
      if (v === 0) g.text('RIP', 0, -14, 6, 'rgba(40,40,48,0.75)');
      else if (v === 1) g.text('BRB', 0, -14, 5.5, 'rgba(40,40,48,0.75)');
      else { g.line(0, -21, 0, -8, 'rgba(40,40,48,0.7)', 1.4); g.line(-4, -17, 4, -17, 'rgba(40,40,48,0.7)', 1.4); }
      g.line(-6, -6, 6, -6, 'rgba(40,40,48,0.35)', 0.8);
      g.ellipse(-6, 1, 4, 2, 'rgba(90,130,70,0.8)');
      c.restore();
    },
    coffin: function (g) {
      shadowBlob(g, 22, 9);
      const shape = [[-0.42, -0.07], [-0.25, -0.17], [0.42, -0.1], [0.42, 0.1], [-0.25, 0.17], [-0.42, 0.07]].map(function (q) { return P(q[0], q[1]); });
      for (let k = 0; k <= 9; k++) {
        g.poly(shape.map(function (p) { return [p[0], p[1] - k]; }), k === 9 ? '#6e4426' : '#4c2d17', k === 0 || k === 9 ? OUT : null);
      }
      const a = P(-0.12, 0), b = P(0.28, 0), m1 = P(0, -0.08), m2 = P(0, 0.08);
      g.line(a[0], a[1] - 9.5, b[0], b[1] - 9.5, '#d9b45a', 1.8);
      g.line(m1[0], m1[1] - 9.5, m2[0], m2[1] - 9.5, '#d9b45a', 1.8);
    },
    statue: function (g, obj, t, E) {
      const st = stoneFor(E);
      shadowBlob(g, 18, 9);
      g.box(0, 0, 15, 7.5, 14, st, OUT);
      const tag = southPt(g, 0, 0, 15, 7.5, -7.5, -6);
      if (tag) g.text('NPC', tag[0], tag[1], 4.5, 'rgba(40,36,34,0.6)');
      const c = g.ctx, y0 = -14, body = st.top, dark = st.left;
      g.rect(-5, y0 - 13, 4, 13, dark, OUT, 1.5);
      g.rect(1, y0 - 13, 4, 13, dark, OUT, 1.5);
      g.rect(-7, y0 - 27, 14, 15, body, OUT, 4);
      g.line(-6, y0 - 24, -12, y0 - 16, OUT, 4.2); g.line(-6, y0 - 24, -12, y0 - 16, body, 2.6);
      g.line(6, y0 - 24, 11, y0 - 34, OUT, 4.2); g.line(6, y0 - 24, 11, y0 - 34, body, 2.6);
      g.line(11, y0 - 34, 12, y0 - 46, OUT, 2.4); g.line(11, y0 - 34, 12, y0 - 46, shade(body, 0.2), 1.2);
      g.circle(0, y0 - 32, 6, body, OUT);
      g.circle(-2, y0 - 33, 0.8, OUT); g.circle(2, y0 - 33, 0.8, OUT);
      c.beginPath(); c.arc(0, y0 - 31, 2.2, 0.2, Math.PI - 0.2); c.strokeStyle = OUT; c.lineWidth = 0.8; c.stroke();
    },
    lever: function (g, obj) {
      const on = objFlag(obj, ['on', 'pulled', 'active', 'flipped']);
      shadowBlob(g, 12, 6);
      g.box(0, 0, 10, 5, 5, { top: '#6d6f75', left: '#55575c', right: '#45474b' }, OUT);
      g.ellipse(0, -5, 5, 1.6, '#2a2a2e');
      const a = on ? 0.62 : -0.62;
      const ex = Math.sin(a) * 17, ey = -5 - Math.cos(a) * 17;
      g.line(0, -5, ex, ey, OUT, 3.4);
      g.line(0, -5, ex, ey, '#a8aab0', 2);
      g.circle(ex, ey, 3.2, on ? '#43c463' : '#d8443a', OUT);
      g.circle(ex - 1, ey - 1, 1, 'rgba(255,255,255,0.6)');
      g.circle(-6, -2.5, 1.4, on ? '#7dff9a' : '#ff6a5a');
      if (on) g.glow(-6, -2.5, 5, '#7dff9a', 0.5);
    },
  };

  // the mirror stands on the grid (its facing is gameplay): ground offsets follow the view
  function gs(dx, dy) { return P(dx, dy); }

  /** Mirror orientation from obj.data.facing / obj.facing: {x,y} | 'N'..'NW' | '/' '\' | 0-3 (diagonal quarter turns) | degrees. */
  function mirrorFacing(obj) {
    const f = obj.data && obj.data.facing !== undefined ? obj.data.facing : obj.facing;
    let v = null;
    if (f && typeof f === 'object') v = [+f.x || 0, +f.y || 0];
    else if (typeof f === 'string') {
      const m = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0], NE: [1, -1], SE: [1, 1], SW: [-1, 1], NW: [-1, -1], '/': [1, 1], '\\': [1, -1] };
      v = m[f.toUpperCase()] || m[f] || null;
    } else if (typeof f === 'number' && isFinite(f)) {
      const deg = Number.isInteger(f) && f >= 0 && f <= 3 ? 45 + f * 90 : f;
      const rad = deg * Math.PI / 180;
      v = [Math.sin(rad), -Math.cos(rad)];
    }
    if (!v || (!v[0] && !v[1])) v = [1, 1];
    const L = Math.hypot(v[0], v[1]);
    return { x: v[0] / L, y: v[1] / L };
  }

  Object.assign(OBJ, {
    pressure_plate: function (g, obj, t, E) {
      const F = E.F;
      const pressed = objFlag(obj, ['pressed', 'active', 'on']) || !!(F.unitOn && F.unitOn[t.y * F.gw + t.x]);
      const h = pressed ? 1 : 3;
      g.box(0, 0, 17, 8.5, h, { top: '#9a9286', left: '#79726a', right: '#655f58' }, OUT);
      g.diamond(0, -h, 11, 5.5, pressed ? '#8a8276' : '#a59d91', 'rgba(0,0,0,0.35)');
      g.ctx.save();
      g.ctx.globalAlpha = pressed ? 0.95 : 0.45 + 0.2 * pulse(2, t.x + t.y);
      g.circle(0, -h, 2.6, null, pressed ? '#ffe27a' : '#c9b98a');
      g.line(-5, -h, 5, -h, pressed ? '#ffe27a' : '#c9b98a', 0.9);
      g.ctx.restore();
      if (pressed) g.glow(0, -h, 16, '#ffd65a', 0.35);
    },
    chest: function (g, obj, t, E) {
      const open = objFlag(obj, ['open', 'opened', 'looted', 'used']);
      shadowBlob(g, 17, 8.5);
      const wood = { top: '#9a6232', left: '#84522a', right: '#6a4120' };
      if (!Iso.view().legacy) { chestV(g, obj, t, E, open, wood); return; }
      g.box(0, 0, 14, 7, 11, wood, OUT);
      const c = g.ctx;
      c.beginPath(); c.moveTo(-14, -4); c.lineTo(0, 3); c.lineTo(14, -4);
      c.moveTo(-7, -7.5); c.lineTo(-7, 3.5 - 7); c.moveTo(7, -7.5); c.lineTo(7, 3.5 - 7);
      c.strokeStyle = '#d9a83a'; c.lineWidth = 1.6; c.stroke();
      if (open) {
        g.diamond(0, -11, 12, 6, '#2a1a10');
        c.save(); c.beginPath(); Iso.diamondPath(c, 0, -11, 12, 6); c.clip();
        [[-4, -11], [3, -12], [0, -9], [5, -10], [-2, -13]].forEach(function (p) { g.ellipse(p[0], p[1], 3, 1.5, '#f0c040', 'rgba(120,80,10,0.8)'); });
        c.restore();
        g.poly([[-14, -11], [0, -18], [0, -32], [-14, -25]], '#7a4a24', OUT);
        g.poly([[0, -18], [14, -11], [14, -25], [0, -32]], '#5e3a1c', OUT);
        g.line(-14, -18, 0, -25, '#d9a83a', 1.4); g.line(0, -25, 14, -18, '#d9a83a', 1.4);
        g.glow(0, -14, 20, '#ffd65a', 0.4 + 0.1 * pulse(3));
        light(E, 0, -14, 34, '#ffd65a', 0.1);
      } else {
        g.box(0, -11, 15, 7.5, 6, { top: '#b07238', left: '#8e5a2c', right: '#734622' }, OUT);
        g.line(-15, -14, 0, -6.5, '#d9a83a', 1.6); g.line(0, -6.5, 15, -14, '#d9a83a', 1.6);
        g.rect(-9.5, -9.5, 5, 5.5, '#e8b84a', OUT, 1);
        g.circle(-7, -7.5, 0.9, OUT);
        const tw = pulse(2.2, t.x * 3 + t.y);
        if (tw > 0.85) { g.ctx.fillStyle = 'rgba(255,255,220,' + (tw - 0.85) * 6 + ')'; g.ctx.fillRect(8, -19, 4, 0.8); g.ctx.fillRect(9.6, -21, 0.8, 4); }
      }
    },
    fountain: function (g, obj, t, E) {
      const st = stoneFor(E);
      const dry = objFlag(obj, ['used', 'empty', 'dry']);
      shadowBlob(g, 23, 11);
      g.cylinder(0, 0, 21, 10.5, 10, st.left, st.top, OUT);
      g.ellipse(0, -10, 17, 8.5, dry ? '#3c3a3a' : '#2f7fae');
      const c = g.ctx;
      if (dry) {
        g.ellipse(-4, -9, 6, 2.4, 'rgba(90,110,120,0.6)');
        g.text('OUT OF ORDER', 0, -2.5, 3.4, 'rgba(30,24,20,0.8)');
      } else {
        c.save(); c.beginPath(); c.ellipse(0, -10, 17, 8.5, 0, 0, TAU); c.clip();
        for (let i = 0; i < 2; i++) {
          const k = (time * 0.5 + i * 0.5) % 1;
          c.beginPath(); c.ellipse(0, -10, 4 + k * 13, (4 + k * 13) * 0.5, 0, 0, TAU);
          c.strokeStyle = 'rgba(220,245,255,' + 0.5 * (1 - k) + ')'; c.lineWidth = 0.8; c.stroke();
        }
        c.restore();
      }
      g.cylinder(0, -10, 3, 1.5, 16, st.left, st.top, OUT);
      g.ellipse(0, -26, 7, 3.2, st.top, OUT);
      g.ellipse(0, -26, 5, 2.2, dry ? '#3c3a3a' : '#5fb4e0');
      if (dry) return;
      for (let i = 0; i < 8; i++) {
        const k = (time * 1.1 + i / 8) % 1, a = (i % 4) * Math.PI / 2 + 0.6;
        const x = Math.cos(a) * (3 + k * 11), y = -27 + Math.sin(a) * (1.5 + k * 5) - Math.sin(k * Math.PI) * 6 + k * 15;
        g.circle(x, y, 0.9, 'rgba(190,235,255,' + (1 - k * 0.6) + ')');
      }
      light(E, 0, -12, 30, '#6ac0ff', 0.06);
    },
    brazier: function (g, obj, t, E) {
      const lit = !objFlag(obj, ['out', 'extinguished', 'unlit']) && !(obj.data && obj.data.lit === false);
      shadowBlob(g, 13, 6.5);
      const c = g.ctx;
      g.line(-8, 2, -5, -15, OUT, 2.6); g.line(8, 2, 5, -15, OUT, 2.6); g.line(0, 5, 0, -14, OUT, 2.6);
      g.line(-8, 2, -5, -15, '#5a5458', 1.4); g.line(8, 2, 5, -15, '#5a5458', 1.4); g.line(0, 5, 0, -14, '#5a5458', 1.4);
      c.beginPath(); c.ellipse(0, -18, 12, 5.5, 0, 0, Math.PI); c.lineTo(-12, -18); c.closePath();
      c.fillStyle = '#4a4448'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke();
      g.ellipse(0, -18, 12, 5.5, '#2a2224', OUT);
      [[-4, -18], [3, -19], [0, -17], [6, -17.5], [-7, -17.5]].forEach(function (p) { g.circle(p[0], p[1], 2.2, lit ? '#ff6a2a' : '#3a2a28'); });
      if (lit) {
        c.save(); c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const f = 0.75 + 0.25 * Math.sin(time * (9 + i * 2) + i * 2.1);
          flame(c, (i - 1) * 4.5, -18, 4.2, (14 + i * 3) * f, Math.sin(time * 5 + i) * 2.5, 0.85);
        }
        for (let i = 0; i < 4; i++) {
          const k = (time * 0.9 + i * 0.25) % 1;
          c.fillStyle = 'rgba(255,200,90,' + (1 - k) + ')';
          c.fillRect(Math.sin(i * 2.7 + time * 2) * 6, -26 - k * 30, 1.4, 1.4);
        }
        c.restore();
        light(E, 0, -24, 96, '#ff9a3a', 0.28 + 0.06 * pulse(13));
      } else {
        g.circle(0, -26 - (time * 8) % 8, 3, 'rgba(120,120,125,0.35)');
      }
    },
    spikes: function (g, obj, t) {
      const down = objFlag(obj, ['retracted', 'down', 'disarmed']) || (obj.data && obj.data.active === false);
      g.diamond(0, 0, 17, 8.5, '#4a464c', OUT);
      g.diamond(0, -0.5, 14, 7, '#3a363c');
      const pts = [];
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) pts.push(P(i * 0.25, j * 0.25));
      pts.sort(function (a, b) { return a[1] - b[1]; });
      pts.forEach(function (p, i) {
        g.ellipse(p[0], p[1], 2.2, 1.1, '#151215');
        if (down) return;
        const h = 9 + (i % 3);
        g.poly([[p[0] - 2.2, p[1]], [p[0], p[1] - h], [p[0] + 2.2, p[1]]], '#a9adb5', OUT);
        g.poly([[p[0], p[1] - h], [p[0] + 2.2, p[1]], [p[0] + 0.3, p[1] + 0.2]], '#7d8189');
        if (i === 4) g.circle(p[0], p[1] - h + 1.6, 0.9, '#b0182a');
      });
    },
    totem: function (g, obj, t, E) {
      shadowBlob(g, 15, 7.5);
      const blocks = [[0, 14, 7, 15, '#7a4a2a'], [-15, 12.5, 6.25, 14, '#3f8a7a'], [-29, 11, 5.5, 13, '#a83a3a']];
      const glowA = 0.55 + 0.45 * pulse(3, t.x);
      blocks.forEach(function (b) {
        const y = b[0], col = b[4];
        g.box(0, y, b[1], b[2], b[3], { top: shade(col, 0.15), left: col, right: shade(col, -0.25) }, OUT);
        const fy = y - b[3] * 0.55;
        // the carved face is on the south side (front-left at yaw 0)
        const e1 = southPt(g, 0, y, b[1], b[2], -b[1] * 0.78, fy - 2.4 - b[1] * 0.1);
        if (!e1) return;
        const e2 = southPt(g, 0, y, b[1], b[2], -b[1] * 0.38, fy - 0.6);
        const m0 = southPt(g, 0, y, b[1], b[2], -b[1] * 0.8, fy + 3.5), m1 = southPt(g, 0, y, b[1], b[2], -b[1] * 0.25, fy + 6);
        g.rect(e1[0], e1[1], 3, 2, 'rgba(210,150,255,' + glowA + ')');
        g.rect(e2[0], e2[1], 3, 2, 'rgba(210,150,255,' + glowA + ')');
        g.line(m0[0], m0[1], m1[0], m1[1], OUT, 1.2);
      });
      g.poly([[-6, -42], [-11, -52], [-3, -45]], '#e8c84a', OUT);
      g.poly([[6, -42], [11, -52], [3, -45]], '#e8c84a', OUT);
      g.glow(-6, -24, 12, '#c48cff', 0.25 * glowA);
      light(E, 0, -26, 34, '#b48cff', 0.08 * glowA);
    },
    bookshelf: function (g, obj, t) {
      shadowBlob(g, 22, 10);
      const wood = { top: '#6e4a2c', left: '#5a3a22', right: '#47301c' };
      const cols = ['#8e2b2b', '#2d4f8a', '#3b6b3f', '#6a4a8c', '#b08a2a', '#2c6b6b', '#7a3a5a'];
      if (!Iso.view().legacy) { bookshelfV(g, obj, t, wood, cols); return; }
      g.box(0, 0, 20, 10, 54, wood, OUT);
      const c = g.ctx;
      const r = Iso.stream(Iso.hash(t.x, t.y, 27));
      [[-20, 0, 0, 10, true], [0, 10, 20, 0, false]].forEach(function (f) {
        const x0 = f[0], y0 = f[1], x1 = f[2], y1 = f[3];
        for (let s = 0; s < 3; s++) {
          const base = -4 - s * 17, top = base - 13;
          c.beginPath(); c.moveTo(x0, y0 + base); c.lineTo(x1, y1 + base); c.lineTo(x1, y1 + top); c.lineTo(x0, y0 + top); c.closePath();
          c.fillStyle = 'rgba(20,10,5,0.75)'; c.fill();
          let u = 0.06;
          while (u < 0.94) {
            const w = 0.06 + r() * 0.06, hgt = 9 + r() * 4;
            const a = edgeAt(x0, y0, x1, y1, u), b = edgeAt(x0, y0, x1, y1, Math.min(0.94, u + w));
            c.beginPath(); c.moveTo(a[0], a[1] + base); c.lineTo(b[0], b[1] + base); c.lineTo(b[0], b[1] + base - hgt); c.lineTo(a[0], a[1] + base - hgt); c.closePath();
            c.fillStyle = shade(cols[Math.floor(r() * cols.length)], f[4] ? 0 : -0.2); c.fill();
            c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.5; c.stroke();
            u += w + 0.01;
          }
          c.beginPath(); c.moveTo(x0, y0 + base); c.lineTo(x1, y1 + base); c.strokeStyle = '#3a2414'; c.lineWidth = 1.6; c.stroke();
        }
      });
    },
    candles: function (g, obj, t, E) {
      g.ellipse(0, 0, 10, 5, '#8a7a5a', OUT);
      const c = g.ctx;
      [[-4, -1, 12], [4, -2, 8], [0, 2, 15]].sort(function (a, b) { return a[1] - b[1]; }).forEach(function (k, i) {
        g.cylinder(k[0], k[1], 2.3, 1.1, k[2], '#efe6cf', '#f8f2e0', OUT);
        g.ellipse(k[0] + 1.2, k[1] - k[2] + 3, 0.8, 2, '#f8f2e0');
        g.line(k[0], k[1] - k[2], k[0], k[1] - k[2] - 2, OUT, 0.7);
        c.save(); c.globalCompositeOperation = 'lighter';
        const f = 0.8 + 0.2 * Math.sin(time * 13 + i * 2);
        flame(c, k[0], k[1] - k[2] - 1.5, 1.6, 6 * f, Math.sin(time * 6 + i) * 0.8, 0.95);
        c.restore();
      });
      light(E, 0, -14, 52, '#ffc070', 0.2 + 0.04 * pulse(17));
    },
    mirror: function (g, obj) {
      const n = mirrorFacing(obj), p = { x: -n.y, y: n.x };
      const c = g.ctx;
      shadowBlob(g, 14, 7);
      // floor arrow: which way the reflective side faces
      const tip = gs(n.x * 0.44, n.y * 0.44);
      const b1 = gs(n.x * 0.2 + p.x * 0.1, n.y * 0.2 + p.y * 0.1), b2 = gs(n.x * 0.2 - p.x * 0.1, n.y * 0.2 - p.y * 0.1);
      g.poly([tip, b1, b2], 'rgba(255,214,90,0.85)', OUT);
      const leg1 = gs(p.x * 0.22, p.y * 0.22);
      g.line(leg1[0], leg1[1], leg1[0], leg1[1] - 8, '#6b4a2b', 2); g.line(-leg1[0], -leg1[1], -leg1[0], -leg1[1] - 8, '#6b4a2b', 2);
      function quad(off, w, y0, y1) {
        const a = gs(off.x + p.x * w, off.y + p.y * w), b = gs(off.x - p.x * w, off.y - p.y * w);
        return [[a[0], a[1] + y0], [b[0], b[1] + y0], [b[0], b[1] + y1], [a[0], a[1] + y1]];
      }
      const front = { x: n.x * 0.04, y: n.y * 0.04 }, back = { x: -n.x * 0.04, y: -n.y * 0.04 };
      const facingCam = Iso.depth(n.x, n.y) > 0;   // the reflective side turned toward the viewer
      const fq = quad(front, 0.36, -7, -42), bq = quad(back, 0.36, -7, -42);
      g.poly(facingCam ? bq : fq, '#5a3a22', OUT);
      g.poly([fq[0], bq[0], bq[3], fq[3]], '#c9a03a', OUT);
      g.poly([fq[1], bq[1], bq[2], fq[2]], '#c9a03a', OUT);
      if (facingCam) {
        g.poly(fq, '#d4a63a', OUT);
        const inner = quad(front, 0.31, -10, -39);
        const gr = c.createLinearGradient(inner[0][0], inner[3][1], inner[1][0], inner[0][1]);
        gr.addColorStop(0, '#dfe9f5'); gr.addColorStop(0.5, '#9fb6d1'); gr.addColorStop(1, '#e9f1fa');
        g.poly(inner, gr);
        const sh = (time * 0.25) % 1.4;
        if (sh < 1) {
          const a = inner[0], b = inner[1];
          const x = a[0] + (b[0] - a[0]) * sh, y = a[1] + (b[1] - a[1]) * sh;
          g.line(x, y - 4, x + (b[0] - a[0]) * 0.12, y - 24 + (b[1] - a[1]) * 0.12, 'rgba(255,255,255,0.7)', 1.6);
        }
      } else {
        g.poly(bq, '#6b4a2b', OUT);
      }
    },
    d20: function (g, obj, t) {
      const c = g.ctx, R = 16, cy = -17;
      shadowBlob(g, 14, 6);
      const H = [], T = [];
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; H.push([Math.cos(a) * R, cy + Math.sin(a) * R]); }
      for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * TAU / 3; T.push([Math.cos(a) * R * 0.52, cy + Math.sin(a) * R * 0.52]); }
      const base = '#6a2fa0';
      g.poly(H, shade(base, -0.25), OUT);
      g.poly([T[0], H[1], T[1]], shade(base, -0.05));
      g.poly([T[1], H[3], T[2]], shade(base, -0.35));
      g.poly([T[2], H[5], T[0]], shade(base, 0.05));
      g.poly(T, shade(base, 0.22));
      c.beginPath();
      c.moveTo(H[0][0], H[0][1]); c.lineTo(T[0][0], T[0][1]);
      c.moveTo(H[2][0], H[2][1]); c.lineTo(T[1][0], T[1][1]);
      c.moveTo(H[4][0], H[4][1]); c.lineTo(T[2][0], T[2][1]);
      [[T[0], H[1]], [H[1], T[1]], [T[1], H[3]], [H[3], T[2]], [T[2], H[5]], [H[5], T[0]]].forEach(function (s) { c.moveTo(s[0][0], s[0][1]); c.lineTo(s[1][0], s[1][1]); });
      c.strokeStyle = 'rgba(25,8,40,0.8)'; c.lineWidth = 0.9; c.stroke();
      g.poly(T, null, 'rgba(255,255,255,0.35)');
      const d = obj.data || {};
      const val = d.value !== undefined ? d.value : d.face !== undefined ? d.face : (Iso.rand(t.x, t.y, 28) < 0.25 ? 1 : 20);
      g.text(String(val), 0, cy + 1, val > 9 ? 7.5 : 8.5, val === 1 ? '#ff7a6a' : '#ffe08a', { stroke: 'rgba(30,10,45,0.9)', strokeWidth: 2 });
    },
    soda_can: function (g, obj, t) {
      shadowBlob(g, 14, 7);
      g.cylinder(0, 0, 11, 5.5, 46, '#2a9a3e', '#c9ced6', OUT);
      const c = g.ctx;
      c.save();
      c.beginPath(); c.rect(-11.5, -36, 23, 26); c.clip();
      c.beginPath(); c.moveTo(-12, -14); c.bezierCurveTo(-4, -26, 4, -18, 12, -32); c.lineTo(12, -24); c.bezierCurveTo(4, -12, -4, -20, -12, -8); c.closePath();
      c.fillStyle = 'rgba(230,255,120,0.75)'; c.fill();
      c.restore();
      g.text('MTN', -1, -31, 5, '#ffffff', { stroke: '#11461c', strokeWidth: 1.6 });
      g.text('DOOM', -1, -24, 6.5, '#ffffff', { stroke: '#11461c', strokeWidth: 1.8 });
      g.ellipse(0, -46, 11, 5.5, '#d9dde3', OUT);
      g.ellipse(0, -46, 8.5, 4, null, 'rgba(120,125,135,0.8)');
      g.ellipse(2, -46.5, 3, 1.4, '#9aa0a8', OUT);
      g.ellipse(-2.2, -45.5, 2, 1, '#2a2a2e');
      c.fillStyle = 'rgba(255,255,255,0.75)';
      [[-7, -12], [-4, -20], [5, -9], [7, -27], [-8, -33]].forEach(function (p) { c.fillRect(p[0], p[1], 1, 1.4); });
    },
    pencil: function (g) {
      const c = g.ctx;
      const a = P0(-0.44, 0.05), b = P0(0.22, 0.05), tip = P0(0.46, 0.05);
      g.ellipse(0, 4, 24, 6, 'rgba(0,0,0,0.25)');
      const facets = [[-7, -4.6, '#f7d24a'], [-4.6, -2.3, '#e8b928'], [-2.3, 0, '#c9971a']];
      facets.forEach(function (f) {
        g.poly([[a[0], a[1] + f[0]], [b[0], b[1] + f[0]], [b[0], b[1] + f[1]], [a[0], a[1] + f[1]]], f[2]);
      });
      g.poly([[a[0], a[1] - 7], [b[0], b[1] - 7], [b[0], b[1]], [a[0], a[1]]], null, OUT);
      g.poly([[b[0], b[1] - 7], [tip[0], tip[1] - 3.5], [b[0], b[1]]], '#e9c9a0', OUT);
      const lead = edgeAt(b[0], b[1] - 3.5, tip[0], tip[1] - 3.5, 0.62);
      g.poly([[lead[0], lead[1] - 1.3], [tip[0], tip[1] - 3.5], [lead[0], lead[1] + 1.3]], '#3a3a40');
      const fe = edgeAt(a[0], a[1], b[0], b[1], 0.12);
      g.poly([[a[0], a[1] - 7], [fe[0], fe[1] - 7], [fe[0], fe[1]], [a[0], a[1]]], '#b8bcc4', OUT);
      g.ellipse(a[0], a[1] - 3.5, 2.6, 3.6, '#f08aa0', OUT);
      c.beginPath(); c.moveTo(a[0] + 2, a[1] - 6); c.lineTo(fe[0] + 1, fe[1] - 6); c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 0.7; c.stroke();
    },
    gold_pile: function (g, obj, t, E) {
      shadowBlob(g, 18, 8);
      g.ellipse(0, 0, 17, 8.5, '#a37a1e', OUT);
      const r = Iso.stream(Iso.hash(t.x, t.y, 29));
      for (let layer = 0; layer < 5; layer++) {
        const rad = 14 - layer * 2.8, y = -layer * 3;
        for (let i = 0; i < 6; i++) {
          const a = r() * TAU, d = r() * rad;
          g.ellipse(Math.cos(a) * d, y + Math.sin(a) * d * 0.45, 3.2, 1.6, shade('#f0c040', (r() - 0.5) * 0.25), 'rgba(120,80,10,0.7)');
        }
      }
      g.poly([[-1.5, -15], [1.5, -18], [4, -15], [1.5, -12.5]], '#e0475a', OUT);
      for (let i = 0; i < 2; i++) {
        const tw = pulse(3 + i, t.x + i * 2);
        if (tw > 0.75) {
          const x = (i ? 6 : -7), y = (i ? -6 : -9);
          g.ctx.fillStyle = 'rgba(255,255,230,' + (tw - 0.75) * 4 + ')';
          g.ctx.fillRect(x - 2.5, y - 0.4, 5, 0.8); g.ctx.fillRect(x - 0.4, y - 2.5, 0.8, 5);
        }
      }
      light(E, 0, -6, 26, '#ffd65a', 0.06);
    },
    bones: function (g, obj, t) {
      const bone = '#e9e1cc';
      const c = g.ctx;
      c.save(); c.rotate((Iso.rand(t.x, t.y, 30) - 0.5) * 0.6);
      [[-9, 3, 7, -2], [-8, -3, 8, 3]].forEach(function (b) {
        g.line(b[0], b[1], b[2], b[3], OUT, 3.4); g.line(b[0], b[1], b[2], b[3], bone, 2);
        [[b[0], b[1]], [b[2], b[3]]].forEach(function (e) { g.circle(e[0] - 0.8, e[1], 1.5, bone, OUT); g.circle(e[0] + 0.8, e[1] + 0.6, 1.5, bone, OUT); });
      });
      c.restore();
      skull(g, 3, -5, 0.9, bone);
    },
    fence: function (g, obj, t, E) {
      const F = E.F;
      const along = function (dx, dy) { const n = gridTile(F, t.x + dx, t.y + dy); return !!(n && n.obj && n.obj.id === 'fence'); };
      const axis = (obj.data && obj.data.axis) || (along(1, 0) || along(-1, 0) ? 'x' : along(0, 1) || along(0, -1) ? 'y' : 'x');
      const iron = themeIs(E, ['graveyard', 'academy', 'hoard', 'hellscape']);
      const col = iron ? '#3c3c44' : '#7a5530', hi = iron ? '#6a6a76' : '#a07445';
      const pts = [-0.5, -0.25, 0, 0.25, 0.5].map(function (k) { return axis === 'x' ? P(k, 0) : P(0, k); });
      const rails = [-7, -15];
      rails.forEach(function (y) {
        g.line(pts[0][0], pts[0][1] + y, pts[4][0], pts[4][1] + y, OUT, 3.2);
        g.line(pts[0][0], pts[0][1] + y, pts[4][0], pts[4][1] + y, hi, 1.6);
      });
      pts.forEach(function (p, i) {
        if (i === 0 || i === 4) return;
        g.line(p[0], p[1] + 1, p[0], p[1] - 20, OUT, 3.6);
        g.line(p[0], p[1] + 1, p[0], p[1] - 20, col, 2.2);
        if (iron) g.poly([[p[0] - 1.8, p[1] - 20], [p[0], p[1] - 24.5], [p[0] + 1.8, p[1] - 20]], hi, OUT);
        else g.poly([[p[0] - 1.6, p[1] - 20], [p[0], p[1] - 22.5], [p[0] + 1.6, p[1] - 20]], hi, OUT);
      });
    },
    pipe: function (g, obj, t) {
      shadowBlob(g, 13, 6.5);
      const metal = '#6f6b62';
      g.cylinder(0, 0, 10, 5, 3, '#56534c', '#7d796f', OUT);
      g.cylinder(0, -3, 8, 4, 26, metal, '#86827a', OUT);
      g.cylinder(0, -27, 10, 5, 4, '#56534c', '#86827a', OUT);
      const o = P0(0.32, 0);
      g.line(0, -18, o[0], o[1] - 18, OUT, 9.5); g.line(0, -18, o[0], o[1] - 18, metal, 7);
      g.ellipse(o[0], o[1] - 18, 2.4, 4.4, '#22201c', OUT);
      g.ellipse(-3, -16, 2, 1.2, 'rgba(170,90,40,0.6)');
      const k = (time * 0.7 + Iso.rand(t.x, t.y, 32)) % 1;
      g.circle(o[0], o[1] - 15 + k * 14, 1.4 * (1 - k * 0.4), 'rgba(140,220,70,' + (1 - k) + ')');
      g.ellipse(0, -31, 6, 3, '#22201c');
    },
    valve: function (g, obj, t) {
      const on = objFlag(obj, ['on', 'open', 'turned', 'active']);
      shadowBlob(g, 12, 6);
      g.cylinder(0, 0, 5, 2.5, 13, '#6f6b62', '#86827a', OUT);
      const c = g.ctx, ang = (on ? Math.PI / 4 : 0) + (obj.data && obj.data.spin ? time * 4 : 0);
      g.ellipse(0, -15, 10.5, 5.2, null, OUT);
      c.beginPath(); c.ellipse(0, -15, 10, 5, 0, 0, TAU); c.strokeStyle = '#b8352a'; c.lineWidth = 2.6; c.stroke();
      c.beginPath();
      for (let k = 0; k < 4; k++) { const a = ang + k * Math.PI / 2; c.moveTo(0, -15); c.lineTo(Math.cos(a) * 9.5, -15 + Math.sin(a) * 4.7); }
      c.strokeStyle = '#8e2a20'; c.lineWidth = 1.6; c.stroke();
      g.circle(0, -15, 2, '#d0d4da', OUT);
      g.circle(6, -3, 1.4, on ? '#7dff9a' : '#ff6a5a');
    },
  });

  function genericObject(g, obj, def) {
    const col = (def && (def.color || (def.colors && (def.colors.top || def.colors.body)))) || '#8a7f72';
    const h = clamp(((def && def.height) || 0.8) * Iso.HEIGHT_PX, 4, 90);
    shadowBlob(g, 18, 8.5);
    g.box(0, 0, 15, 7.5, h, { top: shade(col, 0.15), left: col, right: shade(col, -0.25) }, OUT);
    g.diamond(0, -h, 9, 4.5, null, 'rgba(255,255,255,0.22)');
  }

  function objHeight(obj, def) {
    if (def && typeof def.draw === 'function' && !brokenPainters['object:' + obj.id]) return clamp((def.height || 0.8) * Iso.HEIGHT_PX, 4, 120);
    if (OBJ_H[obj.id] !== undefined) return OBJ_H[obj.id];
    return clamp(((def && def.height) || 0.8) * Iso.HEIGHT_PX, 4, 90);
  }
  /**
   * Instance `height` override (tiles, like def.height): the object is painted uniformly scaled around its base,
   * e.g. a pet rock { id: 'rock', height: 0.45 } next to the def's 1-tile boulder. Render-only.
   */
  function objScale(obj, def) {
    const h = obj && typeof obj.height === 'number' ? obj.height : NaN;
    if (!(h > 0) || !isFinite(h)) return 1;
    return clamp(h / ((def && def.height > 0 && def.height) || 0.8), 0.2, 2.5);
  }
  /**
   * A pair of googly eyes stuck on an object (instance flag `googly: true`): the pet rock is a person now. Sized in
   * world px (k = the instance scale), so a small rock gets comically big eyes.
   */
  function googlyEyes(g, obj, h, k) {
    const r = clamp(2.6 / k, 2.2, 7), y = -h * 0.55;
    const look = Math.sin(time * 0.9 + (obj.hp || 0)) * r * 0.3;
    [-r * 1.12, r * 1.12].forEach(function (x, i) {
      g.circle(x, y, r, '#ffffff', OUT);
      g.circle(x + look + (i ? 0.15 : -0.15) * r, y + r * 0.32, r * 0.46, '#14100f');
    });
  }

  function drawObject(F, c, t, cx, cy) {
    const obj = t.obj;
    if (!obj || !obj.id) return;
    const def = DD.getObject ? DD.getObject(obj.id) : null;
    const k = objScale(obj, def);
    const E = { F: F, cx: cx, cy: cy, tile: t, k: k };
    c.save();
    // tall props on the N / W border (trees, shelves, statues) fade as that border turns toward the camera
    if (t.y === 0 || t.x === 0) {
      const ck = cutK(t);
      if (ck > 0.001 && objHeight(obj, def) * k >= 30) c.globalAlpha *= 1 - 0.55 * ck;
    }
    c.translate(cx, cy);
    if (k !== 1) c.scale(k, k);
    if (!F.painter || F.painter.ctx !== c) { F.painter = Iso.painter(c, {}); F.painterY = Iso.painter(c, { yawAware: true }); }
    // billboard painter, or the yawAware one (blocks turn with the board) for def.yawAware content and built-in blocks
    const paint = function (yaw) {
      const g = yaw ? F.painterY : F.painter;
      g.t = time; g.obj = obj; g.tile = t; g.zoom = F.zoom * k; g.lw = 1.2; g.outline = OUT;
      g.pal = (def && (def.colors || def.palette)) || {};
      return g;
    };
    let drawn = false, g = null;
    if (def && typeof def.draw === 'function') {
      g = paint(def.yawAware === true);
      drawn = safePaint('object:' + obj.id, 'object draw ' + obj.id, def.draw, def, [g, obj, time]);
    }
    if (!drawn) {
      g = paint(!OBJ[obj.id] || !!YAW_OBJ[obj.id]);
      try {
        if (OBJ[obj.id]) OBJ[obj.id](g, obj, t, E);
        else genericObject(g, obj, def);
      } catch (e) { renderError('object ' + obj.id, e); }
    }
    if (obj.googly) googlyEyes(g, obj, objHeight(obj, def), k);
    c.restore();
    // diag: the painter's-order group (x + y at yaw 0), depth: its Iso.depth (occluder windows)
    const grp = F.gw && t.x >= 0 && t.y >= 0 && t.x < F.gw && t.y < F.gh ? orderOf(F).groupOf[t.y * F.gw + t.x] : t.x + t.y;
    F.objList.push({ obj: obj, tile: t, cx: cx, cy: cy, h: objHeight(obj, def) * k, hw: (OBJ_W[obj.id] || 15) * k,
      diag: grp, depth: Iso.depth(t.x, t.y) });
  }

  // ======================================================================================================
  // Units
  // ======================================================================================================
  function unitDef(u) {
    if (!u) return null;
    if (u.kind === 'hero') return DD.getHero ? DD.getHero(u.defId) : null;
    if (u.kind === 'summon') return (DD.getSummon && DD.getSummon(u.defId)) || (DD.getEnemy && DD.getEnemy(u.defId)) || null;
    return (DD.getEnemy && DD.getEnemy(u.defId)) || (DD.getSummon && DD.getSummon(u.defId)) || null;
  }
  function unitScale(u) {
    const d = unitDef(u);
    const s = d && d.sprite && d.sprite.scale;
    return clamp(+s || (u.flags && u.flags.large ? 1.35 : 1), 0.4, 3);
  }
  /** Flies: its def, its flags (items, Blessings) or a status that grants flight (DD.Grid.isFlying): it hovers. */
  function isFlying(u) {
    if (u.flags && u.flags.flying) return true;
    const d = unitDef(u);
    if (d && d.flags && d.flags.flying) return true;
    return !!(u.statuses && u.statuses.length && DD.Grid && typeof DD.Grid.isFlying === 'function' && DD.Grid.isFlying(u));
  }
  function sideColor(u) {
    if (u.side !== 'hero') return '#ff6a5a';
    return u.kind === 'summon' ? '#8affb0' : '#86d4ff';
  }
  function groundH(F, x, y) {
    const t = gridTile(F, Math.round(x), Math.round(y));
    return t ? (t.h || 0) : 0;
  }
  /** Sprite size in px at zoom 1 (spec scale applied, vis.scale not): { height, width, hover, scale }. */
  function unitMetrics(u) {
    const S = DD.Sprites;
    if (S && typeof S.metrics === 'function' && !brokenPainters.metrics) {
      try {
        const m = S.metrics(u);
        if (m && m.height > 0 && isFinite(m.height)) return m;
      } catch (e) { brokenPainters.metrics = true; renderError('DD.Sprites.metrics', e); }
    }
    const s = unitScale(u), fl = isFlying(u);
    return { height: (40 + (fl ? 8 : 0)) * s, width: 26 * s, hover: fl ? 8 * s : 0, scale: s };
  }

  /** Render-only jump / throw height (px at zoom 1) while an FX keeps it fresh (the rule DD.Sprites applies). */
  function liftOf(v) {
    if (!v || !(v.lift > 0) || v._fxAt === undefined) return 0;
    return performance.now() - v._fxAt < 450 ? v.lift : 0;
  }

  /** Collect drawable units with their interpolated world positions. */
  function collectUnits(F) {
    const out = [];
    const units = (F.st && F.st.units) || [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u) continue;
      if (!u.vis && DD.FX && DD.FX.initVis) DD.FX.initVis(u);
      const v = u.vis || {};
      const alpha = v.alpha === undefined ? (u.dead ? 0 : 1) : v.alpha;
      if (alpha <= 0.01) continue;
      const x = v.x !== undefined ? v.x : u.x, y = v.y !== undefined ? v.y : u.y;
      if (!isFinite(x) || !isFinite(y)) continue;
      const gh = groundH(F, x, y);
      const h = v.h !== undefined ? v.h : gh;
      const w = Iso.toWorld(x, y, h);
      const vscale = v.scale > 0 ? v.scale : 1;
      const m = unitMetrics(u);
      out.push({
        u: u, x: x, y: y, h: h, groundH: Math.min(h, gh), alpha: clamp(alpha, 0, 1),
        // feet position; lunge offsets (vis.offX/offY), alpha and vis.scale are applied by DD.Sprites.drawUnit
        wx: w.x, wy: w.y, offX: v.offX || 0, offY: v.offY || 0, vscale: vscale,
        gwx: w.x, gwy: Iso.toWorld(x, y, Math.min(h, gh)).y,
        diag: unitGroup(F, x, y),   // painter's-order group (an x + y diagonal at yaw 0)
        scale: (m.scale || unitScale(u)) * vscale, mh: m.height * vscale, mw: m.width * vscale,
        downed: !!(v.downed || u.downed), flying: isFlying(u), lift: liftOf(v),
      });
    }
    out.sort(function (a, b) { return a.diag - b.diag || a.h - b.h || a.wx - b.wx; });
    return out;
  }

  /** Fallback figure when DD.Sprites is unavailable; applies vis alpha / scale / lunge offsets itself. */
  function placeholderUnit(c, u, sx, sy, z, downed) {
    const def = unitDef(u), v = u.vis || {};
    const col = u.side === 'hero' ? ((def && def.color) || (u.kind === 'summon' ? '#6fd38a' : '#4aa3ff')) : '#d9534a';
    const s = z * unitScale(u) * (v.scale > 0 ? v.scale : 1);
    const bob = downed ? 0 : Math.sin(time * 3 + (U.hash(String(u.id)) % 100)) * 1.2 * s;
    c.save();
    c.globalAlpha *= clamp(v.alpha === undefined ? 1 : v.alpha, 0, 1);
    c.translate(sx + (v.offX || 0) * z, sy + (v.offY || 0) * z);
    const f = Iso.screenFacing(u.facing, u.lastDir);   // the display mirror at this view (yaw 0: u.facing)
    if (downed) c.rotate(-Math.PI / 2 * f * 0.9);
    c.lineWidth = Math.max(1, 1.6 * s);
    c.strokeStyle = OUT;
    c.beginPath(); roundRect(c, -8 * s, -24 * s + bob, 16 * s, 22 * s, 6 * s);
    c.fillStyle = col; c.fill(); c.stroke();
    c.beginPath(); roundRect(c, -8 * s, -10 * s + bob, 16 * s, 3 * s, 1 * s); c.fillStyle = shade(col, -0.35); c.fill();
    c.beginPath(); c.arc(0, -31 * s + bob, 9 * s, 0, TAU);
    c.fillStyle = u.side === 'hero' ? '#f1d2b6' : '#a7c96b'; c.fill(); c.stroke();
    c.fillStyle = OUT;
    c.beginPath(); c.arc(f * 2.5 * s, -32 * s + bob, 1.4 * s, 0, TAU); c.arc(f * 6 * s, -32 * s + bob, 1.4 * s, 0, TAU); c.fill();
    c.restore();
  }

  /** bare (optional): paint only the body, no underlay or status effects (silhouette masks). */
  function drawSprite(c, u, sx, sy, z, downed, bare) {
    const key = 'sprite:' + (u.defId || u.id);
    const S = DD.Sprites;
    if (S && !brokenPainters[key]) {
      try {
        const extra = bare ? BARE : undefined;
        // decorative units (title diorama) idle out of sync via a per-unit time offset
        if (u._idle !== undefined && typeof S.draw === 'function') {
          const def = unitDef(u);
          if (def && def.sprite) {
            S.draw(c, def.sprite, sx, sy, z, { t: time + u._idle, facing: u.facing || 1, pose: 'idle', alpha: 1, underlay: bare ? false : undefined });
            return;
          }
        }
        if (typeof S.drawUnit === 'function') { S.drawUnit(c, u, sx, sy, z, time, extra); return; }
      } catch (e) {
        brokenPainters[key] = true;
        renderError('DD.Sprites (' + (u.defId || u.id) + ')', e);
      }
    }
    placeholderUnit(c, u, sx, sy, z, downed);
  }

  function selectionRing(c, x, y, s) {
    const p = pulse(4);
    c.beginPath(); c.ellipse(x, y, 19 * s, 9.5 * s, 0, 0, TAU);
    c.fillStyle = 'rgba(255,215,106,' + (0.12 + 0.08 * p) + ')'; c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,215,106,' + (0.75 + 0.25 * p) + ')'; c.stroke();
    c.save();
    c.lineWidth = 2.6; c.strokeStyle = '#fff2b8'; c.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const a = time * 1.6 + i * Math.PI / 2;
      c.beginPath(); c.ellipse(x, y, 23 * s, 11.5 * s, 0, a, a + 0.45); c.stroke();
    }
    c.restore();
  }

  /** v2: the unit whose turn it is (overlay.turnUnitId): a soft glow disc and a breathing ring, red for AI units. */
  function turnRing(c, x, y, s, foe) {
    const p = pulse(3.2);
    const col = foe ? '255,86,64' : '255,215,106';
    const g = c.createRadialGradient(x, y, 2, x, y, 26 * s);
    g.addColorStop(0, 'rgba(' + col + ',' + (0.34 + 0.14 * p) + ')');
    g.addColorStop(1, 'rgba(' + col + ',0)');
    c.save();
    c.translate(x, y); c.scale(1, 0.5); c.translate(-x, -y);
    c.beginPath(); c.arc(x, y, 26 * s, 0, TAU); c.fillStyle = g; c.fill();
    c.restore();
    c.beginPath(); c.ellipse(x, y, (20 + 3 * p) * s, (10 + 1.5 * p) * s, 0, 0, TAU);
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(' + col + ',' + (0.65 + 0.3 * p) + ')'; c.stroke();
  }

  /** Hero-side units acting on the current turn (the current unit and its summons): the only ones with live AP. */
  function inCurrentTurn(st, u) {
    if (!st || !st.current || !u) return !!(st && !st.order && u && u.side === 'hero');   // pre-v2 states: every hero
    return u.id === st.current || u.ownerId === st.current;
  }

  const BARE = Object.freeze({ underlay: false, statusFx: false });

  function setScreenTransform(F) { F.ctx.setTransform(DPR, 0, 0, DPR, 0, 0); }
  function setWorldTransform(F) {
    const z = F.zoom;
    F.ctx.setTransform(DPR * z, 0, 0, DPR * z, DPR * (W / 2 + F.shake.x - F.cam.x * z), DPR * (H / 2 + F.shake.y - F.cam.y * z));
  }
  function w2s(F, wx, wy) { return { x: (wx - F.cam.x) * F.zoom + W / 2 + F.shake.x, y: (wy - F.cam.y) * F.zoom + H / 2 + F.shake.y }; }

  function drawUnitBody(F, c, d) {
    const u = d.u, s = Math.max(0.6, d.scale);
    if (F.ov && F.ov.turnUnitId === u.id && !d.downed && d.alpha > 0.3) turnRing(c, d.gwx, d.gwy, Math.max(0.8, s), u.side !== 'hero');
    if (F.ov && F.ov.selectedId === u.id && !d.downed) selectionRing(c, d.gwx, d.gwy, Math.max(0.8, s));
    // rules run: an adjacent ally the selected hero can swap with (⇄ ring; brighter while that swap is hovered)
    if (F.ov && F.ov.swapSet && !d.downed) {
      const tx = Math.round(d.x), ty = Math.round(d.y);
      if (tx >= 0 && ty >= 0 && tx < F.gw && ty < F.gh && F.ov.swapSet[ty * F.gw + tx]) {
        const sw = F.ov.swap;
        swapRing(c, d.gwx, d.gwy, Math.max(0.8, s), !!sw && sw.to.x === tx && sw.to.y === ty);
        F.swapRings = (F.swapRings || 0) + 1;
      }
    }
    // rules run: an ally faded while a move is aimed through or behind it (the HUD's overlay.ghosts: id → alpha)
    const ghost = F.ov && F.ov.ghosts && F.ov.ghosts[u.id] !== undefined ? clamp(+F.ov.ghosts[u.id] || 0, 0.15, 1) : 1;
    const air = Math.max(0, d.h - d.groundH) + (d.flying ? 0.8 : 0) + d.lift / STEP;
    const k = 1 / (1 + air * 0.35);
    const rx = clamp(d.mw * 0.55, 8, 60) * k * (d.downed ? 1.35 : 1);
    c.beginPath();
    c.ellipse(d.gwx + d.offX * 0.5, d.gwy + 1, rx, rx * 0.45, 0, 0, TAU);
    c.fillStyle = 'rgba(0,0,0,' + (0.34 * d.alpha * k) + ')';
    c.fill();
    const sp = w2s(F, d.wx, d.wy);
    setScreenTransform(F);
    c.save();
    if (ghost < 1) { c.globalAlpha *= ghost; F.ghosted = (F.ghosted || 0) + 1; }
    drawSprite(c, u, sp.x, sp.y, F.zoom, d.downed);
    c.restore();
    setWorldTransform(F);
    d.sx = sp.x; d.sy = sp.y;
  }

  // ---- occlusion silhouettes ---------------------------------------------------------------------------
  function columnPoly(cx, cy) {
    return [[cx, cy - HH], [cx + HW, cy], [cx + HW, cy + 600], [cx, cy + HH + 600], [cx - HW, cy + 600], [cx - HW, cy]];
  }
  /** Screen hull of a tile column at any view: the top's back chain, then the front chain dropped 600 px. */
  function columnPolyV(V, cx, cy) {
    const out = [];
    for (let i = 0; i < V.backChain.length; i++) out.push([cx + V.backChain[i][0], cy + V.backChain[i][1]]);
    for (let i = V.frontChain.length - 1; i >= 0; i--) out.push([cx + V.frontChain[i][0], cy + V.frontChain[i][1] + 600]);
    return out;
  }
  /** World-space occluder polygons in front of a unit that rise above its feet. */
  function occludersFor(F, d) {
    const V = Iso.view();
    if (!V.legacy) return occludersForV(F, d, V);
    const polys = [];
    const ux = Math.round(d.x), uy = Math.round(d.y);
    const feet = d.gwy - 2, reach = 18 * d.scale;
    for (let dd = 1; dd <= 8; dd++) {
      const diag = d.diag + dd;
      for (let sxk = -3; sxk <= 3; sxk++) {
        // tiles on diagonal `diag` whose screen x is near the unit: (x - y) = (ux - uy) + sxk
        const sum = diag, dif = (ux - uy) + sxk;
        if ((sum + dif) % 2 !== 0) continue;
        const tx = (sum + dif) / 2, ty = (sum - dif) / 2;
        const t = gridTile(F, tx, ty);
        if (!t) continue;
        const top = topLevel(F, t);
        const w = Iso.toWorld(tx, ty, top);
        if (Math.abs(w.x - d.wx) > HW + reach) continue;
        if (w.y - HH < feet && top > d.groundH + 0.5) polys.push(columnPoly(w.x, w.y));
      }
    }
    for (let i = 0; i < F.objList.length; i++) {
      const o = F.objList[i];
      if (o.diag <= d.diag || o.diag > d.diag + 5 || o.h < 14) continue;
      if (Math.abs(o.cx - d.wx) > o.hw + reach) continue;
      if (o.cy - o.h < feet) polys.push([[o.cx - o.hw, o.cy - o.h], [o.cx + o.hw, o.cy - o.h], [o.cx + o.hw, o.cy + 10], [o.cx - o.hw, o.cy + 10]]);
    }
    return polys;
  }
  /** The same rule at any other view, by depth: tiles up to 8 and objects up to 5 depth units in front of the unit. */
  function occludersForV(F, d, V) {
    const polys = [];
    const feet = d.gwy - 2, reach = 18 * d.scale;
    const o = orderOf(F), d0 = o.depthOf[d.diag];
    for (let g = d.diag + 1; g < o.groups.length && o.depthOf[g] <= d0 + 8 + 1e-6; g++) {
      const grp = o.groups[g];
      for (let k = 0; k < grp.length; k++) {
        const i = grp[k], t = F.tiles[i];
        if (!t) continue;
        const tx = i % F.gw, ty = (i - tx) / F.gw;
        const top = topLevel(F, t);
        const w = Iso.toWorld(tx, ty, top);
        if (Math.abs(w.x - d.wx) > V.hx + reach) continue;
        if (w.y - V.hy < feet && top > d.groundH + 0.5) polys.push(columnPolyV(V, w.x, w.y));
      }
    }
    for (let i = 0; i < F.objList.length; i++) {
      const ob = F.objList[i];
      if (ob.diag <= d.diag || ob.depth > d0 + 5 + 1e-6 || ob.h < 14) continue;
      if (Math.abs(ob.cx - d.wx) > ob.hw + reach) continue;
      if (ob.cy - ob.h < feet) polys.push([[ob.cx - ob.hw, ob.cy - ob.h], [ob.cx + ob.hw, ob.cy - ob.h], [ob.cx + ob.hw, ob.cy + 10], [ob.cx - ob.hw, ob.cy + 10]]);
    }
    return polys;
  }

  /** Screen box of a unit's sprite (feet at d.sx/d.sy; lying units are wide and low). */
  function spriteBox(d, z) {
    const cx = d.sx + d.offX * z, up = (d.lift || 0) * z;
    if (d.downed) {
      const hw = Math.max(14, d.mh * 0.5) * z;
      return { x0: cx - hw, x1: cx + hw, y0: d.sy - Math.max(12, d.mw * 0.7) * z - up, y1: d.sy + 3 * z - up };
    }
    const hw = Math.max(8, d.mw * 0.5) * z;
    return { x0: cx - hw, x1: cx + hw, y0: d.sy + d.offY * z - d.mh * z - up, y1: d.sy + 3 * z - up };
  }
  /**
   * Units painted after d (index i) that hide a good part of it: small heroes behind Marwyn or Slate, corgis behind
   * anyone, minions behind a boss. Box overlap decides who counts (>= 40% of d's box: a same-size unit one row in
   * front only covers the feet, ~25%); the mask itself is the front sprites' real pixels.
   */
  const UNIT_COVER = 0.4;
  function unitOccluders(F, i, d) {
    if (d.downed && d.u.side !== 'hero') return null;
    const z = F.zoom, a = spriteBox(d, z);
    const area = Math.max(1, (a.x1 - a.x0) * (a.y1 - a.y0));
    let covered = 0, out = null;
    for (let j = i + 1; j < F.unitDraws.length; j++) {
      const e = F.unitDraws[j];
      if (e.alpha < 0.5 || e.sx === undefined || e.u === d.u) continue;
      const b = spriteBox(e, z);
      const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      if (ix <= 0 || iy <= 0) continue;
      covered += ix * iy;
      (out = out || []).push(e);
    }
    return out && covered >= area * UNIT_COVER ? out : null;
  }

  // Scratch canvases for silhouettes, pooled by size (rounded up to 32 px): each set is barely larger than the unit's
  // box, so the full-canvas composites below (source-in / destination-in / destination-out) touch only that box.
  const SIL_POOL_BYTES = 24 << 20;
  const silPool = new Map();   // 'w x h' -> { sil, ring, mask, bytes }, least recently used first
  let silPoolBytes = 0;
  function scratchCanvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    // CPU-backed on purpose: these small canvases are composited into each other several times per frame, and a
    // GPU-promoted canvas pays a flush + readback for every such hop (measured: 1 ms → 40+ ms per frame).
    cv.getContext('2d', { willReadFrequently: true });
    return cv;
  }
  function silCanvases(pw, ph) {
    const w = Math.ceil(pw / 32) * 32, h = Math.ceil(ph / 32) * 32, key = w + 'x' + h;
    let set = silPool.get(key);
    if (set) { silPool.delete(key); silPool.set(key, set); return set; }
    set = { sil: scratchCanvas(w, h), ring: scratchCanvas(w, h), mask: scratchCanvas(w, h), bytes: w * h * 12 };
    silPool.set(key, set);
    silPoolBytes += set.bytes;
    while (silPoolBytes > SIL_POOL_BYTES && silPool.size > 1) {
      const old = silPool.keys().next().value;
      silPoolBytes -= silPool.get(old).bytes;
      silPool.delete(old);
    }
    return set;
  }
  /** A pooled scratch canvas, reset (identity transform, source-over, alpha 1, cleared). */
  function scratch(cv) {
    const k = cv.getContext('2d');
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.globalCompositeOperation = 'source-over';
    k.globalAlpha = 1;
    k.clearRect(0, 0, cv.width, cv.height);
    return cv;
  }
  /**
   * Paint one silhouette into set.sil (team-coloured fill) and set.ring (outline), both already masked to where
   * something covers the unit; set.mask is scratch. Returns true when d's feet sit behind a unit in front.
   */
  function paintSilhouette(F, d, polys, fronts, set, SD, bx, by, pw, ph) {
    const z = F.zoom;
    let feetHidden = false;
    const silCanvas = scratch(set.sil), ringCanvas = scratch(set.ring), maskCanvas = scratch(set.mask);
    // 1) the whole sprite as a flat team-coloured shape
    const k = silCanvas.getContext('2d');
    k.setTransform(SD, 0, 0, SD, -bx * SD, -by * SD);
    drawSprite(k, d.u, d.sx, d.sy, z, d.downed, true);
    k.setTransform(1, 0, 0, 1, 0, 0);
    k.globalCompositeOperation = 'source-in';
    k.fillStyle = sideColor(d.u);
    k.fillRect(0, 0, pw, ph);
    // 2) outline ring = shape dilated by ~1.5 px minus the shape (computed before masking: no line along the occluder)
    const r = ringCanvas.getContext('2d');
    const o = Math.max(1, Math.round(1.5 * SD));
    [[o, 0], [-o, 0], [0, o], [0, -o]].forEach(function (q) { r.drawImage(silCanvas, 0, 0, pw, ph, q[0], q[1], pw, ph); });
    r.globalCompositeOperation = 'destination-out';
    r.drawImage(silCanvas, 0, 0, pw, ph, 0, 0, pw, ph);
    // 3) the occluders: taller tiles/objects in front as polygons, bigger units in front by their real pixels
    const m = maskCanvas.getContext('2d');
    m.setTransform(SD, 0, 0, SD, -bx * SD, -by * SD);
    if (polys.length) {
      m.beginPath();
      for (let p = 0; p < polys.length; p++) {
        const poly = polys[p];
        for (let q = 0; q < poly.length; q++) {
          const sp = w2s(F, poly[q][0], poly[q][1]);
          if (q) m.lineTo(sp.x, sp.y); else m.moveTo(sp.x, sp.y);
        }
        m.closePath();
      }
      m.fillStyle = '#ffffff';
      m.fill('nonzero');
    }
    if (fronts) {
      for (let f = 0; f < fronts.length; f++) {
        const e = fronts[f], b = spriteBox(e, z);
        drawSprite(m, e.u, e.sx, e.sy, z, e.downed, true);
        // feet behind another sprite: its AP pips would sit on that unit's body and read as theirs
        if (d.sx >= b.x0 && d.sx <= b.x1 && d.sy + 8 * z >= b.y0 && d.sy + 8 * z <= b.y1) feetHidden = true;
      }
    }
    m.setTransform(1, 0, 0, 1, 0, 0);
    // 4) keep fill and ring only where something covers the unit
    [k, r].forEach(function (cx) {
      cx.globalCompositeOperation = 'destination-in';
      cx.drawImage(maskCanvas, 0, 0, pw, ph, 0, 0, pw, ph);
      cx.globalCompositeOperation = 'source-over';
    });
    return feetHidden;
  }

  // Live frames keep each unit's last silhouette (its own masked fill + ring canvases) and reuse it while nothing that
  // shapes it changed: the unit's look, mirror, statuses and screen spot, the camera, the occluders and the units in
  // front. Only the idle bob, breath and blink move a resting sprite, so a kept silhouette is repainted every
  // SIL_TTL_S (+ a per-unit jitter, at most SIL_REFRESH_PER_FRAME stale repaints a frame). A unit or front in an FX
  // (walk, lunge, hit flash, fade) is painted fresh every frame. Offscreen renders (renderTo, full detail) never use it.
  const SIL_TTL_S = 0.25;
  const SIL_REFRESH_PER_FRAME = 1;
  const silKept = new Map();   // unit id -> { key, at, ttl, seen, set: { sil, ring, mask }, w, h, feetHidden }
  let silFrame = 0;
  const lookIds = new WeakMap();
  let lookSeq = 0;
  function lookId(u) {
    const S = DD.Sprites;
    const spec = S && typeof S.specFor === 'function' ? safeGet('sprites:specFor', 'DD.Sprites.specFor', function () { return S.specFor(u); }) : null;
    if (!spec || typeof spec !== 'object') return 0;
    let k = lookIds.get(spec);
    if (!k) { k = ++lookSeq; lookIds.set(spec, k); }
    return k;
  }
  /** The bare sprite of u is animating (an FX pose, a hit flash, a fade): it must be painted fresh. */
  function silBusy(d) {
    const v = d.u.vis;
    if (d.alpha < 0.999 || d.lift > 0) return true;
    if (!v) return false;
    if (v._fxAt !== undefined && performance.now() - v._fxAt < 450) return true;
    return v.flash > 0.01;
  }
  /** What shapes a unit's bare sprite on screen (noPos: wherever it stands). */
  function silUnitKey(e, noPos) {
    const u = e.u, v = u.vis || {}, S = DD.Sprites;
    const f = S && typeof S.facingOf === 'function' ? S.facingOf(u) : u.facing;
    let st = '';
    const list = u.statuses || [];
    for (let i = 0; i < list.length; i++) if (list[i] && list[i].id) st += list[i].id + ',';
    return u.id + ':' + lookId(u) + ':' + f + ':' + (noPos ? '' : e.sx + ',' + e.sy) + ':' + (e.downed ? 1 : 0) + ':' + (v.scale || 1) + ',' + (v.offX || 0) + ',' + (v.offY || 0) + ':' + st;
  }
  function silKey(F, d, polys, fronts, SD) {
    let h = polys.length;
    for (let p = 0; p < polys.length; p++) {
      const poly = polys[p];
      for (let q = 0; q < poly.length; q++) h += (poly[q][0] * 0.6180339887 + poly[q][1] * 1.4142135623) * (q + 1) * (p + 1);
    }
    let k = silUnitKey(d) + '|' + F.zoom + ',' + SD + ',' + F.cam.x + ',' + F.cam.y + '|' + h;
    if (fronts) for (let f = 0; f < fronts.length; f++) k += '|' + silUnitKey(fronts[f]);
    return k;
  }
  function keptSet(entry, pw, ph) {
    const w = Math.ceil(pw / 32) * 32, h = Math.ceil(ph / 32) * 32;
    if (entry.set && entry.w === w && entry.h === h) return entry.set;
    entry.w = w; entry.h = h;
    // its own fill and ring (kept between frames, so unchanged canvases are composited as they are); mask from the pool
    entry.set = { sil: scratchCanvas(w, h), ring: scratchCanvas(w, h), mask: null };
    return entry.set;
  }

  /**
   * Units hidden behind taller geometry or bigger units: faint team-coloured fill + crisp outline, only where
   * occluded. Masks are the bare bodies (no spotlight underlays or status sparkles). F.silhouettes counts them.
   */
  function drawSilhouettes(F) {
    const c = F.ctx;
    F.silhouettes = [];
    // half resolution while the view turns (drawn back at full size); exact again once it settles
    const moving = viewMoving();
    const SD = DPR * (moving ? 0.5 : 1);
    F.silScale = SD / DPR;
    const keep = !lodOff;
    let refreshes = 0;
    silFrame++;
    bodyRefreshes = 0;
    const prof = R.profile && typeof R.profile === 'object' ? R.profile : null;
    for (let i = 0; i < F.unitDraws.length; i++) {
      const d = F.unitDraws[i];
      if (d.alpha < 0.3 || d.sx === undefined) continue;
      const tq = prof ? performance.now() : 0;
      const polys = occludersFor(F, d);
      const fronts = unitOccluders(F, i, d);
      if (prof) prof['sil.tests'] = (prof['sil.tests'] || 0) + performance.now() - tq;
      if (!polys.length && !fronts) continue;
      const z = F.zoom;
      const bw = (Math.max(40, d.mw * 2.2) + 40) * z, bh = (d.mh + 56 + d.lift) * z;
      const bx = d.sx - bw / 2, by = d.sy - bh + 24 * z;
      const pw = Math.ceil(bw * SD), ph = Math.ceil(bh * SD);
      if (pw < 2 || ph < 2) continue;
      let set = null;
      const still = keep && !silBusy(d) && !(fronts && fronts.some(silBusy));
      if (still && moving) {
        // the turning view: the kept body, cut to the occluders (see bodyKept)
        if (drawBodySilhouette(F, d, polys, fronts, SD)) d.feetHidden = true;
        F.silhouettes.push({ id: d.u.id, geometry: polys.length, units: fronts ? fronts.map(function (e) { return e.u.id; }) : [] });
        continue;
      }
      if (still) {
        const key = silKey(F, d, polys, fronts, SD);
        let e = silKept.get(d.u.id);
        if (!e) { e = { key: null, at: -1e9, ttl: SIL_TTL_S + (U.hash(String(d.u.id)) % 8) * 0.012, seen: 0, set: null, w: 0, h: 0, feetHidden: false }; silKept.set(d.u.id, e); }
        e.seen = silFrame;
        const stale = time - e.at >= e.ttl || time < e.at;
        if (e.key !== key || (stale && refreshes < SIL_REFRESH_PER_FRAME)) {
          if (e.key === key) refreshes++;
          set = keptSet(e, pw, ph);
          set.mask = silCanvases(pw, ph).mask;
          e.feetHidden = paintSilhouette(F, d, polys, fronts, set, SD, bx, by, pw, ph);
          e.key = key;
          e.at = time;
          ROT.silPaints++;
        } else ROT.silKept++;
        set = e.set;
        if (e.feetHidden) d.feetHidden = true;
      } else {
        if (keep) silKept.delete(d.u.id);   // busy now: it is painted fresh until it rests again
        set = silCanvases(pw, ph);
        if (paintSilhouette(F, d, polys, fronts, set, SD, bx, by, pw, ph)) d.feetHidden = true;
        ROT.silPaints++;
      }
      c.save();
      setScreenTransform(F);
      // over another unit the fill stays faint (the outline does the work) so the unit in front keeps its colours
      c.globalAlpha = (fronts ? 0.16 : 0.3) * d.alpha;
      c.drawImage(set.sil, 0, 0, pw, ph, bx, by, pw / SD, ph / SD);
      c.globalAlpha = 0.95 * d.alpha;
      c.drawImage(set.ring, 0, 0, pw, ph, bx, by, pw / SD, ph / SD);
      c.restore();
      F.silhouettes.push({ id: d.u.id, geometry: polys.length, units: fronts ? fronts.map(function (e) { return e.u.id; }) : [] });
    }
    // forget the kept silhouettes of units that have not needed one for a while (about 2 s of frames)
    if (keep && silFrame % 30 === 0) {
      silKept.forEach(function (e, id) { if (silFrame - e.seen > 120) silKept.delete(id); });
      bodyKept.forEach(function (e, id) { if (silFrame - e.seen > 120) bodyKept.delete(id); });
    }
  }

  // While the view turns every silhouette moves on screen each frame, so the kept silhouettes above never match. A
  // unit hidden by geometry alone then reuses its kept body (the unmasked half-resolution fill + outline, with its feet
  // at a fixed spot of its own canvases; repainted every SIL_TTL_S for the idle motion or when its look, mirror, zoom
  // or resolution change) and the board clips it to the occluders: no sprite painting and no mask canvases a frame.
  const bodyKept = new Map();   // unit id -> { key, at, ttl, seen, set: { sil, ring, mask }, w, h }
  let bodyRefreshes = 0;
  function drawBodySilhouette(F, d, polys, fronts, SD) {
    const c = F.ctx, z = F.zoom;
    const b = bodyOf(F, d, SD), pw = b.pw, ph = b.ph;
    const bx = d.sx - b.fx / SD, by = d.sy - b.fy / SD;
    const path = function (k) {
      k.beginPath();
      for (let p = 0; p < polys.length; p++) {
        const poly = polys[p];
        for (let q = 0; q < poly.length; q++) {
          const sp = w2s(F, poly[q][0], poly[q][1]);
          if (q) k.lineTo(sp.x, sp.y); else k.moveTo(sp.x, sp.y);
        }
        k.closePath();
      }
    };
    let src = b.set, feetHidden = false;
    c.save();
    setScreenTransform(F);
    if (!fronts) {
      // geometry only: the board clips the kept body to the occluders
      path(c);
      c.clip('nonzero');
    } else {
      // units in front: a mask of the occluders and the front units' kept bodies, then the body cut to it
      const set = silCanvases(pw, ph);
      const mask = scratch(set.mask), sil = scratch(set.sil), ring = scratch(set.ring);
      const m = mask.getContext('2d');
      if (polys.length) {
        m.setTransform(SD, 0, 0, SD, -bx * SD, -by * SD);
        path(m);
        m.fillStyle = '#ffffff';
        m.fill('nonzero');
        m.setTransform(1, 0, 0, 1, 0, 0);
      }
      for (let f = 0; f < fronts.length; f++) {
        const e = fronts[f], eb = bodyOf(F, e, SD), sb = spriteBox(e, z);
        m.drawImage(eb.set.sil, 0, 0, eb.pw, eb.ph, (e.sx - eb.fx / SD - bx) * SD, (e.sy - eb.fy / SD - by) * SD, eb.pw, eb.ph);
        if (d.sx >= sb.x0 && d.sx <= sb.x1 && d.sy + 8 * z >= sb.y0 && d.sy + 8 * z <= sb.y1) feetHidden = true;
      }
      [[sil, b.set.sil], [ring, b.set.ring]].forEach(function (pr) {
        const k = pr[0].getContext('2d');
        k.drawImage(pr[1], 0, 0, pw, ph, 0, 0, pw, ph);
        k.globalCompositeOperation = 'destination-in';
        k.drawImage(mask, 0, 0, pw, ph, 0, 0, pw, ph);
        k.globalCompositeOperation = 'source-over';
      });
      src = set;
    }
    c.globalAlpha = (fronts ? 0.16 : 0.3) * d.alpha;
    c.drawImage(src.sil, 0, 0, pw, ph, bx, by, pw / SD, ph / SD);
    c.globalAlpha = 0.95 * d.alpha;
    c.drawImage(src.ring, 0, 0, pw, ph, bx, by, pw / SD, ph / SD);
    c.restore();
    return feetHidden;
  }
  /**
   * A unit's kept body for the turning view: its bare sprite as a flat fill plus outline (unmasked), feet at (fx, fy)
   * of its own canvases; repainted every SIL_TTL_S (at most SIL_REFRESH_PER_FRAME stale repaints a frame) or when its
   * look, mirror, statuses, zoom or resolution change. Bodies of units in front double as their masks.
   */
  function bodyOf(F, d, SD) {
    const z = F.zoom;
    const bw = (Math.max(40, d.mw * 2.2) + 40) * z, bh = (d.mh + 56 + d.lift) * z;
    const pw = Math.ceil(bw * SD), ph = Math.ceil(bh * SD);
    const fx = (bw / 2) * SD, fy = (bh - 24 * z) * SD;
    const key = silUnitKey(d, true) + '|' + z + ',' + SD + ',' + pw + 'x' + ph;
    let e = bodyKept.get(d.u.id);
    if (!e) { e = { key: null, at: -1e9, ttl: SIL_TTL_S + (U.hash(String(d.u.id)) % 8) * 0.012, seen: 0, set: null, w: 0, h: 0 }; bodyKept.set(d.u.id, e); }
    e.seen = silFrame;
    const stale = time - e.at >= e.ttl || time < e.at;
    if (e.key !== key || (stale && bodyRefreshes < SIL_REFRESH_PER_FRAME)) {
      if (e.key === key) bodyRefreshes++;
      const set = keptSet(e, pw, ph);
      const sil = scratch(set.sil), ring = scratch(set.ring);
      const k = sil.getContext('2d');
      k.setTransform(SD, 0, 0, SD, 0, 0);
      drawSprite(k, d.u, fx / SD, fy / SD, z, d.downed, true);
      k.setTransform(1, 0, 0, 1, 0, 0);
      k.globalCompositeOperation = 'source-in';
      k.fillStyle = sideColor(d.u);
      k.fillRect(0, 0, pw, ph);
      k.globalCompositeOperation = 'source-over';
      const r = ring.getContext('2d');
      const o = Math.max(1, Math.round(1.5 * SD));
      [[o, 0], [-o, 0], [0, o], [0, -o]].forEach(function (q) { r.drawImage(sil, 0, 0, pw, ph, q[0], q[1], pw, ph); });
      r.globalCompositeOperation = 'destination-out';
      r.drawImage(sil, 0, 0, pw, ph, 0, 0, pw, ph);
      r.globalCompositeOperation = 'source-over';
      e.key = key;
      e.at = time;
      ROT.bodyPaints++;
    }
    e.pw = pw; e.ph = ph; e.fx = fx; e.fy = fy;
    return e;
  }

  // ---- unit widgets (screen space) -----------------------------------------------------------------------
  const barState = new Map();
  function barValues(u, dt) {
    const v = u.vis || {};
    const target = Math.max(0, v.hp !== undefined ? v.hp : (u.hp || 0));
    let b = barState.get(u.id);
    if (!b) {
      if (barState.size > 400) barState.clear();
      b = { hp: target, ghost: target, hold: 0 };
      barState.set(u.id, b);
    }
    const sec = Math.max(0, dt) / 1000;
    if (target < b.hp - 0.001) { b.ghost = Math.max(b.ghost, b.hp); b.hp = target; b.hold = 0.5; }
    else if (target > b.hp) { b.hp += (target - b.hp) * Math.min(1, sec * 7); if (target - b.hp < 0.05) b.hp = target; }
    if (b.hold > 0) b.hold -= sec;
    else if (b.ghost > b.hp) { b.ghost -= Math.max(sec * 6, (b.ghost - b.hp) * Math.min(1, sec * 5)); if (b.ghost < b.hp) b.ghost = b.hp; }
    else b.ghost = b.hp;
    return b;
  }

  function shieldBadge(c, x, y, n, z) {
    const s = 0.9 * z;
    c.beginPath();
    c.moveTo(x, y - 7 * s); c.lineTo(x + 6 * s, y - 4.6 * s); c.lineTo(x + 6 * s, y + 0.8 * s);
    c.quadraticCurveTo(x + 6 * s, y + 5.5 * s, x, y + 7.6 * s);
    c.quadraticCurveTo(x - 6 * s, y + 5.5 * s, x - 6 * s, y + 0.8 * s);
    c.lineTo(x - 6 * s, y - 4.6 * s); c.closePath();
    c.fillStyle = '#5f97f0'; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = 'rgba(10,14,30,0.95)'; c.stroke();
    label(c, String(n), x, y + 0.6 * s, Math.round(8.5 * z), '#ffffff', { strokeWidth: 2 });
  }

  function hpBar(F, c, d, x, y, w, h, z) {
    const u = d.u;
    const max = Math.max(1, u.maxHp || 1);
    const b = barValues(u, F.dt);
    const block = Math.max(0, u.vis && u.vis.block !== undefined ? u.vis.block : (u.block || 0));
    c.beginPath(); roundRect(c, x - 1.5, y - 1.5, w + 3, h + 3, 2.5); c.fillStyle = 'rgba(12,6,8,0.9)'; c.fill();
    c.fillStyle = '#3b2023'; c.fillRect(x, y, w, h);
    const hpW = w * clamp(b.hp / max, 0, 1), ghostW = w * clamp(b.ghost / max, 0, 1);
    if (ghostW > hpW + 0.3) { c.fillStyle = '#ffe3a0'; c.fillRect(x + hpW, y, ghostW - hpW, h); }
    const col = d.downed ? '#7a7070' : u.side === 'hero' ? (u.kind === 'summon' ? '#46cdb4' : '#56d16a') : (u.tier === 'boss' ? '#e0386e' : '#e2483c');
    c.fillStyle = col; c.fillRect(x, y, hpW, h);
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(x, y, hpW, Math.max(1, Math.round(h * 0.38)));
    if (max <= 160 && w / max >= 2.2) {
      c.fillStyle = 'rgba(0,0,0,0.35)';
      const step = max > 60 ? 10 : 5;
      for (let k = step; k < max; k += step) c.fillRect(Math.round(x + w * k / max), y, 1, h);
    }
    const prev = F.ov && F.ov.previews ? F.ov.previews[u.id] : null;
    const flash = 0.45 + 0.55 * pulse(9);
    if (prev && prev.heal > 0) {
      const hw2 = w * clamp((b.hp + prev.heal) / max, 0, 1) - hpW;
      if (hw2 > 0) { c.fillStyle = 'rgba(150,255,170,' + flash + ')'; c.fillRect(x + hpW, y, hw2, h); }
    }
    let blockW = block > 0 ? Math.max(2, w * clamp(block / max, 0, 1)) : 0;
    let blockX = x + Math.min(hpW, w - blockW);
    if (blockW > 0) {
      c.fillStyle = '#7fb0ff'; c.fillRect(blockX, y, blockW, h);
      c.fillStyle = 'rgba(255,255,255,0.45)';
      for (let k = 2; k < blockW; k += 4) c.fillRect(blockX + k, y, 1.2, h);
    }
    if (prev && prev.dmg > 0) {
      const blockLoss = Math.min(block, prev.dmg);
      const hpLoss = Math.min(b.hp, prev.dmg - blockLoss);
      if (hpLoss > 0) {
        const lw = w * clamp(hpLoss / max, 0, 1);
        c.fillStyle = 'rgba(255,255,255,' + flash + ')'; c.fillRect(x + hpW - lw, y, lw, h);
        c.fillStyle = 'rgba(255,40,40,' + (1 - flash) * 0.8 + ')'; c.fillRect(x + hpW - lw, y, lw, h);
      }
      if (blockLoss > 0 && blockW > 0) {
        c.fillStyle = 'rgba(20,30,70,' + flash * 0.75 + ')';
        c.fillRect(blockX + blockW - Math.min(blockW, w * blockLoss / max), y, Math.min(blockW, w * blockLoss / max), h);
      }
    }
    const fs = Math.max(8, Math.round(9.5 * z));
    const txt = String(Math.max(0, Math.round(u.vis && u.vis.hp !== undefined ? u.vis.hp : u.hp)));
    c.font = 'bold ' + fs + 'px ' + FONT;
    const tw = c.measureText(txt).width;
    const px = x - tw - 7;
    c.beginPath(); roundRect(c, px - 1, y + h / 2 - fs * 0.62, tw + 6, fs * 1.24, 3);
    c.fillStyle = 'rgba(12,6,8,0.9)'; c.fill();
    label(c, txt, px + tw / 2 + 2, y + h / 2 + 0.5, fs, d.downed ? '#bbb' : '#ffffff', { stroke: false });
    if (block > 0) shieldBadge(c, x + w + 8 * z, y + h / 2, Math.round(block), z);
  }

  /** QA dk-3: a status colour as a chip edge that reads on the dark board (a velvet / indigo def colour is lifted to a pale tone). */
  function chipEdge(col) {
    const p = U.parseColor(col);
    if (!p) return col;
    const lum = (0.2126 * p.r + 0.7152 * p.g + 0.0722 * p.b) / 255;
    if (lum >= 0.5) return col;
    // same hue, pale and saturated (shading toward white only greys a dark violet)
    const mx = Math.max(p.r, p.g, p.b), mn = Math.min(p.r, p.g, p.b), dl = mx - mn;
    let h = 0;
    if (dl > 0) h = mx === p.r ? ((p.g - p.b) / dl + 6) % 6 : mx === p.g ? (p.b - p.r) / dl + 2 : (p.r - p.g) / dl + 4;
    const sat = dl > 8 ? 0.75 : 0.1, k = function (n) { const a = (n + h * 60 / 30) % 12; return 0.68 - sat * 0.32 * Math.max(-1, Math.min(a - 3, 9 - a, 1)); };
    return 'rgb(' + Math.round(k(0) * 255) + ',' + Math.round(k(8) * 255) + ',' + Math.round(k(4) * 255) + ')';
  }

  function statusRow(F, c, u, cx, y, z) {
    const sts = (u.statuses || []).filter(function (s) { return s && s.id; });
    if (!sts.length) return y;
    const size = Math.round(13 * z), gap = 2, n = Math.min(6, sts.length);
    const total = n * size + (n - 1) * gap + (sts.length > 6 ? size : 0);
    let x = cx - total / 2 + size / 2;
    const cyy = y - size / 2;
    for (let i = 0; i < n; i++) {
      const st = sts[i], def = DD.getStatus ? DD.getStatus(st.id) : null;
      const col = (def && def.color) || (def && def.type === 'buff' ? '#5ad16a' : '#e2483c');
      c.beginPath(); roundRect(c, x - size / 2 - 1, cyy - size / 2 - 1, size + 2, size + 2, 3);
      const edge = chipEdge(col), lifted = edge !== col;
      c.fillStyle = 'rgba(14,8,12,0.88)'; c.fill();
      if (lifted) { c.fillStyle = U.rgba(edge, 0.3); c.fill(); }
      c.lineWidth = lifted ? 1.6 : 1.2; c.strokeStyle = edge; c.stroke();
      drawGlyph(c, (def && def.icon) || '❔', x, cyy, size * 0.8);
      // h19 (plan D9): a status def with showStacks prints its count from 1 (Rasma's last charge, Phat Gus's one acorn)
      if (st.stacks > (def && def.showStacks ? 0 : 1)) label(c, String(st.stacks), x + size * 0.42, cyy + size * 0.38, Math.max(7, Math.round(8 * z)), '#ffffff', { strokeWidth: 2.2 });
      // [QA HERO-5] a timed form that opts in (status def showTurns): its turns left, amber, bottom left
      if (def && def.showTurns && st.turns > 0) label(c, String(st.turns), x - size * 0.42, cyy + size * 0.38, Math.max(7, Math.round(8 * z)), '#ffcf7a', { strokeWidth: 2.2 });
      x += size + gap;
    }
    if (sts.length > 6) label(c, '+' + (sts.length - 6), x, cyy, Math.round(9 * z), '#ffffff');
    return y - size - 3;
  }

  function apPips(c, u, cx, y, z) {
    const max = clamp(u.maxAp || 0, 0, 8);
    if (!max) return;
    const ap = clamp(u.ap || 0, 0, 8), sz = 3.4 * z, gap = 8 * z;
    let x = cx - (max - 1) * gap / 2;
    for (let i = 0; i < Math.max(max, ap); i++) {
      c.beginPath(); c.moveTo(x, y - sz); c.lineTo(x + sz, y); c.lineTo(x, y + sz); c.lineTo(x - sz, y); c.closePath();
      c.fillStyle = i < ap ? '#ffd76a' : 'rgba(30,20,20,0.75)'; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = i < ap ? '#5a3a10' : 'rgba(255,215,106,0.5)'; c.stroke();
      x += gap;
    }
  }

  // Wind-up bubble over its owner (v2: only wind-ups, bosses and a few elites, are stored as intents): ⏳[n] icon dmg per wind-up.
  // No order numbers any more (initiative lives in the HUD tracker). Measured first so colliding bubbles stack.
  function measureBubble(F, c, d, z) {
    const items = F.intentInfo && F.intentInfo[d.u.id];
    if (!items || !items.length) return null;
    const focus = F.ov && F.ov.focusIntentUnitId;
    const zz = z * (focus === d.u.id ? 1.12 : 1);
    const fs = Math.round(11 * zz), ic = Math.round(14 * zz), pad = 4 * zz;
    c.font = 'bold ' + fs + 'px ' + FONT;
    const parts = [];
    let wsum = pad;
    for (let i = 0; i < items.length && i < 3; i++) {
      const it = items[i];
      const txt = (it.unknown ? '?' : '') + (it.dmg > 0 ? String(it.dmg) : '');
      const tw = txt ? c.measureText(txt).width + 2 : 0;
      const dl = ic * 0.85 + (it.delay > 1 ? c.measureText(String(it.delay)).width + 1 : 0);
      parts.push({ kind: 'intent', it: it, txt: txt, tw: tw, dl: dl });
      wsum += dl + ic + tw + 4 * zz;
    }
    if (items.length > 3) { parts.push({ kind: 'more', n: items.length - 3 }); wsum += fs * 1.4; }
    return {
      w: wsum + pad - 4 * zz, h: ic + pad * 1.4, parts: parts, zz: zz, fs: fs, ic: ic, pad: pad,
      dim: !!(focus && focus !== d.u.id), focused: focus === d.u.id,
      now: items.some(function (i) { return !(i.delay > 1); }),
    };
  }
  function drawBubble(c, m, bx, by) {
    const zz = m.zz, ic = m.ic, fs = m.fs;
    c.save();
    c.globalAlpha *= m.dim ? 0.35 : 1;
    c.beginPath(); roundRect(c, bx, by, m.w, m.h, 6 * zz);
    c.fillStyle = 'rgba(48,10,12,0.93)'; c.fill();
    c.lineWidth = m.focused ? 2.4 : 1.6;
    c.strokeStyle = 'rgba(255,90,74,' + (m.now ? 0.75 + 0.25 * pulse(5.5) : 0.8) + ')';
    c.stroke();
    let x = bx + m.pad;
    const midY = by + m.h / 2;
    for (let i = 0; i < m.parts.length; i++) {
      const p = m.parts[i];
      if (p.kind === 'more') {
        label(c, '+' + p.n, x + fs * 0.6, midY + 0.5, fs, '#ffd76a', { strokeWidth: 2.4 });
        x += fs * 1.4;
        continue;
      }
      drawGlyph(c, '⏳', x + ic * 0.4, midY, ic * 0.78);
      if (p.it.delay > 1) label(c, String(p.it.delay), x + ic * 0.85 + (p.dl - ic * 0.85) / 2, midY + 0.5, fs, '#ffcf7a', { strokeWidth: 2.6 });
      x += p.dl;
      drawGlyph(c, p.it.icon || '⚔️', x + ic / 2, midY, ic * 0.9);
      x += ic + 1;
      if (p.txt) { label(c, p.txt, x + p.tw / 2, midY + 0.5, fs, p.it.unknown ? '#ffd76a' : '#ffffff', { strokeWidth: 2.6 }); x += p.tw; }
      x += 4 * zz;
    }
    c.restore();
  }

  /** v2 turn marker: a small bouncing chevron above the acting unit's widget (when nothing else is stacked there). */
  function turnChevron(c, x, y, z, foe) {
    const b = Math.sin(time * 5) * 2.2 * z;
    const s = 6.5 * z;
    c.beginPath();
    c.moveTo(x - s, y - s * 1.1 + b); c.lineTo(x + s, y - s * 1.1 + b); c.lineTo(x, y + b); c.closePath();
    c.fillStyle = foe ? '#ff6a52' : '#ffd76a'; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(20,8,8,0.9)'; c.stroke();
  }

  // Preview badge ("-9" + skull when lethal, "+4", or text) from overlay.previews[unitId].
  function measureBadge(F, c, d, z) {
    const prev = F.ov && F.ov.previews ? F.ov.previews[d.u.id] : null;
    if (!prev || typeof prev !== 'object') return null;
    let txt = '', bg = '#6b3fa0';
    if (prev.dmg > 0) { txt = '-' + prev.dmg; bg = prev.lethal ? '#8e0f0f' : '#c62828'; }
    else if (prev.heal > 0) { txt = '+' + prev.heal; bg = '#2e8b45'; }
    else if (prev.revive) bg = '#1f9d55';   // v2: "UP! 7 HP" — a heal aimed at a downed ally gets it up
    if (prev.text) txt = txt ? txt + ' ' + prev.text : String(prev.text);
    if (!txt && !prev.lethal) return null;
    const zz = z * (1 + 0.06 * pulse(7));
    const fs = Math.round(13 * zz);
    c.font = 'bold ' + fs + 'px ' + FONT;
    const skullW = prev.lethal ? fs * 1.15 : 0;
    const tw = c.measureText(txt).width;
    return { w: tw + skullW + 12 * zz, h: fs + 7 * zz, txt: txt, bg: bg, lethal: !!prev.lethal, skullW: skullW, tw: tw, fs: fs, zz: zz };
  }
  function drawBadge(c, m, bx, by) {
    c.beginPath(); roundRect(c, bx, by, m.w, m.h, m.h / 2);
    c.fillStyle = m.bg; c.fill();
    c.lineWidth = 1.6; c.strokeStyle = m.lethal ? '#ffd76a' : 'rgba(255,255,255,0.85)'; c.stroke();
    if (m.lethal) drawGlyph(c, '💀', bx + 6 * m.zz + m.skullW / 2, by + m.h / 2, m.fs);
    label(c, m.txt, bx + 6 * m.zz + m.skullW + m.tw / 2, by + m.h / 2 + 0.5, m.fs, '#ffffff', { strokeWidth: 2.6 });
  }

  /**
   * Stack colliding bubble/badge columns upward (front units keep their spot). `obstacles` ({x, y, w, h} boxes,
   * e.g. HP widgets) are avoided but not moved. Returns the stacks, front first.
   */
  function layoutStacks(stacks, obstacles) {
    stacks.sort(function (a, b) { return b.ay - a.ay; });
    const placed = (obstacles || []).slice();
    for (let i = 0; i < stacks.length; i++) {
      const s = stacks[i];
      s.x = clamp(s.ax - s.w / 2, 4, W - s.w - 4);
      s.y = s.ay - s.h;
      for (let guard = 0; guard < 24; guard++) {
        let hit = null;
        for (let k = 0; k < placed.length; k++) {
          const o = placed[k];
          if (s.x < o.x + o.w + 2 && s.x + s.w + 2 > o.x && s.y < o.y + o.h + 2 && s.y + s.h + 2 > o.y) { hit = o; break; }
        }
        if (!hit) break;
        s.y = hit.y - s.h - 3;
      }
      placed.push(s);
    }
    return stacks;
  }

  /**
   * Screen box of a unit's HP widget (HP number pill + bar + Block badge + status row, or the DOWNED label) at its
   * natural spot above the head. `dy` (<= 0) is filled in by layoutWidgets.
   */
  function measureWidget(F, c, d) {
    const u = d.u;
    const z = clamp(F.zoom, 0.65, 1.5);
    const top = d.sy - (d.mh + 4 + d.lift) * F.zoom;   // follows jumps and throws
    const w = { d: d, z: z, top: top, dy: 0 };
    if (d.downed) {
      w.x0 = d.sx - 27 * z; w.x1 = d.sx + 27 * z;
      w.y0 = top + 4 * F.zoom - 9 * z; w.y1 = top + 18 * F.zoom + 7 * z;
      return w;
    }
    const boss = u.tier === 'boss';
    w.bw = Math.round((boss ? 60 : 36) * z);
    w.bh = Math.max(4, Math.round((boss ? 6 : 5) * z));
    w.bx = Math.round(d.sx - w.bw / 2);
    w.by = Math.round(top - w.bh - 2);
    const fs = Math.max(8, Math.round(9.5 * z));
    c.font = 'bold ' + fs + 'px ' + FONT;
    const tw = c.measureText(String(Math.max(0, Math.round(u.vis && u.vis.hp !== undefined ? u.vis.hp : u.hp)))).width;
    const block = Math.max(0, u.vis && u.vis.block !== undefined ? u.vis.block : (u.block || 0));
    w.x0 = w.bx - tw - 9;
    w.x1 = w.bx + w.bw + (block > 0 ? 15 * z : 2);
    w.y0 = w.by - 2;
    w.y1 = w.by + w.bh + 2;
    const sts = (u.statuses || []).filter(function (s) { return s && s.id; }).length;
    if (sts) {
      const size = Math.round(13 * z), n = Math.min(6, sts);
      const total = n * size + (n - 1) * 2 + (sts > 6 ? size : 0);
      w.x0 = Math.min(w.x0, d.sx - total / 2 - 2);
      w.x1 = Math.max(w.x1, d.sx + total / 2 + 2);
      w.y0 = w.by - 6 - size;
    }
    return w;
  }

  /**
   * Small units standing right behind d (a pixie behind Marwyn, a rat behind a bugbear) whose bodies d's widget box
   * would cover: their sprite boxes, so the widget rises above them instead of hiding them.
   */
  function bodiesUnder(w, list, zoom, heads) {
    const out = [];
    for (let k = 0; k < list.length; k++) {
      const o = list[k], e = o.d;
      if (o === w || e.downed || e.alpha < 0.3 || e.sy >= w.d.sy || e.mh > w.d.mh * 0.8) continue;
      const b = spriteBox(e, zoom);
      const ix = Math.min(w.x1, b.x1) - Math.max(w.x0, b.x0), iy = Math.min(w.y1, b.y1) - Math.max(w.y0, b.y0);
      if (ix > 0 && iy > 0 && ix * iy >= 0.3 * (b.x1 - b.x0) * (b.y1 - b.y0)) out.push({ x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1, body: true });
    }
    // [h19 gus-hpbar-covers-face] and over the head of the selected (or acting) unit behind it, whatever its size: a front
    // foe's bar never sits across that face (Phat Gus's cheeks in melee, Pebbles, Benedick)
    (heads || []).forEach(function (h) {
      if (h.d === w.d || h.d.sy >= w.d.sy) return;
      const ix = Math.min(w.x1, h.x1) - Math.max(w.x0, h.x0), iy = Math.min(w.y1, h.y1) - Math.max(w.y0, h.y0);
      if (ix > 0 && iy > 0 && ix * iy >= 0.15 * (h.x1 - h.x0) * (h.y1 - h.y0)) out.push({ x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1, body: true });
    });
    return out;
  }
  /** The head boxes (top 60% of the sprite box) of the focus units (ids: the selected and the acting one). */
  function focusHeads(list, zoom, focus) {
    const out = [];
    list.forEach(function (w) {
      const d = w.d;
      if (!focus[d.u.id] || d.downed || d.alpha < 0.3) return;
      const b = spriteBox(d, zoom);
      out.push({ d: d, id: d.u.id, x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y0 + (b.y1 - b.y0) * 0.6 });
    });
    return out;
  }

  /**
   * Keep every HP widget readable: front units (lower on screen) keep their spot, a widget that would overlap one
   * already placed rises just above it (at most a few rows, so it never drifts far from its unit). A widget also
   * rises over the bodies of small units right behind its unit, so it never hides them.
   */
  function layoutWidgets(list, zoom, heads) {
    const order = list.slice().sort(function (a, b) { return b.d.sy - a.d.sy || a.d.sx - b.d.sx; });
    const placed = [];
    for (let i = 0; i < order.length; i++) {
      const w = order[i];
      const limit = -4 * (w.y1 - w.y0 + 2);
      const avoid = placed.concat(bodiesUnder(w, list, zoom || 1, heads));
      let dy = 0;
      for (let guard = 0; guard < 16; guard++) {
        let hit = null;
        for (let k = 0; k < avoid.length; k++) {
          const o = avoid[k];
          if (w.x0 < o.x1 + 1 && w.x1 + 1 > o.x0 && w.y0 + dy < o.y1 + 1 && w.y1 + dy + 1 > o.y0) { hit = o; break; }
        }
        if (!hit) break;
        const next = hit.y0 - w.y1 - 2;
        if (next < limit) break;
        dy = next;
        if (hit.body) w.overBody = true;
      }
      w.dy = dy;
      placed.push({ id: w.d.u.id, x0: w.x0, x1: w.x1, y0: w.y0 + dy, y1: w.y1 + dy, dy: dy });
    }
    return placed;
  }

  function drawUnitWidgets(F) {
    const c = F.ctx;
    setScreenTransform(F);
    const st = F.st;
    const playerPhase = !!(st && st.phase === 'player');
    const stacks = [];
    const widgets = [];
    for (let i = 0; i < F.unitDraws.length; i++) {
      const d = F.unitDraws[i];
      if (d.alpha < 0.25 || d.sx === undefined) continue;
      widgets.push(measureWidget(F, c, d));
    }
    const focus = {};
    if (F.ov && F.ov.selectedId !== null && F.ov.selectedId !== undefined) focus[F.ov.selectedId] = 1;
    if (F.ov && F.ov.turnUnitId) focus[F.ov.turnUnitId] = 1;
    F.focusHeads = focusHeads(widgets, F.zoom, focus);
    const boxes = layoutWidgets(widgets, F.zoom, F.focusHeads);
    F.widgetBoxes = boxes;
    for (let i = 0; i < widgets.length; i++) {
      const wg = widgets[i], d = wg.d, u = d.u, z = wg.z, dy = wg.dy;
      const top = wg.top;
      const foot = w2s(F, d.gwx, d.gwy);
      const a = Math.min(1, d.alpha * 1.2);
      c.save();
      c.globalAlpha = a;
      let y = top + dy;
      if (dy < -3) {
        // lifted out of a crowd: a thin leader keeps it attached to its unit (off-centre when it hops over a small
        // unit standing behind, so the line does not cut through that unit)
        const from = d.downed ? wg.y1 + dy : wg.by + wg.bh + 2 + dy;
        const lx = wg.overBody && !d.downed ? d.sx + wg.bw / 2 - 3 : d.sx;
        c.beginPath(); c.moveTo(lx, from); c.lineTo(lx, top + 2);
        c.lineWidth = 3; c.strokeStyle = 'rgba(12,6,8,0.55)'; c.stroke();
        c.lineWidth = 1.2; c.strokeStyle = u.side === 'hero' ? 'rgba(150,235,160,0.85)' : 'rgba(255,150,130,0.85)'; c.stroke();
      }
      if (d.downed) {
        // v2: a downed ally the armed heal can get up wears a pulsing green heart instead of the SOS
        const up = !!(F.ov && F.ov.reviveIds && F.ov.reviveIds.indexOf(u.id) >= 0);
        label(c, 'DOWNED', d.sx, top + 18 * F.zoom + dy, Math.round(10 * z), up ? '#9df5b0' : '#ff8a7a');
        if (up) drawGlyph(c, '💚', d.sx, top + 4 * F.zoom + dy, (14 + 3 * pulse(6)) * z);
        else if (u.side === 'hero') drawGlyph(c, '🆘', d.sx, top + 4 * F.zoom + dy, 14 * z);
      } else {
        hpBar(F, c, d, wg.bx, wg.by + dy, wg.bw, wg.bh, z);
        y = statusRow(F, c, u, d.sx, wg.by + dy - 4, z);
        // v2: AP exists only on the acting turn (other heroes get theirs at their own turn start)
        if (playerPhase && u.side === 'hero' && !d.feetHidden && inCurrentTurn(st, u)) apPips(c, u, foot.x, foot.y + 11 * F.zoom, z);
      }
      c.restore();
      const bubble = F.showTele && !d.downed ? measureBubble(F, c, d, z) : null;
      const badge = measureBadge(F, c, d, z);
      if (!bubble && !badge && F.ov && F.ov.turnUnitId === u.id && !d.downed) {
        c.save(); c.globalAlpha = a; turnChevron(c, d.sx, y - 3 * z, z, u.side !== 'hero'); c.restore();
      }
      if (bubble || badge) {
        const gap = 3 * z;
        stacks.push({
          d: d, bubble: bubble, badge: badge, ax: d.sx, ay: y - (bubble ? 5 * z : 0), alpha: a,
          w: Math.max(bubble ? bubble.w : 0, badge ? badge.w : 0),
          h: (bubble ? bubble.h : 0) + (badge ? badge.h : 0) + (bubble && badge ? gap : 0), gap: gap,
        });
      }
    }
    // v2 (UI requests): explosive objects the armed attack can set off get a pulsing 💥 target marker above them. The
    // markers join the badge-stack layout, so one never sits on a neighbour's HP pill (a lifted one keeps a leader line)
    // rules run: breakable objects the armed attack can hit get a 🔨 marker in the same layout (breakTargets)
    const ot = F.ov && F.ov.objTargets, bt = F.ov && F.ov.breakTargets, opv = F.ov && F.ov.objPreview;
    if (ot || bt) {
      for (let i = 0; i < F.objList.length; i++) {
        const o = F.objList[i], k = o.tile.y * F.gw + o.tile.x;
        const brk = !(ot && ot[k]) && !!(bt && bt[k]);
        if (!(ot && ot[k]) && !brk) continue;
        const z = clamp(F.zoom, 0.65, 1.5);
        const hov = !!(F.ov.hover && F.ov.hover.x === o.tile.x && F.ov.hover.y === o.tile.y);
        const r = (hov ? 11.5 : brk ? 8.5 : 9.5) * z * (1 + (brk && !hov ? 0.04 : 0.07) * pulse(6));
        const p = w2s(F, o.cx, o.cy - o.h - 10);
        const bar = o.obj.maxHp > 0 && (o.obj.hp < o.obj.maxHp || (opv && opv.x === o.tile.x && opv.y === o.tile.y));
        const tip = p.y + 5 * z - (bar ? 8 * z : 0);
        stacks.push({ boom: { r: r, z: z, hov: hov, tx: o.tile.x, ty: o.tile.y, brk: brk }, ax: p.x, ay: tip, alpha: 1, w: 2 * r + 2, h: 2 * r + 5 * z });
      }
    }
    // bubbles and preview badges also steer clear of the other units' HP widgets
    const obstacles = boxes.map(function (b) { return { x: b.x0, y: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0 }; });
    const placed = layoutStacks(stacks, obstacles);
    for (let i = placed.length - 1; i >= 0; i--) {
      const s = placed[i];
      if (s.boom) continue;
      c.save();
      c.globalAlpha = s.alpha;
      let y = s.y + s.h;
      if (s.bubble) {
        const bx = s.ax - s.bubble.w / 2, by = y - s.bubble.h;
        const tipY = s.ay + 5 * s.bubble.zz;
        c.beginPath();
        if (tipY - (by + s.bubble.h) > 3) {
          // displaced: a leader line down to the unit
          c.moveTo(s.ax, by + s.bubble.h); c.lineTo(s.ax, tipY);
          c.strokeStyle = 'rgba(255,90,74,' + (s.bubble.dim ? 0.3 : 0.8) + ')'; c.lineWidth = 1.4; c.stroke();
        } else {
          c.moveTo(s.ax - 4 * s.bubble.zz, by + s.bubble.h); c.lineTo(s.ax, tipY); c.lineTo(s.ax + 4 * s.bubble.zz, by + s.bubble.h); c.closePath();
          c.fillStyle = 'rgba(48,10,12,' + (s.bubble.dim ? 0.33 : 0.93) + ')'; c.fill();
        }
        drawBubble(c, s.bubble, clamp(bx, 4, W - s.bubble.w - 4), by);
        y = by - s.gap;
      }
      if (s.badge) drawBadge(c, s.badge, clamp(s.ax - s.badge.w / 2, 4, W - s.badge.w - 4), y - s.badge.h);
      c.restore();
    }
    for (let i = 0; i < F.objList.length; i++) {
      const o = F.objList[i], obj = o.obj;
      // rules run: the hovered break (overlay.objPreview { x, y, dmg, breaks }) shows the bar even at full HP, the
      // HP it would lose pulsing red
      const pv = opv && opv.x === o.tile.x && opv.y === o.tile.y && obj.maxHp > 0 && obj.hp > 0 ? opv : null;
      if (!(obj.maxHp > 0) || !(obj.hp > 0) || (obj.hp >= obj.maxHp && !pv)) continue;
      const p = w2s(F, o.cx, o.cy - o.h - 6);
      const z = clamp(F.zoom, 0.65, 1.5), w = Math.round(24 * z), h = Math.max(3, Math.round(4 * z));
      c.beginPath(); roundRect(c, p.x - w / 2 - 1.5, p.y - 1.5, w + 3, h + 3, 2); c.fillStyle = 'rgba(12,6,8,0.85)'; c.fill();
      c.fillStyle = '#3b2023'; c.fillRect(p.x - w / 2, p.y, w, h);
      const f = clamp(obj.hp / obj.maxHp, 0, 1);
      c.fillStyle = '#e0a23a'; c.fillRect(p.x - w / 2, p.y, w * f, h);
      if (pv) {
        const lost = pv.breaks ? obj.hp : clamp(+pv.dmg || 0, 0, obj.hp);
        const f2 = clamp((obj.hp - lost) / obj.maxHp, 0, 1);
        c.fillStyle = 'rgba(255,72,56,' + (0.65 + 0.35 * pulse(5)) + ')';
        c.fillRect(p.x - w / 2 + w * f2, p.y, w * (f - f2), h);
      }
    }
    // the 💥 / 🔨 markers last (over the object HP bars), where the layout put them
    F.booms = [];
    for (let i = placed.length - 1; i >= 0; i--) {
      const s = placed[i], b = s.boom;
      if (!b) continue;
      const r = b.r, z = b.z, x = s.ax, y = s.y + r, tipY = s.y + s.h;
      F.booms.push({ x: b.tx, y: b.ty, x0: x - r, y0: s.y, x1: x + r, y1: tipY, lifted: s.ay - tipY > 2, kind: b.brk ? 'break' : 'boom' });
      // 💥 amber on ember red; 🔨 steel blue on slate, so "it explodes" and "it just breaks" never read alike
      const rim = b.brk ? '176,212,236' : '255,200,96', tipCol = b.brk ? 'rgba(176,212,236,0.95)' : 'rgba(255,196,96,0.95)';
      if (s.ay - tipY > 2) {
        // lifted over a neighbour's widget: a thin leader from the pointer down to the object
        c.beginPath(); c.moveTo(x, tipY); c.lineTo(x, s.ay);
        c.lineWidth = 3; c.strokeStyle = 'rgba(12,6,8,0.55)'; c.stroke();
        c.lineWidth = 1.2; c.strokeStyle = b.brk ? 'rgba(176,212,236,0.9)' : 'rgba(255,196,96,0.9)'; c.stroke();
      }
      c.beginPath(); c.moveTo(x - 3.5 * z, y + r - 1); c.lineTo(x, y + r + 5 * z); c.lineTo(x + 3.5 * z, y + r - 1); c.closePath();
      c.fillStyle = tipCol; c.fill();
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = b.brk ? 'rgba(18,26,38,0.9)' : 'rgba(48,16,8,0.9)'; c.fill();
      c.lineWidth = b.hov ? 2.4 : 1.8; c.strokeStyle = 'rgba(' + rim + ',' + (b.brk && !b.hov ? 0.75 : 0.65 + 0.35 * pulse(5)) + ')'; c.stroke();
      drawGlyph(c, b.brk ? '🔨' : '💥', x, y + 0.5, r * (b.brk ? 1.15 : 1.25));
    }
  }

  // ======================================================================================================
  // Overlay contract (HUD writes, renderer reads every frame) + telegraphs
  // ======================================================================================================
  function defaultOverlay() {
    return {
      selectedId: null, hover: null, moveTiles: [], path: [], pathHazard: false, targetTiles: [], areaTiles: [],
      previews: {}, deployTiles: [], interactTiles: [], showIntents: true, focusIntentUnitId: null,
      // v2: whose turn the HUD shows (turn ring), threat shading (hold Alt), one inspected enemy's reach
      turnUnitId: null, threat: null, reach: null,
      // v2 (UI requests): [{x, y}] explosive objects the armed attack can set off · [unitId] downed allies a heal gets up
      objTargets: [], reviveTargets: [],
      // rules run (moving through allies, breaking objects); empty = nothing drawn
      passTiles: [], swapTiles: [], swap: null, ghosts: null, breakTargets: [], objPreview: null,
      // h19 (QA-BIZ-2): [{ unitId, from: {x, y}, to: {x, y} }] where the armed action moves a unit (landing marked)
      moves: null,
    };
  }

  /** overlay.threat = { tiles: [{ x, y, dmg, lethal }], ref } → per-tile damage, lethal flags and the region set. */
  function threatArrays(F, th) {
    if (!th || !Array.isArray(th.tiles) || !th.tiles.length) return null;
    const n = F.gw * F.gh;
    const out = { d: new Float32Array(n), l: new Uint8Array(n), set: new Uint8Array(n), n: 0 };
    for (let i = 0; i < th.tiles.length; i++) {
      const p = th.tiles[i];
      if (!p) continue;
      const x = p.x | 0, y = p.y | 0, dmg = +p.dmg;
      if (x < 0 || y < 0 || x >= F.gw || y >= F.gh || !(dmg > 0)) continue;
      const k = y * F.gw + x;
      if (!out.set[k]) out.n++;
      out.set[k] = 1;
      out.d[k] = Math.max(out.d[k], dmg);
      if (p.lethal) out.l[k] = 1;
    }
    return out.n ? out : null;
  }

  function tileSet(F, arr) {
    const set = new Uint8Array(F.gw * F.gh);
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        if (!p) continue;
        const x = p.x | 0, y = p.y | 0;
        if (x >= 0 && y >= 0 && x < F.gw && y < F.gh) set[y * F.gw + x] = 1;
      }
    }
    return set;
  }

  /**
   * overlay.moves → [{ unitId, from, to, glyph }] with integer tiles (at most 8), or null. h25 (QA DP-QA-2): an optional
   * short `glyph` (≤ 4 chars: '✨' marks the tile a one-shot summon appears on) is drawn over the landing mark.
   */
  function movesOf(list) {
    if (!Array.isArray(list)) return null;
    const out = [];
    const ok = function (p) { return !!p && isFinite(p.x) && isFinite(p.y); };
    for (let i = 0; i < list.length && out.length < 8; i++) {
      const m = list[i];
      if (!m || !ok(m.to)) continue;
      const g = typeof m.glyph === 'string' && m.glyph.length <= 4 ? m.glyph : '';
      out.push({ unitId: m.unitId, from: ok(m.from) ? { x: m.from.x | 0, y: m.from.y | 0 } : { x: m.to.x | 0, y: m.to.y | 0 }, to: { x: m.to.x | 0, y: m.to.y | 0 }, glyph: g });
    }
    return out.length ? out : null;
  }

  function buildOverlay(F) {
    const o = R.overlay || {};
    const th = threatArrays(F, o.threat);
    const reach = o.reach && Array.isArray(o.reach.tiles) && o.reach.tiles.length ? tileSet(F, o.reach.tiles) : null;
    // rules run: allies a move walks through (pass) and adjacent allies it can swap with join the move region, so its
    // outline runs round them instead of cutting a hole under every ally
    const move = tileSet(F, o.moveTiles);
    const pass = Array.isArray(o.passTiles) && o.passTiles.length ? tileSet(F, o.passTiles) : null;
    const swapSet = Array.isArray(o.swapTiles) && o.swapTiles.length ? tileSet(F, o.swapTiles) : null;
    let moveAll = move;
    if (pass || swapSet) {
      moveAll = move.slice();
      for (let i = 0; i < moveAll.length; i++) if ((pass && pass[i]) || (swapSet && swapSet[i])) moveAll[i] = 1;
    }
    const sw = o.swap && o.swap.from && o.swap.to ? o.swap : null;
    F.ov = {
      move: move, moveAll: moveAll, pass: pass, swapSet: swapSet,
      swap: sw ? { from: { x: sw.from.x | 0, y: sw.from.y | 0 }, to: { x: sw.to.x | 0, y: sw.to.y | 0 }, bad: !!sw.bad, hazard: !!sw.hazard, blocked: !!sw.blocked } : null,
      ghosts: o.ghosts && typeof o.ghosts === 'object' ? o.ghosts : null,
      breakTargets: Array.isArray(o.breakTargets) && o.breakTargets.length ? tileSet(F, o.breakTargets) : null,
      objPreview: o.objPreview && o.objPreview.x !== undefined ? o.objPreview : null,
      moves: movesOf(o.moves),
      target: tileSet(F, o.targetTiles), area: tileSet(F, o.areaTiles),
      deploy: tileSet(F, o.deployTiles), interact: tileSet(F, o.interactTiles),
      selectedId: o.selectedId === undefined ? null : o.selectedId, hover: o.hover || null,
      path: Array.isArray(o.path) ? o.path : [], pathHazard: !!o.pathHazard,
      previews: o.previews && typeof o.previews === 'object' ? o.previews : {},
      showIntents: o.showIntents !== false, focusIntentUnitId: o.focusIntentUnitId || null,
      turnUnitId: o.turnUnitId || null,
      threatSet: th ? th.set : null, threatD: th ? th.d : null, threatL: th ? th.l : null, threatN: th ? th.n : 0,
      threatRef: Math.max(6, +(o.threat && o.threat.ref) || 20),
      reach: reach,
      // v2 (UI requests): explosive objects an armed attack can set off (💥 marker), downed allies a heal gets up
      objTargets: Array.isArray(o.objTargets) && o.objTargets.length ? tileSet(F, o.objTargets) : null,
      reviveIds: Array.isArray(o.reviveTargets) && o.reviveTargets.length ? o.reviveTargets : null,
    };
    F.zones = contentZones(F);
  }

  // ---- V3 E8: content zones (state.data.zones; ARCHITECTURE §4.1, §7.2) -----------------------------------------
  const ZONE_MAX = 32, ZONE_COLOR = '#ffd23f', ZONE_CHEST = 22;
  /** A content zone's tile: in range, integer coordinates (else null). */
  function zoneTile(F, p) {
    if (!p || typeof p !== 'object') return null;
    const x = +p.x, y = +p.y;
    if (!isFinite(x) || !isFinite(y) || x !== Math.floor(x) || y !== Math.floor(y)) return null;
    return x >= 0 && y >= 0 && x < F.gw && y < F.gh && F.tiles[y * F.gw + x] ? { x: x, y: y } : null;
  }
  /**
   * The content zones of the frame's state, cleaned: [{ set, tiles, color, label, line: [a, b] | null, ph }] or null
   * (no zones, an empty list, a finished fight). Bad entries are skipped; a bad colour falls back to gold.
   */
  function contentZones(F) {
    const st = F.st, data = st && st.data;
    const raw = data && typeof data === 'object' ? data.zones : null;
    if (!Array.isArray(raw) || !raw.length || st.result || !F.gw) return null;
    const out = [];
    for (let i = 0; i < raw.length && out.length < ZONE_MAX; i++) {
      const z = raw[i];
      if (!z || typeof z !== 'object') continue;
      const tiles = [];
      if (Array.isArray(z.tiles)) z.tiles.forEach(function (p) { const q = zoneTile(F, p); if (q) tiles.push(q); });
      let line = null;
      if (Array.isArray(z.line) && z.line.length >= 2) {
        const a = zoneTile(F, z.line[0]), b = zoneTile(F, z.line[1]);
        if (a && b && (a.x !== b.x || a.y !== b.y)) line = [a, b];
      }
      if (!tiles.length && !line) continue;
      let text = typeof z.label === 'string' || typeof z.label === 'number' ? String(z.label).trim() : '';
      if (text.length > 26) text = text.slice(0, 25).trim() + '…';
      out.push({
        set: tiles.length ? tileSet(F, tiles) : null, tiles: tiles, line: line, label: text,
        color: U.parseColor(z.color) ? z.color : ZONE_COLOR, ph: i * 1.7,
      });
    }
    return out.length ? out : null;
  }
  /** A zone tile: a soft pulsing tint in the zone's colour and its merged outline (dark-backed, reads on any floor). */
  function zoneFill(F, c, t, cx, cy, top, z) {
    c.beginPath(); diamond(c, cx, cy, HW, HH);
    c.fillStyle = rgba(z.color, 0.16 + 0.08 * pulse(2.2, z.ph)); c.fill();
    c.beginPath();
    quadEdges(c, cx, cy, (HW - 2.5) / HW, function (e) { return !inSet(F, z.set, t.x + e.dx, t.y + e.dy, top); });
    c.lineCap = 'round';
    stroke(c, 'rgba(12,6,8,0.55)', 3.4);
    stroke(c, rgba(z.color, 0.95), 1.6);
  }
  /** World point of a zone line's end: the chest of the unit standing there, else a standing unit's chest height. */
  function zoneAnchor(F, p) {
    for (let i = 0; i < F.unitDraws.length; i++) {
      const d = F.unitDraws[i];
      if (d.u.dead || d.downed || Math.round(d.x) !== p.x || Math.round(d.y) !== p.y) continue;
      return { x: d.wx, y: d.wy - Math.max(12, d.mh * 0.55) };
    }
    const w = Iso.toWorld(p.x, p.y, topLevel(F, gridTile(F, p.x, p.y)));
    return { x: w.x, y: w.y - ZONE_CHEST };
  }
  /** Zone lines (a thread between two tiles at unit-chest height) and labels; F.zoneStats for renderTo. */
  function drawZones(F) {
    F.zoneStats = [];
    if (!F.zones) return;
    const c = F.ctx, V = Iso.view();
    const labels = [];
    setWorldTransform(F);
    for (let i = 0; i < F.zones.length; i++) {
      const z = F.zones[i];
      const stat = { tiles: z.tiles.length, color: z.color, line: null, label: null };
      F.zoneStats.push(stat);
      if (z.line) {
        const a = zoneAnchor(F, z.line[0]), b = zoneAnchor(F, z.line[1]);
        c.save();
        c.lineCap = 'round';
        c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y);
        c.strokeStyle = 'rgba(12,6,8,0.6)'; c.lineWidth = 4.4; c.stroke();
        c.strokeStyle = rgba(z.color, 0.95); c.lineWidth = 2.2; c.stroke();
        c.setLineDash([5, 7]); c.lineDashOffset = -time * 18;
        c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1; c.stroke();
        c.setLineDash([]);
        [a, b].forEach(function (p) {
          c.beginPath(); c.arc(p.x, p.y, 3.2, 0, TAU); c.fillStyle = z.color; c.fill();
          c.lineWidth = 1.2; c.strokeStyle = 'rgba(12,6,8,0.8)'; c.stroke();
        });
        c.restore();
        const sa = w2s(F, a.x, a.y), sb = w2s(F, b.x, b.y);
        stat.line = { ax: sa.x, ay: sa.y, bx: sb.x, by: sb.y };
      }
      if (z.label) {
        // just in front of the zone (below its nearest tile), so it never sits on a unit standing in it
        let wx = 0, wy = -Infinity;
        if (z.tiles.length) {
          z.tiles.forEach(function (p) {
            const w = Iso.toWorld(p.x, p.y, topLevel(F, gridTile(F, p.x, p.y)));
            wx += w.x / z.tiles.length;
            wy = Math.max(wy, w.y + V.hy);
          });
        } else {
          const a = zoneAnchor(F, z.line[0]), b = zoneAnchor(F, z.line[1]);
          wx = (a.x + b.x) / 2; wy = (a.y + b.y) / 2 - 10;
        }
        labels.push({ z: z, stat: stat, p: w2s(F, wx, wy), below: !!z.tiles.length });
      }
    }
    if (!labels.length) return;
    setScreenTransform(F);
    const zz = clamp(F.zoom, 0.75, 1.3);
    const fs = Math.round(11 * zz), bh = Math.round(17 * zz);
    const placed = [];
    labels.forEach(function (L) {
      c.font = 'bold ' + fs + 'px ' + FONT;
      // an icon-only label (🗣️, 🪑) is drawn as a bigger colour glyph in a round badge
      const icon = !/[A-Za-z0-9]/.test(L.z.label) && L.z.label.length <= 8;
      const bw = icon ? bh + Math.round(4 * zz) : Math.round(c.measureText(L.z.label).width + 14 * zz);
      let x = Math.round(clamp(L.p.x - bw / 2, 4, W - bw - 4));
      let y = Math.round(L.below ? L.p.y + 2 : L.p.y - bh / 2);
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.filter(function (o) { return x < o.x + o.w + 2 && x + bw + 2 > o.x && y < o.y + o.h + 2 && y + bh + 2 > o.y; })[0];
        if (!hit) break;
        y = hit.y + hit.h + 3;
      }
      placed.push({ x: x, y: y, w: bw, h: bh });
      c.beginPath(); roundRect(c, x, y, bw, bh, bh / 2);
      c.fillStyle = 'rgba(22,12,16,0.9)'; c.fill();
      c.lineWidth = 1.5; c.strokeStyle = rgba(L.z.color, 0.95); c.stroke();
      if (icon) drawGlyph(c, L.z.label, x + bw / 2, y + bh / 2, bh * 0.8);
      else label(c, L.z.label, x + bw / 2, y + bh / 2 + 0.5, fs, '#fff4dc', { strokeWidth: 2.2 });
      L.stat.label = { x0: x, y0: y, x1: x + bw, y1: y + bh, text: L.z.label };
    });
    setWorldTransform(F);
  }

  /** Call engine code that may run content (area fns); a failing key falls back silently after one warning. */
  function safeGet(key, label, fn) {
    if (brokenPainters[key]) return null;
    try { return fn(); } catch (e) {
      brokenPainters[key] = true;
      DD.warn('Error in render ' + label + ': ' + (e && e.stack ? e.stack : e));
      return null;
    }
  }

  function findUnit(st, id) {
    const us = (st && st.units) || [];
    for (let i = 0; i < us.length; i++) if (us[i] && us[i].id === id) return us[i];
    return null;
  }

  /** Intent tiles without DD.AI (or when it fails): follows the §4.5 anchor semantics. */
  function fallbackIntentTiles(st, u, it) {
    const out = [];
    if (it.anchor === 'ground') {
      if (Array.isArray(it.tiles) && it.tiles.length) it.tiles.forEach(function (p) { if (p) out.push({ x: p.x, y: p.y }); });
      else if (it.abs) out.push({ x: it.abs.x, y: it.abs.y });
    } else if (it.anchor === 'unit') {
      const tu = findUnit(st, it.unitId);
      if (tu && !tu.dead) out.push({ x: tu.x, y: tu.y });
      else if (it.abs) out.push({ x: it.abs.x, y: it.abs.y });
    } else if (Array.isArray(it.tiles) && it.tiles.length) {
      it.tiles.forEach(function (p) { if (p) out.push({ x: u.x + (p.dx !== undefined ? p.dx : p.x || 0), y: u.y + (p.dy !== undefined ? p.dy : p.y || 0) }); });
    } else if (it.rel) {
      out.push({ x: u.x + (it.rel.dx || 0), y: u.y + (it.rel.dy || 0) });
    }
    return out;
  }

  function hasStatus(u, id) {
    const s = u.statuses || [];
    for (let i = 0; i < s.length; i++) if (s[i] && s[i].id === id) return true;
    return false;
  }

  let stateVersion = 0;
  const teleCache = { st: null, version: -1, at: -10, data: [] };

  /** Wind-ups in the logical state (v2: every stored intent is one): [{ u, list: [{ id, tiles, delay, label, dmg… }] }]. */
  function rawTelegraphs(st) {
    if (teleCache.st === st && teleCache.version === stateVersion && time - teleCache.at < 0.5) return teleCache.data;
    const out = [];
    const AI = DD.AI;
    const units = st.units || [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u || u.dead || u.downed || !Array.isArray(u.intents) || !u.intents.length) continue;
      const entry = { u: u, list: [] };
      for (let k = 0; k < u.intents.length; k++) {
        const it = u.intents[k];
        if (!it) continue;
        const sk = it.skillId || '?';
        let tiles = null, desc = null;
        if (AI && typeof AI.intentTiles === 'function') tiles = safeGet('intentTiles:' + sk, 'DD.AI.intentTiles(' + sk + ')', function () { return AI.intentTiles(u, it); });
        if (!Array.isArray(tiles)) tiles = fallbackIntentTiles(st, u, it);
        if (AI && typeof AI.describe === 'function') desc = safeGet('describe:' + sk, 'DD.AI.describe(' + sk + ')', function () { return AI.describe(u, it); });
        const skill = DD.getSkill ? DD.getSkill(it.skillId) : null;
        const dmg = desc && desc.dmg !== undefined && desc.dmg !== null ? desc.dmg : it.dmg;
        const left = it.turnsLeft > 0 ? it.turnsLeft : it.delay > 0 ? it.delay : 1;
        entry.list.push({
          id: it.id || null, tiles: tiles, delay: left, anchor: it.anchor || 'self', unitId: it.unitId,
          icon: (desc && desc.icon) || it.icon || (skill && skill.icon) || '⚔️',
          dmg: typeof dmg === 'number' && isFinite(dmg) ? Math.round(dmg) : 0,
          label: (desc && desc.label) || it.label || (skill && skill.name) || '',
          // [playtest bosses-objectives-2] a Dazzled / Confused boss's skew is rolled when the status lands and the tiles
          // show it (DD.AI.describe says when it is still unknown): no '?' for a landing the board already marks
          unknown: (desc ? !!desc.uncertain : hasStatus(u, 'dazzled') || hasStatus(u, 'confused')) ||
            !!(skill && Array.isArray(skill.tags) && skill.tags.indexOf('random') >= 0),
          // [QA FIGHTS-13] its own wash colour (intent.data.tint), if it names one
          tint: it.data && typeof it.data.tint === 'string' && it.data.tint ? it.data.tint : null,
        });
      }
      if (entry.list.length) out.push(entry);
    }
    teleCache.st = st; teleCache.version = stateVersion; teleCache.at = time; teleCache.data = out;
    return out;
  }

  /**
   * The wind-ups to draw this frame, in step with FX playback (the logical state runs ahead of the animation):
   * a wind-up whose 'windup' announcement is still queued is hidden; one that already resolved stays on screen until
   * playback reaches its owner's turn ('turn' marker) — then it lands. FX idle: exactly the logical state.
   */
  const shownWU = { st: null, list: [] };
  function shownWindups(st) {
    const live = rawTelegraphs(st);
    const FX = DD.FX;
    const busy = !!(FX && typeof FX.busy === 'function' && FX.busy() && Array.isArray(FX.queue));
    if (!busy || shownWU.st !== st) { shownWU.st = st; shownWU.list = live; return live; }
    const pendingWind = {}, pendingTurn = {};
    for (let i = 0; i < FX.queue.length; i++) {
      const e = FX.queue[i];
      if (!e) continue;
      if (e.type === 'windup' && e.intentId) pendingWind[e.intentId] = 1;
      else if (e.type === 'turn' && e.unitId !== undefined) pendingTurn[e.unitId] = 1;
    }
    const out = [], liveIds = {}, byUnit = {};
    live.forEach(function (entry) {
      const list = entry.list.filter(function (it) { if (it.id) liveIds[it.id] = 1; return !(it.id && pendingWind[it.id]); });
      if (list.length) { const e = { u: entry.u, list: list }; out.push(e); byUnit[entry.u.id] = e; }
    });
    shownWU.list.forEach(function (entry) {
      const u = entry.u;
      const waiting = pendingTurn[u.id] || (u.ownerId && pendingTurn[u.ownerId]);
      const ghosts = waiting ? entry.list.filter(function (it) { return it.id && !liveIds[it.id]; }) : [];
      if (!ghosts.length) return;
      if (byUnit[u.id]) byUnit[u.id].list = byUnit[u.id].list.concat(ghosts);
      else { const e = { u: u, list: ghosts }; out.push(e); byUnit[u.id] = e; }
    });
    shownWU.list = out;
    return out;
  }

  function computeTelegraphs(F) {
    F.tele = null; F.teleRaw = []; F.intentInfo = {};
    const st = F.st;
    // v2: wind-ups stay visible in every phase (deployment has none), in step with playback (shownWindups)
    F.showTele = !!(st && F.ov.showIntents && !(st.result));
    if (!F.showTele) return;
    const raw = shownWindups(st);
    if (!raw.length) return;
    const n = F.gw * F.gh;
    const tele = new Array(n);
    const focus = F.ov.focusIntentUnitId;
    for (let i = 0; i < raw.length; i++) {
      const e = raw[i];
      const fa = !focus ? 1 : focus === e.u.id ? 1.25 : 0.28;
      F.intentInfo[e.u.id] = e.list;
      for (let k = 0; k < e.list.length; k++) {
        const it = e.list[k];
        for (let j = 0; j < it.tiles.length; j++) {
          const p = it.tiles[j];
          if (!p || p.x < 0 || p.y < 0 || p.x >= F.gw || p.y >= F.gh) continue;
          const idx = (p.y | 0) * F.gw + (p.x | 0);
          const cell = tele[idx] || (tele[idx] = { a: 0, n: 0, now: false, delayed: false, tint: null });
          cell.n++;
          // [QA FIGHTS-13] a wind-up may wash its tiles in its own colour (intent.data.tint: the goats' bass on the gold
          // squares stays gold, not salmon); tiles two wind-ups share keep the red
          const tint = it.tint || null;
          cell.tint = cell.n === 1 ? tint : cell.tint === tint ? tint : null;
          cell.a = Math.max(cell.a, fa);
          // lands at its owner's next turn = "now"; 2+ of its turns away = "later" (calmer)
          if (it.delay > 1) cell.delayed = true; else cell.now = true;
        }
      }
    }
    F.tele = tele;
    F.teleRaw = raw;
  }

  function regionOutline(F, c, tiles, inset) {
    const keys = new Set();
    for (let i = 0; i < tiles.length; i++) { const p = tiles[i]; if (p) keys.add((p.y | 0) * F.gw + (p.x | 0)); }
    const k = 1 - inset / HW;   // = (HW - inset) / HW = (HH - inset / 2) / HH
    const has = function (x, y, top) {
      if (x < 0 || y < 0 || x >= F.gw || y >= F.gh || !keys.has(y * F.gw + x)) return false;
      return Math.abs(topLevel(F, F.tiles[y * F.gw + x]) - top) < 0.01;
    };
    let pts = 0;
    keys.forEach(function (key) {
      const x = key % F.gw, y = (key - x) / F.gw;
      const t = F.tiles[key];
      if (!t) return;
      const top = topLevel(F, t);
      const w = Iso.toWorld(x, y, top);
      quadEdges(c, w.x, w.y, k, function (e) { if (has(x + e.dx, y + e.dy, top)) return false; pts++; return true; });
    });
    return pts;
  }

  function unitDrawById(F, id) {
    for (let i = 0; i < F.unitDraws.length; i++) if (F.unitDraws[i].u.id === id) return F.unitDraws[i];
    return null;
  }

  function drawTelegraphLines(F, c) {
    if (!F.showTele || !F.teleRaw.length) return;
    const focus = F.ov.focusIntentUnitId;
    F.teleBadges = [];
    for (let i = 0; i < F.teleRaw.length; i++) {
      const e = F.teleRaw[i];
      const focused = focus === e.u.id;
      const a = !focus ? 0.9 : focused ? 1 : 0.25;
      for (let k = 0; k < e.list.length; k++) {
        const it = e.list[k];
        if (!it.tiles.length) continue;
        c.beginPath();
        if (regionOutline(F, c, it.tiles, 1.5)) {
          c.lineCap = 'round';
          c.strokeStyle = 'rgba(30,0,0,' + 0.6 * a + ')'; c.lineWidth = focused ? 5 : 4.2; c.stroke();
          c.strokeStyle = 'rgba(255,' + (it.delay > 1 ? 112 : 64) + ',52,' + a * (0.8 + 0.2 * pulse(5.5)) + ')';
          c.lineWidth = focused ? 3 : 2.4;
          c.stroke();
          c.strokeStyle = 'rgba(255,232,210,' + a * (0.45 + 0.35 * pulse(5.5)) + ')';
          c.lineWidth = 0.9;
          c.stroke();
        }
        // ⏳ label · damage badge at the area's centre (one per wind-up)
        let sx = 0, sy = 0, sh = 0, n = 0;
        it.tiles.forEach(function (p) { const t = gridTile(F, p.x, p.y); if (t) { sx += p.x; sy += p.y; sh += topLevel(F, t); n++; } });
        if (n) {
          const w = Iso.toWorld(sx / n, sy / n, sh / n);
          F.teleBadges.push({ wx: w.x, wy: w.y, delay: it.delay, a: a, label: it.label, dmg: it.dmg, unknown: it.unknown, icon: it.icon, focused: focused });
        }
        if (it.anchor === 'unit' && it.unitId) {
          const src = unitDrawById(F, e.u.id), dst = unitDrawById(F, it.unitId);
          if (src && dst) {
            const y0 = src.wy - 22 * src.scale, y1 = dst.wy - 20 * dst.scale;
            c.save();
            c.setLineDash([6, 5]);
            c.lineDashOffset = -time * 22;
            c.beginPath(); c.moveTo(src.wx, y0); c.lineTo(dst.wx, y1);
            c.strokeStyle = 'rgba(30,0,0,' + 0.6 * a + ')'; c.lineWidth = 3.4; c.stroke();
            c.strokeStyle = 'rgba(255,90,70,' + a + ')'; c.lineWidth = 1.6; c.stroke();
            c.restore();
            const p = pulse(6);
            c.beginPath(); c.ellipse(dst.gwx, dst.gwy, (15 + 3 * p) * dst.scale, (7.5 + 1.5 * p) * dst.scale, 0, 0, TAU);
            c.strokeStyle = 'rgba(255,70,55,' + a + ')'; c.lineWidth = 1.8; c.stroke();
            c.beginPath();
            const r = 18 * dst.scale;
            c.moveTo(dst.gwx - r - 4, dst.gwy); c.lineTo(dst.gwx - r + 4, dst.gwy);
            c.moveTo(dst.gwx + r - 4, dst.gwy); c.lineTo(dst.gwx + r + 4, dst.gwy);
            c.stroke();
          }
        }
      }
    }
  }

  /** Short badge text: the wind-up's name, cut to fit. */
  function badgeLabel(s) {
    s = String(s || '').trim();
    return s.length > 22 ? s.slice(0, 21).trim() + '…' : s;
  }

  /** Wind-up badges: "⏳ Meteor of Regression 14" (⏳2 when it lands in 2+ of its owner's turns). Stacked if they meet. */
  function drawTeleBadges(F) {
    if (!F.teleBadges || !F.teleBadges.length) return;
    const c = F.ctx;
    setScreenTransform(F);
    const z = clamp(F.zoom, 0.75, 1.4);
    const fs = Math.round(11.5 * z), bh = Math.round(19 * z);
    const placed = [];
    F.teleBadges.forEach(function (b) {
      const p = w2s(F, b.wx, b.wy);
      c.font = 'bold ' + fs + 'px ' + FONT;
      const name = badgeLabel(b.label);
      const dmg = (b.unknown ? '?' : '') + (b.dmg > 0 ? String(b.dmg) : '');
      const nameW = name ? c.measureText(name).width + 6 * z : 0;
      const dmgW = dmg ? c.measureText(dmg).width + 10 * z : 0;
      const turnW = b.delay > 1 ? c.measureText(String(b.delay)).width + 2 : 0;
      const bw = Math.round(8 * z + 15 * z + turnW + nameW + dmgW + 4 * z);
      let x = Math.round(clamp(p.x - bw / 2, 4, W - bw - 4)), y = Math.round(p.y - bh / 2);
      for (let guard = 0; guard < 8; guard++) {
        const hit = placed.filter(function (o) { return x < o.x + o.w + 2 && x + bw + 2 > o.x && y < o.y + o.h + 2 && y + bh + 2 > o.y; })[0];
        if (!hit) break;
        y = hit.y - bh - 3;
      }
      placed.push({ x: x, y: y, w: bw, h: bh });
      c.save();
      c.globalAlpha = Math.min(1, b.a + 0.1);
      c.beginPath(); roundRect(c, x, y, bw, bh, bh / 2);
      c.fillStyle = 'rgba(58,8,8,0.93)'; c.fill();
      c.lineWidth = b.focused ? 2.2 : 1.5;
      c.strokeStyle = 'rgba(255,110,90,' + (0.75 + 0.25 * pulse(5.5)) + ')'; c.stroke();
      let cx = x + 8 * z;
      drawGlyph(c, '⏳', cx + 6 * z, y + bh / 2, 13 * z);
      cx += 15 * z;
      if (turnW) { label(c, String(b.delay), cx + turnW / 2, y + bh / 2 + 0.5, fs, '#ffcf7a', { strokeWidth: 2.4 }); cx += turnW; }
      if (name) { label(c, name, cx + nameW / 2, y + bh / 2 + 0.5, fs, '#ffe6d8', { strokeWidth: 2.4 }); cx += nameW; }
      if (dmg) {
        c.beginPath(); roundRect(c, cx, y + 2.5 * z, dmgW - 2 * z, bh - 5 * z, (bh - 5 * z) / 2);
        c.fillStyle = '#c62828'; c.fill();
        label(c, dmg, cx + (dmgW - 2 * z) / 2, y + bh / 2 + 0.5, fs, '#ffffff', { strokeWidth: 2.2 });
      }
      c.restore();
    });
  }

  /**
   * Rules run: the hovered swap (overlay.swap { from, to, bad, hazard, blocked }) — two arrows arcing past each other
   * between the mover's tile and the ally's, red when it provokes or lands someone in a hazard (⚠ over the mover's new
   * tile); [playtest combat-controls-1] blocked: a free hit calls the swap off (or, review finish, the swap is refused),
   * a ✖ sits between the arrows.
   */
  function drawSwap(F, c) {
    const sw = F.ov.swap;
    if (!sw) return;
    const ta = gridTile(F, sw.from.x, sw.from.y), tb = gridTile(F, sw.to.x, sw.to.y);
    if (!ta || !tb) return;
    const a = Iso.toWorld(sw.from.x, sw.from.y, topLevel(F, ta)), b = Iso.toWorld(sw.to.x, sw.to.y, topLevel(F, tb));
    const col = sw.bad ? '#ff5a4a' : '#a6d6ff';
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len, bow = 9, cut = 7 / len;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let k = 0; k < 2; k++) {
      const p0 = k ? b : a, p2 = k ? a : b, sg = k ? -1 : 1;
      const p1 = { x: (a.x + b.x) / 2 + nx * bow * sg, y: (a.y + b.y) / 2 + ny * bow * sg - 4 };
      const q = function (t) { const u = 1 - t; return { x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x, y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y }; };
      const s0 = q(cut), s1 = q(1 - cut);
      c.beginPath(); c.moveTo(s0.x, s0.y);
      for (let i = 1; i <= 12; i++) { const p = q(cut + (1 - 2 * cut) * i / 12); c.lineTo(p.x, p.y); }
      c.lineWidth = 4.4; c.strokeStyle = 'rgba(10,15,30,0.85)'; c.stroke();
      c.lineWidth = 2.4; c.strokeStyle = col; c.stroke();
      const pb = q(1 - cut - 0.08), ang = Math.atan2(s1.y - pb.y, s1.x - pb.x);
      c.save();
      c.translate(s1.x, s1.y); c.rotate(ang);
      c.beginPath(); c.moveTo(3, 0); c.lineTo(-7, -5.5); c.lineTo(-4.5, 0); c.lineTo(-7, 5.5); c.closePath();
      c.fillStyle = col; c.fill();
      c.lineWidth = 1.3; c.strokeStyle = 'rgba(10,15,30,0.9)'; c.stroke();
      c.restore();
    }
    c.restore();
    if (sw.hazard) {
      setScreenTransform(F);
      const p = w2s(F, b.x, b.y - 26);
      drawGlyph(c, '⚠️', p.x, p.y, 16 * clamp(F.zoom, 0.7, 1.4));
      setWorldTransform(F);
    }
    if (sw.blocked) {
      setScreenTransform(F);
      const m = w2s(F, (a.x + b.x) / 2, (a.y + b.y) / 2 - 4);
      drawGlyph(c, '✖️', m.x, m.y, 15 * clamp(F.zoom, 0.7, 1.4));
      setWorldTransform(F);
    }
  }

  /**
   * [h19 QA-BIZ-2] Where the armed action puts a unit it moves (overlay.moves [{ unitId, from, to }], from the dry run's
   * perUnit moved: Zip Line, pulls, pushes, swaps): a mint diamond on the landing tile and an arcing arrow to it.
   */
  const MOVE_MARK = '#8ff0c8';
  function drawMoves(F, c) {
    const list = F.ov.moves;
    if (!list) return;
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let i = 0; i < list.length; i++) {
      const m = list[i], ta = gridTile(F, m.from.x, m.from.y), tb = gridTile(F, m.to.x, m.to.y);
      if (!tb) continue;
      const b = Iso.toWorld(m.to.x, m.to.y, topLevel(F, tb));
      c.beginPath(); diamond(c, b.x, b.y, HW - 6, HH - 3);
      c.fillStyle = rgba(MOVE_MARK, 0.2 + 0.1 * pulse(4)); c.fill();
      c.setLineDash([5, 4]); c.lineWidth = 2; c.strokeStyle = MOVE_MARK; c.stroke(); c.setLineDash([]);
      F.landings = (F.landings || 0) + 1;
      if (m.glyph) {
        // h25 (QA DP-QA-2): what turns up there ('✨' a one-shot summon), over the mark in screen space
        setScreenTransform(F);
        const g = w2s(F, b.x, b.y - 3);
        drawGlyph(c, m.glyph, g.x, g.y, 15 * clamp(F.zoom, 0.7, 1.4));
        setWorldTransform(F);
      }
      if (!ta) continue;
      const a = Iso.toWorld(m.from.x, m.from.y, topLevel(F, ta));
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len < 4) continue;
      const p1 = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - Math.min(26, 8 + len * 0.18) };
      const q = function (t) { const u = 1 - t; return { x: u * u * a.x + 2 * u * t * p1.x + t * t * b.x, y: u * u * a.y + 2 * u * t * p1.y + t * t * b.y }; };
      const cut = Math.min(0.3, 10 / len), s1 = q(1 - cut);
      c.beginPath();
      for (let k = 0; k <= 14; k++) { const p = q(cut + (1 - 2 * cut) * k / 14); if (k) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); }
      c.lineWidth = 4.4; c.strokeStyle = 'rgba(10,15,30,0.85)'; c.stroke();
      c.lineWidth = 2.4; c.strokeStyle = MOVE_MARK; c.stroke();
      const pb = q(1 - cut - 0.08), ang = Math.atan2(s1.y - pb.y, s1.x - pb.x);
      c.save();
      c.translate(s1.x, s1.y); c.rotate(ang);
      c.beginPath(); c.moveTo(3, 0); c.lineTo(-7, -5.5); c.lineTo(-4.5, 0); c.lineTo(-7, 5.5); c.closePath();
      c.fillStyle = MOVE_MARK; c.fill();
      c.lineWidth = 1.3; c.strokeStyle = 'rgba(10,15,30,0.9)'; c.stroke();
      c.restore();
    }
    c.restore();
  }

  function drawPath(F, c) {
    const ov = F.ov;
    drawSwap(F, c);
    drawMoves(F, c);
    if (!ov.path || !ov.path.length) return;
    const pts = [];
    const sel = ov.selectedId !== null ? unitDrawById(F, ov.selectedId) : null;
    if (sel) pts.push([sel.gwx, sel.gwy]);
    for (let i = 0; i < ov.path.length; i++) {
      const p = ov.path[i], t = p && gridTile(F, p.x, p.y);
      if (!t) continue;
      const w = Iso.toWorld(p.x, p.y, topLevel(F, t));
      pts.push([w.x, w.y]);
    }
    if (!pts.length) return;
    const col = ov.pathHazard ? '#ff5a4a' : '#a6d6ff';
    const end = pts[pts.length - 1];
    c.beginPath(); diamond(c, end[0], end[1], HW - 6, HH - 3);
    c.fillStyle = rgba(col, 0.22); c.fill();
    c.lineWidth = 2; c.strokeStyle = col; c.stroke();
    if (pts.length < 2) return;
    const spacing = 7, off = (time * 22) % spacing;
    let carry = spacing - off;
    c.fillStyle = col;
    c.strokeStyle = 'rgba(10,15,30,0.85)';
    c.lineWidth = 1;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let d = carry;
      while (d < len - 4 || (i + 2 < pts.length && d < len)) {
        const k = d / len;
        c.beginPath(); c.arc(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 2.1, 0, TAU);
        c.fill(); c.stroke();
        d += spacing;
      }
      carry = d - len;
    }
    const a = pts[pts.length - 2];
    const ang = Math.atan2(end[1] - a[1], end[0] - a[0]);
    c.save();
    c.translate(end[0], end[1]);
    c.rotate(ang);
    c.beginPath(); c.moveTo(3, 0); c.lineTo(-8, -6); c.lineTo(-5, 0); c.lineTo(-8, 6); c.closePath();
    c.fillStyle = col; c.fill();
    c.lineWidth = 1.4; c.strokeStyle = 'rgba(10,15,30,0.9)'; c.stroke();
    c.restore();
    if (ov.pathHazard) {
      setScreenTransform(F);
      const p = w2s(F, end[0], end[1] - 26);
      drawGlyph(c, '⚠️', p.x, p.y, 16 * clamp(F.zoom, 0.7, 1.4));
      setWorldTransform(F);
    }
  }

  function drawHover(F, c) {
    const h = F.ov.hover;
    if (!h) return;
    const t = gridTile(F, h.x | 0, h.y | 0);
    if (!t) return;
    const w = Iso.toWorld(t.x, t.y, topLevel(F, t));
    const p = pulse(6);
    c.beginPath(); diamond(c, w.x, w.y, HW, HH);
    c.fillStyle = 'rgba(255,255,255,' + (0.07 + 0.05 * p) + ')'; c.fill();
    const V = Iso.view(), v = V.order.map(function (i) { return V.corners[i]; });   // the quad, clockwise from the top
    const k = 0.3;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = v[(i + 3) % 4], m = v[i], b = v[(i + 1) % 4];
      c.moveTo(w.x + m[0] + (a[0] - m[0]) * k, w.y + m[1] + (a[1] - m[1]) * k);
      c.lineTo(w.x + m[0], w.y + m[1]);
      c.lineTo(w.x + m[0] + (b[0] - m[0]) * k, w.y + m[1] + (b[1] - m[1]) * k);
    }
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(10,6,8,0.7)'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,' + (0.8 + 0.2 * p) + ')'; c.lineWidth = 2; c.stroke();
  }

  function drawLateWorld(F) {
    const c = F.ctx;
    drawZones(F);
    setWorldTransform(F);
    drawTelegraphLines(F, c);
    drawPath(F, c);
    drawHover(F, c);
  }

  // ======================================================================================================
  // Backdrop, ambient particles, lights, foreground (cosmetic randomness: Math.random is fine here)
  // ======================================================================================================
  // V3: pollen (slow yellow motes, the conservatory), stars (twinkling points that never drift into the foreground,
  // the observatory) and notes (hay motes with a few drifting ♪ ♫, an optional barn look)
  const AMBIENT_N = { dust: 46, spores: 38, embers: 56, fog: 9, fireflies: 30, pollen: 42, stars: 90, notes: 40 };
  const ambient = { kind: null, color: null, list: [] };
  const NOTE_GLYPHS = ['♪', '♫', '♪', '♬'];

  function spawnParticle(kind, anywhere, color) {
    const p = { x: Math.random(), y: anywhere ? Math.random() : 1.04, ph: Math.random() * TAU, front: Math.random() < 0.28, life: 0 };
    if (kind === 'dust') { p.vx = (Math.random() - 0.5) * 0.01; p.vy = -0.004 - Math.random() * 0.008; p.r = 0.6 + Math.random() * 1.5; p.a = 0.15 + Math.random() * 0.35; p.color = '#ffe9c4'; }
    else if (kind === 'spores') { p.vx = (Math.random() - 0.5) * 0.01; p.vy = -0.008 - Math.random() * 0.012; p.r = 0.9 + Math.random() * 1.6; p.a = 0.3 + Math.random() * 0.4; p.color = Math.random() < 0.5 ? '#c3f07a' : '#9ae8c8'; }
    else if (kind === 'embers') { p.vx = (Math.random() - 0.5) * 0.02; p.vy = -0.03 - Math.random() * 0.05; p.r = 0.7 + Math.random() * 1.6; p.a = 0.5 + Math.random() * 0.5; p.color = Math.random() < 0.6 ? '#ff9a3a' : '#ffd36a'; }
    else if (kind === 'fog') { p.x = anywhere ? Math.random() : -0.3; p.y = 0.25 + Math.random() * 0.75; p.vx = 0.004 + Math.random() * 0.008; p.vy = 0; p.r = 0.16 + Math.random() * 0.2; p.a = 0.05 + Math.random() * 0.05; p.color = '#c8d4e6'; p.front = Math.random() < 0.4; }
    else if (kind === 'fireflies') { p.vx = (Math.random() - 0.5) * 0.02; p.vy = (Math.random() - 0.5) * 0.02; p.r = 1 + Math.random() * 1.2; p.a = 0.7; p.color = '#d8ff7a'; p.y = 0.25 + Math.random() * 0.7; }
    else if (kind === 'pollen') { p.vx = (Math.random() - 0.5) * 0.008; p.vy = -0.005 - Math.random() * 0.009; p.r = 0.8 + Math.random() * 1.4; p.a = 0.3 + Math.random() * 0.4; p.color = Math.random() < 0.7 ? '#f4e27a' : '#fff6c2'; }
    else if (kind === 'stars') {
      p.x = anywhere ? Math.random() : -0.03; p.y = Math.random() * 0.9; p.vx = 0.0012 + Math.random() * 0.0012; p.vy = 0;
      p.r = 0.45 + Math.random() * Math.random() * 1.5; p.a = 0.45 + Math.random() * 0.55; p.sp = 0.8 + Math.random() * 2.6;
      p.color = Math.random() < 0.12 ? '#ffe2a0' : Math.random() < 0.5 ? '#dfe8ff' : '#ffffff'; p.front = false;
    }
    else if (kind === 'notes') {
      if (Math.random() < 0.2) {
        p.note = NOTE_GLYPHS[Math.floor(Math.random() * NOTE_GLYPHS.length)];
        p.vx = (Math.random() - 0.5) * 0.006; p.vy = -0.012 - Math.random() * 0.01; p.r = 9 + Math.random() * 6; p.a = 0.35 + Math.random() * 0.3;
        p.color = Math.random() < 0.5 ? '#ff3fb4' : '#d9b44a';
      } else { p.vx = (Math.random() - 0.5) * 0.01; p.vy = -0.004 - Math.random() * 0.008; p.r = 0.6 + Math.random() * 1.5; p.a = 0.15 + Math.random() * 0.35; p.color = '#ffd98a'; }
    }
    if (color && !p.note) p.color = color;
    return p;
  }
  function ensureAmbient(kind, color) {
    color = color || null;
    if (ambient.kind === kind && ambient.color === color) return;
    ambient.kind = kind;
    ambient.color = color;
    ambient.list = [];
    const n = AMBIENT_N[kind] || 0;
    for (let i = 0; i < n; i++) ambient.list.push(spawnParticle(kind, true, color));
  }
  function updateAmbient(dt) {
    const k = ambient.kind;
    if (!k) return;
    const sec = Math.min(0.1, dt / 1000);
    const sway = k === 'fog' || k === 'stars' ? 0 : 0.004;
    for (let i = 0; i < ambient.list.length; i++) {
      const p = ambient.list[i];
      p.life += sec;
      p.x += (p.vx + Math.sin(time * 0.7 + p.ph) * sway) * sec;
      p.y += p.vy * sec;
      if (k === 'fireflies') { p.vx += (Math.random() - 0.5) * 0.02 * sec; p.vy += (Math.random() - 0.5) * 0.02 * sec; p.vx = clamp(p.vx, -0.02, 0.02); p.vy = clamp(p.vy, -0.015, 0.015); }
      const out = p.y < -0.05 || p.x < -0.4 || p.x > 1.4 || (k === 'fireflies' && (p.y > 1.05 || p.y < 0.15)) || (k === 'stars' && p.x > 1.03);
      if (out) ambient.list[i] = spawnParticle(k, k === 'fireflies', ambient.color);
    }
  }
  function drawAmbient(F, front) {
    const k = ambient.kind;
    if (!k || !ambient.list.length) return;
    const c = F.ctx;
    setScreenTransform(F);
    c.save();
    if (k !== 'fog') c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ambient.list.length; i++) {
      const p = ambient.list[i];
      if (p.front !== front) continue;
      const x = p.x * W, y = p.y * H;
      if (k === 'fog') {
        const r = p.r * Math.max(W, H);
        const g = c.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, rgba(p.color, p.a * (front ? 0.7 : 1))); g.addColorStop(1, rgba(p.color, 0));
        c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
        continue;
      }
      if (k === 'stars') { drawStar(c, p, x, y); continue; }
      let a = p.a * (0.6 + 0.4 * Math.sin(time * 2 + p.ph));
      if (k === 'fireflies') a = Math.max(0, Math.sin(time * 1.3 + p.ph)) * 0.9;
      if (a <= 0.02) continue;
      if (p.note) {
        // a drifting music note: wobbles as it rises, a soft halo under the glyph
        const s = p.r * (front ? 1.3 : 1);
        c.save();
        c.translate(x, y); c.rotate(Math.sin(time * 1.6 + p.ph) * 0.3);
        c.beginPath(); c.arc(0, 0, s * 0.8, 0, TAU); c.fillStyle = rgba(p.color, a * 0.12); c.fill();
        c.font = 'bold ' + Math.round(s * 1.4) + 'px ' + FONT;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = rgba(p.color, a); c.fillText(p.note, 0, 0);
        c.restore();
        continue;
      }
      const r = p.r * (front ? 1.4 : 1);
      c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fillStyle = rgba(p.color, a * 0.18); c.fill();
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = rgba(p.color, a); c.fill();
    }
    c.restore();
  }
  /** One twinkling star: a point, a faint halo, and a four-point glint on the brightest at their peak. */
  function drawStar(c, p, x, y) {
    const tw = 0.5 + 0.5 * Math.sin(time * p.sp + p.ph);
    const a = p.a * (0.3 + 0.7 * tw);
    if (a <= 0.03) return;
    const r = p.r;
    c.beginPath(); c.arc(x, y, r * 3, 0, TAU); c.fillStyle = rgba(p.color, a * 0.12); c.fill();
    c.fillStyle = rgba(p.color, a);
    c.fillRect(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4);
    if (r > 1.1 && tw > 0.75) {
      const L = r * 4 * (tw - 0.6);
      c.fillStyle = rgba(p.color, a * 0.7);
      c.fillRect(x - L, y - 0.35, L * 2, 0.7);
      c.fillRect(x - 0.35, y - L, 0.7, L * 2);
    }
  }

  /**
   * V3 backdrop (look.backdrop 'table' / 'table_far'): the underside of the DM's table across the top of the screen,
   * plank seams running off toward the horizon, a cross brace, a wad of gum and a sliver of lamp light along its edge.
   * Screen-space and static (the same at every yaw); 'table_far' is a thinner, dimmer band far overhead.
   */
  function drawTableUnderside(c, far) {
    const bandH = Math.round(H * (far ? 0.085 : 0.17));
    if (bandH < 4) return;
    c.save();
    c.globalAlpha = far ? 0.6 : 1;
    const g = c.createLinearGradient(0, 0, 0, bandH);
    g.addColorStop(0, '#140b06'); g.addColorStop(1, '#33200f');
    c.fillStyle = g; c.fillRect(0, 0, W, bandH);
    // plank seams: from the top edge toward a vanishing point at the horizon
    const vx = W * 0.5, vy = H * 0.55, k = bandH / vy;
    c.beginPath();
    for (let i = -9; i <= 9; i++) {
      const x0 = vx + i * W * 0.085;
      c.moveTo(x0, 0); c.lineTo(x0 + (vx - x0) * k, bandH);
    }
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.2; c.stroke();
    c.beginPath();
    for (let i = -9; i <= 9; i++) {
      const x0 = vx + i * W * 0.085 + 2;
      c.moveTo(x0, 0); c.lineTo(x0 + (vx - x0) * k, bandH);
    }
    c.strokeStyle = 'rgba(255,200,140,0.06)'; c.lineWidth = 1; c.stroke();
    // a cross brace and the apron along the near edge
    c.fillStyle = 'rgba(10,5,2,0.55)'; c.fillRect(0, Math.round(bandH * 0.38), W, Math.max(2, Math.round(bandH * 0.12)));
    c.fillStyle = '#1a0e07'; c.fillRect(0, bandH - Math.max(3, Math.round(bandH * 0.16)), W, Math.max(3, Math.round(bandH * 0.16)));
    // gum: a pink wad with a long, regrettable string
    if (!far) {
      const gx = W * 0.71, gy = bandH * 0.62, gr = Math.max(4, bandH * 0.13);
      c.beginPath(); c.ellipse(gx, gy, gr * 1.5, gr, 0, 0, TAU); c.fillStyle = '#d9799f'; c.fill();
      c.beginPath(); c.ellipse(gx - gr * 0.4, gy - gr * 0.35, gr * 0.6, gr * 0.3, 0, 0, TAU); c.fillStyle = 'rgba(255,220,235,0.45)'; c.fill();
      c.beginPath(); c.moveTo(gx + gr * 0.4, gy + gr * 0.8);
      c.quadraticCurveTo(gx + gr * 0.9, gy + gr * 3, gx + gr * 0.5, gy + gr * 4.4);
      c.strokeStyle = 'rgba(217,121,159,0.8)'; c.lineWidth = Math.max(1, gr * 0.22); c.stroke();
    }
    // lamp light leaking past the table's edge
    const lg = c.createLinearGradient(0, bandH, 0, bandH + Math.max(6, bandH * 0.35));
    lg.addColorStop(0, 'rgba(255,207,106,' + (far ? 0.16 : 0.28) + ')'); lg.addColorStop(1, 'rgba(255,207,106,0)');
    c.fillStyle = lg; c.fillRect(0, bandH, W, Math.max(6, bandH * 0.35));
    c.fillStyle = 'rgba(255,214,140,' + (far ? 0.35 : 0.55) + ')'; c.fillRect(0, bandH - 1, W, 1);
    c.restore();
  }

  function drawBackdrop(F) {
    const c = F.ctx;
    setScreenTransform(F);
    const look = F.look;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, look.bg[0]); g.addColorStop(1, look.bg[1]);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    if (look.backdrop === 'table' || look.backdrop === 'table_far') drawTableUnderside(c, look.backdrop === 'table_far');
    if (F.boardCenter) {
      const bc = w2s(F, F.boardCenter.x, F.boardCenter.y);
      const r = Math.max(W, H) * 0.65;
      const rg = c.createRadialGradient(bc.x, bc.y, 0, bc.x, bc.y, r);
      rg.addColorStop(0, rgba(look.tint, 0.2)); rg.addColorStop(0.45, rgba(look.tint, 0.07)); rg.addColorStop(1, rgba(look.tint, 0));
      c.fillStyle = rg;
      c.fillRect(0, 0, W, H);
    }
    ensureAmbient(look.ambient || null, look.ambientColor);
    drawAmbient(F, false);
  }

  function drawBoardShadow(F) {
    if (!F.bounds) return;
    const c = F.ctx, b = F.bounds;
    setScreenTransform(F);
    const p = w2s(F, (b.minX + b.maxX) / 2, b.maxY - Iso.view().hy);
    const rx = (b.maxX - b.minX) * 0.55 * F.zoom, ry = rx * 0.32;
    const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, rx);
    g.addColorStop(0, 'rgba(0,0,0,0.5)'); g.addColorStop(0.6, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.translate(p.x, p.y); c.scale(1, ry / rx); c.translate(-p.x, -p.y);
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, rx, 0, TAU); c.fill();
    c.restore();
    setWorldTransform(F);
  }

  function drawLights(F) {
    if (!F.lights.length) return;
    const c = F.ctx;
    setWorldTransform(F);
    c.save();
    c.globalCompositeOperation = 'lighter';
    const n = Math.min(F.lights.length, 96);
    for (let i = 0; i < n; i++) {
      const L = F.lights[i];
      if (!(L.r > 0) || !(L.a > 0)) continue;
      const g = c.createRadialGradient(L.x, L.y, 0, L.x, L.y, L.r);
      g.addColorStop(0, rgba(L.color, L.a)); g.addColorStop(1, rgba(L.color, 0));
      c.fillStyle = g;
      c.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
    }
    c.restore();
  }

  function drawForeground(F) {
    const c = F.ctx;
    drawAmbient(F, true);
    setScreenTransform(F);
    const g = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }

  // ======================================================================================================
  // Title scene: a floating campfire diorama under the stars, registered heroes idling around the fire
  // ======================================================================================================
  const TITLE_TER = ['ggmgggg', 'gggdggw', 'gddddgg', 'mdddddg', 'gddddgg', 'ggdsggg', 'gggssgg'];
  const TITLE_HGT = ['2211112', '1100011', '1000001', '0000000', '0000000', '0000000', '0000000'];
  const TITLE_TMAP = { g: 'grass', d: 'dirt', m: 'moss', s: 'cobble', w: 'water' };
  const TITLE_OBJ = {
    '3,3': 'title_campfire', '0,0': 'tree', '6,0': 'tree', '2,0': 'rock', '5,0': 'chest', '6,3': 'title_tent',
    '0,3': 'title_sign', '0,6': 'bush', '6,6': 'mushroom', '6,5': 'barrel', '1,0': 'bush',
  };
  // the whole table sits at the fire: the ring of tiles two steps out (the classic eight seats first, then the rest,
  // alternating sides), so every hero gets a spot and nobody sits in the flames. Chair k belongs to the k-th hero of
  // the display order who has no seat of his own by id (TITLE_KEYED: Benedick), so a hero who has not registered leaves
  // his chair empty and nobody moves up (titleChairs). h25: a new hero's chair is an APPEND here, never an insert
  const TITLE_HAND = [[2, 5], [4, 5], [1, 4], [5, 4], [1, 2], [5, 2], [2, 1], [4, 1],
    [1, 3], [5, 3], [3, 5], [3, 1], [1, 5], [5, 1], [1, 1], [5, 5],
    // h19: Rasma standing by the water, Biz at the west edge with his toolbox, Phat Gus foraging at the back (his tail points at the rock)
    [6, 2], [0, 4], [3, 0],
    // h21: Priscilla at the back by the chest, reading her master's note; Master Dorkhai on a log beside
    // Hjalmar's [1, 1], the ledger on his knee
    [4, 0], [0, 2],
    // h23: Deckard alone at the edge of the light, in the dark back-left corner by the bush; Rai'el a step behind his
    // dog Pebbles (at [5, 5])
    [0, 1], [5, 6],
    // h25: Dave Prime in the front row beside the path, grass, facing the fire (fallbacks [1, 6], [0, 5])
    [2, 6]];
  // h25: seats keyed by hero id, whatever his place in the order: Benedick on the path, still arriving
  const TITLE_KEYED = { benedick: [4, 6] };
  // h25: a hero of the order past TITLE_HAND takes the next of these (the open grass left, then the cobble by the path),
  // so 29 heroes fit with no renderer edit; one past them is not drawn (a quiet console line says so, never DD.warn)
  const TITLE_SPARE = [[1, 6], [0, 5], [6, 4], [3, 6]];
  // fallback when DD.UI is not loaded (same order as DD.UI.HERO_ORDER: the original ten, the newer six, h19's Rasma,
  // Biz and Phat Gus, h21's Priscilla and Master Dorkhai, h23's Deckard and Rai'el, h25's Dave Prime, then V3's
  // Benedick, who arrives last, obviously)
  const HERO_ORDER = ['zarathor', 'syllamin', 'marbles', 'marwyn', 'ellaria', 'josiah', 'buga', 'sparrow', 'slate', 'corelos',
    'kiri', 'betty', 'basanos', 'valdris', 'hjalmar', 'pebbles', 'rasma', 'biz', 'gus', 'priscilla', 'dorkhai', 'deckard', 'rael',
    'daveprime', 'benedick'];
  // the chairs of the fallback order (DD.Render.TITLE_SLOTS, the tests' view): seat i is HERO_ORDER[i]'s, then the free ones
  const TITLE_SLOTS = titleChairs(HERO_ORDER);

  /**
   * h25: the chairs of a display order → [[x, y] | null, …]: entry i is the seat of order[i] (TITLE_KEYED by id, else
   * the next of TITLE_HAND, then TITLE_SPARE; null past them), then the seats nobody of the order holds (free for a
   * registered hero the order does not list), in that order. Keyed by the order, so a hero who has not registered
   * leaves his chair empty and nobody moves up.
   */
  function titleChairs(order) {
    const used = {}, out = [];
    const key = function (s) { return s[0] + ',' + s[1]; };
    let k = 0;
    order.forEach(function (id) {
      const keyed = Object.prototype.hasOwnProperty.call(TITLE_KEYED, id) ? TITLE_KEYED[id] : null;
      const s = keyed || (k < TITLE_HAND.length ? TITLE_HAND[k] : TITLE_SPARE[k - TITLE_HAND.length]) || null;
      if (!keyed) k++;
      if (s && used[key(s)]) { out.push(null); return; }
      if (s) used[key(s)] = true;
      out.push(s ? s.slice() : null);
    });
    TITLE_HAND.concat(Object.keys(TITLE_KEYED).map(function (id) { return TITLE_KEYED[id]; }), TITLE_SPARE).forEach(function (s) {
      if (!used[key(s)]) { used[key(s)] = true; out.push(s.slice()); }
    });
    return out;
  }
  let titleState = null, titleHeroKey = '';
  const titleBark = { at: 4, unitId: null, text: '', until: 0 };
  let stars = null;

  Object.assign(OBJ, {
    title_campfire: function (g, obj, t, E) {
      for (let i = 0; i < 9; i++) {
        const a = i * TAU / 9;
        g.ellipse(Math.cos(a) * 16, Math.sin(a) * 8 + 1, 3.8, 2.4, i % 2 ? '#8d8882' : '#a29d95', OUT);
      }
      g.glow(0, -1, 22, '#ff7a2a', 0.8);
      [[-12, 3, 11, -4], [-10, -4, 12, 3]].forEach(function (l) {
        g.line(l[0], l[1], l[2], l[3], OUT, 6.6);
        g.line(l[0], l[1], l[2], l[3], '#6b4424', 4.6);
        g.circle(l[0], l[1], 2.6, '#c99a6a', OUT);
      });
      const c = g.ctx;
      c.save();
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) {
        const f = 0.72 + 0.28 * Math.sin(time * (7 + i * 1.7) + i * 1.9);
        flame(c, (i - 2) * 3.6, -1, 5 - Math.abs(i - 2) * 0.8, (26 - Math.abs(i - 2) * 6) * f, Math.sin(time * 3.2 + i) * 3, 0.9);
      }
      for (let i = 0; i < 9; i++) {
        const k = (time * 0.55 + i / 9) % 1;
        c.fillStyle = 'rgba(255,200,100,' + (1 - k) + ')';
        c.fillRect(Math.sin(i * 2.3 + time * 1.4) * (6 + k * 10), -10 - k * 58, 1.6, 1.6);
      }
      c.restore();
      g.line(22, -3, 7, -15, '#5a3a20', 1.4);
      g.ellipse(6.4, -15.6, 2.4, 1.9, '#f6efe0', OUT);
      g.ellipse(5.6, -15.2, 1.1, 0.9, '#6a4a2a');
      light(E, 0, -16, 160, '#ff9a3a', 0.24 + 0.07 * Math.sin(time * 11) * Math.sin(time * 7.3));
    },
    title_tent: function (g) {
      shadowBlob(g, 24, 11);
      const R0 = P(-0.36, 0), R1 = P(0.36, 0);
      const r0 = [R0[0], R0[1] - 27], r1 = [R1[0], R1[1] - 27];
      const S0 = P(-0.4, 0.4), S1 = P(0.4, 0.4), N1 = P(0.4, -0.4);
      g.poly([r0, r1, S1, S0], '#b78d55', OUT);
      const c = g.ctx;
      c.beginPath();
      for (let k = 1; k < 4; k++) { const a = edgeAt(r0[0], r0[1], S0[0], S0[1], k / 4), b = edgeAt(r1[0], r1[1], S1[0], S1[1], k / 4); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
      c.strokeStyle = 'rgba(80,50,20,0.3)'; c.lineWidth = 0.8; c.stroke();
      g.poly([r1, S1, N1], '#d9b57c', OUT);
      const mid = [(S1[0] + N1[0]) / 2, (S1[1] + N1[1]) / 2];
      g.poly([[r1[0] * 0.35 + mid[0] * 0.65, r1[1] * 0.35 + mid[1] * 0.65], [S1[0] * 0.6 + mid[0] * 0.4, S1[1] * 0.6 + mid[1] * 0.4], [N1[0] * 0.6 + mid[0] * 0.4, N1[1] * 0.6 + mid[1] * 0.4]], '#2a1a10');
      g.line(r1[0], r1[1], r1[0], r1[1] - 10, '#5a3a20', 1.2);
      g.poly([[r1[0], r1[1] - 10], [r1[0] + 7, r1[1] - 8], [r1[0], r1[1] - 6]], '#d0453a', OUT);
    },
    title_sign: function (g) {
      shadowBlob(g, 8, 4);
      g.line(0, 2, 0, -36, OUT, 4.2); g.line(0, 2, 0, -36, '#7a5530', 2.6);
      g.poly([[-3, -33], [20, -33], [25, -29.5], [20, -26], [-3, -26]], '#a8794a', OUT);
      g.text('DUNGEON', 10, -29.4, 4.6, '#2a1a10', { bold: true });
      g.poly([[3, -23], [-20, -23], [-25, -19.5], [-20, -16], [3, -16]], '#9a6c40', OUT);
      g.text('TAVERN', -10, -19.4, 4.6, '#2a1a10', { bold: true });
      g.poly([[-2, -13], [12, -13], [12, -7], [-2, -7]], '#8a6038', OUT);
      g.text('LOOT?', 5, -9.8, 4, '#2a1a10', { bold: true });
    },
  });

  /**
   * The heroes at the campfire → [{ id, seat, at: [x, y] }] (seat: an index into titleChairs(order)), in the display
   * order. h19: a hero of the order keeps the chair at his index in it, so one who is not registered (or locked) leaves
   * his chair empty and Benedick stays on the path; a registered hero the order does not list takes the first free
   * chairs after them. h25: a hero with no chair left is not drawn; `unseated` (on the array) lists them.
   */
  function titleHeroes() {
    const all = Object.keys((DD.defs && DD.defs.heroes) || {});
    const order = DD.UI && Array.isArray(DD.UI.HERO_ORDER) && DD.UI.HERO_ORDER.length ? DD.UI.HERO_ORDER : HERO_ORDER;
    all.sort(function (a, b) {
      const ia = order.indexOf(a), ib = order.indexOf(b);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
    const unlocked = all.filter(function (id) {
      if (!DD.Meta || typeof DD.Meta.isUnlocked !== 'function') return true;
      return !!safeGet('meta:isUnlocked', 'DD.Meta.isUnlocked', function () { return DD.Meta.isUnlocked(id); });
    });
    const pool = unlocked.length ? unlocked : all;
    const chairs = titleChairs(order);
    const own = function (id) { const i = order.indexOf(id); return i >= 0 && chairs[i] ? i : -1; };
    const taken = {}, out = [];
    out.unseated = [];
    pool.forEach(function (id) { const i = own(id); if (i >= 0) { taken[i] = true; out.push({ id: id, seat: i, at: chairs[i] }); } });
    let free = 0;
    const nextFree = function () { while (free < chairs.length && (taken[free] || !chairs[free])) free++; return free; };
    pool.forEach(function (id) {
      if (own(id) >= 0) return;
      if (nextFree() >= chairs.length) { out.unseated.push(id); return; }
      taken[free] = true;
      out.push({ id: id, seat: free, at: chairs[free] });
    });
    return out;
  }

  function titleDiorama() {
    const heroes = titleHeroes();
    const key = heroes.map(function (e) { return e.id + '@' + e.at.join(':'); }).join(',') + '|' + heroes.unseated.join(',');
    if (titleState && key === titleHeroKey) return titleState;
    titleHeroKey = key;
    if (heroes.unseated.length && window.console) console.info('[DD] title campfire: no chair left for ' + heroes.unseated.join(', ') + ' (not drawn)');
    const tiles = [];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const oid = TITLE_OBJ[x + ',' + y];
        tiles.push({ x: x, y: y, h: +TITLE_HGT[y][x], t: TITLE_TMAP[TITLE_TER[y][x]], surface: null, zone: null, tag: null,
          obj: oid ? { id: oid, hp: 0, maxHp: 0, data: {} } : null });
      }
    }
    const units = heroes.map(function (e) {
      const id = e.id, i = e.seat, s = e.at, h = +TITLE_HGT[s[1]][s[0]];
      // everyone faces the fire (the two seats in line with it on screen look at each other's side of it)
      const sx = s[0] - s[1];
      return {
        id: 'title_' + id, defId: id, kind: 'hero', side: 'hero', name: id, x: s[0], y: s[1], hp: 1, maxHp: 1,
        statuses: [], flags: {}, facing: sx < 0 || (sx === 0 && s[1] < 3) ? 1 : -1, dead: false, downed: false, _idle: i * 0.41,
        vis: { x: s[0], y: s[1], h: h, hp: 1, block: 0, alpha: 1, hidden: false, dead: false, downed: false, flash: 0, offX: 0, offY: 0, scale: 1 },
      };
    });
    titleState = { id: 'title', theme: 'title', phase: 'title', round: 0, grid: { w: 7, h: 7, tiles: tiles }, units: units };
    return titleState;
  }

  function drawNightSky(F) {
    const c = F.ctx;
    setScreenTransform(F);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1f2a4d'); g.addColorStop(0.55, '#0e1124'); g.addColorStop(1, '#05060c');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!stars) {
      stars = [];
      for (let i = 0; i < 150; i++) stars.push({ x: Math.random(), y: Math.random() * 0.72, r: 0.4 + Math.random() * 1.2, ph: Math.random() * TAU, sp: 0.6 + Math.random() * 2 });
    }
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(time * s.sp + s.ph));
      c.fillStyle = 'rgba(235,240,255,' + a * 0.9 + ')';
      c.fillRect(s.x * W, s.y * H, s.r, s.r);
    }
    const sk = (time % 11) / 1.1;
    if (sk < 1) {
      const x0 = W * 0.15 + sk * W * 0.35, y0 = H * 0.08 + sk * H * 0.12;
      const lg = c.createLinearGradient(x0, y0, x0 - 60, y0 - 20);
      lg.addColorStop(0, 'rgba(255,255,255,' + (1 - sk) + ')'); lg.addColorStop(1, 'rgba(255,255,255,0)');
      c.strokeStyle = lg; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 - 60, y0 - 20); c.stroke();
    }
    const mr = Math.max(18, Math.min(W, H) * 0.05), mx = W * 0.82, my = H * 0.17;
    const mg = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    mg.addColorStop(0, 'rgba(255,248,220,0.25)'); mg.addColorStop(1, 'rgba(255,248,220,0)');
    c.fillStyle = mg; c.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fillStyle = '#f4eed6'; c.fill();
    c.fillStyle = 'rgba(200,190,160,0.5)';
    [[-0.3, -0.2, 0.22], [0.25, 0.1, 0.16], [-0.05, 0.4, 0.12]].forEach(function (k) { c.beginPath(); c.arc(mx + k[0] * mr, my + k[1] * mr, k[2] * mr, 0, TAU); c.fill(); });
    [['#161c38', 0.66, 0.11, 3], ['#0e1228', 0.76, 0.08, 7]].forEach(function (layer) {
      c.beginPath(); c.moveTo(0, H);
      const n = 14;
      for (let i = 0; i <= n; i++) {
        const x = (i / n) * W, peak = Iso.rand(i, layer[3], 3);
        c.lineTo(x, H * (layer[1] - peak * layer[2]));
        if (i < n) c.lineTo(x + W / n / 2, H * (layer[1] + 0.02 - Iso.rand(i, layer[3], 4) * layer[2] * 0.4));
      }
      c.lineTo(W, H); c.closePath();
      c.fillStyle = layer[0]; c.fill();
    });
  }

  function speechBubble(c, text, x, y, maxW) {
    c.font = 'bold 12px ' + FONT;
    const words = String(text).split(/\s+/), lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = test;
    }
    if (cur) lines.push(cur);
    let w = 0;
    lines.forEach(function (l) { w = Math.max(w, c.measureText(l).width); });
    const lh = 15, bw = w + 16, bh = lines.length * lh + 10;
    const bx = clamp(x - bw / 2, 8, W - bw - 8), by = y - bh - 10;
    c.beginPath(); roundRect(c, bx, by, bw, bh, 8);
    c.fillStyle = '#fbf3df'; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#2a1a14'; c.stroke();
    c.beginPath(); c.moveTo(x - 6, by + bh - 1); c.lineTo(x, by + bh + 9); c.lineTo(x + 6, by + bh - 1); c.closePath();
    c.fillStyle = '#fbf3df'; c.fill();
    c.beginPath(); c.moveTo(x - 6, by + bh); c.lineTo(x, by + bh + 9); c.lineTo(x + 6, by + bh); c.stroke();
    c.fillStyle = '#2a1a14'; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach(function (l, i) { c.fillText(l, bx + bw / 2, by + 5 + lh * i + lh / 2); });
  }

  function updateTitleBark(st) {
    if (time < titleBark.at || !st.units.length) return;
    const u = st.units[Math.floor(Math.random() * st.units.length)];
    const def = DD.getHero ? DD.getHero(u.defId) : null;
    const b = def && def.barks;
    const pool = (b && ((b.idle && b.idle.length && b.idle) || (b.select && b.select.length && b.select))) || null;
    titleBark.at = time + 6 + Math.random() * 4;
    if (!pool) return;
    titleBark.unitId = u.id;
    titleBark.text = String(pool[Math.floor(Math.random() * pool.length)] || '');
    titleBark.until = time + 3.4;
  }

  /** The title diorama is always seen from the classic view. */
  function drawTitleScene(c, dt) {
    return Iso.withYaw(0, function () { return drawTitleSceneAt0(c, dt); });
  }
  function drawTitleSceneAt0(c, dt) {
    const st = titleDiorama();
    const b = mapBounds(st);
    const zoom = clamp(Math.min(W * 0.52 / (b.maxX - b.minX), H * 0.55 / (b.maxY - b.minY)), 0.55, 2.6);
    const cam = {
      // wide screens: nudge the island right of center to balance the title menu on the left
      x: (b.minX + b.maxX) / 2 - (W >= 1000 ? W * 0.05 : 0) / zoom,
      y: (b.minY + b.maxY) / 2 - (H * 0.1) / zoom + Math.sin(time * 0.6) * 4 / zoom,
      zoom: zoom,
    };
    const F = makeFrame(c, st, dt, cam);
    F.showGrid = false;
    drawNightSky(F);
    ensureAmbient('fireflies');
    buildOverlay(F);
    F.ov.hover = null; F.ov.selectedId = null; F.ov.previews = {};
    F.unitDraws = collectUnits(F);
    F.unitDraws.forEach(function (d) { d.title = true; });
    drawBoardShadow(F);
    setWorldTransform(F);
    drawWorld(F);
    drawLights(F);
    drawForeground(F);
    updateTitleBark(st);
    if (titleBark.unitId && time < titleBark.until) {
      const d = unitDrawById(F, titleBark.unitId);
      if (d && d.sx !== undefined) {
        setScreenTransform(F);
        speechBubble(c, titleBark.text, d.sx, d.sy - 48 * d.scale * F.zoom, 210);
      }
    }
    return F;
  }

  function drawEmptyScene(c) {
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d1218'); g.addColorStop(1, '#07040a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = v;
    c.fillRect(0, 0, W, H);
  }

  // ======================================================================================================
  // Frame assembly
  // ======================================================================================================
  function normTiles(grid) {
    const tiles = grid.tiles || [];
    if (!tiles.length || (tiles[0] && tiles[0].x !== undefined)) return tiles;
    return tiles.map(function (t, i) { return t ? Object.assign({ x: i % grid.w, y: Math.floor(i / grid.w) }, t) : null; });
  }

  /** World-px box of a board at the current view: rotated tile quads, wall tops (+30 px for sprites) to the slab. */
  function mapBounds(st) {
    const g = st.grid, tiles = (g && g.tiles) || [];
    const V = Iso.view();
    const BF = { theme: st.theme, gw: (g && g.w) | 0, gh: (g && g.h) | 0 };
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < tiles.length; i++) {
      let t = tiles[i];
      if (!t) continue;
      if (t.x === undefined || t.y === undefined) t = { x: i % g.w, y: Math.floor(i / g.w), h: t.h, t: t.t };
      const x = t.x, y = t.y;
      const w = Iso.toWorld(x, y, topLevel(BF, t));
      if (w.x - V.hx < minX) minX = w.x - V.hx;
      if (w.x + V.hx > maxX) maxX = w.x + V.hx;
      if (w.y - V.hy - 30 < minY) minY = w.y - V.hy - 30;
      const bot = Iso.toWorld(x, y, -SLAB).y + V.hy;
      if (bot > maxY) maxY = bot;
    }
    if (!isFinite(minX)) return { minX: -100, maxX: 100, minY: -60, maxY: 60 };
    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY };
  }

  function makeFrame(c, st, dt, cam) {
    const F = {
      ctx: c, st: st || null, dt: dt || 0, cam: cam, zoom: cam.zoom, shake: { x: 0, y: 0 },
      lights: [], objList: [], unitDraws: [], teleRaw: [], teleBadges: [], tele: null, intentInfo: {}, showTele: false,
      gw: 0, gh: 0, tiles: [], ov: null,
    };
    F.theme = (st && st.theme) || 'cellar';
    F.look = themeLook(F.theme);
    F.texS = texScale(F.zoom);
    F.showGrid = settings().showGrid !== false;
    if (st && st.grid && st.grid.w > 0 && st.grid.h > 0 && Array.isArray(st.grid.tiles)) {
      F.grid = st.grid;
      F.gw = st.grid.w | 0;
      F.gh = st.grid.h | 0;
      F.tiles = normTiles(st.grid);
      F.bounds = mapBounds(st);
      F.boardCenter = { x: (F.bounds.minX + F.bounds.maxX) / 2, y: (F.bounds.minY + F.bounds.maxY) / 2 };
    }
    return F;
  }

  function makeView(F) {
    const V = Iso.view();
    return {
      ctx: F.ctx, zoom: F.zoom, t: time, dt: F.dt, width: W, height: H, dpr: DPR,
      camera: F.cam, state: F.st, scene: scene, shake: F.shake,
      toScreen: function (x, y, h) {
        if (h === undefined || h === null) {
          const t = F.gw ? gridTile(F, Math.round(x), Math.round(y)) : null;
          h = t ? (t.h || 0) : 0;
        }
        const w = Iso.toWorld(x, y, h);
        return w2s(F, w.x, w.y);
      },
      toWorld: function (x, y, h) { return Iso.toWorld(x, y, h); },
      /** unit id → its laid-out HP widget box { x0, x1, y0, y1 } in screen px (filled once widgets are drawn). */
      widgets: null,
      /** the view yaw (deg), its ground -> px offset (grid units, world px at zoom 1) and matrix, for FX painters */
      yaw: V.yaw,
      local: function (u, v) { return Iso.local(u, v); },
      axes: { ax: V.ax, bx: V.bx, ay: V.ay, by: V.by },
    };
  }

  /**
   * Painter's pass by depth groups (an x + y diagonal at yaw 0): per group all tile blocks, then objects + surface
   * volumes, then the units bucketed into it (by height, then screen x).
   */
  function drawWorld(F) {
    const c = F.ctx;
    const o = orderOf(F);
    const buckets = [];
    for (let i = 0; i < F.unitDraws.length; i++) {
      const d = F.unitDraws[i];
      (buckets[d.diag] = buckets[d.diag] || []).push(d);
    }
    const prof = R.profile && typeof R.profile === 'object' ? R.profile : null;
    let tA = 0;
    for (let gi = 0; gi < o.groups.length; gi++) {
      const grp = o.groups[gi];
      if (prof) tA = performance.now();
      for (let k = 0; k < grp.length; k++) {
        const t = F.tiles[grp[k]];
        if (t) drawTile(F, c, t);
      }
      if (prof) { const n = performance.now(); prof['w.tiles'] = (prof['w.tiles'] || 0) + n - tA; tA = n; }
      for (let k = 0; k < grp.length; k++) {
        const t = F.tiles[grp[k]];
        if (!t || (!t.obj && !t.surface)) continue;
        const w = Iso.toWorld(t.x, t.y, topLevel(F, t));
        if (t.obj) drawObject(F, c, t, w.x, w.y);
        if (t.surface) drawSurfaceVolume(F, c, t, w.x, w.y);
      }
      if (prof) { const n = performance.now(); prof['w.objects'] = (prof['w.objects'] || 0) + n - tA; tA = n; }
      const b = buckets[gi];
      if (b) for (let i = 0; i < b.length; i++) drawUnitBody(F, c, b[i]);
      if (prof) prof['w.units'] = (prof['w.units'] || 0) + performance.now() - tA;
    }
  }

  function callFx(name, view) {
    const FXR = DD.FXRender;
    if (!FXR || typeof FXR[name] !== 'function') return;
    const c = view.ctx;
    c.save();
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    try { FXR[name](view); } catch (e) { renderError('DD.FXRender.' + name, e); }
    c.restore();
  }

  function drawCombatScene(c, dt, st, cam) {
    const F = makeFrame(c, st, dt, cam);
    if (settings().shake !== false && DD.FXRender && typeof DD.FXRender.shakeOffset === 'function') {
      const s = safeGet('fx:shake', 'DD.FXRender.shakeOffset', function () { return DD.FXRender.shakeOffset(); });
      if (s && isFinite(s.x) && isFinite(s.y)) F.shake = { x: s.x, y: s.y };
    }
    const prof = R.profile && typeof R.profile === 'object' ? R.profile : null;
    let t0 = prof ? performance.now() : 0;
    const mark = function (name) {
      if (!prof) return;
      const t1 = performance.now();
      prof[name] = (prof[name] || 0) + (t1 - t0);
      t0 = t1;
    };
    drawBackdrop(F);
    mark('backdrop');
    const view = makeView(F);
    if (!F.tiles.length) {
      callFx('drawWorld', view);
      drawForeground(F);
      callFx('drawScreen', view);
      return F;
    }
    buildOverlay(F);
    computeTelegraphs(F);
    F.unitDraws = collectUnits(F);
    F.unitOn = new Uint8Array(F.gw * F.gh);
    for (let i = 0; i < F.unitDraws.length; i++) {
      const d = F.unitDraws[i], ux = Math.round(d.x), uy = Math.round(d.y);
      if (!d.u.dead && ux >= 0 && uy >= 0 && ux < F.gw && uy < F.gh) F.unitOn[uy * F.gw + ux] = 1;
    }
    mark('prepare');
    drawBoardShadow(F);
    setWorldTransform(F);
    drawWorld(F);
    mark('world');
    drawLights(F);
    mark('lights');
    drawSilhouettes(F);
    mark('silhouettes');
    drawLateWorld(F);
    drawUnitWidgets(F);
    drawTeleBadges(F);
    view.widgets = {};
    (F.widgetBoxes || []).forEach(function (b) { view.widgets[b.id] = b; });
    view.avoid = hudLayout(W, H).avoid; // HUD panel boxes (screen px): speech bubbles keep out from under them
    mark('widgets');
    callFx('drawWorld', view);
    drawForeground(F);
    callFx('drawScreen', view);
    mark('fx+foreground');
    if (prof) prof.frames = (prof.frames || 0) + 1;
    return F;
  }

  function drawGalleryScene(c, dt) {
    drawEmptyScene(c);
    const G = DD.Gallery;
    if (!G || typeof G.draw !== 'function' || brokenPainters.gallery) return;
    const view = makeView(makeFrame(c, null, dt, camera));
    c.save();
    try { G.draw(view); } catch (e) { brokenPainters.gallery = true; renderError('DD.Gallery.draw', e); }
    c.restore();
  }

  // ======================================================================================================
  // Camera
  // ======================================================================================================
  const lastCam = { x: 0, y: 0, zoom: 1 };
  let boundsMemo = { st: null, version: -1, view: null, b: null };
  function stateBounds(st) {
    const V = Iso.view();
    if (boundsMemo.st !== st || boundsMemo.version !== stateVersion || boundsMemo.view !== V.key || !boundsMemo.b) boundsMemo = { st: st, version: stateVersion, view: V.key, b: mapBounds(st) };
    return boundsMemo.b;
  }
  /**
   * Screen area the HUD covers on each side (CSS px). DD.Render.hudMargins = { left, right, top, bottom, avoid } (or a
   * function (w, h) returning one) set by the HUD wins; missing sides fall back to the defaults. Margins never eat
   * more than 70% of a dimension, so the board always keeps a usable area. avoid: [{ x0, y0, x1, y1, soft }] boxes of
   * HUD panels (CSS px) the fit keeps the board out of (a soft one, a panel that fades when something is under it,
   * only keeps units clear).
   */
  function defaultMargins(w, h) {
    if (w >= 900 && h >= 620) return HUD_MARGIN;
    return { left: Math.min(HUD_MARGIN.left, w * 0.16), right: 10, top: Math.min(HUD_MARGIN.top, h * 0.08), bottom: Math.min(HUD_MARGIN.bottom, h * 0.3) };
  }
  function hudLayout(w, h) {
    const def = defaultMargins(w, h);
    let o = R.hudMargins;
    // info.live: false while renderTo draws an offscreen frame (the HUD's panels belong to the live canvas only)
    if (typeof o === 'function') { try { o = o(w, h, { live: !offscreen }); } catch (e) { renderError('DD.Render.hudMargins()', e); o = null; } }
    if (!o || typeof o !== 'object') return { m: def, avoid: [] };
    const side = function (k) { const v = +o[k]; return isFinite(v) && v >= 0 ? v : def[k]; };
    const m = { left: side('left'), right: side('right'), top: side('top'), bottom: side('bottom') };
    const fit = function (a, b, total) {
      const s = m[a] + m[b], max = total * 0.7;
      if (s > max && s > 0) { m[a] *= max / s; m[b] *= max / s; }
    };
    fit('left', 'right', w);
    fit('top', 'bottom', h);
    const avoid = [];
    (Array.isArray(o.avoid) ? o.avoid : []).forEach(function (r) {
      if (!r || typeof r !== 'object') return;
      const x0 = +r.x0, y0 = +r.y0, x1 = +r.x1, y1 = +r.y1;
      if (isFinite(x0) && isFinite(y0) && isFinite(x1) && isFinite(y1) && x1 - x0 >= 2 && y1 - y0 >= 2) avoid.push({ x0: x0, y0: y0, x1: x1, y1: y1, soft: !!r.soft });
    });
    return { m: m, avoid: avoid };
  }
  function hudMargins(w, h) { return hudLayout(w, h).m; }
  let marginSig = '';
  /**
   * Refit (smoothly) when the HUD changes its margins or panels, unless the player has moved the camera, and only when
   * the change puts something under a panel at the current view. Panels grow and shrink all fight long (a party card's
   * status line, a portrait leaving the tracker, the next hero's skill bar), and refitting on each change made the board
   * zoom in and out on its own mid-fight (review, balance run: 7 refits in one 8-round fight). So the framing only
   * ever moves to clear a panel, never to grow back; once deployment is over only board tiles under a hard panel count
   * (units walk under the objective all fight: it fades for them).
   */
  function watchMargins() {
    const L = hudLayout(W, H), m = L.m;
    const q = function (v) { return Math.round(v / 16); };
    const sig = Math.round(m.left) + ',' + Math.round(m.right) + ',' + Math.round(m.top) + ',' + Math.round(m.bottom) + '@' + W + 'x' + H +
      L.avoid.map(function (r) { return '|' + q(r.x0) + ',' + q(r.y0) + ',' + q(r.x1) + ',' + q(r.y1) + (r.soft ? 's' : ''); }).join('');
    if (sig === marginSig) return;
    const first = !marginSig;
    marginSig = sig;
    const st = currentState();
    if (first || scene !== 'combat' || userMoved || !st) return;
    const deploying = !!(st.deploy && st.deploy.active) && !st.result;
    if (coveredAt(st, L.avoid, deploying)) R.fitMap();
  }
  /**
   * Is anything the fit keeps clear under a panel at the camera's target (no padding: a near miss is not a reason to
   * move)? Board tiles under hard panels; with `units`, also unit points under any panel.
   */
  function coveredAt(st, avoid, units) {
    if (!avoid.length) return false;
    const P = fitPoints(st), k = camTarget.zoom, zc = clamp(k, 0.65, 1.5);
    for (let i = 0; i < P.length; i += FIT_STRIDE) {
      const isUnit = !!P[i + 3];
      if (isUnit && !units) continue;
      const ex = P[i + 4] ? P[i + 4] * zc + 9 : 0, up = P[i + 5] ? Math.max(0, 18 * zc + 8 - 12 * k) : 0;
      const x = (P[i] - camTarget.x) * k + W / 2, y = (P[i + 1] - camTarget.y) * k + H / 2;
      for (let r = 0; r < avoid.length; r++) {
        const A = avoid[r];
        if (A.soft && !isUnit) continue;
        if (x > A.x0 - ex && x < A.x1 + ex && y > A.y0 && y < A.y1 + up) return true;
      }
    }
    return false;
  }
  /** Stride of fitPoints: x, y, weight, unit (0 / 1), HP pill half-width per clamped zoom (+9 px), has a status row (0 / 1). */
  const FIT_STRIDE = 6;
  /**
   * What the fit keeps clear of the HUD's panels, in world px at the current view: each tile top (centre weight 3,
   * points half-way to its corners, weight 1, so an edge may tuck under a panel) and each unit (its HP bar over the head,
   * shoulders, middle: unit points, which soft panels count too). The HP point carries the HP pill's screen size (the
   * pill and its status row are drawn at a clamped zoom), so a pill's end is kept clear too, not only its centre.
   */
  function fitPoints(st) {
    const F = pickFrame(st), out = [];
    const IN = [[-0.25, -0.25], [0.25, -0.25], [0.25, 0.25], [-0.25, 0.25]];
    for (let i = 0; i < F.tiles.length; i++) {
      const t = F.tiles[i];
      if (!t) continue;
      const x = i % F.gw, y = (i - x) / F.gw, top = topLevel(F, t);
      const c = Iso.toWorld(x, y, top);
      out.push(c.x, c.y, 3, 0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const p = Iso.toWorld(x + IN[k][0], y + IN[k][1], top);
        out.push(p.x, p.y, 1, 0, 0, 0);
      }
    }
    const units = (st && st.units) || [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (!u || u.dead || !isFinite(u.x) || !isFinite(u.y)) continue;
      const w = Iso.toWorld(u.x, u.y, groundH(F, u.x, u.y));
      const m = unitMetrics(u), hgt = (u.downed ? 0.5 : 1) * m.height, half = Math.max(8, m.width * 0.4);
      // the HP pill: a 36 px bar (60 for a boss) with the HP number on its left (measureWidget), status icons above it
      const pill = u.downed ? 27 : u.tier === 'boss' ? 48 : 30, sts = (u.statuses || []).some(function (s) { return s && s.id; }) ? 1 : 0;
      out.push(w.x, w.y - hgt - 16, 20, 1, pill, sts, w.x - half, w.y - hgt * 0.72, 8, 1, 0, 0, w.x + half, w.y - hgt * 0.72, 8, 1, 0, 0, w.x, w.y - hgt * 0.4, 8, 1, 0, 0);
    }
    return out;
  }
  /**
   * The fit: the board's box as large as the HUD margins allow, centred in the area they leave. When the HUD reports
   * panels inside that area (the combat log, the objective) and the fitted board would put a tile or a unit under one
   * (the diagonal views fill the area's corners; a boss's head at the back), it slides the board within the area's
   * slack and, if that is not enough, shrinks it a little (down to 70%), keeping it as large and as centred as it
   * can. If nothing clears every panel it at least clears the units; else the plain fit stands. With nothing under a
   * panel (the usual classic view) it is exactly the plain fit.
   */
  function computeFit(st, w, h) {
    const L = hudLayout(w, h), m = L.m;
    const b = mapBounds(st);
    const aw = Math.max(120, w - m.left - m.right), ah = Math.max(120, h - m.top - m.bottom);
    const zoom = clamp(Math.min(aw / (b.maxX - b.minX), ah / (b.maxY - b.minY)), MIN_ZOOM, 2);
    const acx = m.left + aw / 2, acy = m.top + ah / 2;
    const base = { x: (b.minX + b.maxX) / 2 - (acx - w / 2) / zoom, y: (b.minY + b.maxY) / 2 - (acy - h / 2) / zoom, zoom: zoom };
    if (!L.avoid.length) return base;
    const P = fitPoints(st), bcx = (b.minX + b.maxX) / 2, bcy = (b.minY + b.maxY) / 2, PAD = 4;
    // with the board's box centred at screen (sx, sy) at zoom k, is anything that counts under a panel? (soft panels
    // and the units-only pass count unit points only)
    const hidden = function (k, sx, sy, unitsOnly) {
      const zc = clamp(k, 0.65, 1.5);
      for (let r = 0; r < L.avoid.length; r++) {
        const A = L.avoid[r], onlyUnits = unitsOnly || A.soft;
        const x0 = (A.x0 - PAD - sx) / k + bcx, x1 = (A.x1 + PAD - sx) / k + bcx;
        const y0 = (A.y0 - PAD - sy) / k + bcy, y1 = (A.y1 + PAD - sy) / k + bcy;
        for (let i = 0; i < P.length; i += FIT_STRIDE) {
          if (onlyUnits && !P[i + 3]) continue;
          // an HP pill's half-width and its status row are screen px (at the clamped zoom the widgets use)
          const ex = P[i + 4] ? (P[i + 4] * zc + 9) / k : 0, up = P[i + 5] ? Math.max(0, 18 * zc + 8 - 12 * k) / k : 0;
          const px = P[i], py = P[i + 1];
          if (px > x0 - ex && px < x1 + ex && py > y0 && py < y1 + up) return true;
        }
      }
      return false;
    };
    if (!hidden(zoom, acx, acy, false)) return base;
    const search = function (unitsOnly) {
      for (let s = 0; s <= 12; s++) {
        const k = Math.max(MIN_ZOOM, zoom * Math.pow(0.97, s));
        const sw = (b.maxX - b.minX) * k, sh = (b.maxY - b.minY) * k;
        let xlo = m.left + sw / 2, xhi = w - m.right - sw / 2, ylo = m.top + sh / 2, yhi = h - m.bottom - sh / 2;
        if (xlo > xhi) xlo = xhi = acx;
        if (ylo > yhi) ylo = yhi = acy;
        const cands = [], N = 12;
        for (let i = 0; i <= N; i++) {
          for (let j = 0; j <= N; j++) {
            const sx = xlo + (xhi - xlo) * i / N, sy = ylo + (yhi - ylo) * j / N;
            cands.push({ sx: sx, sy: sy, d: (sx - acx) * (sx - acx) + (sy - acy) * (sy - acy) });
            if (ylo === yhi) break;
          }
          if (xlo === xhi) break;
        }
        cands.sort(function (a, c) { return a.d - c.d; });
        for (let i = 0; i < cands.length; i++) {
          const q = cands[i];
          if (!hidden(k, q.sx, q.sy, unitsOnly)) return { x: bcx - (q.sx - w / 2) / k, y: bcy - (q.sy - h / 2) / k, zoom: k };
        }
        if (k <= MIN_ZOOM) break;
      }
      return null;
    };
    return search(false) || search(true) || base;
  }
  function clampTarget() {
    const st = currentState();
    if (!st) return;
    const b = stateBounds(st);
    const px = (W / camTarget.zoom) * 0.32, py = (H / camTarget.zoom) * 0.32;
    camTarget.x = clamp(camTarget.x, b.minX - px + W * 0.18 / camTarget.zoom, b.maxX + px - W * 0.18 / camTarget.zoom);
    camTarget.y = clamp(camTarget.y, b.minY - py + H * 0.18 / camTarget.zoom, b.maxY + py - H * 0.18 / camTarget.zoom);
  }
  /** DD.Render.camera is public: a value written from outside becomes the new target (and survives resizes). */
  function adoptExternalCamera() {
    if (camera.x === lastCam.x && camera.y === lastCam.y && camera.zoom === lastCam.zoom) return;
    camTarget.x = camera.x; camTarget.y = camera.y; camTarget.zoom = camera.zoom = clamp(camera.zoom || 1, MIN_ZOOM, MAX_ZOOM);
    lastCam.x = camera.x; lastCam.y = camera.y; lastCam.zoom = camera.zoom;
    zoomAnchor = null;
    userMoved = true;
  }
  function updateCamera(dt) {
    adoptExternalCamera();
    if (camEase && time > camEase.until) camEase = null;
    const k = 1 - Math.exp(-Math.max(0, dt) / (camEase ? camEase.tau : 85));
    camera.zoom += (camTarget.zoom - camera.zoom) * k;
    if (Math.abs(camTarget.zoom - camera.zoom) < 1e-4) camera.zoom = camTarget.zoom;
    if (yawPivot) {
      // the view is turning: its pivot holds the board-area centre (a zoom meanwhile zooms around it; no clamp)
      zoomAnchor = null;
      placePivot();
    } else if (zoomAnchor) {
      camera.x = zoomAnchor.wx - (zoomAnchor.sx - W / 2) / camera.zoom;
      camera.y = zoomAnchor.wy - (zoomAnchor.sy - H / 2) / camera.zoom;
      camTarget.x = zoomAnchor.wx - (zoomAnchor.sx - W / 2) / camTarget.zoom;
      camTarget.y = zoomAnchor.wy - (zoomAnchor.sy - H / 2) / camTarget.zoom;
      if (camera.zoom === camTarget.zoom) zoomAnchor = null;
    } else {
      if (scene === 'combat') clampTarget();
      camera.x += (camTarget.x - camera.x) * k;
      camera.y += (camTarget.y - camera.y) * k;
      if (Math.abs(camTarget.x - camera.x) < 0.02) camera.x = camTarget.x;
      if (Math.abs(camTarget.y - camera.y) < 0.02) camera.y = camTarget.y;
    }
    lastCam.x = camera.x; lastCam.y = camera.y; lastCam.zoom = camera.zoom;
  }
  function snapCamera() {
    camera.x = camTarget.x; camera.y = camTarget.y; camera.zoom = camTarget.zoom;
    lastCam.x = camera.x; lastCam.y = camera.y; lastCam.zoom = camera.zoom;
  }

  function currentState() {
    if (R.stateOverride) return R.stateOverride;
    const st = DD.Combat && DD.Combat.state;
    return st && st.grid ? st : null;
  }
  /** Frame context for painting a single tile/object outside the battlefield (drawTileAt / drawObjectAt). */
  function isolatedFrame(c, tile, zoom, opts) {
    const theme = opts.theme || (DD.Combat && DD.Combat.state && DD.Combat.state.theme) || 'cellar';
    const st = { theme: theme, grid: { w: 1, h: 1, tiles: [tile] }, units: [] };
    return {
      ctx: c, st: st, dt: 0, cam: { x: 0, y: 0, zoom: zoom || 1 }, zoom: zoom || 1, shake: { x: 0, y: 0 },
      lights: [], objList: [], unitDraws: [], teleRaw: [], teleBadges: [], tele: null, intentInfo: {}, showTele: false,
      gw: 1, gh: 1, tiles: [tile], ov: null, theme: theme, look: themeLook(theme), showGrid: false,
      texS: Math.max(0.6, Math.min(4, Math.ceil((zoom || 1) * (opts.dpr || DPR) * 2) / 2)),
    };
  }

  /** Minimal frame context for geometry queries (picking, tile tops): no drawing state, no shake. */
  function pickFrame(st) {
    const g = st && st.grid;
    const ok = g && g.w > 0 && g.h > 0 && Array.isArray(g.tiles);
    return {
      st: st, cam: camera, zoom: camera.zoom, shake: { x: 0, y: 0 }, theme: (st && st.theme) || 'cellar',
      gw: ok ? g.w | 0 : 0, gh: ok ? g.h | 0 : 0, tiles: ok ? normTiles(g) : [],
    };
  }

  // ======================================================================================================
  // View yaw: map rotation (rotation plan §1.11, §2.2, §4). Purely visual: game logic never sees it.
  // ======================================================================================================
  const YAW_SETTLE_S = 0.15;      // a view counts as moving this long after its last change
  const VIEW_EVT_S = 0.066;       // render:view { moving: true } at most this often
  const ROT_DEG_PER_PX = 0.35;    // rotate drag: degrees per CSS px of horizontal motion (≈ 257 px per quarter turn)
  const SNAP_DEG = 4;             // a rotate drag released this close to a classic view lands on it
  const TURN_S = 0.25;            // Q / R / Home / rotateBy: ease-in-out over this long (renderer clock, not FX speed)
  const SNAP_S = 0.12;            // a released drag eases onto the classic view it snapped to
  let yawTarget = 0;              // where the view is heading, [0, 360): the next turn() / rotateBy() starts here
  let yawAnim = null;             // { from, to (unwrapped deg), t0, dur (s), persist, fit }: a running turn animation
  let yawPivot = null;            // { gx, gy, h, sx, sy }: the ground point held on screen during a gesture (§1.11)
  let yawChangedAt = -1e9;        // renderer time (s) of the last applied yaw change
  let rotDragging = false;        // beginRotate .. endRotate
  let viewSettlePending = false;  // a change went out as moving: announce the settle exactly once
  let viewEvtAt = -1e9;
  let persistWanted = false, persistTimer = 0;
  let yawInitDone = false;
  let fitWhenStill = null;        // a fitMap asked for while the view turned: 'smooth' | 'instant', run once it stops
  let simLoop = false;            // tests: animate and settle as under the live loop, stepped by _rot.step(ms)

  /** Turns animate and settle on the renderer clock only while it ticks (the live loop, or a test's stepped clock). */
  function loopOn() { return running || simLoop; }
  /** A drag is active, an animation runs, or the yaw changed under 150 ms ago (live loop only). */
  function isViewMoving() { return rotDragging || !!yawAnim || (loopOn() && time - yawChangedAt < YAW_SETTLE_S); }
  function easeInOut(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; }
  /** The animated yaw at the current time (unwrapped, in the animation's frame), or the live yaw. */
  function animYaw() {
    const A = yawAnim;
    if (!A) return liveYaw;
    const k = A.dur > 0 ? clamp((time - A.t0) / A.dur, 0, 1) : 1;
    return A.from + (A.to - A.from) * easeInOut(k);
  }
  /** Where the view is heading, unwrapped (a running animation's end, else the live yaw). */
  function targetU() { return yawAnim ? yawAnim.to : liveYaw; }
  /** The short signed way from yaw a to yaw b, in [-180, 180). */
  function shortWay(a, b) { return ((((b - a) % 360) + 540) % 360) - 180; }

  function emitView(moving) {
    viewEvtAt = time;
    if (DD.Events) DD.Events.emit('render:view', { yaw: liveYaw, moving: moving });
  }
  function settleView() {
    viewSettlePending = false;
    emitView(false);
    if (persistWanted) { persistWanted = false; schedulePersist(); }
  }
  /** Remember the angle (settings.viewYaw, 0.1 deg) half a second after the view settles from a player gesture. */
  function schedulePersist() {
    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      persistTimer = 0;
      const v = Iso.normYaw(Math.round(liveYaw * 10) / 10);
      if (!DD.Meta || typeof DD.Meta.setSetting !== 'function' || !DD.Meta.data) return;
      if ((+settings().viewYaw || 0) !== v) DD.safe('Render: remember the view yaw', DD.Meta.setSetting, DD.Meta, ['viewYaw', v]);
    }, 500);
  }

  /**
   * §1.11: hold the ground point under the board-area centre (HUD margins aside) in place while the view turns. The
   * zoom ease and zoom anchor are settled first, so the camera follows the pivot alone.
   */
  function capturePivot() {
    yawPivot = null;
    const st = currentState();
    if (scene !== 'combat' || !st) return;
    const m = hudMargins(W, H);
    let sx = m.left + (W - m.left - m.right) / 2, sy = m.top + (H - m.top - m.bottom) / 2;
    const wp = R.screenToWorld(sx, sy), hit = R.screenToTile(sx, sy);
    let h = hit ? R.tileTop(hit.x, hit.y, true) : 0;
    let g = Iso.fromWorld(wp.x, wp.y, h);
    // off the board (empty space past an edge, or the floor behind a tall border wall): hold the board's nearest point
    // where it is on screen now instead, so a turn swings the board around its own edge, never out of view around a void
    const F = pickFrame(st);
    if (F.gw && F.gh) {
      const x = clamp(g.x, -0.5, F.gw - 0.5), y = clamp(g.y, -0.5, F.gh - 0.5);
      if (x !== g.x || y !== g.y) {
        const t = gridTile(F, clamp(Math.round(x), 0, F.gw - 1), clamp(Math.round(y), 0, F.gh - 1));
        h = t ? (t.h || 0) : 0;
        g = { x: x, y: y };
        const w = Iso.toWorld(x, y, h);
        sx = (w.x - camera.x) * camera.zoom + W / 2;
        sy = (w.y - camera.y) * camera.zoom + H / 2;
      }
    }
    zoomAnchor = null;
    camEase = null;
    camera.zoom = camTarget.zoom;
    yawPivot = { gx: g.x, gy: g.y, h: h, sx: sx, sy: sy };
  }
  /** Put the pivot back under its screen point at the current view (camera and target, no ease). */
  function placePivot() {
    const P = yawPivot;
    if (!P) return;
    const w = Iso.toWorld(P.gx, P.gy, P.h);
    camera.x = camTarget.x = w.x - (P.sx - W / 2) / camera.zoom;
    camera.y = camTarget.y = w.y - (P.sy - H / 2) / camera.zoom;
    lastCam.x = camera.x; lastCam.y = camera.y; lastCam.zoom = camera.zoom;
  }
  /**
   * Make `deg` the live yaw now (the battlefield view, the pivot, the moving / settled announcement). Applied at once, not
   * per frame, so HUD worldToScreen calls between frames see the new view. persist: a player gesture (remembered).
   */
  function applyYaw(deg, persist) {
    const y = Iso.normYaw(deg);
    if (persist) persistWanted = true;
    if (y === liveYaw) return false;
    liveYaw = y;
    if (scene === 'combat') { Iso.setYaw(y); placePivot(); }
    yawChangedAt = time;
    if (isViewMoving()) {
      viewSettlePending = true;
      if (!loopOn() || time - viewEvtAt >= VIEW_EVT_S) emitView(true);
    } else settleView();
    return true;
  }
  /**
   * Head for the unwrapped yaw toU: eased over `dur` seconds while the clock ticks on the battlefield, instant otherwise
   * (and during a rotate drag, which owns the view). A running animation is retargeted from where it is now, so a
   * double tap of R turns 180°; the gesture's pivot is kept throughout. persist: a player gesture (remembered on
   * settle). fit: fitMap once it lands. Returns the target yaw, [0, 360).
   */
  function headTo(toU, dur, persist, fit) {
    const y = Iso.normYaw(toU);
    applySceneView();
    const from = animYaw();
    if (!(dur > 0) || !loopOn() || scene !== 'combat' || rotDragging || Math.abs(toU - from) < 1e-6) {
      yawAnim = null;
      if (!yawPivot) capturePivot();
      yawTarget = y;
      applyYaw(y, persist);
      if (!rotDragging) yawPivot = null;
      if (fit) R.fitMap();
      stillNow();
      return y;
    }
    if (!yawPivot) capturePivot();
    yawAnim = { from: from, to: toU, t0: time, dur: dur, persist: !!persist || !!(yawAnim && yawAnim.persist), fit: !!fit || !!(yawAnim && yawAnim.fit) };
    yawTarget = y;
    viewSettlePending = true;
    return y;
  }
  /** Once nothing turns the view any more: run a fitMap that was asked for meanwhile. */
  function stillNow() {
    if (!fitWhenStill || yawAnim || rotDragging) return;
    const how = fitWhenStill;
    fitWhenStill = null;
    R.fitMap({ instant: how === 'instant' });
  }
  /** Per frame (before input and camera): step a turn animation; announce the settle once the view rests. */
  function updateYaw() {
    const A = yawAnim;
    if (A) {
      if (time - A.t0 >= A.dur) {
        yawAnim = null;
        applyYaw(A.to, A.persist);
        yawPivot = null;
        if (A.fit) R.fitMap();
        stillNow();
      } else applyYaw(animYaw(), A.persist);
    }
    if (viewSettlePending && !isViewMoving()) settleView();
  }
  /**
   * The starting angle: the debug param rot=<deg> (applied as is, never remembered) or the remembered
   * settings.viewYaw. Called by init (Meta is loaded by then); retried on the first live frame otherwise.
   */
  function initYaw() {
    const p = DD.params ? DD.params.rot : undefined;
    let y = null;
    if (p !== undefined && p !== null && String(p).trim() !== '' && isFinite(+p)) y = +p;
    else if (DD.Meta && DD.Meta.data) {
      const v = settings().viewYaw;
      if (v !== undefined && v !== null && v !== '' && isFinite(+v)) y = +v;
    }
    yawInitDone = y !== null || !!(DD.Meta && DD.Meta.data);
    if (y === null) return liveYaw;
    persistWanted = false;
    if (persistTimer) { clearTimeout(persistTimer); persistTimer = 0; }
    yawTarget = Iso.normYaw(y);
    applyYaw(y, false);
    return liveYaw;
  }

  // ======================================================================================================
  // Loop
  // ======================================================================================================
  let lastDpr = 1, fpsAcc = 0, fpsN = 0;

  // Combat input waits for the FX queue to drain, so one broken event (a NaN / Infinity / negative duration from
  // content, or anything still "playing" long after its duration) would freeze the fight forever. Repair those.
  const FX_STALL_MS = 6000;
  let fxStallWarned = false;
  function guardFx() {
    const F = DD.FX;
    if (!F || !Array.isArray(F.queue) || !Array.isArray(F.active)) return;
    const fix = function (e, playing) {
      if (!e || typeof e !== 'object') return;
      const bad = typeof e.ms !== 'number' || !isFinite(e.ms) || e.ms < 0;
      const stalled = playing && !e.done && isFinite(e.elapsed) && e.elapsed > Math.max(0, +e.ms || 0) + FX_STALL_MS;
      if (!bad && !stalled) return;
      if (!fxStallWarned) { fxStallWarned = true; DD.warn('DD.Render: FX "' + e.type + '" had a bad or endless duration (' + e.ms + '); finished it so the game can go on'); }
      e.ms = stalled ? e.elapsed : 300;
    };
    for (let i = 0; i < F.active.length; i++) fix(F.active[i], true);
    for (let i = 0; i < F.queue.length; i++) fix(F.queue[i], false);
  }

  /** The live view: the combat yaw on the battlefield, the classic view everywhere else (title, gallery, custom). */
  function applySceneView() { Iso.setYaw(scene === 'combat' ? liveYaw : 0); }

  function frame(dt) {
    if (!yawInitDone && running) initYaw();
    applySceneView();
    time += dt / 1000;
    updateYaw();
    if (DD.FX && typeof DD.FX.update === 'function') {
      try { guardFx(); DD.FX.update(dt); } catch (e) { renderError('DD.FX.update', e); }
    }
    const st = currentState();
    if (st && Array.isArray(st.units) && DD.FX && typeof DD.FX.busy === 'function' && !DD.FX.busy() && typeof DD.FX.syncAll === 'function') {
      DD.FX.syncAll(st.units);
    }
    if (st !== lastStateRef) {
      lastStateRef = st;
      stateVersion++;
      if (st && scene === 'combat') R.fitMap({ instant: true });
    }
    if (DD.Input && typeof DD.Input.update === 'function') {
      try { DD.Input.update(dt); } catch (e) { renderError('DD.Input.update', e); }
    }
    watchMargins();
    updateCamera(dt);
    updateAmbient(dt);
    if (canvas && (window.devicePixelRatio || 1) !== lastDpr) R.resize();
    draw(dt);
  }

  function draw(dt) {
    if (!ctx) return;
    applySceneView();
    resetBakeBudget(TEX_BUDGET_MS);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    try {
      const custom = sceneHandlers[scene];
      if (custom && typeof custom.draw === 'function') {
        drawEmptyScene(ctx);
        custom.draw(makeView(makeFrame(ctx, null, dt, camera)));
      } else if (scene === 'combat') {
        const st = currentState();
        if (st) drawCombatScene(ctx, dt, st, camera);
        else drawEmptyScene(ctx);
      } else if (scene === 'title') drawTitleScene(ctx, dt);
      else if (scene === 'gallery') drawGalleryScene(ctx, dt);
      else drawEmptyScene(ctx);
    } catch (e) {
      renderError('frame', e);
    }
  }

  // Headless Chrome (tools/shot.sh) runs on virtual time, which cannot advance while heavy canvas frames are queued
  // back to back by requestAnimationFrame: there a 10 fps timer drives the loop so screenshots always complete.
  const HEADLESS_UA = /HeadlessChrome/.test((window.navigator && navigator.userAgent) || '');
  let timerId = 0;
  function schedule() {
    if (HEADLESS_UA) timerId = window.setTimeout(function () { loop(performance.now()); }, 100);
    else rafId = requestAnimationFrame(loop);
  }
  function loop(ts) {
    if (!running) return;
    schedule();
    const dt = lastTs ? clamp(ts - lastTs, 0, 100) : 16;
    lastTs = ts;
    fpsAcc += dt; fpsN++;
    if (fpsAcc >= 500) { R.fps = Math.round(1000 * fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
    frame(dt);
  }

  function bumpState() { stateVersion++; }
  let eventsBound = false;
  function bindEvents() {
    if (eventsBound || !DD.Events) return;
    eventsBound = true;
    ['combat:changed', 'combat:start', 'combat:end', 'turn:player', 'turn:enemy', 'turn:start', 'round:start', 'unit:died', 'unit:downed',
      'windup:start', 'windup:cancel', 'initiative:rolled'].forEach(function (n) {
      DD.Events.on(n, bumpState);
    });
    DD.Events.on('combat:start', function () { lastStateRef = null; });
    window.addEventListener('resize', function () { R.resize(); });
  }

  // ======================================================================================================
  // Public API (ARCHITECTURE §7.2)
  // ======================================================================================================
  const R = (DD.Render = {
    camera: camera,
    overlay: defaultOverlay(),
    /** Test/debug: render this state instead of DD.Combat.state. */
    stateOverride: null,
    fps: 0,
    /**
     * HUD-covered screen edges in CSS px, { left, right, top, bottom } or fn(w, h) → that (null = built-in defaults).
     * fitMap / centerOn frame the board inside the rest; a change refits unless the player moved the camera.
     */
    hudMargins: null,
    /** The margins in effect for the current viewport (HUD's or defaults), e.g. to keep overlays off the panels. */
    margins: function () { return Object.assign({}, hudMargins(W, H)); },

    init: function (cv) {
      canvas = cv || document.getElementById('game');
      if (!canvas || !canvas.getContext) { DD.warn('DD.Render.init: no canvas'); canvas = null; return false; }
      ctx = canvas.getContext('2d');
      bindEvents();
      if (!yawInitDone) initYaw();
      R.resize();
      return true;
    },
    start: function () {
      if (running || !ctx || DD.headless) return;
      running = true;
      lastTs = 0;
      schedule();
    },
    stop: function () {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
      rafId = 0; timerId = 0;
    },
    isRunning: function () { return running; },
    resize: function () {
      if (!canvas) return;
      lastDpr = window.devicePixelRatio || 1;
      DPR = clamp(lastDpr, 1, 3);
      W = Math.max(1, Math.round(window.innerWidth || canvas.clientWidth || 1280));
      H = Math.max(1, Math.round(window.innerHeight || canvas.clientHeight || 720));
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      adoptExternalCamera();
      if (!userMoved && scene === 'combat') R.fitMap({ instant: true });
      // resizing clears the canvas: repaint now instead of leaving it blank until the next tick
      if (running) draw(0);
    },
    setScene: function (id) {
      id = id || 'none';
      if (id === scene) return;
      const prev = sceneHandlers[scene];
      if (prev && typeof prev.leave === 'function') DD.safe('scene leave ' + scene, prev.leave, prev);
      scene = id;
      applySceneView();
      if (id === 'combat') { lastStateRef = null; userMoved = false; }
      if (id === 'title') { titleBark.at = time + 3; titleBark.unitId = null; }
      const next = sceneHandlers[id];
      if (next && typeof next.enter === 'function') DD.safe('scene enter ' + id, next.enter, next);
    },
    getScene: function () { return scene; },
    /** Custom scenes: registerScene(id, { draw(view), enter(), leave() }). */
    registerScene: function (id, handler) { sceneHandlers[id] = handler; },

    centerOn: function (x, y, opts) {
      opts = opts || {};
      const st = currentState();
      let hgt = 0;
      if (st) {
        const F = pickFrame(st);
        const t = gridTile(F, Math.round(x), Math.round(y));
        if (t) hgt = t.h || 0;
      }
      const w = Iso.toWorld(x, y, hgt);
      const z = camTarget.zoom, m = opts.ignoreHud ? { left: 0, right: 0, top: 0, bottom: 0 } : hudMargins(W, H);
      const acx = m.left + (W - m.left - m.right) / 2, acy = m.top + (H - m.top - m.bottom) / 2;
      if (yawPivot && isFinite(x) && isFinite(y)) {
        // the view is turning around a pivot: make the tile the pivot (it stays there while the turn goes on)
        yawPivot = { gx: x, gy: y, h: hgt, sx: acx, sy: acy + 16 * camera.zoom };
        placePivot();
        zoomAnchor = null;
        camEase = null;
        userMoved = true;
        return;
      }
      camTarget.x = w.x - (acx - W / 2) / z;
      camTarget.y = w.y - 16 - (acy - H / 2) / z;
      zoomAnchor = null;
      camEase = null;
      userMoved = true;
      if (opts.instant || !running) snapCamera();
    },
    /**
     * v2: gently keep a tile (the acting unit) in view. If (x, y) — with room for a sprite above it — lies outside the
     * board area (HUD margins, inset by opts.pad of it, default 0.1), pan the least amount that brings it inside, with a
     * slow ease (opts.ms ≈ time constant, default 240). Nothing moves when it is already comfortably visible (the
     * fitted view usually shows the whole board). Returns true if the camera will move.
     */
    follow: function (x, y, opts) {
      opts = opts || {};
      const st = currentState();
      if (!st || !isFinite(x) || !isFinite(y)) return false;
      if (isViewMoving()) return false;   // it would fight the turning view's pivot
      const F = pickFrame(st);
      const t = gridTile(F, Math.round(x), Math.round(y));
      const w = Iso.toWorld(x, y, t ? (t.h || 0) : 0);
      const m = hudMargins(W, H), z = camTarget.zoom;
      const aw = Math.max(80, W - m.left - m.right), ah = Math.max(80, H - m.top - m.bottom);
      const pad = clamp(opts.pad === undefined ? 0.1 : +opts.pad || 0, 0, 0.4);
      const x0 = m.left + aw * pad, x1 = W - m.right - aw * pad;
      const y0 = m.top + ah * pad, y1 = H - m.bottom - ah * pad;
      const head = (opts.height || 56) * z;
      const sx = (w.x - camTarget.x) * z + W / 2, sy = (w.y - camTarget.y) * z + H / 2;
      let dx = 0, dy = 0;
      if (sx < x0) dx = sx - x0; else if (sx > x1) dx = sx - x1;
      if (sy - head < y0) dy = sy - head - y0; else if (sy > y1) dy = sy - y1;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
      camTarget.x += dx / z;
      camTarget.y += dy / z;
      zoomAnchor = null;
      userMoved = true;
      if (!running || opts.instant) { snapCamera(); return true; }
      const tau = Math.max(60, +opts.ms || 240);
      camEase = { tau: tau, until: time + tau * 6 / 1000 };
      return true;
    },
    fitMap: function (opts) {
      const st = currentState();
      if (!st) return false;
      if (yawAnim || rotDragging) {
        // the turning view holds its pivot on screen: fit at the angle it comes to rest at
        fitWhenStill = (opts && opts.instant) || fitWhenStill === 'instant' ? 'instant' : 'smooth';
        return true;
      }
      const f = computeFit(st, W, H);
      camTarget.x = f.x; camTarget.y = f.y; camTarget.zoom = f.zoom;
      zoomAnchor = null;
      camEase = null;
      userMoved = false;
      if ((opts && opts.instant) || !running) snapCamera();
      return true;
    },
    /** Grid (x, y[, h]) -> screen CSS px (tile top center; h defaults to the tile's ground height). No shake. */
    worldToScreen: function (x, y, h) {
      if (h === undefined || h === null) h = R.tileTop(x, y, true);
      const w = Iso.toWorld(x, y, h);
      return { x: (w.x - camera.x) * camera.zoom + W / 2, y: (w.y - camera.y) * camera.zoom + H / 2 };
    },
    /** Screen CSS px -> world px. */
    screenToWorld: function (sx, sy) {
      return { x: (sx - W / 2) / camera.zoom + camera.x, y: (sy - H / 2) / camera.zoom + camera.y };
    },
    /**
     * Frontmost tile (top face or side face) under a screen point, or null: depth groups front to back, the first
     * column (slab .. visual top) the view ray passes through (exact at any yaw, any heights).
     */
    screenToTile: function (sx, sy) {
      const st = currentState();
      if (!st) return null;
      const F = pickFrame(st);
      const p = R.screenToWorld(sx, sy);
      const o = orderOf(F), V = Iso.view();
      for (let g = o.groups.length - 1; g >= 0; g--) {
        const grp = o.groups[g];
        for (let k = 0; k < grp.length; k++) {
          const i = grp[k], t = F.tiles[i];
          if (!t) continue;
          const x = i % F.gw, y = (i - x) / F.gw;
          if (Math.abs(Iso.toWorld(x, y, 0).x - p.x) > V.hx + 1) continue;   // screen x does not depend on height
          if (Iso.rayHitsColumn(p.x, p.y, x, y, -SLAB, topLevel(F, t))) return { x: x, y: y };
        }
      }
      return null;
    },
    /** Frontmost non-dead unit whose sprite bounds contain the screen point. */
    unitAtScreen: function (sx, sy) {
      const st = currentState();
      if (!st) return null;
      const F = pickFrame(st);
      const draws = collectUnits(F);
      for (let i = draws.length - 1; i >= 0; i--) {
        const d = draws[i];
        if (d.u.dead || d.alpha < 0.3) continue;
        const p = w2s(F, d.wx, d.wy), z = F.zoom;
        const hw = (d.downed ? Math.max(18, d.mh * 0.5) : Math.max(12, d.mw * 0.55)) * z;
        const top = p.y - (d.downed ? Math.max(14, d.mw * 0.7) : d.mh) * z, bottom = p.y + 6 * z;
        if (sx >= p.x - hw && sx <= p.x + hw && sy >= top && sy <= bottom) return d.u;
      }
      return null;
    },
    /** Elevation of a tile: ground h (ground=true) or visual top including wall height. */
    tileTop: function (x, y, ground) {
      const st = currentState();
      if (!st) return 0;
      const F = pickFrame(st);
      const t = gridTile(F, Math.round(x), Math.round(y));
      if (!t) return 0;
      return ground ? (t.h || 0) : topLevel(F, t);
    },
    panBy: function (dx, dy) {
      if (yawPivot) { yawPivot.sx += dx; yawPivot.sy += dy; }   // panning while it turns moves the pivot along
      camera.x -= dx / camera.zoom; camera.y -= dy / camera.zoom;
      camTarget.x = camera.x; camTarget.y = camera.y;
      lastCam.x = camera.x; lastCam.y = camera.y;
      zoomAnchor = null;
      camEase = null;
      userMoved = true;
    },
    /** Smoothly zoom by `factor`, keeping the world point under (sx, sy) fixed (default: screen center). */
    zoomAt: function (factor, sx, sy) {
      if (!(factor > 0)) return;
      if (sx === undefined) { sx = W / 2; sy = H / 2; }
      const z = clamp(camTarget.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      if (z === camTarget.zoom) return;
      const wp = R.screenToWorld(sx, sy);
      zoomAnchor = { sx: sx, sy: sy, wx: wp.x, wy: wp.y };
      camTarget.zoom = z;
      camEase = null;
      userMoved = true;
      if (!running) {
        camera.zoom = z;
        camera.x = wp.x - (sx - W / 2) / z; camera.y = wp.y - (sy - H / 2) / z;
        camTarget.x = camera.x; camTarget.y = camera.y;
        lastCam.x = camera.x; lastCam.y = camera.y; lastCam.zoom = z;
        zoomAnchor = null;
        placePivot();   // a turning view zooms around its pivot
      }
    },
    resetOverlay: function () { R.overlay = defaultOverlay(); },
    /** Viewport size in CSS px. */
    size: function () { return { width: W, height: H, dpr: DPR }; },
    /** Run one full frame (FX update + draw) on the main canvas — tests / manual stepping. */
    drawFrame: function (dt) { frame(dt === undefined ? 16 : dt); },
    /**
     * Render into another canvas: opts { state, scene: 'combat'|'title'|'none', width, height, dpr, camera, dt, yaw }.
     * `yaw` (degrees) renders the battlefield from that view (default: the live yaw; the title is always yaw 0); the
     * live view is untouched. Returns { units, objects, lights, telegraphs, widgets, silhouettes } for the drawn frame
     * (null for empty scenes); `widgets` are the laid-out HP widget boxes { id, x0, x1, y0, y1, dy } in screen px,
     * `silhouettes` the units drawn see-through { id, geometry (occluding tiles/objects), units (ids of the units in
     * front hiding it) }, `silScale` the silhouette resolution used (0.5 while the view turns, live frames only).
     * Offscreen renders draw at full detail; `live: true` draws like a live frame (moving-view LOD, bake budget).
     */
    renderTo: function (cv, opts) {
      opts = opts || {};
      const sc = opts.scene || 'combat';
      const yaw = isFinite(+opts.yaw) && opts.yaw !== null && opts.yaw !== '' ? +opts.yaw : sc === 'combat' ? liveYaw : 0;
      const saved = { W: W, H: H, DPR: DPR, budget: texBudget, baked: frameBakeMs, lod: lodOff };
      try {
        // offscreen renders draw at full detail and bake every texture they need at once; opts.live (tests, perf
        // pages) draws like a live frame instead: the moving-view LOD and the per-frame bake budget
        lodOff = !opts.live;
        offscreen++;
        DPR = opts.dpr || 1;
        W = opts.width || Math.round(cv.width / DPR);
        H = opts.height || Math.round(cv.height / DPR);
        resetBakeBudget(opts.live ? TEX_BUDGET_MS : Infinity);
        if (cv.width !== Math.round(W * DPR)) cv.width = Math.round(W * DPR);
        if (cv.height !== Math.round(H * DPR)) cv.height = Math.round(H * DPR);
        const c = cv.getContext('2d');
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
        const F = Iso.withYaw(yaw, function () {
          if (sc === 'title') return drawTitleScene(c, opts.dt || 16);
          if (sc === 'combat') {
            const st = opts.state || currentState();
            if (st) return drawCombatScene(c, opts.dt || 16, st, opts.camera || computeFit(st, W, H));
          }
          drawEmptyScene(c);
          return null;
        });
        return F ? {
          units: F.unitDraws.length, objects: F.objList.length, lights: F.lights.length, telegraphs: F.teleRaw.length,
          // v2: drawn wind-ups (ids), their ⏳ badges, threat-shaded tiles, the inspected enemy's reach tiles
          windups: F.teleRaw.reduce(function (a, e) { return a.concat(e.list.map(function (it) { return it.id; })); }, []),
          badges: (F.teleBadges || []).map(function (b) { return { label: b.label, dmg: b.dmg, delay: b.delay, unknown: !!b.unknown }; }),
          threatTiles: F.ov ? F.ov.threatN : 0,
          reachTiles: F.ov && F.ov.reach ? F.ov.reach.reduce(function (a, v) { return a + v; }, 0) : 0,
          widgets: (F.widgetBoxes || []).map(function (b) { return Object.assign({}, b); }),
          silhouettes: (F.silhouettes || []).map(function (s) { return { id: s.id, geometry: s.geometry, units: s.units.slice() }; }),
          silScale: F.silScale === undefined ? 1 : F.silScale,
          // the 💥 markers as laid out (screen boxes, the object tile, lifted over a neighbour's widget)
          booms: (F.booms || []).map(function (b) { return Object.assign({}, b); }),
          // rules run: ⇄ rings drawn under swappable allies, allies faded by overlay.ghosts
          swapRings: F.swapRings || 0, ghosted: F.ghosted || 0,
          // h19 (QA-BIZ-2): the landing marks drawn for overlay.moves; (gus-hpbar) the selected / acting unit's head box,
          // which a front unit's HP widget rises over
          landings: F.landings || 0,
          heads: (F.focusHeads || []).map(function (h) { return { id: h.id, x0: h.x0, x1: h.x1, y0: h.y0, y1: h.y1 }; }),
          // V3: content zones drawn (E8: tiles tinted, the line's screen ends, the label's box), the ambient drawn, and
          // on the title the campfire seats ({ id: hero id, x, y } in the display order)
          zones: (F.zoneStats || []).map(function (z) { return JSON.parse(JSON.stringify(z)); }),
          ambient: { kind: ambient.kind, color: ambient.color, n: ambient.list.length,
            front: ambient.list.filter(function (p) { return p.front; }).length, notes: ambient.list.filter(function (p) { return !!p.note; }).length },
          seats: sc === 'title' && F.st && F.st.units ? F.st.units.map(function (u) { return { id: u.defId, x: u.x, y: u.y }; }) : null,
        } : null;
      } finally {
        W = saved.W; H = saved.H; DPR = saved.DPR; texBudget = saved.budget; frameBakeMs = saved.baked; lodOff = saved.lod;
        offscreen = Math.max(0, offscreen - 1);
      }
    },
    /**
     * Paint one terrain block (optionally with a surface and an object on it) into any context, top-face center at
     * (sx, sy) in that context's current units: for galleries, codex entries and tooltips. Always the classic view.
     * opts: { h = 1 (block height in levels), theme, surface: id, obj: id|instance, t, dpr }.
     */
    drawTileAt: function (c, terrainId, sx, sy, zoom, opts) {
      opts = opts || {};
      const h = opts.h === undefined ? 1 : Math.max(0, +opts.h || 0);
      const tile = { x: 0, y: 0, h: h, t: terrainId || 'stone', surface: opts.surface ? { id: opts.surface, turns: 2, data: {} } : null, obj: null, zone: null, tag: null };
      if (opts.obj) tile.obj = typeof opts.obj === 'object' ? opts.obj : { id: opts.obj, hp: 0, maxHp: 0, data: {} };
      Iso.withYaw(0, function () {
        const F = isolatedFrame(c, tile, zoom, opts);
        const top = topLevel(F, tile);
        c.save();
        c.translate(sx, sy);
        c.scale(zoom || 1, zoom || 1);
        c.translate(0, top * STEP);
        try {
          drawTile(F, c, tile);
          if (tile.obj || tile.surface) {
            const w = Iso.toWorld(0, 0, top);
            if (tile.obj) drawObject(F, c, tile, w.x, w.y);
            if (tile.surface) drawSurfaceVolume(F, c, tile, w.x, w.y);
          }
        } finally { c.restore(); }
      });
    },
    /** Paint an object (id or instance) standing at (sx, sy) with the world painters (def.draw honoured; classic view). */
    drawObjectAt: function (c, objOrId, sx, sy, zoom, opts) {
      opts = opts || {};
      const obj = typeof objOrId === 'object' && objOrId ? objOrId : { id: String(objOrId), hp: 0, maxHp: 0, data: {} };
      if (!obj.data) obj.data = {};
      const tile = { x: 0, y: 0, h: 0, t: 'stone', surface: null, obj: obj, zone: null, tag: null };
      Iso.withYaw(0, function () {
        const F = isolatedFrame(c, tile, zoom, opts);
        c.save();
        c.translate(sx, sy);
        c.scale(zoom || 1, zoom || 1);
        try { drawObject(F, c, tile, 0, 0); } finally { c.restore(); }
      });
    },
    /** Drop cached textures/styles/faces/orders (e.g. after registering terrain at runtime). */
    invalidate: function () {
      styleCache.clear(); texCache.clear(); texYaws.clear(); faceCache.clear(); glyphs.clear(); orderMemo.clear();
      silPool.clear(); silPoolBytes = 0; silKept.clear(); bodyKept.clear();
      teleCache.st = null; boundsMemo.st = null; titleState = null;
      stateVersion++;
    },

    // ---- map rotation (rotation plan §2.2). The battlefield only: title, gallery and painters stay at yaw 0. ----
    /** The live (battlefield) view yaw in degrees, [0, 360); 0 = the classic view. Positive = clockwise on screen. */
    getYaw: function () { return liveYaw; },
    /**
     * Turn the battlefield to `deg`. opts: keepFocus (default true: the ground point at the board-area centre stays
     * put), persist (default false: remember it in settings.viewYaw once the view settles), animate (default false:
     * ease there the short way over 250 ms while the loop runs; instant otherwise), instant (never animate). Emits
     * 'render:view'. Returns the target yaw.
     */
    setYaw: function (deg, opts) {
      opts = opts || {};
      if (deg === null || deg === '' || !isFinite(+deg)) return yawTarget;
      const y = Iso.normYaw(+deg);
      if (opts.animate && !opts.instant && opts.keepFocus !== false) {
        const tu = targetU();
        return headTo(tu + shortWay(tu, y), TURN_S, !!opts.persist, false);
      }
      applySceneView();
      yawAnim = null;
      if (opts.keepFocus === false) { if (!rotDragging) yawPivot = null; }
      else if (!yawPivot) capturePivot();
      yawTarget = y;
      applyYaw(y, !!opts.persist);
      if (!rotDragging) yawPivot = null;
      stillNow();
      return yawTarget;
    },
    /**
     * Turn by deltaDeg (that way round, any size) from the current target: a player gesture, remembered. Animated
     * unless opts.animate === false. Returns the target yaw.
     */
    rotateBy: function (deltaDeg, opts) {
      if (!isFinite(+deltaDeg)) return yawTarget;
      return headTo(targetU() + (+deltaDeg), opts && opts.animate === false ? 0 : TURN_S, true, false);
    },
    /**
     * Q / R: the next classic view (0 / 90 / 180 / 270) clockwise (dir > 0) or counter-clockwise (dir < 0) from the
     * current target; from within 1 deg of a classic view that is the following one. Eased over 250 ms from where the
     * view is; pressing again mid-turn goes on from the target (a double tap turns 180°). Returns the target yaw.
     */
    turn: function (dir) {
      const from = yawTarget;
      const to = dir < 0 ? 90 * Math.ceil((from - 1) / 90) - 90 : 90 * Math.floor((from + 1) / 90) + 90;
      const d = dir < 0 ? -((((from - to) % 360) + 360) % 360) : (((to - from) % 360) + 360) % 360;
      return headTo(targetU() + d, TURN_S, true, false);
    },
    /** Home / the compass: back to the classic view the short way, then fit the board. Returns 0. */
    resetView: function () {
      const tu = targetU();
      headTo(tu + shortWay(tu, 0), TURN_S, true, true);
      return 0;
    },
    /**
     * A rotate drag (DD.Input: the middle button, a horizontal wheel): begin, then horizontal CSS px deltas, then end.
     * Beginning cancels a running turn animation; the drag goes on from the animated yaw with the same pivot.
     */
    beginRotate: function () {
      if (scene !== 'combat') return false;
      applySceneView();
      yawAnim = null;
      if (!yawPivot) capturePivot();
      rotDragging = true;
      yawTarget = liveYaw;
      return true;
    },
    /** Dragging right moves the board's near edge right (turntable): yaw -= 0.35 deg per px. Returns the yaw. */
    rotateDrag: function (dxCssPx) {
      if (!rotDragging || !isFinite(+dxCssPx)) return liveYaw;
      yawTarget = Iso.normYaw(yawTarget - ROT_DEG_PER_PX * dxCssPx);
      applyYaw(yawTarget, true);
      return liveYaw;
    },
    /**
     * End a rotate drag. opts.snap (default true; settings.rotSnap === false turns it off): within 4 deg of a classic
     * view it eases there (120 ms; instant without the loop); any other angle stays exactly where it was left.
     * Returns the yaw it rests at (or is easing to).
     */
    endRotate: function (opts) {
      if (!rotDragging) return liveYaw;
      const snap = (!opts || opts.snap !== false) && settings().rotSnap !== false;
      const q = Math.round(liveYaw / 90) * 90;
      rotDragging = false;
      if (snap && yawGap(liveYaw, q) <= SNAP_DEG && yawGap(liveYaw, q) > 1e-9) return headTo(liveYaw + shortWay(liveYaw, q), SNAP_S, true, false);
      yawPivot = null;
      if (viewSettlePending && !isViewMoving()) settleView();
      stillNow();
      return liveYaw;
    },
    /** A rotate drag is active, a turn animates, or the yaw changed in the last 150 ms (render:view moving: true). */
    isViewMoving: function () { return isViewMoving(); },
    /**
     * Rotation internals for tests and perf runs: counters (warpDraws = residual / face / content-warp transforms; 0 at
     * yaw 0), cache sizes, and the painter's order of a board at the current view.
     */
    _rot: {
      stats: ROT,
      reset: function () { Object.keys(ROT).forEach(function (k) { ROT[k] = 0; }); },
      caches: function () {
        return { tex: texCache.size, texBytes: texCache.bytes, faces: faceCache.size, faceBytes: faceCache.bytes, orders: orderMemo.size,
          sil: silPool.size, silBytes: silPoolBytes, silKept: silKept.size, bodies: bodyKept.size };
      },
      order: function (gw, gh) { return depthOrder(gw, gh); },
      /** Where the next turn starts from (the live yaw unless an animation runs). */
      yawTarget: function () { return yawTarget; },
      /** Re-read rot= / settings.viewYaw as at boot (tests). */
      initYaw: initYaw,
      /** Baked top-texture yaws per terrain style: { styleKey: [yaw, …] } (sorted, distinct). */
      baked: function () {
        const out = {};
        texYaws.forEach(function (set, base) {
          const k = base.slice(0, base.indexOf('#'));
          const a = out[k] || (out[k] = []);
          set.forEach(function (y) { if (a.indexOf(y) < 0) a.push(y); });
        });
        Object.keys(out).forEach(function (k) { out[k].sort(function (a, b) { return a - b; }); });
        return out;
      },
      /** The running turn animation { from, to (unwrapped deg), dur (s) } or null. */
      anim: function () { return yawAnim ? { from: yawAnim.from, to: yawAnim.to, dur: yawAnim.dur } : null; },
      /**
       * Tests: sim(true) makes turns animate and settle as under the live loop, on a clock stepped by step(ms) (renderer
       * time + the per-frame yaw update, no drawing); sim(false) lands a running animation and settles at once.
       */
      sim: function (on) {
        simLoop = !!on;
        if (!simLoop && yawAnim) { time += yawAnim.dur; updateYaw(); }
        if (!simLoop && viewSettlePending && !isViewMoving()) settleView();
      },
      step: function (ms) { time += (+ms || 0) / 1000; applySceneView(); updateYaw(); },
      /** Tests: the per-frame check that refits when the HUD's margins or panels change (as the live loop runs it). */
      watchMargins: function () { watchMargins(); },
      /** Tests: the camera's target (where the camera eases to). */
      camTarget: function () { return { x: camTarget.x, y: camTarget.y, zoom: camTarget.zoom }; },
      /** Tests: time texture bakes with fn() (ms) instead of performance.now; null restores it. */
      clock: function (fn) { bakeClock = typeof fn === 'function' ? fn : function () { return performance.now(); }; },
    },
    /** Ids with dedicated painters (used by tests and the gallery). */
    painters: {
      terrain: Object.keys(TERRAIN),
      objects: Object.keys(OBJ).filter(function (k) { return k.indexOf('title_') !== 0; }),
      surfaces: Object.keys(SURF),
      themes: Object.keys(THEME_LOOK).filter(function (k) { return k !== 'title'; }),
      ambients: Object.keys(AMBIENT_N),
    },
    /**
     * V3: the look a theme id gets ({ bg: [top, bottom], ambient (the kind drawn, after fallbacks), ambientColor, backdrop,
     * tint }): DD.Themes' bg / ambient / ambientFallback / ambientColor / backdrop win over the renderer's fallbacks.
     */
    themeLook: function (id) {
      const l = themeLook(id);
      return { bg: l.bg.slice(), ambient: l.ambient, ambientColor: l.ambientColor, backdrop: l.backdrop, tint: l.tint };
    },
    /**
     * The title campfire's seats [[x, y], …] (a copy). h19: seat i belongs to the i-th hero of DD.UI.HERO_ORDER (else
     * HERO_ORDER); a registered hero neither lists takes the first free seat.
     */
    get TITLE_SLOTS() { return TITLE_SLOTS.map(function (s) { return s.slice(); }); },
    /** The renderer's own hero order (a copy), used when DD.UI is not loaded. */
    get HERO_ORDER() { return HERO_ORDER.slice(); },
    /** h19 (tests): a tile of the title diorama → { t: terrain, h: height, obj: object id | null }, null off it. */
    titleTile: function (x, y) {
      if (!(x >= 0 && x < 7 && y >= 0 && y < 7) || x !== Math.floor(x) || y !== Math.floor(y)) return null;
      return { t: TITLE_TMAP[TITLE_TER[y][x]], h: +TITLE_HGT[y][x], obj: TITLE_OBJ[x + ',' + y] || null };
    },
  });
})();
