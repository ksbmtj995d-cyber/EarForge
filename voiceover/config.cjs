const { withGuidepup } = require('@guidepup/playwright');
module.exports = withGuidepup({
  testMatch: '**/journeys.spec.cjs',
  timeout: 480000,
  reporter: 'list',
  workers: 1,
  retries: 0,
  use: {browserName:'webkit', headless:false, locale:'fr-FR'},
  webServer: {command:'python3 -m http.server 8765 --bind 127.0.0.1 --directory ../application',url:'http://127.0.0.1:8765/release.json',timeout:20000}
});
