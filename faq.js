const FAQ_TRANSLIT = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'h', 'ґ': 'g', 'д': 'd', 'е': 'e',
  'є': 'ie', 'ж': 'zh', 'з': 'z', 'и': 'y', 'і': 'i', 'ї': 'i', 'й': 'i',
  'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r',
  'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch',
  'ш': 'sh', 'щ': 'shch', 'ь': '', 'ю': 'iu', 'я': 'ia',
  "'": '', 'ʼ': '', '’': '', 'ы': 'y', 'э': 'e', 'ё': 'e', 'ъ': ''
};

function faqSlugify(raw) {
  let out = '';
  for (const ch of (raw || '').toLowerCase().trim()) {
    out += FAQ_TRANSLIT[ch] !== undefined ? FAQ_TRANSLIT[ch] : ch;
  }
  return out
    .replace(/[\s_]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const faqEscHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const faqParagraphs = a => a.split(/\n+/).map(s => s.trim()).filter(Boolean);

const FAQ_TITLES = { ua: 'Питання та відповіді', ru: 'Вопросы и ответы' };

function buildFaqHtml(items, lang) {
  const L = ['<section class="faq">', `  <h2>${FAQ_TITLES[lang] || FAQ_TITLES.ua}</h2>`];
  items.forEach((it, i) => {
    const n = i + 1;
    L.push(`  <!-- ПОЧАТОК ПИТАННЯ №${n} -->`);
    L.push('  <div class="faq-item collapsible">');
    L.push(`    <h3 class="title action" data-role="title">${faqEscHtml(it.q.trim())}</h3>`);
    L.push('    <div class="content" data-role="content">');
    faqParagraphs(it.a).forEach(p => L.push(`      <p>${faqEscHtml(p)}</p>`));
    L.push('    </div>');
    L.push('  </div>');
    L.push(`  <!-- КІНЕЦЬ ПИТАННЯ №${n} -->`);
  });
  L.push('</section>');
  L.push('{{block class="Magento\\\\Framework\\\\View\\\\Element\\\\Template" template="DecimaDigital_SeoBooster::faq-js.phtml"}}');
  return L.join('\n');
}

function buildFaqJson(items) {
  const obj = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    'mainEntity': items.map(it => ({
      '@type': 'Question',
      'name': it.q.trim(),
      'acceptedAnswer': {
        '@type': 'Answer',
        'text': faqParagraphs(it.a).join(' ')
      }
    }))
  };
  return '<script type="application/ld+json">\n' + JSON.stringify(obj, null, 2) + '\n</' + 'script>';
}

function pluralPyt(n) {
  const m10 = n % 10, m100 = n % 100;
  return (m10 >= 1 && m10 <= 4 && !(m100 >= 11 && m100 <= 14)) ? 'питання' : 'питань';
}

let faqItems = [{ q: '', a: '' }, { q: '', a: '' }];

function faqFilled() {
  return faqItems.filter(it => it.q.trim() && it.a.trim());
}

function faqRender() {
  const list = $('faqList');
  list.innerHTML = faqItems.map((it, i) => `
    <div class="qa-card">
      <div class="qa-card-head">
        <span class="qa-num">Питання ${i + 1}</span>
        <div class="qa-tools">
          <button class="icon-btn" title="Вгору" onclick="faqMove(${i},-1)" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button class="icon-btn" title="Вниз" onclick="faqMove(${i},1)" ${i === faqItems.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="icon-btn danger" title="Видалити" onclick="faqRemove(${i})">✕</button>
        </div>
      </div>
      <div class="field">
        <input type="text" value="${esc(it.q)}" placeholder="Питання" oninput="faqItems[${i}].q = this.value; faqSoftUpdate()">
      </div>
      <div class="field">
        <textarea rows="3" placeholder="Відповідь. Новий рядок — окремий абзац." oninput="faqItems[${i}].a = this.value; faqSoftUpdate()">${esc(it.a)}</textarea>
      </div>
      <div class="qa-warn" id="faqWarn${i}" style="display:none">Заповни і питання, і відповідь — інакше пара не потрапить у код.</div>
    </div>
  `).join('');
  faqSoftUpdate();
}

function faqSoftUpdate() {
  const n = faqFilled().length;
  $('faqCountDesc').textContent = `${n} ${pluralPyt(n)} у коді`;
  faqItems.forEach((it, i) => {
    const w = $(`faqWarn${i}`);
    if (!w) return;
    const half = (it.q.trim() ? 1 : 0) + (it.a.trim() ? 1 : 0) === 1;
    w.style.display = half ? '' : 'none';
  });
}

function faqAdd() {
  faqItems.push({ q: '', a: '' });
  faqRender();
}

function faqRemove(i) {
  faqItems.splice(i, 1);
  if (!faqItems.length) faqItems.push({ q: '', a: '' });
  faqRender();
}

function faqMove(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= faqItems.length) return;
  [faqItems[i], faqItems[j]] = [faqItems[j], faqItems[i]];
  faqRender();
}

