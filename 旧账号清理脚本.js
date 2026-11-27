/*
 * QX 旧账号清理脚本（WeTalk + PingMe）
 * MODE: 'list' 只查看 | 'clean' 删无邮箱旧号 | 'wipe' 清空全部
 */
const MODE = 'list';   // 先 'list' 看清，再改 'clean' 或 'wipe'

const KEYS = ['wetalk_accounts_v1', 'pingme_accounts_v1'];

function getEmail(acc) {
  if (!acc) return '';
  if (acc.email) return String(acc.email);
  const cap = acc.capture || {};
  const p = cap.params || cap.paramsRaw || {};
  let raw = p.email || '';
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
}
function label(acc, id) {
  const em = getEmail(acc);
  return (acc.alias || id) + (em ? ` <${em}>` : ' <无邮箱>');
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
  let removed = [];
  if (MODE === 'wipe') {
    ids.forEach(function (id) { removed.push(label(store.accounts[id], id)); });
    store.accounts = {}; store.order = [];
  } else { // clean
    const keep = [];
    ids.forEach(function (id) {
      const a = store.accounts[id];
      if (!getEmail(a)) { removed.push(label(a, id)); delete store.accounts[id]; }
      else { keep.push(id); }
    });
    store.order = keep;
  }
  $prefs.setValueForKey(JSON.stringify(store), key);
  report.push('【' + key + '】清理前 ' + ids.length + ' 个：\n' + (before.join('\n') || '  (空)') +
    '\n→ 删除 ' + removed.length + ' 个' + (removed.length ? '：' + removed.join('、') : '') +
    '\n→ 剩余 ' + (MODE === 'wipe' ? 0 : store.order.length) + ' 个');
});

const title = MODE === 'list' ? '账号清单' : (MODE === 'wipe' ? '已清空全部' : '旧账号清理完成');
$notify('QX ' + title, MODE, report.join('\n\n———\n\n') || '没有找到任何账号数据');
$done({});
