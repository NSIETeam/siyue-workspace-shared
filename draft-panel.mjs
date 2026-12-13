import {createHandoutDraftImporter} from './handout-drafts.mjs';
import {api} from './client.mjs';

// Explicit migration pilot: preserve the normal editor and its legacy workspace sync.
export function mountDraftPanel(target, store, owner) {
  if (!target || !owner || document.getElementById('draft-pilot')) return;
  const importer = createHandoutDraftImporter();
  const el = (tag, text) => {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  };
  const open = el('button','单稿备份');
  open.className = 'link-btn';
  open.id = 'draft-pilot';
  const dialog = document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','draft-pilot-title');
  dialog.style.cssText = 'width:min(90vw,440px);padding:24px;border:1px solid #ddd;border-radius:12px;margin:auto';
  const title = el('h2','备份一份讲义到我的草稿');
  title.id = 'draft-pilot-title';
  const choice = document.createElement('select');
  choice.setAttribute('aria-label','选择本机讲义');
  choice.style.cssText = 'width:100%;margin:14px 0';
  const status = el('p','');
  status.setAttribute('role','status');
  const save = el('button','确认备份');
  save.className = 'btn btn-primary';
  const close = el('button','关闭');
  close.className = 'btn';
  dialog.append(title,el('p','仅备份所选讲义的结构、改写和题目引用，不复制个人题库或全局设置。已有备份不会被覆盖，备份后仍按原方式编辑和同步。'),choice,status,save,close);
  target.before(open);
  document.body.append(dialog);
  const browse = el('button','打开云端单稿');
  browse.type = 'button';
  browse.className = 'link-btn';
  open.before(browse);
  const listDialog = document.createElement('dialog');
  listDialog.style.cssText = dialog.style.cssText;
  listDialog.setAttribute('aria-label','我的云端单稿');
  const hint = el('p','云端单稿使用独立版本，不回写原工作区。');
  const list = el('ul','');
  const notice = el('p','');
  notice.setAttribute('role','status');
  const next = el('button','下一页');
  const done = el('button','关闭');
  listDialog.append(el('h2','我的云端单稿'),hint,list,notice,next,done);
  document.body.append(listDialog);
  let cursor, listAttempt=0;
  async function loadList() {
    const attempt=++listAttempt;
    next.disabled=true;
    notice.textContent='读取中…';
    try {
      const actor = await api('/me');
      if (String(actor.id) !== owner) throw Error('账号已切换，请刷新页面');
      const rows = await api('/handout-drafts?limit=10'+(cursor ? '&after='+encodeURIComponent(cursor) : ''));
      if (attempt!==listAttempt) return;
      if (!Array.isArray(rows)) throw Error('草稿列表响应无效');
      let count=0;
      for (const item of rows) {
        if (!item.payload || item.payload.id !== item.key || !Array.isArray(item.payload.lectures)) continue;
        const a=el('a',item.payload.title || item.key);
        a.href = 'editor.html?draft='+encodeURIComponent(item.key);
        const li=el('li',''); li.append(a); list.append(li);
        count++;
      }
      cursor=rows.at(-1)?.key;
      next.disabled=rows.length!==10;
      notice.textContent=count ? '' : '本页没有可编辑讲义。';
    } catch(e) { if(attempt===listAttempt) { notice.textContent=e.message; next.disabled=false; } }
  }
  browse.onclick=()=>{ cursor=null; list.replaceChildren(); listDialog.showModal(); void loadList(); };
  next.onclick=()=>void loadList();
  done.onclick=()=>listDialog.close();
  listDialog.onclose=()=>{ listAttempt++; list.replaceChildren(); };
  let selected, generation = 0;
  const messages = {conflict:'此讲义已备份，未覆盖现有版本。',deleted:'此讲义曾被删除，未重新创建。',imported:'已备份，原稿未改动。'};
  open.onclick = () => {
    choice.replaceChildren(new Option('请选择一份本机讲义',''));
    for (const h of store.handouts()) choice.add(new Option(h.title || h.id,h.id));
    choice.disabled = false;
    save.disabled = true;
    status.textContent = '';
    selected = null;
    dialog.showModal();
  };
  close.onclick = () => dialog.close();
  dialog.onclose = () => { generation++; selected=null; };
  choice.onchange = async () => {
    const attempt = ++generation;
    save.disabled = true;
    selected = null;
    status.textContent = '';
    if (!choice.value) return;
    try {
      const actor = await api('/me');
      if (attempt !== generation) return;
      if (actor.id !== owner) throw Error('登录账号已变化，请刷新页面');
      const draft = await importer.preview(store.handout(choice.value));
      if (attempt !== generation) return;
      if (draft.status !== 'ready') { status.textContent = messages[draft.status]; return; }
      selected = draft;
      status.textContent = `${actor.name} · ${draft.payload.title || draft.key} · ${draft.payload.lectures?.length || 0} 讲，确认备份此版本？`;
      save.disabled = false;
    } catch (error) { if (attempt===generation) status.textContent = error.message; }
  };
  save.onclick = async () => {
    if (save.disabled || !selected) return;
    const attempt = generation;
    save.disabled = choice.disabled = true;
    try {
      const result = await importer.confirm(selected);
      if (attempt===generation) status.textContent = messages[result.status];
    } catch (error) {
      if (attempt===generation) { status.textContent = error.message; save.disabled=false; }
    } finally { if (attempt===generation) choice.disabled=false; }
  };
}
