import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Each build gets an id, written to version.json and baked into index.html. When the page opens (or its tab
// comes back into view) it fetches version.json uncached; if a newer build is live, it reloads once with a
// ?v= cache-buster, so people with an old copy saved in their browser always get the latest version.
const BUILD_ID = Date.now().toString(36);
const freshness = {
  name: 'freshness-check',
  apply: 'build',
  transformIndexHtml: html => html.replace('</head>', `<script>
(function () {
  var id = '${BUILD_ID}', url = new URL(location.href);
  if (url.searchParams.has('v')) { url.searchParams.delete('v'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
  function check() {
    fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (v) {
      if (!v || v.id === id || sessionStorage.getItem('reloaded-' + v.id)) return;
      sessionStorage.setItem('reloaded-' + v.id, '1');
      url.searchParams.set('v', v.id);
      location.replace(url.href);
    }).catch(function () {});
  }
  check();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
</script>
</head>`),
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD_ID }) }); }
};

// base: './' lets the built site run from any folder or GitHub Pages path.
export default defineConfig({
  plugins: [react(), freshness],
  base: './',
  css: { preprocessorOptions: { scss: { api: 'modern-compiler', quietDeps: true, silenceDeprecations: ['legacy-js-api', 'import'] } } }
});
