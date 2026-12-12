(() => {
  const settings = document.currentScript.dataset;
  const counters = document.querySelectorAll('[data-visitor-count]');
  const format = new Intl.NumberFormat('zh-CN');
  const localHosts = ['localhost', '127.0.0.1', '[::1]'];
  const isPreview = localHosts.includes(location.hostname);

  function showCount(counter, count) {
    const value = counter.querySelector('[data-visitor-value]');
    const unit = counter.querySelector('[data-visitor-unit]');
    const valid = Number.isSafeInteger(count) && count >= 0;
    value.textContent = valid ? format.format(count) : '暂不可用';
    unit.hidden = !valid;
  }

  if (isPreview) {
    const example = { site_pv: 1280, page_pv: 86 };
    for (const counter of counters) {
      showCount(counter, example[counter.dataset.visitorCount]);
      counter.querySelector('[data-visitor-demo]').hidden = false;
    }
    return;
  }

  if (!counters.length || location.origin !== new URL(settings.siteUrl).origin) return;

  async function recordView() {
    const path = location.pathname.replace(/\/index\.html$/, '/');
    const url = new URL(path, location.origin);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    let counts;
    try {
      // Vercount returns the site and page totals in the same response.
      const response = await fetch(settings.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        body: JSON.stringify({ url: url.href, isNewUv: false }),
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Counter HTTP ${response.status}`);
      const payload = await response.json();
      counts = payload.status === 'success' ? payload.data : undefined;
    } catch {
      // Keep failures out of the displayed counts. Retrying could count twice.
    } finally {
      clearTimeout(timeout);
    }

    for (const counter of counters) {
      showCount(counter, counts?.[counter.dataset.visitorCount]);
    }
  }

  void recordView();
})();
