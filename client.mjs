const tokenKey = 'siyue_web_token';
const changeKey = 'siyue_web_session_change';
const apiRoot = new URL('/miniapp/api/', location.origin);
export const browserSessionHeaders = {'X-Siyue-Web-Session': '1'};
export const currentBrowserToken = () => sessionStorage.getItem(tokenKey) || '';
let pending;

async function request(path, token) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    return await fetch(new URL('auth/' + path, apiRoot), {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: {...browserSessionHeaders, ...(token ? {Authorization: 'Bearer ' + token} : {})},
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function restoreBrowserSession() {
  if (pending) return pending;
  const previous = currentBrowserToken();
  pending = (async () => {
    try {
      const response = await request('browser-session', previous);
      if (response.ok) {
        const {token} = await response.json();
        if (token && token !== previous && currentBrowserToken() === previous) {
          sessionStorage.setItem(tokenKey, token);
          window.dispatchEvent(new Event('siyue:session-change'));
        }
      } else if (response.status === 401 && currentBrowserToken() === previous) {
        sessionStorage.removeItem(tokenKey);
        if (previous) window.dispatchEvent(new Event('siyue:session-change'));
      }
    } catch {
      // A temporary network failure does not invalidate a session.
    }
    return currentBrowserToken();
  })().finally(() => { pending = undefined; });
  return pending;
}

export function updateBrowserSession(token = '') {
  if (token) sessionStorage.setItem(tokenKey, token);
  else sessionStorage.removeItem(tokenKey);
  try { localStorage.setItem(changeKey, (token ? 'in:' : 'out:') + crypto.randomUUID()); } catch {}
  window.dispatchEvent(new Event('siyue:session-change'));
}

export async function logoutBrowserSession() {
  const response = await request('browser-logout', currentBrowserToken());
  if (!response.ok) throw Error('暂时无法退出，请重试');
  updateBrowserSession();
}

export function watchBrowserSession(onChange) {
  async function refresh(signedOut = false) {
    const previous = currentBrowserToken();
    if (signedOut) sessionStorage.removeItem(tokenKey);
    const current = await restoreBrowserSession();
    if (current !== previous) onChange(current);
  }
  window.addEventListener('storage', event => {
    if (event.key !== changeKey || !event.newValue) return;
    void refresh(event.newValue.startsWith('out:'));
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) void refresh();
  });
}



// One same-origin transport. Never replay a write or silently switch the author of a draft.
const root = new URL('/miniapp/api/v1/', location.origin);
let session;
const failure = (status, message) => Object.assign(new Error(message), {status});
export async function api(path, {method = 'GET', body, signal} = {}) {
  if (typeof path !== 'string' || !/^\/[^/\\]/.test(path)) throw TypeError('无效接口路径');
  const url = new URL(path.slice(1), root);
  if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname) || url.username || url.password || url.hash)
    throw TypeError('无效接口路径');
  const token = await restoreBrowserSession();
  if (!token || token !== currentBrowserToken()) throw failure(401, '请重新登录工作台');
  if (session && session !== token) throw failure(409, '登录账号已变化，请刷新页面');
  session = token;
  const response = await fetch(url, {
    method, credentials: 'same-origin', mode: 'same-origin', cache: 'no-store', redirect: 'error', signal,
    headers: {Accept:'application/json', Authorization:'Bearer ' + token,
      ...(body === undefined ? {} : {'Content-Type':'application/json'})},
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  if (currentBrowserToken() !== token) throw failure(409, '登录账号已变化，请刷新页面');
  let result = null;
  if (text) {
    try { result = JSON.parse(text); }
    catch { throw failure(response.status, '工作台接口返回异常，请稍后重试'); }
  }
  if (!response.ok) throw failure(response.status, result?.error || result?.message || `请求失败 (${response.status})`);
  return result;
}
