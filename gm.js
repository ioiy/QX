/*
 * QX 改账号显示名（WeTalk + PingMe）
 * alias 只用于显示，不影响签到/识别（身份靠指纹 id）。
 * NEW_NAME_MODE:
 *   'email'    用邮箱当显示名（没有邮箱的保持原名）
 *   'renumber' 把自动生成的「账号N」按顺序重编号成 账号1、账号2…（邮箱等自定义名不动）
 *   其他字符串  直接用作显示名
 */
const NEW_NAME_MODE = 'email';   // 想显示成「账号1」就改成 'renumber'

const KEYS = ['wetalk_accounts_v1', 'pingme_accounts_v1'];
function getEmail(acc) {
  if (!acc) return '';
  if (acc.email) return String(acc.email);
  const cap = acc.capture || {};
  const p = cap.params || cap.paramsRaw || {};
  let raw = p.email || '';
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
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

  const lines = [];
  let counter = 0;
  ids.forEach(function (id) {
    const a = store.accounts[id];
    const old = a.alias || id;
    const auto = /^账号\d+$/.test(old) || !a.alias;   // 只认「账号N」或空名，邮箱等不自作聪明
    let name = old;
    if (NEW_NAME_MODE === 'email') {
      name = getEmail(a) || old;
    } else if (NEW_NAME_MODE === 'renumber') {
      if (auto) name = '账号' + (++counter);   // 只对自动名重编号
    } else {
      name = NEW_NAME_MODE;                      // 自定义名，作用于全部
    }
    a.alias = name;
    if (name !== old) lines.push('  - [' + id + '] ' + old + '  →  ' + name);
  });

  $prefs.setValueForKey(JSON.stringify(store), key);
  report.push('【' + key + '】\n' + (lines.join('\n') || '  无需修改（已是目标显示名）'));
});

$notify('QX 改账号名', NEW_NAME_MODE, report.join('\n\n———\n\n') || '没有账号');
$done({});
