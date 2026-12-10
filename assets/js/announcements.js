/* Release notes: manifest-driven, locale-specific plain text. */
(() => {
  'use strict';
  const list = document.getElementById('announcement-list');
  const status = document.getElementById('announcement-status');
  if (!list || !status) return;

  const locales = ['zh-CN', 'en'];
  const messages = {
    loading: ['正在读取公告…', 'Loading announcements…'],
    empty: ['暂无公告', 'No announcements yet'],
    failed: ['无法读取公告，请通过 HTTP 打开 Wiki，并检查 announcements/index.json。', 'Unable to read announcements. Open the Wiki over HTTP and check announcements/index.json.'],
    partial: ['部分当前语言公告未能加载。', 'Some release notes could not be loaded in the selected language.'],
    ready: ['', ''],
  };
  const base = new URL('announcements/', document.baseURI);
  let state = 'loading';
  let records = [];
  const openVersions = new Set();
  const versionPattern = /^\d+\.\d+(?:\.\d+)?$/;
  const locale = () => document.documentElement.lang === 'en' ? 'en' : 'zh-CN';

  function render() {
    const lang = locale();
    for (const details of list.querySelectorAll('details[data-version]')) {
      if (details.open) openVersions.add(details.dataset.version);
      else openVersions.delete(details.dataset.version);
    }
    const fragment = document.createDocumentFragment();
    let missing = 0;
    for (const record of records) {
      const note = record.notes[lang];
      if (!note) { missing++; continue; }
      const details = document.createElement('details');
      details.dataset.version = record.version;
      details.open = openVersions.has(record.version);
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.textContent = note.title;
      summary.append(title);
      const body = document.createElement('div');
      body.className = 'announcement-text';
      body.lang = lang;
      body.textContent = note.body;
      details.append(summary, body);
      fragment.append(details);
    }
    list.replaceChildren(fragment);
    const message = state === 'ready' && missing ? 'partial' : state;
    status.textContent = messages[message][lang === 'en' ? 1 : 0];
    status.hidden = message === 'ready';
    if (message === 'failed') {
      const link = document.createElement('a');
      link.href = new URL('index.json', base).href;
      link.textContent = lang === 'en' ? 'Announcement index' : '公告索引';
      status.append(document.createElement('br'), link);
    }
  }

  async function read(path, kind) {
    const response = await fetch(new URL(path, base), {cache: 'no-cache'});
    if (!response.ok) throw new Error('HTTP '+response.status);
    if ((response.headers.get('content-type') || '').includes('text/html')) throw new Error('Unexpected HTML');
    return kind === 'json' ? response.json() : response.text();
  }
  async function readNote(version, lang) {
    const text = (await read(`v${version}.${lang}.txt`)).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const [title, ...lines] = text.split('\n');
    if (!title.trim() || !lines.join('\n').trim()) throw new Error('Empty release note');
    return {title: title.trim(), body: lines.join('\n').trim()};
  }
  async function load() {
    try {
      const snapshot = document.getElementById('announcement-snapshot');
      if (snapshot && !['https:', 'http:'].includes(location.protocol)) {
        records = JSON.parse(snapshot.textContent);
      } else {
        const manifest = await read('index.json', 'json');
        if (manifest.schemaVersion !== 1 || !Array.isArray(manifest.releases)) throw new Error('Invalid announcement index');
        const versions = [...new Set(manifest.releases.map(item => item.version))];
        if (versions.some(version => typeof version !== 'string' || !versionPattern.test(version))) throw new Error('Invalid release version');
        records = await Promise.all(versions.map(async version => {
          const results = await Promise.allSettled(locales.map(lang => readNote(version, lang)));
          const notes = Object.fromEntries(locales.map((lang, i) => [lang, results[i].status === 'fulfilled' ? results[i].value : null]));
          return {version, notes};
        }));
      }
      state = records.length ? 'ready' : 'empty';
    } catch (error) {
      state = 'failed';
      console.warn('Announcement loading:', error.message);
    }
    render();
  }
  new MutationObserver(render).observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  render();
  const ready = load();
  window.VanillaAnnouncements = {snapshot: async () => { await ready; return state === 'ready' ? records : null; }};
})();
