/*
 * QX 账号清理脚本 v3（WeTalk + PingMe）
 * 合并了「账号名整理」：dedup / clean 跑完，自动把自动生成的「账号N」重排成 账号1、账号2…（邮箱等自定义名不动）
 *
 * MODE:
 *   'list'  只查看：列出每个平台现有账号（id / 别名 / 邮箱），不做任何修改
 *   'dedup' 按邮箱去重：同一邮箱只留 updatedAt 最新的一条，其余删除；删完自动重编号
 *   'clean' 清理无邮箱旧号：删除没有邮箱的记录；删完自动重编号
 *   'wipe'  清空全部：两个平台账号记录全部清空（之后重新打开 App 各抓一次包即可）
 *
 * 说明：alias（显示名）只用于显示，不影响签到/识别（身份靠指纹 id）。
 *       RENUMBER 只重排「账号N」或空名，像邮箱这种自定义名不会被改。
 */

const MODE = 'dedup';       // 先 'list'，确认后改 'dedup'
const RENUMBER = true;     // dedup/clean 后是否重排「账号N」为 账号1、账号2…；不想重排就设 false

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
// 把「账号N」或空名重排成 账号1、账号2…（其它名字不动）
function renumberAutoAliases(store, order) {
  const changes = [];
  let counter = 0;
  order.forEach(function (id) {
    const a = store.accounts[id];
    if (!a) return;
    const old = a.alias || id;
    const auto = /^账号\d+$/.test(old) || !a.alias;
    if (auto) {
      const name = '账号' + (++counter);
      if (name !== a.alias) { a.alias = name; changes.push('  - [' + id + '] ' + old + '  →  ' + name); }
    }
  });
  return changes;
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

  // 1) 决定要删哪些
  let removeIds = [];
  if (MODE === 'wipe') {
    removeIds = ids.slice();
  } else if (MODE === 'clean') {
    removeIds = ids.filter(function (id) { return !getEmail(store.accounts[id]); });
  } else { // dedup：每个邮箱只留 updatedAt 最新的一条；无邮箱且已有邮箱账号的视为旧残留
    const hasEmail = ids.some(function (id) { return norm(getEmail(store.accounts[id])); });
    const groups = {};
    ids.forEach(function (id) {
      const em = norm(getEmail(store.accounts[id]));
      if (!em) { if (hasEmail) removeIds.push(id); return; }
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

  // 2) 删除
  const removed = [];
  removeIds.forEach(function (id) {
    if (store.accounts[id]) { removed.push(label(store.accounts[id], id)); delete store.accounts[id]; }
  });
  store.order = ids.filter(function (id) { return store.accounts[id]; });

  // 3) dedup/clean 后自动整理名字
  let renameChanges = [];
  if (RENUMBER && MODE !== 'wipe') renameChanges = renumberAutoAliases(store, store.order);

  $prefs.setValueForKey(JSON.stringify(store), key);

  let line = '【' + key + '】清理前 ' + ids.length + ' 个：\n' + (before.join('\n') || '  (空)') +
    '\n→ 删除 ' + removed.length + ' 个' + (removed.length ? '：' + removed.join('、') : '') +
    '\n→ 剩余 ' + store.order.length + ' 个：\n' +
    (store.order.map(function (id) { return '  - [' + id + '] ' + label(store.accounts[id], id); }).join('\n') || '  (空)');
  if (renameChanges.length) line += '\n→ 已重命名：\n' + renameChanges.join('\n');
  report.push(line);
});

const title = MODE === 'list' ? '账号清单' : (MODE === 'wipe' ? '已清空全部' : '账号处理完成');
$notify('QX ' + title, MODE, report.join('\n\n———\n\n') || '没有找到任何账号数据');
$done({});
