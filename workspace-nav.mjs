/** 跨模块导航。直接以 type="module" 引入即可；也可调用 mountWorkspaceNav。 */
export const WORKSPACE_LINKS = Object.freeze([
  Object.freeze({id: 'home', label: '首页', href: '/workspace.html'}),
  Object.freeze({id: 'teaching', label: '教研', href: '/miniapp/workbench-next/'}),
  Object.freeze({id: 'diagnostics', label: '诊断', href: '/diagnostics/'}),
  Object.freeze({id: 'printing', label: '错题打印', href: '/miniapp/workbench/#home'}),
  Object.freeze({id: 'handouts', label: '我的讲义', href: '/miniapp/workbench/#my-handouts'})
]);

export function currentWorkspaceModule(location) {
  const path = location?.pathname || '';
  if (path === '/workspace.html' || path === '/workspace') return 'home';
  if (path === '/miniapp/workbench-next' || path.startsWith('/miniapp/workbench-next/')) return 'teaching';
  if (path === '/diagnostics' || path.startsWith('/diagnostics/')) return 'diagnostics';
  if (path === '/miniapp/workbench' || path.startsWith('/miniapp/workbench/')) {
    const route = (location.hash || '').slice(1).split('?')[0];
    return route === 'my-handouts' ? 'handouts' : 'printing';
  }
  return null;
}

// 报告分享和其他公开地址即使误引入脚本也不挂载教师导航。
export function isWorkspaceNavigationPage(location) {
  const path = location?.pathname || '';
  if (/^\/diagnostics\/s(?:\/|$)/.test(path)) return false;
  return currentWorkspaceModule(location) !== null;
}

/** 返回 {element, update, destroy}；重复调用时返回已有实例。 */
export function mountWorkspaceNav(doc = document, win = window) {
  const existing = doc.querySelector('[data-siyue-workspace-nav]');
  if (existing?.workspaceNavController) return existing.workspaceNavController;
  if (!doc.body || !isWorkspaceNavigationPage(win.location)) return null;

  const host = doc.createElement('div');
  host.setAttribute('data-siyue-workspace-nav', '');
  const shadow = host.attachShadow({mode: 'open'});
  const stylesheet = doc.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./workspace-nav.css', import.meta.url).href;
  const header = doc.createElement('header');
  header.className = 'workspace-nav';
  const top = doc.createElement('div');
  top.className = 'workspace-nav__top';
  const title = doc.createElement('span');
  title.className = 'workspace-nav__title';
  title.textContent = '思跃工作台';
  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'workspace-nav__toggle';
  toggle.setAttribute('aria-controls', 'workspace-nav-links');
  const nav = doc.createElement('nav');
  nav.id = 'workspace-nav-links';
  nav.className = 'workspace-nav__links';
  nav.setAttribute('aria-label', '工作台模块');
  const links = WORKSPACE_LINKS.map(item => {
    const link = doc.createElement('a');
    link.href = item.href;
    link.textContent = item.label;
    nav.appendChild(link);
    return {id: item.id, link};
  });
  function setExpanded(expanded) {
    nav.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? '收起导航' : '展开导航';
  }
  function update() {
    const current = currentWorkspaceModule(win.location);
    for (const {id, link} of links) {
      if (id === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
  }
  function onToggle() { setExpanded(nav.hidden); }
  function onKey(event) {
    if (event.key === 'Escape' && !nav.hidden) {
      setExpanded(false);
      toggle.focus();
    }
  }
  toggle.addEventListener('click', onToggle);
  header.addEventListener('keydown', onKey);
  win.addEventListener('hashchange', update);
  win.addEventListener('popstate', update);
  top.append(title, toggle);
  header.append(top, nav);
  shadow.append(stylesheet, header);
  setExpanded(!win.matchMedia?.('(max-width: 640px)').matches);
  update();
  // 教研页的固定侧栏在主区之外；在主区内插入，避免盖住侧栏。
  const target = doc.querySelector('body > .app > .main') || doc.body;
  target.prepend(host);
  const controller = {element: host, update, destroy() {
    win.removeEventListener('hashchange', update);
    win.removeEventListener('popstate', update);
    host.remove();
  }};
  host.workspaceNavController = controller;
  return controller;
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountWorkspaceNav(), {once: true});
  } else {
    mountWorkspaceNav();
  }
}
