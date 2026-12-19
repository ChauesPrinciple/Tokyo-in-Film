/* Your Name 3D test: loads PLATEAU 3D Tiles clipped around the five
   Field Sheet 04 locations. Tile host is set with ?tiles=<base url>;
   each location lives at <base>/<slug>/tileset.json. */
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var base = (params.get('tiles') || 'http://localhost:8787/your-name').replace(/\/$/, '');

  // Names and descriptions copied from Field Sheet 04.
  var LOCS = [
    { slug: 'suga-shrine-stairs', n: 1, name: 'Suga Shrine stairs, Yotsuya', ja: '須賀神社',
      desc: 'The stairs with the red handrail from the last scene.', lat: 35.685080, lon: 139.723361, heading: 216.6, pitch: -18, range: 75, ground: 57.0, target: 63.2, laser: true },
    { slug: 'yotsuya-akasaka-exit', n: 2, name: 'Yotsuya Station', ja: '四ツ谷駅',
      desc: 'The Akasaka entrance, where the date begins.', lat: 35.685226, lon: 139.729939, heading: 300, ground: 55.7 },
    { slug: 'shinanomachi-footbridge', n: 3, name: 'Shinanomachi footbridge', ja: '信濃町駅',
      desc: 'The footbridge by the South Exit, where Taki tries to call Mitsuha and the date ends.', lat: 35.679526, lon: 139.719748, heading: 20, ground: 56.5 },
    { slug: 'national-art-center', n: 4, name: 'National Art Center, Tokyo', ja: '国立新美術館',
      desc: 'The curved glass front, lobby, and café from the date.', lat: 35.665188, lon: 139.726364, heading: 330, ground: 57.5 },
    { slug: 'shintoshin-footbridge', n: 5, name: 'Shintoshin footbridge, Nishi-Shinjuku', ja: '新都心歩道橋',
      desc: 'The footbridge by the Sompo Japan building, where Taki walks.', lat: 35.693274, lon: 139.697117, heading: 0, pitch: -55, range: 230, ground: 67.0 }
  ];

  var statusEl = document.getElementById('y3d-status');
  var descEl = document.getElementById('y3d-desc');
  function status(t) { statusEl.textContent = t; }

  if (!window.Cesium) { status('3D viewer could not load.'); return; }
  var C = window.Cesium;

  var viewer = new C.Viewer('y3d-viewer', {
    baseLayer: new C.ImageryLayer(new C.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/', maximumLevel: 19 })),
    baseLayerPicker: false, geocoder: false, timeline: false, animation: false,
    homeButton: false, sceneModePicker: false, navigationHelpButton: true,
    fullscreenButton: true, infoBox: false, selectionIndicator: false
  });
  viewer.scene.globe.depthTestAgainstTerrain = false;
  viewer.scene.skyAtmosphere.show = true;

  var current = null, loading = {};
  window.y3d = { viewer: viewer, ready: {} };

  // Ground height. Each location folder may hold terrain.json + terrain.bin:
  // a grid of ground heights above the ellipsoid (the same zero PLATEAU uses),
  // built from PLATEAU's own ground model. Where a grid exists, the map is
  // raised to meet the buildings. Where it doesn't, the buildings are lowered
  // flat onto the map instead.
  var grids = {};
  var FALLBACK = 60; // metres; roughly central Tokyo's ground above the ellipsoid
  function loadGrid(loc) {
    return fetch(base + '/' + loc.slug + '/terrain.json').then(function (r) {
      if (!r.ok) throw new Error('no terrain');
      return r.json();
    }).then(function (g) {
      return fetch(base + '/' + loc.slug + '/' + g.file).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
        g.h = new Float32Array(buf);
        grids[loc.slug] = g;
      });
    }).catch(function () { /* no grid for this location */ });
  }
  function sample(lon, lat) {
    for (var k in grids) {
      var g = grids[k];
      if (lon < g.west || lon > g.east || lat < g.south || lat > g.north) continue;
      var fx = (lon - g.west) / (g.east - g.west) * (g.cols - 1);
      var fy = (g.north - lat) / (g.north - g.south) * (g.rows - 1);
      var x0 = Math.floor(fx), y0 = Math.floor(fy);
      var x1 = Math.min(x0 + 1, g.cols - 1), y1 = Math.min(y0 + 1, g.rows - 1);
      var tx = fx - x0, ty = fy - y0, h = g.h, c = g.cols;
      var a = h[y0 * c + x0], b = h[y0 * c + x1], d = h[y1 * c + x0], e = h[y1 * c + x1];
      if (!(a > -100 && b > -100 && d > -100 && e > -100)) return FALLBACK;
      return (a * (1 - tx) + b * tx) * (1 - ty) + (d * (1 - tx) + e * tx) * ty;
    }
    return FALLBACK;
  }
  var gridsReady = Promise.all(LOCS.map(loadGrid)).then(function () {
    if (!Object.keys(grids).length) return;
    var N = 33;
    viewer.terrainProvider = new C.CustomHeightmapTerrainProvider({
      width: N, height: N,
      callback: function (x, y, level) {
        var r = viewer.terrainProvider.tilingScheme.tileXYToRectangle(x, y, level);
        var out = new Float32Array(N * N);
        for (var j = 0; j < N; j++) {
          var lat = C.Math.toDegrees(r.north - (r.north - r.south) * j / (N - 1));
          for (var i = 0; i < N; i++) {
            out[j * N + i] = sample(C.Math.toDegrees(r.west + (r.east - r.west) * i / (N - 1)), lat);
          }
        }
        return out;
      }
    });
    viewer.scene.globe.depthTestAgainstTerrain = true;
  });
  window.y3d.grids = grids;

  function load(loc) {
    if (loading[loc.slug]) return loading[loc.slug];
    var url = base + '/' + loc.slug + '/tileset.json';
    loading[loc.slug] = gridsReady.then(function () {
      return C.Cesium3DTileset.fromUrl(url, { maximumScreenSpaceError: 16 });
    }).then(function (ts) {
      if (!grids[loc.slug]) {
        // No ground grid: lower the buildings flat onto the map at 0 m.
        var top = C.Cartesian3.fromDegrees(loc.lon, loc.lat, loc.ground);
        var bottom = C.Cartesian3.fromDegrees(loc.lon, loc.lat, 0);
        ts.modelMatrix = C.Matrix4.fromTranslation(C.Cartesian3.subtract(bottom, top, new C.Cartesian3()));
      }
      viewer.scene.primitives.add(ts);
      window.y3d.ready[loc.slug] = true;
      return ts;
    });
    return loading[loc.slug];
  }

  // Optional laser-scan layer (Tokyo Digital Twin aerial point cloud, CC BY 4.0),
  // only where a location folder has laser/tileset.json.
  var laser = {}, laserBtn = document.getElementById('y3d-laser');
  function setLaser(loc, on) {
    if (!loc.laser) return;
    laserBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    // The ground model sits up to 1.8 m above the real steps, so fade the map
    // while the laser scan is on, or it covers the scanned stairs.
    var globe = viewer.scene.globe;
    globe.translucency.enabled = on;
    globe.translucency.frontFaceAlpha = on ? 0.3 : 1;
    if (!laser[loc.slug]) {
      if (!on) return;
      status('Loading the laser scan...');
      laser[loc.slug] = C.Cesium3DTileset.fromUrl(base + '/' + loc.slug + '/laser/tileset.json', { maximumScreenSpaceError: 8 }).then(function (ts) {
        ts.style = new C.Cesium3DTileStyle({ pointSize: 3 });
        viewer.scene.primitives.add(ts);
        if (current === loc.slug) status('');
        return ts;
      }).catch(function (e) { status('Could not load the laser scan.'); console.error(e); });
    }
    laser[loc.slug].then(function (ts) { if (ts) ts.show = on; });
  }
  laserBtn.addEventListener('click', function () {
    var loc = LOCS.filter(function (l) { return l.slug === current; })[0];
    if (loc) setLaser(loc, laserBtn.getAttribute('aria-pressed') !== 'true');
  });
  window.y3d.laser = laser;

  // A pin on each spot, so the exact place reads even among plain blocks.
  var pins = {};
  function pin(loc) {
    pins[loc.slug] = viewer.entities.add({
      show: false,
      position: C.Cartesian3.fromDegrees(loc.lon, loc.lat, 0),
      point: { heightReference: C.HeightReference.CLAMP_TO_GROUND, pixelSize: 14, color: C.Color.RED, outlineColor: C.Color.WHITE, outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { heightReference: C.HeightReference.CLAMP_TO_GROUND, text: String(loc.n), font: '600 14px Inter, sans-serif', fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -20), disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
  }

  function show(loc, btn) {
    document.querySelectorAll('#y3d-locs button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    btn.setAttribute('aria-pressed', 'true');
    descEl.textContent = loc.n + '. ' + loc.name + ' ' + loc.ja + ': ' + loc.desc;
    current = loc.slug;
    Object.keys(pins).forEach(function (k) { pins[k].show = (k === loc.slug); });
    laserBtn.hidden = !loc.laser;
    LOCS.forEach(function (l) { if (l !== loc && laser[l.slug]) setLaser(l, false); });
    status('Loading ' + loc.name + '...');
    gridsReady.then(function () { fly(loc); });
    load(loc).then(function () {
      if (current === loc.slug) status('');
    }).catch(function (e) {
      status('Could not load the 3D buildings for ' + loc.name + '.');
      console.error(e);
    });
  }

  function fly(loc) {
    var th = grids[loc.slug] ? (loc.target || loc.ground + 10) : 10;
    var target = new C.BoundingSphere(C.Cartesian3.fromDegrees(loc.lon, loc.lat, th), 60);
    viewer.camera.flyToBoundingSphere(target, {
      offset: new C.HeadingPitchRange(C.Math.toRadians(loc.heading), C.Math.toRadians(loc.pitch || -25), loc.range || 320),
      duration: 1.5
    });
  }

  var list = document.getElementById('y3d-locs');
  LOCS.forEach(function (loc, i) {
    pin(loc);
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = loc.n + '. ' + loc.name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', function () { show(loc, b); });
    li.appendChild(b); list.appendChild(li);
    if (i === 0) setTimeout(function () { show(loc, b); }, 0);
  });
})();
