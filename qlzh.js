/*
 * QX 账号清理脚本 v2（WeTalk + PingMe）
 * MODE: 'list' 只看 | 'dedup' 按邮箱去重(每邮箱留最新) | 'clean' 只删无邮箱 | 'wipe' 全清
 */
const MODE = 'dedup';   // 先 'list'，确认后改 'dedup' 再跑

const KEYS = ['wetalk_accounts_v1', 'pingme_accounts_v1'];

function getEmail(acc) {
  if (!acc) return '';
  if (acc.email) return String(acc.email);
  const cap = acc.capture || {};
  const p = cap.params || cap.paramsRaw || {};
  let raw = p.email || '';
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
}
function norm(em) { return (em || '').trim().toLowerCase(); }
function timeOf(acc) { return (acc && (acc.updatedAt || acc.createdAt)) || 0; }
function label(acc, id) {
  const em = getEmail(acc);
  return (acc.alias || id) + (em ? ' [email=' + em + ']' : ' [无邮箱]');
}

const report = [];
KEYS.forEach(function (key) {
  const raw = $prefs.valueForKey(key);
  if (!raw) return;
  let store;
  try { store = JSON.parse(raw); } catch (e) { return; }
  if (!store.accounts) store.accounts = {};
  const order = Array.isArray(store.order) ? store.order : Object.keys(store.accounts);
  const ids = order.filter(function (id) { return store.accounts[id]; });
  const before = ids.map(function (id) { return '  - [' + id + '] ' + label(store.accounts[id], id); });

  if (MODE === 'list') {
    report.push('【' + key + '】共 ' + ids.length + ' 个：\n' + (before.join('\n') || '  (空)'));
    return;
  }

  let removeIds = [];
  if (MODE === 'wipe') {
    removeIds = ids.slice();
  } else if (MODE === 'clean') {
    removeIds = ids.filter(function (id) { return !getEmail(store.accounts[id]); });
  } else { // dedup：每个邮箱只留 updatedAt 最新的一条
    const hasEmail = ids.some(function (id) { return norm(getEmail(store.accounts[id])); });
    const groups = {};
    ids.forEach(function (id) {
      const em = norm(getEmail(store.accounts[id]));
      if (!em) { if (hasEmail) removeIds.push(id); return; }  // 无邮箱且已有邮箱账号 → 视为旧残留删除
      (groups[em] = groups[em] || []).push(id);
    });
    Object.keys(groups).forEach(function (em) {
      const g = groups[em];
      if (g.length <= 1) return;
      let keep = g[0];
      g.forEach(function (id) { if (timeOf(store.accounts[id]) >= timeOf(store.accounts[keep])) keep = id; });
      g.forEach(function (id) { if (id !== keep) removeIds.push(id); });
    });
  }

  const removed = [];
  removeIds.forEach(function (id) {
    if (store.accounts[id]) { removed.push(label(store.accounts[id], id)); delete store.accounts[id]; }
  });
  store.order = ids.filter(function (id) { return store.accounts[id]; });
  $prefs.setValueForKey(JSON.stringify(store), key);
  report.push('【' + key + '】清理前 ' + ids.length + ' 个：\n' + (before.join('\n') || '  (空)') +
    '\n→ 删除 ' + removed.length + ' 个' + (removed.length ? '：' + removed.join('、') : '') +
    '\n→ 剩余 ' + store.order.length + ' 个：\n' +
    (store.order.map(function (id) { return '  - [' + id + '] ' + label(store.accounts[id], id); }).join('\n') || '  (空)'));
});

const title = MODE === 'list' ? '账号清单' : (MODE === 'wipe' ? '已清空全部' : '账号去重完成');
$notify('QX ' + title, MODE, report.join('\n\n———\n\n') || '没有找到任何账号数据');
$done({});
