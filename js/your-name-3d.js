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
      desc: 'The stairs with the red handrail from the last scene.', lat: 35.685080, lon: 139.723361, heading: 200, range: 160, ground: 57.0 },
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

  function load(loc) {
    if (loading[loc.slug]) return loading[loc.slug];
    var url = base + '/' + loc.slug + '/tileset.json';
    loading[loc.slug] = C.Cesium3DTileset.fromUrl(url, { maximumScreenSpaceError: 16 }).then(function (ts) {
      // PLATEAU heights are above the ellipsoid (ground here is about 56-67 m).
      // With no terrain the map sits at 0 m, so lower the buildings onto it.
      var top = C.Cartesian3.fromDegrees(loc.lon, loc.lat, loc.ground);
      var bottom = C.Cartesian3.fromDegrees(loc.lon, loc.lat, 0);
      ts.modelMatrix = C.Matrix4.fromTranslation(C.Cartesian3.subtract(bottom, top, new C.Cartesian3()));
      viewer.scene.primitives.add(ts);
      window.y3d.ready[loc.slug] = true;
      return ts;
    });
    return loading[loc.slug];
  }

  // A pin on each spot, so the exact place reads even among plain blocks.
  var pins = {};
  function pin(loc) {
    pins[loc.slug] = viewer.entities.add({
      show: false,
      position: C.Cartesian3.fromDegrees(loc.lon, loc.lat, 0),
      point: { pixelSize: 14, color: C.Color.RED, outlineColor: C.Color.WHITE, outlineWidth: 3, disableDepthTestDistance: Number.POSITIVE_INFINITY },
      label: { text: String(loc.n), font: '600 14px Inter, sans-serif', fillColor: C.Color.WHITE, outlineColor: C.Color.BLACK, outlineWidth: 3,
        style: C.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new C.Cartesian2(0, -20), disableDepthTestDistance: Number.POSITIVE_INFINITY }
    });
  }

  function show(loc, btn) {
    document.querySelectorAll('#y3d-locs button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    btn.setAttribute('aria-pressed', 'true');
    descEl.textContent = loc.n + '. ' + loc.name + ' ' + loc.ja + ': ' + loc.desc;
    current = loc.slug;
    Object.keys(pins).forEach(function (k) { pins[k].show = (k === loc.slug); });
    status('Loading ' + loc.name + '...');
    var target = new C.BoundingSphere(C.Cartesian3.fromDegrees(loc.lon, loc.lat, 10), 60);
    viewer.camera.flyToBoundingSphere(target, {
      offset: new C.HeadingPitchRange(C.Math.toRadians(loc.heading), C.Math.toRadians(loc.pitch || -25), loc.range || 320),
      duration: 1.5
    });
    load(loc).then(function () {
      if (current === loc.slug) status('');
    }).catch(function (e) {
      status('Could not load the 3D buildings for ' + loc.name + '.');
      console.error(e);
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
