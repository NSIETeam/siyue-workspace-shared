/* Optional, explicit per-handout import. No storage access or automatic execution. */
const MAX_BYTES = 1024 * 1024;

function copyJson(value, ancestors = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'object' || ancestors.has(value)) throw new TypeError('讲义必须是可序列化的 JSON');
  const isArray = Array.isArray(value);
  if (!isArray && Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)
    throw new TypeError('讲义必须是 JSON 对象');
  ancestors.add(value);
  let copy;
  if (isArray) {
    copy = Array.from({length: value.length}, (_, i) => {
      if (!Object.hasOwn(value, i)) throw new TypeError('讲义数组不能有空位');
      return copyJson(value[i], ancestors);
    });
  } else {
    copy = Object.create(null);
    for (const key of Object.keys(value)) copy[key] = copyJson(value[key], ancestors);
  }
  ancestors.delete(value);
  return copy;
}

function freeze(value) {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
}

function checkKey(key) {
  if (typeof key !== 'string' || !key.trim() || key.length > 200 || /[\u0000-\u001f\u007f/\\]/.test(key) || key === '.' || key === '..')
    throw new TypeError('讲义 id 无效');
}

function checkRemote(remote) {
  if (!remote || typeof remote !== 'object' || !Number.isSafeInteger(remote.rev) || remote.rev < 0 ||
      !Object.hasOwn(remote, 'payload') ||
      (remote.payload !== null && (typeof remote.payload !== 'object' || Array.isArray(remote.payload))) ||
      (remote.rev === 0 && remote.payload !== null))
    throw new Error('服务端返回的草稿格式无效');
  return freeze(copyJson({rev: remote.rev, payload: remote.payload}));
}

function state(remote) {
  return remote.rev === 0 ? 'ready' : remote.payload === null ? 'deleted' : 'conflict';
}

/**
 * Create an independent importer. api is optional for tests; the default is
 * loaded lazily from ./client.mjs only when preview/confirm is called.
 * preview(document) takes the explicitly selected local handout with a string
 * id. confirm(preview) is the explicit user-approved write; both return data
 * for the caller's UI. No local data or legacy sync state is modified.
 */
export function createHandoutDraftImporter({api} = {}) {
  if (api !== undefined && typeof api !== 'function') throw new TypeError('api 必须是函数');
  const issued = new WeakMap();
  let client;
  async function call(path, options) {
    if (!api) {
      client ||= import('./client.mjs').then(module => {
        if (typeof module.api !== 'function') throw new TypeError('client.mjs 缺少 api');
        return module.api;
      });
      api = await client;
    }
    return api(path, options);
  }
  const pathFor = key => '/handout-drafts/' + encodeURIComponent(key);
  async function read(key) {
    return checkRemote(await call(pathFor(key), {method: 'GET'}));
  }

  async function preview(document) {
    if (!document || typeof document !== 'object' || Array.isArray(document))
      throw new TypeError('请选择一份本地讲义');
    const key = document.id;
    checkKey(key);
    const payload = copyJson(document);
    if (new TextEncoder().encode(JSON.stringify(payload)).length > MAX_BYTES)
      throw new RangeError('讲义超过 1 MiB');
    freeze(payload);
    const remote = await read(key);
    const result = Object.freeze({key, payload, remote, status: state(remote)});
    issued.set(result, {key, payload, status: result.status});
    return result;
  }

  async function confirm(selected) {
    const entry = selected && issued.get(selected);
    if (!entry) throw new TypeError('请先预览所选讲义');
    if (entry.status !== 'ready') return Object.freeze({status: entry.status, key: entry.key, remote: selected.remote});
    // Re-read on every confirmation/retry: a lost PUT response may have committed.
    const remote = await read(entry.key);
    const current = state(remote);
    if (current !== 'ready') return Object.freeze({status: current, key: entry.key, remote});
    try {
      const saved = checkRemote(await call(pathFor(entry.key), {method: 'PUT', body: {rev: 0, payload: entry.payload}}));
      if (saved.rev !== 1 || saved.payload === null) throw new Error('服务端保存结果无效');
      return Object.freeze({status: 'imported', key: entry.key, remote: saved});
    } catch (error) {
      if (Number(error?.status) === 409) return Object.freeze({status: 'conflict', key: entry.key});
      // The outcome may be unknown. The UI may offer another explicit confirm;
      // it will re-read and will never write over an existing revision/tombstone.
      throw error;
    }
  }
  return Object.freeze({preview, confirm});
}