function toggleFaqImport() {
  const p = $('faqImportPanel');
  p.style.display = p.style.display === 'none' ? '' : 'none';
}

function faqImport(mode) {
  const text = $('faqImportText').value;
  const parsed = text
    .split(/\n\s*\n+/)
    .map(b => b.trim())
    .filter(Boolean)
    .map(b => {
      const ls = b.split('\n').map(s => s.trim()).filter(Boolean);
      const q = (ls[0] || '').replace(/^(\d+[\.\)]\s*|[QqПп]:\s*)/, '');
      const a = ls.slice(1).map(s => s.replace(/^[AaВв]:\s*/, '')).join('\n');
      return { q, a };
    })
    .filter(x => x.q);
  if (!parsed.length) return;
  faqItems = mode === 'replace'
    ? parsed
    : [...faqItems.filter(it => it.q.trim() || it.a.trim()), ...parsed];
  $('faqImportText').value = '';
  toggleFaqImport();
  faqRender();
}

function faqNameInput() {
  const slug = faqSlugify(g('faqName'));
  const idH = slug ? slug + '-faq-html' : '…-faq-html';
  const idJ = slug ? slug + '-faq-json' : '…-faq-json';
  $('faqIdHtml').textContent = idH;
  $('faqIdJson').textContent = idJ;
  $('faqOutIdHtml').textContent = idH;
  $('faqOutIdJson').textContent = idJ;
}

function copyFaqId(kind) {
  const slug = faqSlugify(g('faqName'));
  if (!slug) return;
  const btn = $(kind === 'html' ? 'faqIdHtmlBtn' : 'faqIdJsonBtn');
  navigator.clipboard.writeText(`${slug}-faq-${kind}`).then(() => flashBtn(btn));
}

function toggleFaqOutput() {
  $('faqOutputSection').classList.toggle('collapsed');
}

function faqGenerate() {
  const filled = faqFilled();
  const status = $('faqStatusMsg');
  if (!filled.length) {
    status.textContent = 'Додай хоча б одну повну пару «питання + відповідь»';
    setTimeout(() => { status.textContent = ''; }, 3000);
    return;
  }
  const slug = faqSlugify(g('faqName'));
  const html = buildFaqHtml(filled);
  const json = buildFaqJson(filled);
  setFaqOutputs(html, json);
  status.textContent = !slug
    ? 'Не забудь назву сторінки — вона дає identifier блоків'
    : filled.length === 1
      ? 'Для FAQ-розмітки краще щонайменше 2 питання'
      : 'Готово до вставки в CMS';
  setTimeout(() => { status.textContent = ''; }, 4000);
  saveFaqGeneration(g('faqName').trim() || 'FAQ без назви', slug, html, json);
}

