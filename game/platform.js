// Only the packaged top-level document can receive the Android message port.
const Platform = (() => {
  const origin = 'https://appassets.androidplatform.net';
  const pending = new Map();
  let port = null;
  let sequence = 0;
  const capabilities = {android:false, configured:false, files:false, version:'0.2.0'};

  function failure(status) {
    const error = new Error('Platform request failed');
    error.status = status;
    return error;
  }

  function receive(event) {
    let result;
    try { result = JSON.parse(event.data); } catch { return; }
    if (!result || typeof result.id !== 'string') return;
    const call = pending.get(result.id);
    if (!call) return;
    clearTimeout(call.timer);
    pending.delete(result.id);
    if (result.status === 200) call.resolve(result.body);
    else call.reject(failure(result.status));
  }

  function request(action, payload = {}) {
    if (!port) return Promise.reject(failure(501));
    const timeout = {login:130000, import:300000, export:300000, capabilities:7000}[action] || 55000;
    const id = 'a' + (++sequence);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(failure(408));
      }, timeout);
      pending.set(id,{resolve, reject, timer});
      try {
        port.postMessage(JSON.stringify({id,action,payload}));
      } catch {
        clearTimeout(timer);
        pending.delete(id);
        reject(failure(503));
      }
    });
  }

  window.addEventListener('message', async event => {
    if (location.origin !== origin || window !== window.top || event.source ||
        event.data !== 'sra-bridge-v1' || event.ports.length !== 1 || port) return;
    port = event.ports[0];
    port.onmessage = receive;
    try {
      const info = await request('capabilities');
      if (info.android !== true) throw failure(501);
      capabilities.android = true;
      capabilities.files = info.files === true;
      capabilities.configured = info.configured === true;
      if (typeof info.version === 'string') capabilities.version = info.version;
    } catch {
      port.close();
      port = null;
    }
    window.dispatchEvent(new Event('agency-platform'));
  });
  return {request, capabilities};
})();

function accountMessage(error) {
  return ({
    400:'请求有误，请返回个人中心再试。',
    401:'登录已失效。进度已保留，请退出后用原账号登录。',
    403:'此账号暂时无法使用云存档。',
    408:'等待超时，请联网后重试。',
    409:'云端进度已变化，请重新同步并核对。',
    413:'存档文件过大，请选择较小的备份。',
    422:'存档格式或版本不兼容，请检查备份。',
    429:'操作正在处理中，请稍后再试。',
    499:'已取消，原进度已保留。',
    501:'当前版本暂未开放 TapTap 登录。',
    503:'暂时连不上 TapTap，请检查网络后重试。',
    507:'本机存储空间不足或无法写入，请先导出备份。'
  })[error?.status] || '操作未完成，请稍后重试。';
}

function accountError(status) {
  return Object.assign(new Error('Account operation failed'),{status});
}
