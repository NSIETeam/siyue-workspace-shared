import {api, currentBrowserToken} from './client.mjs';

const LIMIT = 1024 * 1024;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const byteLength = value => new TextEncoder().encode(value).length;
const validKey = key => typeof key === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,199}$/.test(key);

export function editableDraft(key, payload) {
  return validKey(key) && isObject(payload) && payload.id === key && typeof payload.title === 'string' &&
    Array.isArray(payload.lectures) && payload.lectures.every(lecture => isObject(lecture) &&
      validKey(lecture.id) && Array.isArray(lecture.blocks) && lecture.blocks.every(block =>
        isObject(block) && typeof block.module === 'string' && Array.isArray(block.qids) &&
        block.qids.every(q => typeof q === 'string')));
}

// Rich-text formatting only: copy allowed nodes/properties into a fresh inert fragment;
// never reuse input elements, resource URLs, event handlers or CSS declarations such as url().
export function safeMarkup(text) {
  const parsed = document.createElement('template');
  parsed.innerHTML = String(text || '');
  const out = document.createElement('div');
  const tags = new Set(['B','STRONG','I','EM','U','S','STRIKE','SUB','SUP','BR','DIV','P','SPAN','FONT']);
  const skip = new Set(['SCRIPT','STYLE','TEMPLATE','IFRAME','OBJECT','SVG','MATH','NOSCRIPT']);
  const color = /^(?:#[0-9a-f]{3,8}|rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)|[a-z]{3,20})$/i;
  function add(node, parent, depth) {
    if (depth > 40 || skip.has(node.nodeName)) return;
    if (node.nodeType === 3) { parent.append(document.createTextNode(node.textContent)); return; }
    if (node.nodeType !== 1) return;
    let output = parent;
    if (tags.has(node.nodeName)) {
      output = document.createElement(node.nodeName);
      parent.append(output);
      const colors = ['color','backgroundColor'];
      for (const name of colors) {
        const value = node.style?.[name] || (name === 'color' ? node.getAttribute('color') : '');
        if (value && color.test(value)) output.style[name] = value;
      }
      const size = node.style?.fontSize || '';
      if (/^\d{1,2}(?:\.\d{1,2})?(?:px|pt)$/.test(size)) output.style.fontSize = size;
      if (node.nodeName === 'FONT' && /^[1-7]$/.test(node.getAttribute('size') || ''))
        output.setAttribute('size', node.getAttribute('size'));
      if (/^(?:left|right|center|justify)$/.test(node.style?.textAlign || '')) output.style.textAlign = node.style.textAlign;
    }
    for (const child of node.childNodes) add(child, output, depth + 1);
  }
  for (const node of parsed.content.childNodes) add(node, out, 0);
  return out.innerHTML;
}

export function draftWriter({initial, key, request, recovery, onStatus}) {
  let rev = initial.rev, pending = null, sending = false, conflicted = false, timer;
  const status = (kind, message) => onStatus({kind, message, rev, dirty: !!pending});
  function update(payload) {
    // Capture a real snapshot; the mutable editor may change while PUT is pending.
    pending = JSON.stringify(payload);
    try { recovery({rev, text: pending}); } catch { /* in-memory + unload guard stay active */ }
    clearTimeout(timer);
    if (conflicted) return;
    status('dirty', '正在等待保存…');
    timer = setTimeout(flush, 650);
  }
  async function flush() {
    clearTimeout(timer);
    if (!pending || sending || conflicted) return;
    const content = pending;
    if (byteLength(content) > LIMIT) { status('error', '单稿超过 1 MiB，请下载保留或缩减内容。'); return; }
    sending = true;
    status('saving','正在保存单稿…');
    try {
      const response = await request({rev, payload: JSON.parse(content)});
      if (response?.rev !== rev + 1 || !editableDraft(key, response.payload))
        throw Error('未收到有效确认，请核查线上版本。');
      rev = response.rev;
      if (pending === content) pending = null;
      try { recovery(pending ? {rev, text: pending} : null); } catch {}
      status(pending ? 'dirty' : 'saved', pending ? '正在等待保存…' : '单稿已保存');
    } catch (error) {
      if ([409,401,403].includes(Number(error?.status))) {
        conflicted = true;
        status('blocked', '版本或账号已变化。已停止写入，请先下载本机副本，再重新打开。');
      } else status('error', '未确认保存；本机改动仍在，可重试或下载。');
      return; // No silent replays or migration to a different writer.
    } finally { sending = false; }
    if (pending && !conflicted) timer = setTimeout(flush, 250);
  }
  function block() {
    clearTimeout(timer);
    conflicted = true;
    status('blocked', '检测到账号变化。已停止写入。');
  }
  return {update, flush, block, dirty: () => !!pending};
}

export async function openDraftEditor({key, owner, target, mount, unmount}) {
  if (!validKey(key) || !owner) throw Error('请登录教师工作台后打开单稿。');
  const actor = await api('/me');
  if (String(actor.id) !== owner) throw Error('账号已切换，请刷新页面。');
  const token = currentBrowserToken();
  const path = '/handout-drafts/' + encodeURIComponent(key);
  const remote = await api(path);
  if (!Number.isSafeInteger(remote?.rev) || remote.rev < 1 || !editableDraft(key, remote.payload))
    throw Error('单稿不存在、已删除，或不是可供讲义编辑器打开的版本。');
  // Session scope prevents one tab from discarding another tab's working copy.
  const recoveryKey = 'tr_cloud_draft:' + owner + ':' + key;
  const recovery = value => value ? sessionStorage.setItem(recoveryKey, JSON.stringify(value)) : sessionStorage.removeItem(recoveryKey);
  let local, localPayload;
  try {
    local = JSON.parse(sessionStorage.getItem(recoveryKey) || 'null');
    if (local && Number.isSafeInteger(local.rev) && local.rev > 0 && typeof local.text === 'string' && byteLength(local.text) <= LIMIT) localPayload = JSON.parse(local.text);
    if (!editableDraft(key, localPayload)) localPayload = null;
  } catch { local = localPayload = null; }
  const content = localPayload || remote.payload;
  const banner = document.createElement('section');
  banner.className = 'row';
  banner.style.cssText = 'padding:8px 16px;gap:10px;align-items:center;flex-wrap:wrap';
  const label = document.createElement('span');
  label.setAttribute('role','status'); label.textContent = '单稿编辑 · 内容独立保存';
  const makeButton = text => {const b=document.createElement('button'); b.type='button'; b.className='btn'; b.textContent=text; return b;};
  const save = makeButton('立即保存');
  const download = makeButton('下载本机副本');
  const discard = makeButton('放弃本标签修改并重读');
  discard.hidden = true;
  save.disabled = true;
  const exit = document.createElement('a'); exit.href = 'index.html'; exit.textContent = '返回讲义库';
  banner.append(label, save, download, discard, exit);
  target.before(banner);
  const writer = draftWriter({initial:localPayload ? local : remote,key,recovery,
    request: body => {
      if (currentBrowserToken() !== token || window.Real.owner() !== owner)
        throw Object.assign(Error('账号已变化'),{status:401});
      return api(path,{method:'PUT',body});
    },
    onStatus: ({kind, message, rev, dirty}) => {
      label.textContent = `单稿 · rev ${rev} · ${message}`;
      label.dataset.state = kind;
      save.disabled = !dirty || kind === 'blocked' || kind === 'saving';
      discard.hidden = kind !== 'blocked';
    }});
  // If the old request may have committed or another tab saved, never replay over it.
  if (localPayload && local.rev !== remote.rev) writer.block();
  if (localPayload) writer.update(content);
  save.onclick = () => void writer.flush();
  download.onclick = () => {
    const href = URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}));
    const a = document.createElement('a'); a.href=href; a.download=key+'.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  };
  let leaving = false;
  discard.onclick = () => {
    if (!confirm('放弃此标签页尚未保存的修改？需要保留时请先下载本机副本。')) return;
    try { recovery(null); } catch { return; }
    leaving = true;
    location.reload();
  };
  window.addEventListener('beforeunload', event => {
    if (writer.dirty() && !leaving) { event.preventDefault(); event.returnValue = ''; }
  });
  // Session-change events also arrive from other workbench tabs.
  const stop = () => {
    writer.block();
    banner.hidden = true;
    unmount?.();
    target.replaceChildren(Object.assign(document.createElement('p'),{textContent:'登录账号已变化。请重新打开单稿。'}));
  };
  window.addEventListener('siyue:session-change', () => { if (currentBrowserToken() !== token) stop(); });
  window.addEventListener('storage', event => { if (event.key === 'siyue_web_session_change') stop(); });
  window.siyueDraftSafeMarkup = safeMarkup;
  mount(content, () => writer.update(content));
  return writer;
}