function setFaqOutputs(html, json) {
  const oH = $('faqOutputHtml');
  const oJ = $('faqOutputJson');
  oH.textContent = html;
  oH.classList.remove('output-empty');
  oJ.textContent = json;
  oJ.classList.remove('output-empty');
  const section = $('faqOutputSection');
  section.classList.remove('collapsed');
  section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function copyFaqCode(kind) {
  const el = $(kind === 'html' ? 'faqOutputHtml' : 'faqOutputJson');
  const btn = $(kind === 'html' ? 'faqCopyHtmlBtn' : 'faqCopyJsonBtn');
  if (el.classList.contains('output-empty')) return;
  navigator.clipboard.writeText(el.textContent).then(() => flashBtn(btn, '✓'));
}

function saveFaqGeneration(name, slug, html, json) {
  const history = JSON.parse(localStorage.getItem('faqHistory') || '[]');
  history.unshift({
    name,
    slug,
    html,
    json,
    time: new Date().toLocaleTimeString('uk', { hour: '2-digit', minute: '2-digit' })
  });
  if (history.length > 5) history.length = 5;
  localStorage.setItem('faqHistory', JSON.stringify(history));
  renderFaqHistory();
}

function renderFaqHistory() {
  const history = JSON.parse(localStorage.getItem('faqHistory') || '[]');
  const section = $('faqHistorySection');
  const list = $('faqHistoryList');
  if (!history.length) { section.style.display = 'none'; return; }
  section.style.display = '';
  list.innerHTML = history.map((e, i) => `
    <div class="history-item">
      <div class="history-item-info" onclick="loadFaqHistoryItem(${i})" title="Завантажити у вивід">
        <span class="history-item-name">${esc(e.name)}</span>
        <span class="history-item-time">${e.time}</span>
      </div>
      <button class="copy-btn copy-btn-sm" id="faqHCopyH${i}" onclick="copyFaqHistoryItem(${i},'html')">HTML</button>
      <button class="copy-btn copy-btn-sm" id="faqHCopyJ${i}" onclick="copyFaqHistoryItem(${i},'json')">JSON</button>
    </div>
  `).join('');
}

function loadFaqHistoryItem(i) {
  const history = JSON.parse(localStorage.getItem('faqHistory') || '[]');
  if (!history[i]) return;
  const e = history[i];
  if (e.slug) {
    $('faqOutIdHtml').textContent = e.slug + '-faq-html';
    $('faqOutIdJson').textContent = e.slug + '-faq-json';
  }
  setFaqOutputs(e.html, e.json);
}

function copyFaqHistoryItem(i, kind) {
  const history = JSON.parse(localStorage.getItem('faqHistory') || '[]');
  if (!history[i]) return;
  const btn = $((kind === 'html' ? 'faqHCopyH' : 'faqHCopyJ') + i);
  navigator.clipboard.writeText(history[i][kind]).then(() => flashBtn(btn, '✓'));
}

function clearFaqHistory() {
  localStorage.removeItem('faqHistory');
  renderFaqHistory();
}

const FB_STORE = { ua: 'Ukrainian', ru: 'Russian' };
const FB_MAMMOTH = 'https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js';
let fbPages = [];

function faqSetMode(mode) {
  const batch = mode === 'batch';
  $('faqOne').hidden = batch;
  $('faqBatch').hidden = !batch;
  document.querySelectorAll('#faqModeSeg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.fm === mode));
  localStorage.setItem('faqMode', mode);
}

const fbPlain = s => s.replace(/\*\*|__/g, '').replace(/\s+/g, ' ').trim();

function fbTokensFromMd(text) {
  const out = [];
  let buf = [];
  const flush = () => {
    if (!buf.length) return;
    const raw = buf.join(' ');
    const link = raw.match(/\]\((https?:\/\/[^)\s]+)\)/) || raw.match(/https?:\/\/[^\s)]+/);
    out.push({ h: 0, text: fbPlain(raw.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')), href: link ? (link[1] || link[0]) : '' });
    buf = [];
  };
  text.replace(/\r/g, '').split('\n').forEach(line => {
    const m = line.match(/^\s*(#{1,6})\s+(.*)$/);
    if (m) {
      flush();
      out.push({ h: m[1].length, text: fbPlain(m[2].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')), href: '' });
    } else if (line.trim()) {
      buf.push(line.trim().replace(/^[-*]\s+/, ''));
    } else {
      flush();
    }
  });
  flush();
  return out;
}

function fbTokensFromHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = [];
  doc.body.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li').forEach(el => {
    const text = fbPlain(el.textContent || '');
    if (!text) return;
    const a = el.querySelector('a[href^="http"]');
    const h = /^H\d$/.test(el.tagName) ? +el.tagName[1] : 0;
    out.push({ h, text, href: a ? a.getAttribute('href') : '' });
  });
  return out;
}

function fbLangOf(tok) {
  const m = tok.text.match(/^(UA|RU|УКР|РУС)\b\s*(?:[·:|\-–—]\s*(.*))?$/i);
  if (!m) return null;
  const rest = (m[2] || '').trim();
  const url = tok.href || (rest.match(/https?:\/\/\S+/) || [''])[0];
  if (rest && !url) return null;
  return { lang: /^(RU|РУС)/i.test(m[1]) ? 'ru' : 'ua', url };
}

function fbBuild(tokens) {
  const levels = {};
  tokens.forEach((t, i) => {
    if (!t.h || fbLangOf(t)) return;
    const next = tokens[i + 1];
    if (next && fbLangOf(next)) levels[t.h] = (levels[t.h] || 0) + 1;
  });
  const catLevel = +(Object.keys(levels).sort((a, b) => levels[b] - levels[a])[0] || 3);
  const pages = [];
  let group = '', cat = '', page = null, q = null;
  tokens.forEach(t => {
    const lang = fbLangOf(t);
    if (lang) {
      if (!cat) return;
      const names = cat.split(/\s+\/\s+/);
      page = { group, ua: names[0], ru: names[1] || names[0], lang: lang.lang, url: lang.url, items: [], done: {} };
      pages.push(page);
      q = null;
      return;
    }
    if (t.h && t.h < catLevel) { group = t.text; cat = ''; page = null; q = null; return; }
    if (t.h === catLevel) { cat = t.text; page = null; q = null; return; }
    if (!page) return;
    if (t.h) { q = { q: t.text, a: [] }; page.items.push(q); return; }
    if (q) q.a.push(t.text);
  });
  pages.forEach(p => {
    p.items = p.items.map(it => ({ q: it.q, a: it.a.join('\n') })).filter(it => it.q && it.a);
    p.base = faqSlugify(p.ua);
  });
  return pages;
}

function fbLoadMammoth() {
  if (window.mammoth) return Promise.resolve(window.mammoth);
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = FB_MAMMOTH;
    s.onload = () => res(window.mammoth);
    s.onerror = () => rej(new Error('mammoth'));
    document.head.appendChild(s);
  });
}

function fbStatus(msg) {
  const el = $('fbStatusMsg');
  el.textContent = msg;
  if (msg) setTimeout(() => { if (el.textContent === msg) el.textContent = ''; }, 5000);
}

async function fbFile(input) {
  const f = input.files[0];
  input.value = '';
  if (!f) return;
  try {
    if (/\.docx$/i.test(f.name)) {
      fbStatus('Читаю .docx…');
      const m = await fbLoadMammoth();
      const r = await m.convertToHtml({ arrayBuffer: await f.arrayBuffer() });
      fbApply(fbTokensFromHtml(r.value), f.name);
    } else {
      fbApply(fbTokensFromMd(await f.text()), f.name);
    }
  } catch (e) {
    fbStatus('Не вдалося прочитати файл');
  }
}

function fbParseText() {
  const text = $('fbText').value;
  if (!text.trim()) return fbStatus('Встав текст документа');
  const tokens = /<h[1-6][\s>]/i.test(text) ? fbTokensFromHtml(text) : fbTokensFromMd(text);
  fbApply(tokens, 'вставка');
}

function fbApply(tokens, src) {
  const pages = fbBuild(tokens);
  if (!pages.length) return fbStatus('Не знайшов жодної категорії з позначкою UA / RU');
  fbPages = pages;
  fbSave();
  fbRender();
  $('fbText').value = '';
  fbStatus(`${src}: ${pages.length} сторінок`);
}

function fbSave() {
  localStorage.setItem('faqBatch', JSON.stringify(fbPages));
}

function fbTitle(p, kind) {
  return `[${p.lang.toUpperCase()}] ${p.ua} ${kind.toUpperCase()}`;
}

function fbId(p, kind) {
  return `${p.base || '…'}-faq-${kind}`;
}

function fbCode(p, kind) {
  return kind === 'html' ? buildFaqHtml(p.items, p.lang) : buildFaqJson(p.items);
}

function fbDupKeys() {
  const seen = {}, dup = new Set();
  fbPages.forEach(p => {
    const k = p.lang + ':' + p.base;
    if (seen[k]) dup.add(k);
    seen[k] = 1;
  });
  return dup;
}

function fbRender() {
  const list = $('fbList');
  const wrap = $('fbResult');
  if (!fbPages.length) { wrap.hidden = true; list.innerHTML = ''; return; }
  wrap.hidden = false;
  const dup = fbDupKeys();
  let group = null;
  list.innerHTML = fbPages.map((p, i) => {
    let head = '';
    if (p.group !== group) {
      group = p.group;
      head = group ? `<div class="fb-group">${esc(group)}</div>` : '';
    }
    if (!p.items.length) {
      return head + `
        <div class="fb-card fb-empty">
          <div class="fb-head">
            <span class="fb-lang">${p.lang.toUpperCase()}</span>
            <span class="fb-name">${esc(p.lang === 'ru' ? p.ru : p.ua)}</span>
            <span class="fb-meta">FAQ у документі немає</span>
          </div>
        </div>`;
    }
    const n = p.items.length;
    const warns = [];
    if (dup.has(p.lang + ':' + p.base)) warns.push('identifier повторюється');
    if (n === 1) warns.push('лише 1 питання');
    const allDone = p.done.html && p.done.json;
    const block = kind => `
      <div class="fb-block${p.done[kind] ? ' is-done' : ''}">
        <span class="fb-kind">${kind.toUpperCase()}</span>
        <div class="id-chip fb-chip"><code>${esc(fbTitle(p, kind))}</code><button class="copy-btn copy-btn-sm" data-fb="title" data-i="${i}" data-k="${kind}">Назва</button></div>
        <div class="id-chip fb-chip"><code>${esc(fbId(p, kind))}</code><button class="copy-btn copy-btn-sm" data-fb="id" data-i="${i}" data-k="${kind}">ID</button></div>
        <button class="gen-btn gen-btn-sm" data-fb="code" data-i="${i}" data-k="${kind}">Код</button>
        <label class="toggle-label fb-check"><input type="checkbox" data-fb="done" data-i="${i}" data-k="${kind}" ${p.done[kind] ? 'checked' : ''}> створено</label>
      </div>`;
    return head + `
      <div class="fb-card${allDone ? ' done' : ''}">
        <div class="fb-head">
          <span class="fb-lang">${p.lang.toUpperCase()}</span>
          <span class="fb-name">${esc(p.lang === 'ru' ? p.ru : p.ua)}</span>
          <span class="fb-meta">${n} ${pluralPyt(n)} · Store View: ${FB_STORE[p.lang]}</span>
          ${warns.map(w => `<span class="warn-pill">${w}</span>`).join('')}
          <div class="spacer"></div>
          ${p.url ? `<a class="link-btn" href="${esc(p.url)}" target="_blank" rel="noopener">сторінка ↗</a>` : ''}
        </div>
        <div class="fb-base">
          <label>Основа identifier</label>
          <input type="text" value="${esc(p.base)}" data-fb="base" data-i="${i}">
        </div>
        ${block('html')}
        ${block('json')}
      </div>`;
  }).join('');
  fbStats();
}

function fbStats() {
  const live = fbPages.filter(p => p.items.length);
  const total = live.length * 2;
  const done = live.reduce((s, p) => s + (p.done.html ? 1 : 0) + (p.done.json ? 1 : 0), 0);
  $('fbStats').textContent = `${live.length} сторінок · ${done} з ${total} блоків створено`;
}

function fbClick(e) {
  const btn = e.target.closest('button[data-fb]');
  if (!btn) return;
  const p = fbPages[+btn.dataset.i];
  const kind = btn.dataset.k;
  const text = btn.dataset.fb === 'title' ? fbTitle(p, kind)
    : btn.dataset.fb === 'id' ? fbId(p, kind)
      : fbCode(p, kind);
  navigator.clipboard.writeText(text).then(() => flashBtn(btn, '✓'));
}

function fbChange(e) {
  const el = e.target;
  if (!el.dataset || !el.dataset.fb) return;
  const p = fbPages[+el.dataset.i];
  if (el.dataset.fb === 'done') {
    p.done[el.dataset.k] = el.checked;
    fbSave();
    fbRender();
  } else if (el.dataset.fb === 'base') {
    const base = faqSlugify(el.value);
    fbPages.forEach(x => { if (x.group === p.group && x.ua === p.ua) x.base = base; });
    fbSave();
    fbRender();
  }
}

function fbResetDone() {
  fbPages.forEach(p => { p.done = {}; });
  fbSave();
  fbRender();
}

function fbClear() {
  fbPages = [];
  localStorage.removeItem('faqBatch');
  fbRender();
}

function fbDownload() {
  const parts = fbPages.filter(p => p.items.length).map(p => ['html', 'json'].map(k =>
    `${fbTitle(p, k)}\n${fbId(p, k)}\nStore View: ${FB_STORE[p.lang]}\n\n${fbCode(p, k)}`
  ).join('\n\n' + '-'.repeat(40) + '\n\n'));
  download(new Blob([parts.join('\n\n' + '='.repeat(60) + '\n\n')], { type: 'text/plain;charset=utf-8' }), 'faq-blocks.txt');
}

function fbInit() {
  try { fbPages = JSON.parse(localStorage.getItem('faqBatch') || '[]'); } catch (e) { fbPages = []; }
  $('fbList').addEventListener('click', fbClick);
  $('fbList').addEventListener('change', fbChange);
  fbRender();
  faqSetMode(localStorage.getItem('faqMode') === 'batch' ? 'batch' : 'one');
}

faqRender();
renderFaqHistory();
faqNameInput();
fbInit();
