import runtimeSource from './runtime.js?raw';

// Builds a single self-contained HTML page that plays an experience. Three.js
// loads from a public CDN at the same version the app uses, so the page works on
// any web host, on Meta Quest and on phones.

const THREE_VERSION = '0.171.0';

function escapeHtml(s) {
  return String(s || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

export function buildExperienceHtml(scene) {
  const title = escapeHtml(scene.title || 'StoryScape experience');
  // JSON inside <script> must not be able to close the tag.
  const data = JSON.stringify(scene).replace(/</g, '\\u003c');
  const runtime = runtimeSource.replace(/^export\s+(?=(const|function|let|class)\b)/gm, '');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>${title}</title>
<meta name="description" content="${escapeHtml(scene.intro || 'A 3D and VR experience made with StoryScape.')}" />
<style>
  html, body { margin: 0; height: 100%; background: #000; overflow: hidden; }
  #app { position: fixed; inset: 0; }
  .made-with { position: fixed; right: 10px; bottom: 6px; font: 11px system-ui, sans-serif; color: #fff8; z-index: 5; }
</style>
<script type="importmap">
{ "imports": {
  "three": "https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/build/three.module.js",
  "three/examples/jsm/": "https://cdn.jsdelivr.net/npm/three@${THREE_VERSION}/examples/jsm/"
} }
</script>
</head>
<body>
<div id="app"></div>
<div class="made-with">Made with StoryScape</div>
<script type="application/json" id="scene-data">${data}</script>
<script type="module">
${runtime}
runExperience(document.getElementById('app'), JSON.parse(document.getElementById('scene-data').textContent));
</script>
</body>
</html>
`;
}
