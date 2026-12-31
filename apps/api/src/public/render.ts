import { FormField } from '../entities/form.entity';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(input: string): string {
  return input.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function fieldControl(field: FormField): string {
  const key = escapeAttr(field.key);
  const required = field.required ? 'required' : '';
  if (field.type === 'textarea') {
    return `<textarea id="f_${key}" name="${key}" ${required} rows="4"></textarea>`;
  }
  const inputType =
    field.type === 'email' ? 'email' : field.type === 'tel' ? 'tel' : 'text';
  return `<input id="f_${key}" name="${key}" type="${inputType}" ${required} />`;
}

function fieldRow(field: FormField): string {
  const mark = field.required ? ' <span class="req">*</span>' : '';
  return `<label class="row"><span class="lbl">${escapeHtml(field.label || field.key)}${mark}</span>${fieldControl(field)}</label>`;
}

export function buildCsp(nonce: string): string {
  return [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    `script-src 'self' 'nonce-${nonce}'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "form-action 'self'",
    "frame-src 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function buildFormPage(
  data: {
    slug: string;
    campaignName: string;
    safeHtml: string;
    fields: FormField[];
  },
  nonce: string,
): string {
  const slug = escapeHtml(data.slug);
  const title = escapeHtml(data.campaignName);
  const rows = data.fields.map(fieldRow).join('\n');
  const srcdoc = escapeAttr(data.safeHtml);
  const fieldKeys = JSON.stringify(data.fields.map((f) => f.key));

  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>${title}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #f6f7f9; color: #15171a; }
  .wrap { max-width: 640px; margin: 0 auto; padding: 24px 16px 64px; }
  .magnet { border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; background: #fff; margin-bottom: 20px; }
  .magnet iframe { width: 100%; border: 0; min-height: 360px; display: block; background: #fff; }
  .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 20px; }
  h1 { font-size: 20px; margin: 0 0 16px; }
  .row { display: block; margin-bottom: 14px; }
  .lbl { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
  .req { color: #319795; }
  input, textarea { width: 100%; padding: 10px 12px; border: 1px solid #cbd0d6; border-radius: 8px; font-size: 15px; font-family: inherit; }
  input:focus, textarea:focus { outline: 2px solid #319795; border-color: #319795; }
  button { width: 100%; padding: 12px; border: 0; border-radius: 8px; background: #319795; color: #fff; font-size: 15px; font-weight: 600; cursor: pointer; }
  button:hover { background: #2C7A7B; }
  button:disabled { opacity: .6; cursor: default; }
  .msg { margin-top: 14px; font-size: 14px; min-height: 20px; }
  .msg.ok { color: #047857; }
  .msg.err { color: #B54708; }
</style>
</head>
<body>
<div class="wrap">
  <div class="magnet">
    <iframe sandbox title="소개" srcdoc="${srcdoc}"></iframe>
  </div>
  <div class="card">
    <h1>${title}</h1>
    <form id="lead-form" novalidate>
      ${rows}
      <button type="submit" id="submit-btn">신청하기</button>
      <div class="msg" id="msg" role="status" aria-live="polite"></div>
    </form>
  </div>
</div>
<script nonce="${escapeAttr(nonce)}">
(function () {
  var slug = ${JSON.stringify(data.slug)};
  var fieldKeys = ${fieldKeys};
  var token = new URLSearchParams(location.search).get('r') || undefined;
  var VID_KEY = 'glowup_vid';
  var visitorId = localStorage.getItem(VID_KEY);
  if (!visitorId) {
    visitorId = (crypto.randomUUID ? crypto.randomUUID() : 'vid_' + Date.now() + '_' + Math.random().toString(16).slice(2));
    localStorage.setItem(VID_KEY, visitorId);
  }
  fetch('/public/forms/' + encodeURIComponent(slug) + '/visit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: token, visitorId: visitorId }),
    keepalive: true,
  }).catch(function () {});

  var form = document.getElementById('lead-form');
  var btn = document.getElementById('submit-btn');
  var msg = document.getElementById('msg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.className = 'msg';
    msg.textContent = '';
    var data = {};
    fieldKeys.forEach(function (k) {
      var el = document.getElementById('f_' + k);
      data[k] = el ? el.value : '';
    });
    btn.disabled = true;
    fetch('/public/forms/' + encodeURIComponent(slug) + '/submit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: token, visitorId: visitorId, data: data }),
    }).then(function (res) {
      return res.json().then(function (body) { return { ok: res.ok, body: body }; });
    }).then(function (r) {
      if (r.ok) {
        form.reset();
        msg.className = 'msg ok';
        msg.textContent = '신청이 접수되었습니다. 감사합니다!';
      } else {
        btn.disabled = false;
        msg.className = 'msg err';
        msg.textContent = (r.body && r.body.message) || '제출에 실패했습니다.';
      }
    }).catch(function () {
      btn.disabled = false;
      msg.className = 'msg err';
      msg.textContent = '네트워크 오류가 발생했습니다.';
    });
  });
})();
</script>
</body>
</html>`;
}
