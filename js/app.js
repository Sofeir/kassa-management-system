'use strict';
/* ASOFT Управление: интерфейс. Без сборки, как и касса. Данные и правила наследования меню: js/store.js */

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => (Math.abs(n) >= 1000 ? Math.round(n) : Math.round(n * 100) / 100).toLocaleString('ru-RU') + ' ₽';
const nm = n => Math.round(n).toLocaleString('ru-RU');
const ico = (n, c = '') => `<svg class="i ${c}"><use href="#i-${n}"/></svg>`;
const dmy = s => s.split('-').reverse().join('.');
const stamp = t => { const d = new Date(t); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const ago = m => m < 1 ? 'сейчас' : m < 60 ? m + ' мин' : m < 1440 ? Math.round(m / 60) + ' ч' : Math.round(m / 1440) + ' дн';
const ST = { online: ['', 'на связи'], late: ['w', 'давно'], offline: ['b', 'нет связи'] };

/* ---------- состояние ---------- */
const UI_KEY = 'asoft-mgr-ui';
load();
const S = Object.assign({ org: D.orgs[0].id, page: 'overview', node: null, period: 'today', uTab: 'users', ctab: 'structure', mtab: 'day', rtab: 'sales', orgOpen: false, secType: '', secWho: '', secNew: false },
  (() => { try { return JSON.parse(localStorage.getItem(UI_KEY)) || {}; } catch (_) { return {}; } })());
S.orgOpen = false;
/* прежние страницы стали вкладками двух больших блоков */
{ const m = { structure: ['company', 'ctab', 'structure'], menu: ['company', 'ctab', 'menu'], kassas: ['company', 'ctab', 'kassas'], security: ['reports', 'rtab', 'security'], journal: ['reports', 'rtab', 'journal'] }[S.page]; if (m) { S.page = m[0]; S[m[1]] = m[2]; } }
if (S.page === 'templates') { S.page = 'company'; S.ctab = 'tpls'; }
if (!['overview', 'company', 'catalog', 'docs', 'users', 'reports'].includes(S.page)) S.page = 'overview';
if (!['day', 'combo', 'assign', 'keys'].includes(S.mtab)) S.mtab = 'day'; /* вкладки меню: «Названия блюд» убрана */
if (!['structure', 'kassas', 'menu', 'msecs', 'ads', 'tpls'].includes(S.ctab)) S.ctab = 'structure'; /* «Пользователи» и «Шаблоны» теперь отдельные пункты меню */
/* выбранное место при входе: вся организация; раскрытое в списке мест живёт только в сеансе */
S.opened = {}; S.node = null; S.hkPath = []; S.hkOpen = {};
function saveUI() { try { localStorage.setItem(UI_KEY, JSON.stringify({ as: S.as, org: S.org, page: S.page, node: S.node, period: S.period, uTab: S.uTab, ctab: S.ctab, mtab: S.mtab, menu: S.menu, rtab: S.rtab, secType: S.secType, secWho: S.secWho, secNew: S.secNew, cols: S.cols, sort: S.sort })); } catch (_) {} }
let VIEW = ''; /* какой экран был нарисован последним — см. render() */
function fixState() {
  if (!D.staff.some(x => x.id === S.as)) S.as = D.staff[0].id;
  ME = staffNow().name;
  const orgs = D.orgs.filter(o => seeNode(o.id));
  if (!orgById(S.org) || !seeNode(S.org)) S.org = (orgs[0] || D.orgs[0]).id;
  if (S.node && (!nodeById(S.node) || nodeById(S.node).org !== S.org)) S.node = null;
  if (!okNode(S.node || S.org)) S.node = firstNode(S.org);
  if (can(S.page) === 'none') S.page = (PAGES.find(p => can(p[0]) !== 'none') || PAGES[0])[0];
}
const scope = () => S.node || S.org;
/* ---------- права: кто сейчас работает и что ему можно ---------- */
const staffNow = () => D.staff.find(x => x.id === S.as) || D.staff[0];
const roleNow = () => D.roles.find(r => r.id === staffNow().role) || D.roles[0];
/* у ролей, созданных до раздела «Документы», доступ к нему как к справочникам */
const can = sec => { const r = roleNow(); return r.admin ? 'edit' : (r.perms[sec] || (sec === 'docs' && r.perms.catalog) || 'none'); };
const RO = () => can(S.page) !== 'edit';
const scopeIds = () => { const r = roleNow(); return r.admin || !r.nodes.length ? null : r.nodes; };
const okNode = id => { const s = scopeIds(); return !s || chain(id).some(x => s.includes(x)); }; /* место входит в область роли */
const seeNode = id => okNode(id) || (scopeIds() || []).some(x => chain(x).includes(id)); /* место или его предок */
const firstNode = o => { const l = D.nodes.filter(n => n.org === o && okNode(n.id)).sort((a, b) => chain(a.id).length - chain(b.id).length); return l.length ? l[0].id : null; };
const myOrg = () => orgById(S.org);

const PAGES = [['overview', 'Обзор', 'home'], ['company', 'Управление кассами', 'tree'], ['catalog', 'Справочники', 'list'], ['docs', 'Документы', 'doc'], ['users', 'Пользователи', 'users'], ['reports', 'Отчёты и безопасность', 'shield']];
const CTABS = [['structure', 'Состав', 'list'], ['kassas', 'Кассы', 'reg'], ['menu', 'Меню', 'menu'], ['msecs', 'Группы меню', 'folder'], ['ads', 'Реклама', 'ad'], ['tpls', 'Шаблоны касс', 'tpl']];
const MTABS = [['day', 'Меню'], ['combo', 'Комплексы'], ['assign', 'Время продажи комплексов'], ['keys', 'Горячие клавиши']];
const RTABS = [['sales', 'Продажи', 'rep'], ['security', 'Журнал безопасности', 'shield'], ['journal', 'Журнал изменений', 'log']];

/* ---------- каркас ---------- */
let RENDERING = false, HK_RB = 0;
function render() {
  fixState();
  if (S.out) { $('#app').innerHTML = outScreen(); return; }
  if (S.mtab !== 'keys') S.mtabPrev = S.mtab; /* выход из «Горячих клавиш» возвращает на прежнюю вкладку */
  if (!hkOn()) { S.hkd = null; S.hkPop = null; }
  const page = PAGES.find(p => p[0] === S.page) || PAGES[0];
  const ft = $('.ctree'), fs = ft ? ft.scrollTop : 0, keep = RS_KEEP ? [($('.content') || {}).scrollTop, ($('.rslist') || {}).scrollTop] : null; RS_KEEP = false;
  /* тот же экран (галочка, правка, выделение) — прокрутку не сбрасываем; другой экран — открываем сверху */
  const vk = [S.page, S.ctab, S.mtab, S.rtab, S.uTab, S.cview, S.dview, S.menu, S.node, S.org, S.cpage, S.cgrp, S.msec].join('|'), cst = VIEW === vk ? ($('.content') || {}).scrollTop : 0; VIEW = vk;
  const hg = $('.hk-grid'), ht = $('.hk-tree'), hgs = hg ? hg.scrollTop : 0, hgp = hg ? hg.dataset.p : '', hts = ht ? ht.scrollTop : 0; HK_RB = ($('.hkwin .rb-list') || {}).scrollLeft || 0;
  RENDERING = true; /* убранное поле с фокусом шлёт blur/change посреди замены — их пропускаем */
  $('#app').innerHTML = `<div class="app${RO() ? ' ro' : ''}"${hkOn() ? ' inert' : ''}>${sidebar()}<div class="main"><div class="top"><strong class="ttl">${page[1]}</strong><span class="grow"></span><span class="chip">${ico('info', 'x')} Тестовая версия · данные демонстрационные</span>${RO() ? `<span class="chip ro">${ico('eye', 'x')} Только просмотр</span>` : ''}${profile()}</div><div class="content">${withHelp(pageHtml())}</div></div></div>${flyout()}${hkWin()}`;
  RENDERING = false;
  const f2 = $('.ctree'); if (f2) f2.scrollTop = fs;
  const g2 = $('.hk-grid'), t2 = $('.hk-tree'); if (g2 && g2.dataset.p === hgp) g2.scrollTop = hgs; if (t2) t2.scrollTop = hts;
  hkFitIcons();
  if (cst && $('.content')) $('.content').scrollTop = cst;
  if (keep) { if ($('.content') && keep[0]) $('.content').scrollTop = keep[0]; if ($('.rslist') && keep[1]) $('.rslist').scrollTop = keep[1]; }
  saveUI();
}

/* Профиль справа сверху: кто вы, профиль и уведомления, подсказки, выход */
const NOTIFS = [['offline', 'Нет связи с кассой'], ['sec', 'Подозрительные операции на кассах'], ['resched', 'Переоценка вступила в силу'], ['edit', 'Изменения в меню и справочниках']];
function profile() {
  const s = staffNow(), r = roleNow();
  const ini = (s.name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('') || '?').toUpperCase();
  return `<div class="me"><button class="pbtn${S.profOpen ? ' open' : ''}" data-act="me" aria-haspopup="menu" aria-expanded="${!!S.profOpen}" aria-label="Профиль"><span class="av">${esc(ini)}</span><span class="pn"><b>${esc(s.name)}</b><small>${esc(r.name)}</small></span>${ico('chev')}</button>${S.profOpen ? `<div class="profmenu" role="menu">
    <div class="pm-h"><span class="av big">${esc(ini)}</span><div><b>${esc(s.name)}</b><span class="muted sm">${esc(r.name)}</span></div></div>
    <button class="pm-i" role="menuitem" data-act="me-edit">${ico('user')}Профиль и уведомления</button>
    <button class="pm-i" role="menuitem" data-act="me-hints">${ico('info')}Показать подсказки</button>
    <button class="pm-i out" role="menuitem" data-act="me-out">${ico('out')}Выйти</button></div>` : ''}</div>`;
}
const outScreen = () => `<div class="outscr"><img src="img/asoft-emblem.png" alt=""><h1>Вы вышли</h1><p class="muted">Это демонстрационная версия: пароля нет. Нажмите кнопку, чтобы вернуться.</p><button class="btn p" data-act="signin">Войти снова</button></div>`;
const HINTS = [
  ['Дерево слева', 'Выберите место: организацию, подразделение, столовую или кассу. Вкладки справа покажут только его данные.'],
  ['Меню', 'Слева разделы меню, справа позиции. Галочка «В продаже» снимает позицию с кассы, не удаляя её. Кнопка «Добавить позицию» открывает справочник с группами: отметьте нужное и добавьте всё сразу.'],
  ['Горячие клавиши', 'Откроется окно размером с экран кассы. Слева группы, посередине плитки. Меняйте и нажмите «Сохранить». «Выйти» вернёт всё как было.'],
  ['Поиск по сайту', 'Нажмите Ctrl+K или кнопку «Навигация по сайту» внизу слева: найдёт раздел, кассу, блюдо, человека.'],
  ['Права', 'Если у вас «Только просмотр», кнопки изменений скрыты.']];

function sidebar() {
  const light = document.documentElement.dataset.theme === 'light';
  return `<aside class="side">
    <div class="brand"><img src="img/asoft-emblem.png" alt=""><span>ASOFT <em>Управление</em></span></div>
    <div class="orgsw">
      <button class="orgbtn ${S.orgOpen ? 'open' : ''}" data-act="orgmenu" aria-haspopup="dialog" aria-expanded="${S.orgOpen}" aria-label="Организация: ${esc(myOrg().name)}">${ico('home')}<span class="t"><b>${esc(myOrg().name)}</b></span>${ico('chev')}</button>
    </div>
    ${PAGES.filter(p => can(p[0]) !== 'none').map(([id, label, ic]) => `<button class="nav ${S.page === id ? 'on' : ''}" data-act="nav" data-id="${id}" aria-label="${label}">${ico(ic)}<span class="lbl-t">${label}</span></button>` + (S.page === id && SUBNAV[id] ? `<div class="subnav">${SUBNAV[id][0].map(([v, l, i2]) => `<button class="nav ${SUBNAV[id][1]() === v ? 'on' : ''}" data-act="tab" data-key="${SUBNAV[id][2]}" data-id="${v}" aria-label="${l}">${ico(i2)}<span class="lbl-t">${l}</span></button>`).join('')}</div>` : '')).join('')}
    <div class="grow"></div>
    <div class="side-foot">
      <button class="nav small find" data-act="find" aria-label="Навигация по сайту (Ctrl+K)">${ico('search')}<span class="lbl-t">Навигация по сайту</span></button>
      <button class="nav small" data-act="theme" aria-label="Тема">${ico(light ? 'moon' : 'sun')}<span class="lbl-t">${light ? 'Тёмная тема' : 'Светлая тема'}</span></button>
      <button class="nav small" data-act="reset" aria-label="Сбросить демо-данные">${ico('undo')}<span class="lbl-t">Сбросить демо-данные</span></button>
    </div>
  </aside>`;
}

/* Выбор организации: только организации, без мест. Выезжает справа от меню. */
function flyout() {
  if (!S.orgOpen) return '';
  return `<div class="flyout" role="dialog" aria-label="Организация">
    ${D.orgs.filter(o => seeNode(o.id)).map(o => `<button class="orgrow ${o.id === S.org ? 'on' : ''}" data-act="org" data-id="${o.id}">${o.id === S.org ? ico('check') : '<span class="sp"></span>'}<span class="nm">${esc(o.name)}</span><span class="cnt">${kassasUnder(o.id).filter(k => okNode(k.id)).length}</span></button>`).join('')}
    ${roleNow().admin ? `<button class="orgrow add" data-act="neworg">${ico('plus')}Добавить организацию</button>` : ''}</div>`;
}

/* Постоянное дерево внутри страницы: организация → подразделение → столовая → касса. Клик по месту меняет содержимое вкладок. */
function tree() {
  const sel = scope(), path = chain(sel);
  const rows = (pid, d) => children(pid).filter(n => seeNode(n.id)).map(n => {
    const kids = children(n.id).filter(c => seeNode(c.id)).length, open = kids && (S.opened[n.id] ?? path.includes(n.id));
    const right = n.type === 'kassa' ? `<span class="dot ${ST[statusOf(n)][0]}" data-tip="${ST[statusOf(n)][1]}"></span>` : `<span class="cnt">${kassasUnder(n.id).filter(k => okNode(k.id)).length}</span>`;
    return `<div class="tn d${d} ${sel === n.id ? 'on' : ''} ${okNode(n.id) ? '' : 'dim'}" ${okNode(n.id) ? `data-act="pick" data-id="${n.id}"` : ''}>
      <button class="fold ${kids ? '' : 'none'} ${open ? '' : 'shut'}" data-act="fold" data-id="${n.id}" aria-label="Свернуть или развернуть">${ico('chev')}</button>
      ${ico(ICON_OF[n.type])}<span class="nm">${esc(n.name)}</span>${right}</div>` + (open ? rows(n.id, d + 1) : '');
  }).join('');
  return `<nav class="ctree" aria-label="Дерево касс">
    <div class="tn root ${sel === S.org ? 'on' : ''} ${okNode(S.org) ? '' : 'dim'}" ${okNode(S.org) ? `data-act="pick" data-id="${S.org}"` : ''}>${ico('home')}<span class="nm">${esc(myOrg().name)}</span><span class="cnt">${kassasUnder(S.org).filter(k => okNode(k.id)).length}</span><button class="ibtn tt" data-act="tree-toggle" data-tip="Свернуть дерево" aria-label="Свернуть дерево">${ico('chev', 'back')}</button></div>
    ${rows(S.org, 1)}</nav>`;
}

function pageHtml() {
  switch (S.page) {
    case 'company': return pCompany();
    case 'catalog': return pCatalog();
    case 'docs': return pDocs();
    case 'users': return pUsersPage();
    case 'reports': return pReportBlock();
    default: return pOverview();
  }
}

const pane = inner => `<div class="pane">${inner}</div>`;
/* Пояснения страницы не лежат баннерами: их забираем из разметки и прячем за значок «?» рядом с заголовком */
let HELP = [];
function withHelp(h) {
  HELP = [];
  h = h.replace(/<div class="note">\s*<svg class="i [^"]*"><use href="#i-info"\/><\/svg><span>([\s\S]*?)<\/span><\/div>/g, (_, t) => { HELP.push(t); return ''; });
  return h.replace('<!--qh-->', HELP.length ? `<button class="qh" data-act="help" data-tip="Справка" aria-label="Справка по странице">${ico('help')}</button>` : '');
}
/* страницы, привязанные к месту: слева дерево, справа содержимое */
const withTree = inner => S.treeOff
  ? `<div class="split off"><button class="rail" data-act="tree-toggle" data-tip="Показать дерево" aria-label="Показать дерево">${ico('tree')}</button><div class="cmain">${inner}</div></div>`
  : `<div class="split">${tree()}<div class="cmain">${inner}</div></div>`;

/* Заголовок страницы: название места и путь (каждый шаг кликабелен); если выбрано не вся организация, есть кнопка «Назад» */
function head(title, actions = '', sc = scope(), eyebrow = '') {
  const ids = chain(sc);
  const crumbs = ids.map((id, i) => i === ids.length - 1 ? `<b>${esc(nameOf(id))}</b>` : `<button class="cr" data-act="pick" data-id="${id}">${esc(nameOf(id))}</button>`).join('<span class="sep">›</span>');
  const back = sc !== S.org ? `<button class="scopebtn" data-act="up">${ico('chev', 'back')}Назад</button>` : '';
  return `<div class="ph"><div><div class="ttlrow"><h1>${esc(title)}</h1><!--qh--></div><div class="crumb">${back}${crumbs}</div></div><div class="acts">${actions}</div></div>`;
}
const tabbar = (tabs, cur, key, acts = '') => `<div class="tabbar"><div class="tabs" role="tablist">${tabs.map(([id, l, ic]) => `<button class="tab ${cur === id ? 'on' : ''}" role="tab" aria-selected="${cur === id}" data-act="tab" data-key="${key}" data-id="${id}">${ico(ic)}<span>${l}</span></button>`).join('')}</div><div class="acts">${acts}</div></div>`;

/* Большой блок «Управление кассами»: место сверху, вкладки под ним, каждая вкладка отдаёт [кнопки, содержимое] */
function pCompany() {
  const sc = scope();
  const [acts, body] = ({ structure: cStructure, kassas: cKassas, menu: pMenu, msecs: cMsecs, ads: cAds, tpls: pTemplates }[S.ctab] || cStructure)();
  return withTree(pane(head(nameOf(sc), acts, sc, TYPE_LABEL[typeOf(sc)]) + tabbar(CTABS, S.ctab, 'ctab') + body));
}
/* Большой блок «Отчёты и безопасность»: продажи, журнал безопасности, журнал изменений */
function pReportBlock() {
  const sc = scope();
  const [acts, body] = ({ sales: pReports, security: pSecurity, journal: pJournal }[S.rtab] || pReports)();
  return withTree(pane(head(nameOf(sc), acts, sc, 'Отчёты и безопасность') + tabbar(RTABS, S.rtab, 'rtab') + body));
}
/* ---------- Справочники ---------- */
const catUsed = id => D.items.filter(i => i.cat === id).length;
const catTypeName = t => (CAT_TYPES.find(x => x[0] === t) || ['', ''])[1];
/* ---------- Переоценка: документ. Позиции берутся из каталога, цена меняется с указанной даты и времени ---------- */
const DOC_VIEWS = [['resched', 'Переоценка', 'percent']];
const docView = () => (DOC_VIEWS.find(x => x[0] === S.dview) || DOC_VIEWS[0])[0];
const CAT_VIEWS = [['items', 'Каталог', 'list'], ['ptypes', 'Виды цен', 'card'], ['units', 'Единицы измерения', 'ruler'], ['vats', 'НДС', 'percent'], ['packs', 'Фасовка', 'box']];
const rsDraft = (pt, cats) => { const t = nowLocal().slice(0, 10); return { no: String(rsNo()), dd: t, pt, cats, sel: [], vals: {}, mode: 'pct', value: '', date: t, time: '', cm: '' }; };
/* открыть документ для правки или скопировать: копия получает новый номер и сегодняшние даты, позиции и цены те же */
const rsLoad = (r, copy) => { const t = nowLocal().slice(0, 10), [date, time] = r.at.split('T');
  return { id: copy ? null : r.id, no: String(copy ? rsNo() : r.no), dd: copy ? t : rsDd(r), pt: r.pt, cats: r.cats.filter(id => catById(id)), sel: [], vals: Object.fromEntries(Object.entries(r.vals || {}).map(([k, v]) => [k, String(v)])), mode: r.mode, value: r.mode === 'man' ? '' : String(r.value), date: copy ? t : date, time: copy ? '' : time, cm: r.cm || '' }; };
/* состояние: черновик (записан, не действует), ждёт даты (проведён, цены поменяются в назначенный момент), проведена */
const rsSt = r => r.done ? ['проведена', 'n'] : r.draft ? ['черновик', 'b'] : ['ждёт даты', 'w'];
const rsTag = r => { const [t, c] = rsSt(r); return `<span class="tag ${c}">${t}</span>`; };
const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
/* новая цена: на процент, одна цена всем или своя у каждой позиции (вручную). Округление — по виду цен; r.round — у старых документов */
const rsNew = (c, r, base = catPrice(c, r.pt)) => { const v = r.mode === 'pct' ? base * (1 + r.value / 100) : r.mode === 'man' ? num((r.vals || {})[c.id]) : r.value; return Math.max(0, r.round ? Math.round(v) : r.mode === 'man' ? Math.round(v * 100) / 100 : ptRound(v, ptById(r.pt) || ptBase(r.org || S.org))); };
const rsManOk = (r, id) => { const v = (r.vals || {})[id]; return v != null && String(v).trim() !== '' && num(v) >= 0; };
/* старая цена = действующая на дату переоценки: текущая плюс ещё не проведённые переоценки этого вида цен с более ранней датой */
const rsOld = (c, pt, at, self) => catPrice(c, pt, at, self && self.id);
const rsDd = r => r.dd || (r.made || r.at).slice(0, 10);
const rsAt = at => { const [d, t] = at.split('T'); return dmy(d) + ' ' + t; };
const rsWhat = r => r.mode === 'pct' ? `${r.value > 0 ? '+' : ''}${r.value}%` : r.mode === 'man' ? 'цены вручную' : `цена ${rub(r.value)}`;
const rsNo = () => Math.max(0, ...D.resched.filter(r => r.org === S.org).map(r => r.no || 0)) + 1;
const rsGood = (mode, raw) => { if (mode === 'man') return true; const v = num(raw); return String(raw).trim() !== '' && Number.isFinite(v) && (mode === 'set' ? v >= 0 : v > -100); };
let RS_KEEP = false; /* после выбора позиции не прыгать наверх: render() вернёт прокрутку */
/* Проведение: цены документа записываются в таблицу цен D.prices с датой начала действия. Меню и каталог берут цену из таблицы на нужный момент. Повторное проведение сначала стирает прежние записи документа. */
function postResched(r) {
  const cs = r.cats.map(catById).filter(Boolean);
  D.prices = D.prices.filter(x => x.doc !== r.id);
  r.rows = cs.map(c => { const old = catPrice(c, r.pt, r.at, r.id); return { cat: c.id, name: c.name, old, to: rsNew(c, r, old) }; });
  r.rows.forEach(w => D.prices.push({ id: uid('pr'), org: r.org, pt: r.pt, cat: w.cat, at: r.at, price: w.to, doc: r.id }));
}
/* срок документа наступил: цены в таблице уже лежат, здесь только отмечаем документ проведённым */
function dueResched() {
  const cur = nowLocal(), due = D.resched.filter(r => !r.done && !r.draft && r.at <= cur);
  if (due.length) { due.forEach(r => { r.done = true; r.doneAt = cur; logAct(`Переоценка №${r.no || ''} вступила в силу: ${rsWhat(r)}, позиций ${(r.rows || []).length}`, r.org, r.org); }); save(); render(); }
}
const rsList = () => D.resched.filter(r => r.org === S.org).sort((a, b) => (a.done - b.done) || (a.done ? b.at.localeCompare(a.at) : a.at.localeCompare(b.at)));
function pResched() {
  const list = rsList();
  return `<div class="note">${ico('info')}<span>Переоценка — документ: добавьте в него позиции, укажите, как менять цену и с какой даты она действует. В назначенный момент новые цены запишутся в вид цен, и все меню этого вида начнут продавать по ним. Двойной щелчок открывает документ.</span></div>`
    + gridCard('resched', list, [{ a: 'rs-new', i: 'plus', t: 'Новая переоценка (Ins)', c: 'g big', k: 'ins' }, '|', { a: 'rs-copy', i: 'copy-plus', t: 'Добавить копированием (F9)', c: 'g', need: '1', k: 'copy' }, '|', { a: 'rs-del-sel', i: 'trash', t: 'Удалить документ (Del)', c: 'r', need: '1', k: 'del' }, '|', xlsBtn('rs-csv', list.length)], 'rs-open', 'Переоценок пока нет. Нажмите «+».');
}
function cResched() {
  const back = `<button class="btn" data-act="rs-back">${ico('chev', 'back')}К списку</button>`;
  if (S.rsd) return [back, rsEditor()];
  const v = S.rsv && D.resched.find(r => r.id === S.rsv && r.org === S.org);
  if (v) return [back, rsView(v)];
  S.rsv = null;
  return ['', pResched()];
}
const rsRow = (c, on, ok, r, old, pick) => `<label class="rsrow ${on ? 'on' : ''}">${pick ? `<input type="checkbox" data-act="rs-pick" data-id="${c.id}" ${on ? 'checked' : ''} aria-label="Отметить: ${esc(c.name)}">` : ''}<span class="rsn"><b>${esc(c.name)}</b><span class="muted sm">${c.code ? esc(c.code) + ' · ' : ''}${esc(catTypeName(c.type))}${c.group && gById(c.group) ? ' · ' + esc(gPath(c.group)) : ''}</span></span><span class="num rso">${rub(old)}</span><span class="num rsw">${pick && r.mode === 'man' ? `<input class="input rsin" data-rsv="${c.id}" inputmode="decimal" placeholder="${old}" value="${esc((r.vals || {})[c.id] ?? '')}" aria-label="Новая цена: ${esc(c.name)}">` : ok ? `<b>${rub(rsNew(c, r, old))}</b>` : '<span class="muted">—</span>'}</span></label>`;
const rsHead = (pick, all) => `<div class="rsrow rsh">${pick ? `<input type="checkbox" data-act="rs-allt" ${all ? 'checked' : ''} aria-label="Отметить все">` : ''}<span>Позиция</span><span class="rso">Старая цена</span><span class="rsw">Новая цена</span></div>`;
const rsAtOf = d => d.date + 'T' + (d.time.trim() || '00:00').padStart(5, '0');
/* Документ: номер и дата документа, вид цен, с какой даты действует, как менять, список подобранных позиций (старая → новая цена) */
function rsEditor() {
  const d = S.rsd, cs = d.cats.map(catById).filter(Boolean), at = d.date ? rsAtOf(d) : nowLocal();
  const ok = rsGood(d.mode, d.value), r = { mode: d.mode, value: num(d.value), vals: d.vals, pt: d.pt, org: S.org }, ptD = ptById(d.pt) || ptBase(S.org);
  const sel = d.sel.filter(id => d.cats.includes(id)).length, later = at > nowLocal();
  const bar = tbar('rsd', [{ a: 'rs-add', i: 'plus', t: 'Добавить позиции (Ins)', c: 'g big', k: 'ins' }, '|', { a: 'rs-rm', i: 'trash', t: 'Убрать отмеченные из документа (Del)', c: 'r', dis: !sel, k: 'del' }]);
  return `<div class="card rsset"><div class="rshead"><b>Переоценка${d.id ? ' №' + esc(d.no) : ''}</b>${d.id ? rsTag(D.resched.find(x => x.id === d.id) || {}) : '<span class="muted">новый документ</span>'}</div>
      <div class="rsgrid rsg5"><div class="field"><label for="rs-no">Номер</label><input class="input" id="rs-no" data-rsd="no" inputmode="numeric" value="${esc(d.no)}"></div>
        <div class="field"><label for="rs-dd">Дата документа</label><input class="input" id="rs-dd" type="date" data-rsd="dd" value="${esc(d.dd)}"></div>
        <div class="field"><label for="rs-pt">Вид цен</label><select class="input" id="rs-pt" data-rsd="pt">${ptsOf(S.org).map(p => `<option value="${p.id}" ${p.id === d.pt ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="rs-date">Цены действуют с</label><input class="input" id="rs-date" type="date" data-rsd="date" value="${esc(d.date)}"></div>
        <div class="field"><label for="rs-time">Время</label><input class="input" id="rs-time" data-rsd="time" inputmode="numeric" placeholder="00:00" value="${esc(d.time)}"></div></div>
      <div class="rsgrid rsg2"><div class="field"><label for="rs-mode">Как менять</label><select class="input" id="rs-mode" data-rsd="mode"><option value="pct" ${d.mode === 'pct' ? 'selected' : ''}>На процент</option><option value="set" ${d.mode === 'set' ? 'selected' : ''}>Одна цена всем</option><option value="man" ${d.mode === 'man' ? 'selected' : ''}>Вручную у каждой</option></select></div>
        ${d.mode === 'man' ? '' : `<div class="field"><label for="rs-val">${d.mode === 'pct' ? 'Процент' : 'Цена, ₽'}</label><input class="input" id="rs-val" data-rsd="value" inputmode="decimal" placeholder="${d.mode === 'pct' ? '10 или −5' : '250'}" value="${esc(d.value)}"></div>`}</div>
      <div class="muted sm">${d.mode === 'man' ? 'Новую цену впишите в строке каждой позиции.' : `Процент: минус — скидка. Округление ${esc(ptRoundTxt(ptD))} — задаётся в виде цен «${esc(ptD.name)}».`} Старая цена — та, что будет действовать к этой дате.</div>
      <div class="field"><label for="rs-cm">Комментарий</label><textarea class="input" id="rs-cm" data-rsc="1" rows="2" placeholder="Например: новые цены на выпечку с января">${esc(d.cm || '')}</textarea></div></div>
    ${bar}<div class="card flush rslist">${cs.length ? rsHead(true, sel === cs.length) + cs.map(c => rsRow(c, d.sel.includes(c.id), ok, r, rsOld(c, ptD.id, at), true)).join('') : '<div class="empty">В документе пока нет позиций. Нажмите «+», чтобы подобрать их из каталога.</div>'}</div>
    <div class="rsfoot"><span class="muted">${!cs.length ? 'Добавьте позиции.' : !ok ? 'Укажите, на сколько менять цену.' : `Позиций: ${cs.length}. Цены «${esc(ptD.name)}» поменяются ${later ? 'с ' + esc(rsAt(at)) : 'сразу'}.`}</span><span class="grow"></span><button class="btn" data-act="rs-back">Отмена</button><button class="btn" data-act="rs-save" data-tip="Записать документ, не меняя цен. Цены не поменяются, пока документ не проведён.">Сохранить</button><button class="btn p" data-act="rs-post" data-tip="${later ? 'Цены поменяются в назначенный момент' : 'Цены поменяются сразу'}">${later ? 'Провести с ' + esc(rsAt(at)) : 'Провести'}</button></div>`;
}
function rsView(r) {
  const rows = r.rows && !r.draft ? r.rows : r.cats.map(catById).filter(Boolean).map(c => { const old = rsOld(c, r.pt, r.at, r); return { cat: c.id, name: c.name, old, to: rsNew(c, r, old) }; });
  const list = rows.length ? rsHead() + rows.map(x => `<div class="rsrow"><span class="rsn"><b>${esc(x.name)}</b></span><span class="num rso">${rub(x.old)}</span><span class="num rsw"><b>${rub(x.to)}</b></span></div>`).join('') : '';
  return `<div class="card rsset"><div class="rshead"><b>Переоценка №${r.no || ''}</b>${rsTag(r)}</div>
      <dl class="spec"><dt>Дата документа</dt><dd>${esc(dmy(rsDd(r)))}</dd><dt>Вид цен</dt><dd>${esc((ptById(r.pt) || ptBase(r.org) || {}).name || '')}</dd><dt>Что поменять</dt><dd>${esc(rsWhat(r))}${r.round ? ', с округлением до рубля' : r.mode === 'man' ? '' : ', округление ' + esc(ptRoundTxt(ptById(r.pt) || ptBase(r.org)))}</dd><dt>Цены действуют с</dt><dd>${esc(rsAt(r.at))}</dd>${r.done ? `<dt>Проведена</dt><dd>${esc(rsAt(r.doneAt))}</dd>` : ''}<dt>Позиций</dt><dd>${rows.length}</dd>${r.by ? `<dt>Создал</dt><dd>${esc(r.by)}</dd>` : ''}<dt>Комментарий</dt><dd>${r.cm ? esc(r.cm) : '<span class="muted">—</span>'}</dd></dl>
      <div><button class="btn" data-act="rs-copy" data-id="${r.id}">${ico('copy-plus')}Добавить копированием</button></div></div>
    <div class="muted sm" style="margin:0 2px 8px">${r.rows && !r.draft ? 'Цена до и после, как было при проведении.' : 'Старая цена — та, что будет действовать к дате переоценки.'}</div>
    <div class="card flush rslist">${list || '<div class="empty">Позиций нет.</div>'}</div>`;
}
/* post: провести (сразу или с назначенной даты); иначе только записать черновик — цены не меняются */
function saveResched(post) {
  const d = S.rsd, cats = d.cats.filter(id => catById(id)), time = d.time.trim(), no = Math.round(num(d.no));
  if (!(no > 0)) { toast('Укажите номер документа'); return false; }
  if (D.resched.some(x => x.org === S.org && x.no === no && x.id !== d.id)) { toast('Переоценка №' + no + ' уже есть. Укажите другой номер.'); return false; }
  if (!d.dd) { toast('Укажите дату документа'); return false; }
  if (!d.date) { toast('Укажите, с какой даты действуют цены'); return false; }
  if (time && !/^([01]?\d|2[0-3]):[0-5]\d$/.test(time)) { toast('Время укажите в виде 03:00'); return false; }
  if (post) {
    if (!cats.length) { toast('Добавьте в документ хотя бы одну позицию'); return false; }
    if (d.mode === 'man' && !cats.every(id => rsManOk(d, id))) { toast('Впишите новую цену у каждой позиции'); return false; }
    if (!rsGood(d.mode, d.value)) { toast(d.mode === 'pct' ? 'Проверьте процент: он больше −100' : 'Проверьте цену'); return false; }
  }
  const at = rsAtOf(d), later = at > nowLocal(), old = d.id && D.resched.find(x => x.id === d.id);
  if (old && old.done) { toast('Документ уже проведён'); return false; }
  const vals = d.mode === 'man' ? Object.fromEntries(cats.filter(id => rsManOk(d, id)).map(id => [id, num(d.vals[id])])) : undefined;
  const r = Object.assign(old || { id: uid('rs'), org: S.org, done: false, by: ME, made: nowLocal() }, { no, dd: d.dd, pt: (ptById(d.pt) || ptBase(S.org)).id, cats, mode: d.mode, value: rsGood(d.mode, d.value) ? num(d.value) : 0, vals, cm: (d.cm || '').trim(), at: post && !later ? nowLocal() : at, draft: !post });
  if (!old) D.resched.push(r);
  if (!post) { D.prices = D.prices.filter(x => x.doc !== r.id); delete r.rows; logAct(`Переоценка №${no} записана (черновик)`, S.org, S.org); toast('Сохранено. Цены не поменяются, пока документ не проведён.'); d.id = r.id; save(); render(); return; }
  postResched(r);
  if (later) { logAct(`Проведена переоценка №${no}: цены поменяются ${rsAt(r.at)}, позиций ${cats.length}`, S.org, S.org); toast('Проведено. Цены поменяются ' + rsAt(r.at)); S.rsv = null; }
  else { r.done = true; r.doneAt = nowLocal(); logAct(`Переоценка №${no} проведена: ${rsWhat(r)}, позиций ${cats.length}`, S.org, S.org); S.rsv = r.id; }
  S.rsd = null; save(); render();
}
/* ---------- Справочники: каталог, переоценка, единицы, НДС, фасовка, категории ---------- */
const CAT_PAGE = 50;
const byName = (a, b) => a.name.localeCompare(b.name, 'ru');
/* подменю слева: справочники и документы — группы со своими вкладками */
const SUBNAV = { catalog: [CAT_VIEWS, () => catView(), 'cview'], docs: [DOC_VIEWS, () => docView(), 'dview'] };
const catView = () => (CAT_VIEWS.find(x => x[0] === S.cview) || CAT_VIEWS[0])[0];
const orgGroups = () => D.groups.filter(g => g.org === S.org);
const gById = id => D.groups.find(g => g.id === id);
const gKids = id => orgGroups().filter(g => g.parent === id);
const gSub = id => [id].concat(gKids(id).flatMap(g => gSub(g.id)));
const gWalk = (parent = '', d = 0) => gKids(parent).flatMap(g => [[g, d], ...gWalk(g.id, d + 1)]);
const gPath = id => { const n = []; for (let g = gById(id); g; g = gById(g.parent)) n.unshift(g.name); return n.join(' › '); };
const gAnc = id => { const a = []; for (let g = gById(id); g; g = gById(g.parent)) a.push(g.id); return a; };
const gOwn = c => (c.group && gById(c.group) ? c.group : 'none');
/* сколько позиций в категории вместе со вложенными */
function gCounts(list) {
  const direct = {}, out = {};
  list.forEach(c => { const k = gOwn(c); direct[k] = (direct[k] || 0) + 1; });
  const roll = id => (out[id] = (direct[id] || 0) + gKids(id).reduce((s, g) => s + roll(g.id), 0));
  gKids('').forEach(g => roll(g.id));
  out.none = direct.none || 0; out.all = list.length;
  return out;
}
const groupSel = (name, cur, skip = [], root = 'Без категории') => `<select class="input" id="f-${name}" name="${name}"><option value="">${root}</option>${gWalk().filter(([g]) => !skip.includes(g.id)).map(([g]) => `<option value="${g.id}" ${g.id === cur ? 'selected' : ''}>${esc(gPath(g.id))}</option>`).join('')}</select>`;

/* общая полоса значков над таблицей/деревом; выбранные строки хранятся в S.sel = {tbl, ids, anchor, cur}, cur — строка под курсором.
   need: '' всегда доступна, '1' ровно одна строка, '+' хотя бы одна; k: ins / copy / del — какая клавиша нажимает значок */
const selOf = tbl => (S.sel && S.sel.tbl === tbl ? S.sel.ids : []);
const curOf = tbl => (S.sel && S.sel.tbl === tbl ? S.sel.cur : null);
const rowCls = (tbl, id) => (selOf(tbl).includes(id) ? ' sel' : '') + (curOf(tbl) === id ? ' cur' : '');
const needOk = (need, n) => !need || (need === '1' ? n === 1 : n > 0);
const tbar = (tbl, items) => `<div class="tbar" data-tbl="${tbl}">${items.map(it => it === '|' ? '<span class="sep"></span>' : `<button type="button" class="${it.txt ? 'btn sm p tbt' : 'tb ' + (it.c || '')}" data-act="${it.a}" ${it.id != null ? `data-id="${esc(it.id)}"` : ''} ${it.k ? `data-k="${it.k}"` : ''} data-need="${it.need || ''}" data-tip="${it.t}" aria-label="${it.t}" ${needOk(it.need, selOf(tbl).length) && !it.dis ? '' : 'disabled'}>${ico(it.i)}${it.txt || ''}</button>`).join('')}${GRIDS[tbl] ? `<span class="sep"></span><button type="button" class="tb" data-act="cols" data-tbl="${tbl}" data-tip="Настроить список" aria-label="Настроить список">${ico('cols')}</button>` : ''}</div>`; /* настройка — всего списка, а не первой колонки */
const tbIcons = items => items.filter(Boolean).map(it => `<button type="button" class="tb ${it.c || ''}" data-act="${it.a}" ${it.id != null ? `data-id="${esc(it.id)}"` : ''} data-tip="${it.t}" aria-label="${it.t}">${ico(it.i)}</button>`).join('');
function selSet(tbl, ids, anchor, cur) {
  S.sel = { tbl, ids, anchor, cur };
  const t = document.querySelector(`table[data-tbl="${tbl}"]`);
  if (t) t.querySelectorAll('tr[data-row]').forEach(r => { r.classList.toggle('sel', ids.includes(r.dataset.row)); r.classList.toggle('cur', r.dataset.row === cur); });
  document.querySelectorAll(`.tbar[data-tbl="${tbl}"] [data-need]:not([data-need=""])`).forEach(b => { b.disabled = !needOk(b.dataset.need, ids.length); });
  const n = document.querySelector(`.seln[data-tbl="${tbl}"]`); if (n) n.textContent = selTxt(ids.length);
}
const selTxt = n => (n > 1 ? ` · выбрано ${n}` : '');
function rowPick(tr, e) {
  const tbl = tr.closest('table').dataset.tbl, rows = [...tr.closest('table').querySelectorAll('tr[data-row]')], id = tr.dataset.row;
  let ids = selOf(tbl), anchor = S.sel && S.sel.tbl === tbl ? S.sel.anchor : id;
  if (e.shiftKey) { const a = Math.max(0, rows.findIndex(r => r.dataset.row === anchor)), b = rows.indexOf(tr); ids = rows.slice(Math.min(a, b), Math.max(a, b) + 1).map(r => r.dataset.row); }
  else if (e.ctrlKey || e.metaKey) { ids = ids.includes(id) ? ids.filter(x => x !== id) : ids.concat(id); anchor = id; }
  else { ids = [id]; anchor = id; }
  selSet(tbl, ids, anchor, id);
}
/* клавиши в таблицах, как в Проводнике и 1С: стрелки, Shift+стрелки, Home/End, PgUp/PgDn, Ctrl+A, Esc, Enter/F2 открыть, Ins добавить, F9 копировать, Del удалить */
function gridKey(e) {
  const t = (S.sel && document.querySelector(`table[data-tbl="${S.sel.tbl}"]`)) || document.querySelector('table[data-tbl]');
  if (!t) { const b = S.rsd && $(`.tbar[data-tbl="rsd"] .tb[data-k="${e.key === 'Insert' ? 'ins' : e.key === 'Delete' ? 'del' : '-'}"]`); if (b && !b.disabled) { b.click(); return true; } return false; } /* документ переоценки: Ins подобрать, Del убрать */
  const tbl = t.dataset.tbl, trs = [...t.querySelectorAll('tr[data-row]')], rows = trs.map(r => r.dataset.row), k = e.key;
  const press = key => { const b = document.querySelector(`.tbar[data-tbl="${tbl}"] .tb[data-k="${key}"]`); if (!b || b.disabled) return false; b.click(); return true; };
  if (k === 'Insert') return press('ins');
  if (k === 'F9') return press('copy');
  if (k === 'Delete') return press('del');
  if (!rows.length) return false;
  const s = S.sel && S.sel.tbl === tbl ? S.sel : null, cur = s && rows.includes(s.cur) ? s.cur : null;
  /* e.code, а не e.key: в русской раскладке key = «ф». Ctrl+A берёт всю группу, а не только страницу */
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyA') { const all = GRIDS[tbl] && GRIDS[tbl].all ? GRIDS[tbl].all() : rows; selSet(tbl, all, rows[0], cur || rows[0]); return true; }
  if (k === 'Escape') { if (!s || !s.ids.length) return false; selSet(tbl, [], null, null); return true; }
  if (k === 'Enter' || k === 'F2') { if (!cur || (e.target.closest && e.target.closest('button,a'))) return false; const tr = trs[rows.indexOf(cur)]; runAct(tr.dataset.dbl, tr); return true; }
  const box = t.closest('.content') || document.documentElement, page = Math.max(1, Math.floor(box.clientHeight / (trs[0].offsetHeight || 40)) - 1);
  const step = { ArrowDown: 1, ArrowUp: -1, PageDown: page, PageUp: -page, Home: -1e9, End: 1e9 }[k];
  if (step === undefined || e.ctrlKey || e.altKey || e.metaKey) return false;
  const i = cur ? rows.indexOf(cur) : step > 0 ? -1 : rows.length, n = rows[Math.min(rows.length - 1, Math.max(0, i + step))];
  if (e.shiftKey) { const a = s && rows.includes(s.anchor) ? s.anchor : cur || n, x = rows.indexOf(a), y = rows.indexOf(n); selSet(tbl, rows.slice(Math.min(x, y), Math.max(x, y) + 1), a, n); }
  else selSet(tbl, [n], n, n);
  trs[rows.indexOf(n)].scrollIntoView({ block: 'nearest' });
  return true;
}

/* колонки таблиц: набор задан заранее (GRIDS), пользователь выбирает видимые, порядок и ширину — S.cols[tbl]; сортировка — S.sort[tbl] */
const colOrder = (tbl, all) => { const o = (((S.cols || {})[tbl] || {}).order || []).filter(k => all[k]); return o.concat(Object.keys(all).filter(k => !o.includes(k))); };
const colsOf = tbl => { const g = GRIDS[tbl], c = (S.cols || {})[tbl] || {}; return colOrder(tbl, g.cols).filter(k => g.cols[k].must || (c.show ? c.show.includes(k) : g.cols[k].def)); };
const sortOf = tbl => (S.sort || {})[tbl] || (GRIDS[tbl] || {}).def || {};
const colVal = (col, r) => (col.sort || col.csv)(r);
function sortRows(tbl, rows) {
  const s = sortOf(tbl), col = GRIDS[tbl].cols[s.k]; if (GRIDS[tbl].nosort || !col || !(col.sort || col.csv)) return rows;
  return rows.sort((a, b) => { const x = colVal(col, a), y = colVal(col, b); return s.d * (typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), 'ru', { numeric: true })) || byName(a, b); });
}
/* ширина колонки по содержимому: текст меряем на canvas по ВСЕМ строкам списка (не только по странице), чтобы ширина не прыгала.
   shortcut: меряем на каждой отрисовке; на десятках тысяч позиций — считать один раз при изменении данных */
const MCTX = document.createElement('canvas').getContext('2d');
let FAM = '';
const fnt = (wt, px) => `${wt} ${px}px ${FAM || (FAM = getComputedStyle(document.body).fontFamily)}`;
const txW = (s, f) => { MCTX.font = f; return MCTX.measureText(String(s ?? '')).width; };
/* без fit меряем текст csv тем шрифтом, каким он нарисован: жирное имя, тег или обычный текст */
const cellW = (c, r) => { const h = c.td ? String(c.td(r)) : '', s = c.csv(r); return /^<b>/.test(h) ? txW(s, fnt(700, 14)) : /^<span class="tag/.test(h) ? txW(s, fnt(600, 12)) + 20 : txW(s, fnt(400, 14)); };
function gridW(tbl, rows) {
  const g = GRIDS[tbl], user = ((S.cols || {})[tbl] || {}).wd || {}; /* wd, не w: старые ширины от прежнего растягивания были искажены */
  /* колонки с переносом (название, категория…) без ширины: делят свободное место, но не уже min; остальные — точно по содержимому */
  return Object.fromEntries(colsOf(tbl).map((k, i) => {
    if (user[k]) return [k, { w: user[k], min: user[k] }];
    const c = g.cols[k], h = (c.h ?? c.t).toUpperCase(), wrap = /\bwrap\b/.test(c.cls || '');
    const head = txW(h, fnt(600, 12)) + h.length * .6 + 14 + 20; /* стрелка сортировки, поля */
    const cell = rows.reduce((m, r) => Math.max(m, c.fit ? c.fit(r) : c.csv ? cellW(c, r) : 0), 0);
    const w = Math.ceil(Math.max(c.w || 0, head, (wrap ? Math.min(cell, 150) : cell) + 48)); /* 2×20 поля ячейки + 8 запас */
    return [k, wrap ? { min: w } : { w, min: w }];
  }));
}
/* выравнивание колонки (правая кнопка по заголовку): своё у пользователя, иначе код по центру, остальное как задано в колонке */
const alOf = (tbl, k) => (((S.cols || {})[tbl] || {}).al || {})[k] || (k === 'code' ? 'c' : '');
const alCls = (tbl, k) => { const a = alOf(tbl, k); return a ? ' al-' + a : ''; };
function gridHead(tbl, rows, cls) {
  const g = GRIDS[tbl], s = sortOf(tbl), W = gridW(tbl, rows), auto = Object.values(W).some(x => !x.w);  /* nosort: дерево, сортировка колонками сломала бы вложенность */
  return `<table class="${cls} grid" data-tbl="${tbl}" style="min-width:${Object.values(W).reduce((a, x) => a + x.min, 0)}px"><tr>${colsOf(tbl).map((k, i) => { const c = g.cols[k], srt = !g.nosort && !!(c.sort || c.csv);
    return `<th class="${c.cls || ''}${alCls(tbl, k)}${srt ? ' srt' : ''}${s.k === k ? ' on' : ''}" draggable="true" data-k="${k}" ${srt ? `data-act="sort" data-tbl="${tbl}" data-id="${k}"` : ''} data-min="${W[k].min}" ${W[k].w ? `style="width:${W[k].w}px"` : ''}><span class="tht">${c.h ?? c.t}</span>${s.k === k ? `<i class="ar" aria-label="${s.d > 0 ? 'по возрастанию' : 'по убыванию'}">${s.d > 0 ? '▲' : '▼'}</i>` : ''}<span class="rz" data-rz="${k}" aria-hidden="true"></span></th>`; }).join('')}<th class="fill" aria-hidden="true" ${auto ? 'style="width:0"' : ''}></th></tr>`;
}
/* последняя пустая колонка забирает свободное место: остальные стоят ровно той ширины, что задана */
const gridRow = (tbl, r) => colsOf(tbl).map(k => { const c = GRIDS[tbl].cols[k]; return `<td class="${c.cls || ''}${alCls(tbl, k)}">${c.td ? c.td(r) : esc(String(c.csv(r) ?? ''))}</td>`; }).join('') + '<td class="fill"></td>';
function colsForm(tbl) {
  const g = GRIDS[tbl], on = colsOf(tbl);
  return `<div class="colhd"><span class="muted">Колонки списка</span><button type="button" class="qh wide" data-tip="Галочка показывает колонку. Порядок: перетащите строку здесь или заголовок колонки прямо в таблице. Ширину тяните за правый край заголовка, двойной щелчок по краю — по содержимому." aria-label="Как настроить список">${ico('help')}</button></div>
    <ul class="colist" id="colist">${colOrder(tbl, g.cols).map(k => `<li draggable="true" data-k="${k}"><span class="grip" aria-hidden="true">${ico('grip')}</span><label class="chk"><input type="checkbox" name="c-${k}" ${on.includes(k) ? 'checked' : ''} ${g.cols[k].must ? 'disabled' : ''}><span>${g.cols[k].t}</span></label></li>`).join('')}</ul>
    <button type="button" class="btn sm" data-act="cols-reset" data-tbl="${tbl}">${ico('undo')}Как было по умолчанию</button>`;
}
/* выгрузка списка в Excel: настоящий .xlsx (zip без сжатия), иначе Excel не знает ширину колонок; шапка жирная, закреплена, с фильтром.
   Строки пишутся как inlineStr — Excel не примет текст за формулу */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = -1; for (const x of b) c = CRC_T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function zipStore(files) {
  const enc = new TextEncoder(), loc = [], cen = []; let off = 0;
  for (const [name, txt] of files) {
    const n = enc.encode(name), d = enc.encode(txt), crc = crc32(d), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
    [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x800, 2], [12, 0x21, 2], [14, crc, 4], [18, d.length, 4], [22, d.length, 4], [26, n.length, 2]].forEach(([o, v, s]) => s === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [14, 0x21, 2], [16, crc, 4], [20, d.length, 4], [24, d.length, 4], [28, n.length, 2], [42, off, 4]].forEach(([o, v, s]) => s === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    loc.push(h, n, d); cen.push(c, n); off += 30 + n.length + d.length;
  }
  const e = new DataView(new ArrayBuffer(22)), size = cen.reduce((s, x) => s + x.byteLength, 0);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...loc, ...cen, e], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
function xlsxOut(name, tbl, rows) {
  const g = GRIDS[tbl], keys = colsOf(tbl).filter(k => g.cols[k].csv);
  const x = s => String(s ?? '').replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[ch]);
  const col = i => (i >= 26 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  const data = [keys.map(k => g.cols[k].t), ...rows.map(r => keys.map(k => g.cols[k].csv(r)))], last = col(keys.length - 1) + data.length;
  const wch = keys.map((k, i) => Math.min(70, Math.max(...data.map(l => String(l[i] ?? '').length)) + 3));
  const cell = (v, r, i) => typeof v === 'number' ? `<c r="${col(i)}${r}"${r > 1 ? '' : ' s="1"'}><v>${v}</v></c>` : `<c r="${col(i)}${r}" t="inlineStr"${r > 1 ? '' : ' s="1"'}><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const blob = zipStore([
    ['[Content_Types].xml', `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook ${NS} xmlns:r="${R}"><sheets><sheet name="Список" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Список'!$A$1:$${col(keys.length - 1)}$${data.length}</definedName></definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${H}<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', `${H}<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${wch.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${data.map((l, j) => `<row r="${j + 1}">${l.map((v, i) => cell(v, j + 1, i)).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${last}"/></worksheet>`],
  ]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.xlsx';
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const nextCode = () => D.cat.reduce((m, c) => Math.max(m, +c.code || 0), 0) + 1;
const GRIDS = {
  cat: { def: { k: 'code', d: 1 }, cols: {
    code: { t: 'Код', def: 1, cls: 'num', csv: c => +c.code || 0 },
    photo: { t: 'Фото', h: '', def: 1, w: 76, cls: 'ph-c', td: c => c.photo ? `<img class="thumb" src="${esc(c.photo)}" alt="">` : `<span class="thumb none">${ico('photo')}</span>` },
    name: { t: 'Название', def: 1, must: 1, cls: 'wrap', csv: c => c.name, fit: c => txW(c.name, fnt(700, 14)) + (c.archived ? 84 : 0), td: c => `<b>${esc(c.name)}</b>${c.archived ? ' <span class="tag n">в архиве</span>' : ''}` },
    group: { t: 'Категория', def: 1, cls: 'wrap muted', csv: c => (c.group && gById(c.group) ? gPath(c.group) : '') },
    type: { t: 'Тип', def: 1, csv: c => catTypeName(c.type), fit: c => txW(catTypeName(c.type), fnt(600, 12)) + 20, td: c => `<span class="tag ${c.type === 'dish' ? '' : 'n'}">${catTypeName(c.type)}</span>` },
    price: { t: 'Цена', def: 1, cls: 'r num', csv: c => catPrice(c, cptCur().id) || 0, fit: c => Math.max(txW(rub(catPrice(c, cptCur().id)), fnt(700, 14)), txW('за ' + c.unit, fnt(400, 12.5))), td: c => `<b>${rub(catPrice(c, cptCur().id))}</b><div class="muted sm">за ${esc(c.unit)}</div>` },
    print: { t: 'Название для печати', cls: 'wrap', csv: c => c.print },
    unit: { t: 'Единица', csv: c => c.unit },
    pack: { t: 'Фасовка', csv: c => (D.packs.find(p => p.id === c.pack) || {}).name || '' },
    vat: { t: 'НДС', csv: c => c.vat },
    bc: { t: 'Штрихкоды', cls: 'wrap', csv: c => c.barcodes.join(', '), fit: c => c.barcodes.reduce((s, b) => s + txW(b, fnt(400, 12)) + 20, 0), td: c => c.barcodes.map(b => `<span class="bc">${esc(b)}</span>`).join('') },
    used: { t: 'В меню', cls: 'r num', csv: c => catUsed(c.id), td: c => catUsed(c.id) || '' },
  }, all: () => catRows().rows.map(c => c.id) },
  msecs: { nosort: 1, cols: {
    name: { t: 'Название', must: 1, def: 1, csv: r => r.id, fit: r => txW(r.id, fnt(r.d ? 500 : 700, 14)) + r.d * 22 + 30, td: r => `${msLines(r)}<span class="mstn" style="padding-left:${r.d * 22}px"><button class="fold ${r.k ? '' : 'none'} ${S.msShut?.[r.id] ? 'shut' : ''}" data-act="msfold" data-id="${esc(r.id)}" aria-label="Свернуть или развернуть">${ico('chev')}</button>${r.d ? `<span>${esc(r.id)}</span>` : `<b>${esc(r.id)}</b>`}</span>` },
    code: { t: 'Код', must: 1, def: 1, cls: 'r num', csv: r => D.msx[r.id].code, td: r => D.msx[r.id].code },
  }, all: () => msRows().map(r => r.id) },
  units: { def: { k: 'name', d: 1 }, cols: dictCols('units'), all: () => D.units.slice() },
  vats: { def: { k: 'name', d: 1 }, cols: dictCols('vats'), all: () => D.vats.slice() },
  packs: { def: { k: 'name', d: 1 }, cols: {
    name: { t: 'Название', must: 1, def: 1, cls: 'wrap', csv: p => p.name, td: p => `<b>${esc(p.name)}</b>` },
    qty: { t: 'Количество', def: 1, cls: 'r num', csv: p => p.qty, td: p => p.qty.toLocaleString('ru-RU') },
    unit: { t: 'Единица', def: 1, csv: p => p.unit },
    use: { t: 'Позиций', def: 1, cls: 'r num', csv: p => packUse(p.id), td: p => packUse(p.id) || '' },
  }, all: () => packRows().map(p => p.id) },
  groups: { nosort: 1, cols: {
    code: { t: 'Код', def: 1, cls: 'r num', csv: g => gById(g.id).code || '', td: g => gById(g.id).code || '' },
    name: { t: 'Категория', must: 1, def: 1, cls: 'wrap', csv: g => gPath(g.id), fit: g => txW(g.name, fnt(700, 14)) + g.d * 24, td: g => `<b style="margin-left:${g.d * 24}px">${esc(g.name)}</b>` },
    kids: { t: 'Вложенных', def: 1, cls: 'r num', csv: g => gKids(g.id).length, td: g => gKids(g.id).length || '' },
    use: { t: 'Позиций', def: 1, cls: 'r num', csv: g => g.n, td: g => g.n || '' },
  }, all: () => gWalk().map(([g]) => g.id) },
  ptypes: { def: { k: 'name', d: 1 }, cols: {
    name: { t: 'Название', must: 1, def: 1, cls: 'wrap', csv: p => p.name, fit: p => txW(p.name, fnt(700, 14)) + (p.base ? 90 : 0), td: p => `<b>${esc(p.name)}</b>${p.base ? ' <span class="tag">основной</span>' : ''}` },
    rnd: { t: 'Округление', def: 1, cls: 'num', csv: p => ptRoundTxt(p), td: p => esc(ptRoundTxt(p)) },
    vat: { t: 'С НДС', def: 1, cls: 'tg', csv: p => (p.vat !== false ? 'да' : 'нет'), td: p => (p.vat !== false ? 'да' : 'нет') },
    note: { t: 'Комментарий', def: 1, cls: 'wrap muted', csv: p => p.note || '' },
    menus: { t: 'Меню', def: 1, cls: 'r num', csv: p => ptMenus(p).length, td: p => ptMenus(p).length || '' },
    set: { t: 'Своих цен', def: 1, cls: 'r num', csv: p => ptSet(p), fit: p => (p.base ? txW('из каталога', fnt(400, 14)) : txW(ptSet(p), fnt(400, 14))), td: p => (p.base ? '<span class="muted">из каталога</span>' : ptSet(p) || '') },
  }, all: () => ptsOf(S.org).map(p => p.id) },
  resched: { cols: {
    no: { t: '№', must: 1, def: 1, cls: 'num', csv: r => +r.no || 0, fit: r => txW('№' + (r.no || ''), fnt(700, 14)) + 10, td: r => `<b>№${r.no || ''}</b>` },
    dd: { t: 'Дата', def: 1, cls: 'num', csv: r => dmy(rsDd(r)), fit: r => txW(dmy(rsDd(r)), fnt(400, 14)), sort: r => rsDd(r) },
    at: { t: 'Действует с', def: 1, cls: 'num', csv: r => rsAt(r.at), fit: r => txW(rsAt(r.at), fnt(400, 14)), sort: r => r.at },
    pt: { t: 'Вид цен', def: 1, csv: r => (ptById(r.pt) || ptBase(r.org) || {}).name || '', fit: r => txW((ptById(r.pt) || ptBase(r.org) || {}).name || '', fnt(400, 14)) },
    what: { t: 'Что поменять', def: 1, csv: r => rsWhat(r), fit: r => txW(rsWhat(r), fnt(700, 14)), td: r => `<b>${esc(rsWhat(r))}</b>` },
    cats: { t: 'Позиции', def: 1, cls: 'wrap', csv: r => r.cats.map(id => (catById(id) || { name: '—' }).name).join(', '), fit: () => 150,
      td: r => { const n = r.cats.map(id => (catById(id) || { name: '—' }).name); return esc(n.slice(0, 3).join(', ')) + (n.length > 3 ? ` <span class="muted">и ещё ${n.length - 3}</span>` : ''); } },
    cm: { t: 'Комментарий', def: 1, cls: 'wrap', csv: r => r.cm || '', fit: () => 150 },
    st: { t: 'Состояние', def: 1, csv: r => rsSt(r)[0], fit: r => txW(rsSt(r)[0], fnt(600, 12)) + 26, td: rsTag },
  }, all: () => rsList().map(r => r.id) },
};
/* общая таблица справочника: полоса значков, шапка, строки с выделением и двойным щелчком */
function gridCard(tbl, rows, bar, dbl, empty) {
  const body = sortRows(tbl, rows.slice()).map(r => `<tr class="${rowCls(tbl, r.id)}" data-row="${esc(r.id)}" data-dbl="${dbl}" data-id="${esc(r.id)}"${tbl === 'msecs' ? ' draggable="true"' : ''}>${gridRow(tbl, r)}</tr>`).join('');
  return `<div class="card flush">${tbar(tbl, bar)}${gridHead(tbl, rows, 'dict')}${body}</table>${rows.length ? '' : `<div class="empty">${empty}</div>`}</div>
    <div class="pager"><span class="muted">${rows.length ? `Всего: ${rows.length}` : ''}<span class="seln" data-tbl="${tbl}">${selTxt(selOf(tbl).length)}</span></span></div>`;
}
const xlsBtn = (a, n) => ({ a, i: 'excel', t: 'Выгрузить список в Excel', c: 'g', dis: !n });

/* документы: переоценка (позже приход, списание). Это не справочники: документ меняет данные с указанной даты */
function pDocs() {
  const v = docView(), [acts, body] = ({ resched: cResched }[v])();
  return pane(head(DOC_VIEWS.find(x => x[0] === v)[1], acts, S.org, 'Документы') + body);
}
function pCatalog() {
  const v = catView(), [acts, body] = ({ items: cItems, ptypes: cPtypes, units: () => cDict('units'), vats: () => cDict('vats'), packs: cPacks, groups: cGroups }[v])();
  return pane(head(CAT_VIEWS.find(x => x[0] === v)[1], acts, S.org, 'Справочники') + `<div class="cviews">${tabbar(CAT_VIEWS, v, 'cview')}</div>` + body);
}

/* каталог: слева дерево категорий, справа поиск, фильтры и страницы по 50 позиций */
const cptCur = () => { const p = ptById(S.cpt); return p && p.org === S.org ? p : ptBase(S.org); };
function catRows() {
  const q = (S.cq || '').trim().toLowerCase(), ty = S.ctype || '', gp = S.cgrp || '', arch = !!S.carch;
  if (gp && gp !== 'none' && !gById(gp)) S.cgrp = '';
  const all = D.cat.filter(c => c.org === S.org && !c.archived === !arch), /* «Показать архивные» — только архивные */ ids = gp && gp !== 'none' ? gSub(gp) : [];
  const base = all.filter(c => (!S.cgrp || (S.cgrp === 'none' ? gOwn(c) === 'none' : ids.includes(c.group))) && (!q || (c.code + ' ' + c.name + ' ' + c.print + ' ' + c.barcodes.join(' ')).toLowerCase().includes(q)));
  const rows = sortRows('cat', base.filter(c => !ty || c.type === ty));
  return { all, base, rows, q, ty, arch };
}
function cItems() {
  const { all, base, rows, q, ty, arch } = catRows();
  const key = [q, ty, S.cgrp || '', arch].join('|');
  if (S.ckey !== key) { S.ckey = key; S.cpage = 0; }
  const pages = Math.max(1, Math.ceil(rows.length / CAT_PAGE)); S.cpage = Math.min(Math.max(0, S.cpage || 0), pages - 1);
  const from = S.cpage * CAT_PAGE, shown = rows.slice(from, from + CAT_PAGE), counts = gCounts(all);

  const anc = S.cgrp && S.cgrp !== 'none' ? gAnc(S.cgrp) : [];
  const rec = (pid, d) => gKids(pid).map(g => {
    const kids = gKids(g.id).length > 0, open = kids && ((S.gopen || {})[g.id] ?? (d === 0 || anc.includes(g.id)));
    return `<div class="tn d${d + 1} ${S.cgrp === g.id ? 'on' : ''}" data-act="gpick" data-id="${g.id}" draggable="true"><button class="fold ${kids ? '' : 'none'} ${open ? '' : 'shut'}" data-act="gfold" data-id="${g.id}" aria-label="Свернуть или развернуть">${ico('chev')}</button><span class="nm">${esc(g.name)}</span><span class="cnt">${counts[g.id] || 0}</span></div>` + (open ? rec(g.id, d + 1) : '');
  }).join('');
  const realG = !!S.cgrp && S.cgrp !== 'none', cg = realG && gById(S.cgrp), sib = cg ? gKids(cg.parent) : [], gi = sib.indexOf(cg);
  const tree = `<nav class="ctree" aria-label="Категории">${tbar('grp', [{ a: 'cg-add', i: 'folder-plus', t: 'Добавить группу', c: 'g', id: realG ? S.cgrp : '' }, { a: 'cg-edit', i: 'pencil', t: 'Изменить группу', c: 'y', id: S.cgrp, dis: !realG }, { a: 'cg-del', i: 'trash', t: 'Удалить группу', c: 'r', id: S.cgrp, dis: !realG }, '|', { a: 'cg-mv', i: 'arrow-up', t: 'Выше', c: 'b', id: -1, dis: gi < 1 }, { a: 'cg-mv', i: 'arrow-down', t: 'Ниже', c: 'b', id: 1, dis: !cg || gi === sib.length - 1 }])}
    <div class="tn root ${!S.cgrp ? 'on' : ''}" data-act="gpick" data-id="">${ico('list')}<span class="nm">Все позиции</span><span class="cnt">${counts.all}</span></div>${rec('', 0)}
    ${counts.none ? `<div class="tn root ${S.cgrp === 'none' ? 'on' : ''}" data-act="gpick" data-id="none">${ico('box')}<span class="nm">Без категории</span><span class="cnt">${counts.none}</span></div>` : ''}</nav>`;

  const seg = `<div class="seg">${[['', 'Все']].concat(CAT_TYPES).map(([id, l]) => `<button class="${ty === id ? 'on' : ''}" data-act="tab" data-key="ctype" data-id="${id}">${l} <span class="muted">${id ? base.filter(c => c.type === id).length : base.length}</span></button>`).join('')}</div>`;
  const body = shown.map(c => `<tr class="${rowCls('cat', c.id)}" data-row="${c.id}" data-dbl="cat-edit" data-id="${c.id}" draggable="true">${gridRow('cat', c)}</tr>`).join('');
  const pager = `<div class="pager"><span class="muted">${rows.length ? `Показано ${from + 1}–${from + shown.length} из ${rows.length}` : ''}<span class="seln" data-tbl="cat">${selTxt(selOf('cat').length)}</span></span>${pages > 1 ? `<span class="grow"></span><button class="btn sm" data-act="cpage" data-id="-1" ${S.cpage ? '' : 'disabled'}>${ico('chev', 'back')}Назад</button><span class="muted">${S.cpage + 1} из ${pages}</span><button class="btn sm" data-act="cpage" data-id="1" ${S.cpage < pages - 1 ? '' : 'disabled'}>Дальше${ico('chev', 'fwd')}</button>` : ''}</div>`;
  const main = `<div class="cmain">
    <div class="cbar">${seg}<div class="acts"><label class="mb-pt" data-tip="Цены каталога показаны по этому виду цен">Вид цен<select class="input" data-chg="cpt" aria-label="Вид цен">${ptsOf(S.org).map(p => `<option value="${p.id}" ${p.id === cptCur().id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label><label class="chk"><input type="checkbox" data-chg="carch" ${arch ? 'checked' : ''}><span>Показать архивные</span></label><input class="input" style="width:230px" type="search" placeholder="Код, название или штрихкод" aria-label="Поиск по каталогу" data-chg="cq" value="${esc(S.cq || '')}"></div></div>
    <div class="card flush">${tbar('cat', (arch ? [{ a: 'cat-restore-sel', i: 'undo', t: 'Вернуть из архива', c: 'g', need: '+' }] : [{ a: 'cat-add', i: 'plus', t: 'Добавить (Ins)', c: 'g big', k: 'ins' }, { a: 'cat-copy', i: 'copy-plus', t: 'Добавить копированием (F9)', c: 'g', need: '1', k: 'copy' }, '|', { a: 'cat-del-sel', i: 'trash', t: 'Удалить или в архив (Del)', c: 'r', need: '+', k: 'del' }, '|', { a: 'cat-resched', i: 'percent', t: 'Переоценить отмеченные позиции по виду цен «' + esc(cptCur().name) + '»', c: 'g', need: '+' }]).concat(['|', { a: 'cat-csv', i: 'excel', t: 'Выгрузить список в Excel', c: 'g', dis: !rows.length }]))}${rows.length ? `${gridHead('cat', all, 'cat')}${body}</table>` : `<div class="empty">${all.length ? 'Ничего не найдено.' : arch ? 'В архиве пусто.' : 'Каталог пуст. Добавьте первую позицию.'}</div>`}</div>${pager}</div>`;
  return ['', `<div class="split gs">${tree}${main}</div>`];
}

/* форма позиции: закладки основное, штрихкоды, техкарта, БЖУ, фото, где используется */
const FTABS = [['main', 'Основное'], ['bc', 'Штрихкоды'], ['tech', 'Техкарта'], ['nutr', 'БЖУ'], ['photo', 'Фото']];
const bcChips = list => list.length ? list.map(b => `<span class="bcchip"><span class="num">${esc(b)}</span><button type="button" class="ibtn" data-act="bc-del" data-bc="${esc(b)}" data-tip="Убрать штрихкод" aria-label="Убрать штрихкод ${esc(b)}">${ico('close')}</button></span>`).join('') : '<span class="muted">Штрихкодов пока нет.</span>';
function usedBlock(c) {
  const ms = [...new Set(D.items.filter(i => i.cat === c.id).map(i => i.menu))].map(menuById).filter(Boolean);
  const hk = D.hk.filter(m => hkUses(m.groups, c.id)), cb = D.combos.filter(x => x.groups.some(g => g.cats.includes(c.id)));
  const mn = id => { const m = menuById(id); return m ? esc(m.name) : '—'; };
  const row = (ic, t, extra = '') => `<div class="urow">${ico(ic)}<span class="ut">${t}</span>${extra}</div>`;
  const out = ms.map(m => row('menu', `<b>Меню</b> «${esc(m.name)}»<span class="muted"> · ${esc(menuWhere(m).join(', ') || 'нигде не применено')}</span>`, `<button type="button" class="btn sm" data-act="cat-goto" data-id="${m.id}">Открыть меню</button>`))
    .concat(hk.map(m => row('key', `<b>Горячие клавиши</b>, режим «${esc(m.name)}»<span class="muted"> · ${mn(m.menu)}</span>`)), cb.map(x => row('combo', `<b>Комплекс</b> «${esc(x.name)}»<span class="muted"> · ${mn(x.menu)}</span>`)));
  return out.length ? out.join('') : '<div class="muted">Нигде не используется. Позицию можно ' + (c.hist ? 'убрать в архив.' : 'удалить.') + '</div>';
}
/* фото позиции: список, одно основное (оно в таблице и на кнопке кассы); правится в окне, сохраняется вместе с карточкой */
let PH = [];
const phRows = () => PH.length ? PH.map((p, i) => `<div class="phr"><span class="thumb big"><img src="${esc(p.src)}" alt=""></span>
  <label class="chk"><input type="radio" name="ph-main" data-phm="${i}" ${p.main ? 'checked' : ''}><span>Основное</span></label>
  <button type="button" class="tb r" data-act="ph-del" data-i="${i}" data-tip="Убрать фото" aria-label="Убрать фото">${ico('trash')}</button></div>`).join('') : `<div class="muted">Фото нет.</div>`;
const phDraw = () => { const l = $('#phl'); if (l) l.innerHTML = phRows(); };
/* история цен позиции: все записи таблицы цен — организация, вид цен, с какого момента, цена, документ */
function priceHist(c) {
  const now = nowLocal(), recs = D.prices.map((r, i) => [r, i]).filter(([r]) => r.cat === c.id).sort((x, y) => y[0].at.localeCompare(x[0].at) || y[1] - x[1]).map(x => x[0]);
  if (!recs.length) return '<div class="muted">Цен пока нет.</div>';
  const org = id => (D.orgs.find(o => o.id === id) || {}).name || '', pt = id => (ptById(id) || {}).name || '—';
  const cur = new Set(D.ptypes.map(p => (priceRec(c.id, p.id, now) || {}).id).filter(Boolean));
  const doc = r => { const d = r.doc && D.resched.find(x => x.id === r.doc); return d ? `<button type="button" class="btn sm" data-act="price-doc" data-id="${d.id}">Переоценка №${esc(d.no || '')}</button>` : `<span class="muted">${r.at === PRICE_START ? 'Начальная цена' : 'Правка карточки'}</span>`; };
  return `<div class="prh"><div class="prr h"><span>Организация</span><span>Вид цен</span><span>Действует с</span><span class="num">Цена</span><span>Документ</span></div>${recs.map(r => `<div class="prr"><span>${esc(org(r.org))}</span><span>${esc(pt(r.pt))}</span><span>${r.at === PRICE_START ? 'с начала' : esc(rsAt(r.at))}${r.at > now ? ' <span class="tag w">ждёт даты</span>' : cur.has(r.id) ? ' <span class="tag n">действует</span>' : ''}</span><span class="num"><b>${rub(r.price)}</b></span><span>${doc(r)}</span></div>`).join('')}</div>`;
}
function catForm(c, isNew) {
  PH = c.photos && c.photos.length ? c.photos.map(p => ({ ...p })) : c.photo ? [{ src: c.photo, main: 1 }] : [];
  const tabs = FTABS.concat(isNew ? [] : [['used', 'Где используется'], ['phist', 'История цен']]), n = c.nutr || {}, t = c.tech || {};
  const bp = ptBase(S.org), pv = c.id ? catPrice(c, bp.id) : c.price, ownP = p => { const r = c.id && priceRec(c.id, p.id, nowLocal()); return r ? r.price : ''; };
  const packs = D.packs.filter(p => p.org === S.org);
  const nf = (k, l, u) => `<div class="field"><label for="f-n${k}">${l}, ${u}</label><input class="input" id="f-n${k}" name="n${k}" inputmode="decimal" placeholder="0" value="${n[k] ?? ''}"></div>`;
  return `<div class="tabs ftabs" role="tablist">${tabs.map(([id, l], i) => `<button type="button" class="tab ${i ? '' : 'on'}" role="tab" data-act="ftab" data-id="${id}">${l}</button>`).join('')}</div>
    <div class="fpane on" data-p="main">
      <div class="frow fcode"><div class="field"><label for="f-code">Код</label><input class="input num" id="f-code" name="code" inputmode="numeric" maxlength="9" value="${c.code || ''}"><span class="hint">Уходит в кассу. Один код — одна позиция на всё предприятие.</span></div>
        <div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" value="${esc(c.name)}"></div></div>
      <div class="field"><label for="f-print">Название для печати</label><input class="input" id="f-print" name="print" placeholder="Если пусто, печатается название" value="${esc(c.print)}"></div>
      <div class="frow"><div class="field"><label for="f-type">Тип</label><select class="input" id="f-type" name="type">${CAT_TYPES.map(([id, l]) => `<option value="${id}" ${id === c.type ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="field"><label for="f-group">Категория</label>${groupSel('group', c.group)}</div></div>
      <div class="frow"><div class="field"><label for="f-unit">Единица</label><select class="input" id="f-unit" name="unit">${D.units.map(u => `<option ${u === c.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-pack">Фасовка</label><select class="input" id="f-pack" name="pack"><option value="">Без фасовки</option>${packs.map(p => `<option value="${p.id}" ${p.id === c.pack ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><span class="hint">Если выбрана фасовка, единица берётся из неё.</span></div></div>
      <div class="frow"><div class="field"><label for="f-vat">НДС</label><select class="input" id="f-vat" name="vat">${D.vats.map(u => `<option ${u === c.vat ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
        <div class="field"><label for="f-price">${ptsOf(S.org).length > 1 ? `Цена «${esc(ptBase(S.org).name)}», ₽` : 'Цена за единицу, ₽'}</label><input class="input" id="f-price" name="price" inputmode="decimal" value="${pv === '' ? '' : pv}"></div></div>
      ${ptsOf(S.org).filter(p => !p.base).length ? `<div class="frow ptp">${ptsOf(S.org).filter(p => !p.base).map(p => `<div class="field"><label for="f-pt${p.id}">Цена «${esc(p.name)}», ₽</label><input class="input" id="f-pt${p.id}" name="pt_${p.id}" inputmode="decimal" placeholder="0" value="${ownP(p)}"></div>`).join('')}</div>` : ''}
      ${isNew ? '' : c.archived ? `<button type="button" class="btn" data-act="cat-restore" data-id="${c.id}">${ico('undo')}Вернуть из архива</button>` : `<button type="button" class="btn bad" data-act="cat-del" data-id="${c.id}">${ico('trash')}Удалить или убрать в архив</button>`}
    </div>
    <div class="fpane" data-p="bc">
      <div class="field"><label for="f-bcnew">Новый штрихкод</label><div class="bcadd"><input class="input" id="f-bcnew" inputmode="numeric" maxlength="14" placeholder="От 8 до 14 цифр"><button type="button" class="btn" data-act="bc-add">${ico('plus')}Добавить</button></div>
        <span class="hint">Наведите сканер на поле или введите цифры, затем Enter. Один штрихкод может быть только у одной позиции организации.</span></div>
      <input type="hidden" name="bc" id="f-bc" data-cat="${esc(c.id || '')}" value="${esc(c.barcodes.join(','))}">
      <div class="bclist" id="bclist">${bcChips(c.barcodes)}</div>
    </div>
    <div class="fpane" data-p="tech">
      <div class="field"><label for="f-comp">Состав</label><textarea class="input" id="f-comp" name="comp" rows="3" placeholder="Из чего сделано: ингредиенты и выход">${esc(t.comp || '')}</textarea></div>
      <div class="field"><label for="f-desc">Описание и способ приготовления</label><textarea class="input" id="f-desc" name="desc" rows="3">${esc(t.desc || '')}</textarea></div>
    </div>
    <div class="fpane" data-p="nutr">
      <div class="frow">${nf('p', 'Белки', 'г')}${nf('f', 'Жиры', 'г')}</div><div class="frow">${nf('c', 'Углеводы', 'г')}${nf('kcal', 'Калорийность', 'ккал')}</div>
      <span class="hint">Значения на 100 г. Можно оставить пустыми.</span>
    </div>
    <div class="fpane" data-p="photo">
      <div class="phl" id="phl">${phRows()}</div>
      <input type="file" accept="image/*" multiple id="f-file" class="vh" data-photo aria-label="Добавить фото">
      <div class="photo-b"><label class="btn" for="f-file">${ico('plus')}Добавить фото</label><span class="hint">JPG или PNG, можно несколько сразу. Основное фото показывается в списке и на кнопке блюда на кассе, остальные — в карточке блюда.</span></div>
    </div>
    ${isNew ? '' : `<div class="fpane" data-p="used">${usedBlock(c)}</div><div class="fpane" data-p="phist">${priceHist(c)}</div>`}`;
}
/* удалить позицию каталога: окно посередине с вариантами, по нажатию всё делается само.
   В архив можно всегда: старые чеки и документы ссылаются на позицию. Удалить насовсем — только то, что не продавалось (c.hist).
   И архив, и удаление снимают позицию с меню, горячих клавиш и комплексов, иначе касса продолжит её продавать */
const hkDrop = (gs, ids) => gs.forEach(g => { g.items = g.items.filter(x => !ids.includes(x)); hkDrop(g.kids || [], ids); });
function catUnuse(ids) {
  D.items = D.items.filter(i => !ids.includes(i.cat));
  D.combos.forEach(x => x.groups.forEach(g => { g.cats = g.cats.filter(c => !ids.includes(c)); }));
  D.hk.forEach(m => hkDrop(m.groups, ids));
}
const catUses = c => ({ m: catUsed(c.id), h: D.hk.filter(m => hkUses(m.groups, c.id)).length, k: D.combos.filter(x => x.groups.some(g => g.cats.includes(c.id))).length });
const usesTxt = u => [u.m && `в меню: ${u.m}`, u.h && `на горячих клавишах: ${u.h} ${plural(u.h, 'режим', 'режима', 'режимов')}`, u.k && `в комплексах: ${u.k}`].filter(Boolean).join(', ');
let CAT_DEL = [];
function catDel(ids) {
  const cs = ids.map(catById).filter(c => c && !c.archived); if (!cs.length) return;
  CAT_DEL = cs.map(c => c.id);
  const one = cs.length === 1 ? cs[0] : null, used = cs.filter(c => usesTxt(catUses(c))), del = cs.filter(c => !c.hist), sold = cs.length - del.length;
  const line = c => `<li><b>${esc(c.name)}</b><span class="muted"> · ${usesTxt(catUses(c)) || 'нигде не используется'}${c.hist ? ', были продажи' : ''}</span></li>`;
  const info = one ? `<p class="muted">${usesTxt(catUses(one)) ? 'Сейчас стоит ' + usesTxt(catUses(one)) + '.' : 'Сейчас нигде не используется.'}${one.hist ? ' По позиции были продажи, поэтому удалить её нельзя, только убрать в архив.' : ''}</p>`
    : `<ul class="dlist">${cs.slice(0, 8).map(line).join('')}${cs.length > 8 ? `<li class="muted">и ещё ${cs.length - 8}</li>` : ''}</ul>`;
  const opt = (id, ic, t, d, bad) => `<button type="button" class="dopt${bad ? ' bad' : ''}" data-act="cat-do" data-id="${id}">${ico(ic)}<span><b>${t}</b><span class="muted">${d}</span></span></button>`;
  const off = used.length ? ' Уберётся из меню, горячих клавиш и комплексов.' : '';
  openModal({ title: one ? `Удалить «${one.name}»?` : `Удалить позиций: ${cs.length}?`, cancel: 'Отмена', body: info + `<div class="dopts">
    ${opt('arch', 'box', 'Убрать в архив', `Нигде не подбирается, в старых документах остаётся. Вернуть можно в любой момент.${off}`)}
    ${del.length ? opt('del', 'trash', used.some(c => !c.hist) ? 'Убрать отовсюду и удалить' : 'Удалить', `${one ? 'Позиция пропадёт' : `Пропадут из каталога: ${del.length}`} насовсем, отменить нельзя.${used.some(c => !c.hist) ? ' Сначала уберётся из меню, горячих клавиш и комплексов.' : ''}${sold && !one ? ` С продажами уйдут в архив: ${sold}.` : ''}`, 1) : ''}</div>` });
}
const showPane = id => { const b = $(`.ftabs [data-id="${id}"]`); if (b) A.ftab(b); };
function saveCat(fd, c) {
  const name = String(fd.get('name')).trim(), price = num(fd.get('price'));
  if (!name || !(price >= 0)) { showPane('main'); toast('Введите название и цену'); return false; }
  const craw = String(fd.get('code') ?? '').trim(), code = craw === '' ? (c && +c.code) || nextCode() : +craw;
  if (!/^\d{0,9}$/.test(craw) || !(code > 0)) { showPane('main'); toast('Код — целое число больше нуля'); return false; }
  const cdup = D.cat.find(x => x !== c && +x.code === code); /* код уникален на всё предприятие, а не на организацию */
  if (cdup) { showPane('main'); toast(`Код ${code} уже у «${cdup.name}»${cdup.org !== S.org ? ' (' + ((D.orgs.find(o => o.id === cdup.org) || {}).name || 'другая организация') + ')' : ''}`); return false; }
  const bcs = String(fd.get('bc')).split(',').filter(Boolean), pend = ($('#f-bcnew') || { value: '' }).value.trim();
  if (pend) { if (!/^\d{8,14}$/.test(pend)) { showPane('bc'); toast('Штрихкод — от 8 до 14 цифр. Допишите или очистите поле'); return false; } if (!bcs.includes(pend)) bcs.push(pend); }
  const dup = D.cat.find(x => x.org === S.org && x !== c && x.barcodes.some(b => bcs.includes(b)));
  if (dup) { showPane('bc'); toast('Такой штрихкод уже у «' + dup.name + '»'); return false; }
  const nutr = {};
  for (const k of ['p', 'f', 'c', 'kcal']) { const raw = String(fd.get('n' + k)).trim(); if (raw === '') { nutr[k] = ''; continue; } const v = num(raw); if (!(v >= 0)) { showPane('nutr'); toast('БЖУ: введите числа, не меньше нуля'); return false; } nutr[k] = v; }
  const prices = {};
  for (const p of ptsOf(S.org).filter(x => !x.base)) { const raw = String(fd.get('pt_' + p.id) ?? '').trim(); if (raw === '') continue; const v = num(raw); if (!(v >= 0)) { showPane('main'); toast(`Цена «${p.name}»: введите число`); return false; } prices[p.id] = v; }
  const pk = D.packs.find(p => p.id === fd.get('pack'));
  const data = { code, name, print: String(fd.get('print')).trim(), type: fd.get('type'), group: fd.get('group') || '', unit: pk ? pk.unit : fd.get('unit'), pack: pk ? pk.id : '', vat: fd.get('vat'), barcodes: bcs, photos: PH.map(p => ({ ...p })), photo: (PH.find(p => p.main) || PH[0] || {}).src || '', nutr, tech: { comp: String(fd.get('comp')).trim(), desc: String(fd.get('desc')).trim() } };
  const cc = c || { id: uid('c'), org: S.org, archived: false, hist: false };
  Object.assign(cc, data);
  if (c) logAct(`Изменена позиция каталога «${name}»`, S.org, S.org); else { D.cat.push(cc); logAct(`В каталог добавлено «${name}»`, S.org, S.org); }
  /* цена из карточки тоже идёт в таблицу цен (у новой позиции — с начала, у старой — с этого момента) */
  const when = c ? nowLocal() : PRICE_START, put = (pt, v) => { const cur = priceRec(cc.id, pt, nowLocal()); if (!cur || cur.price !== v) D.prices.push({ id: uid('pr'), org: S.org, pt, cat: cc.id, at: when, price: v, doc: null }); };
  put(ptBase(S.org).id, price); Object.entries(prices).forEach(([pt, v]) => put(pt, v));
}


/* единицы измерения и ставки НДС: редактируемые списки */
const DICT = {
  units: { f: 'unit', addT: 'Новая единица измерения', editT: 'Единица измерения', note: 'Единицы, в которых ведётся каталог: порция, штука, килограмм, литр. Новое название сразу меняется у всех позиций и фасовок.' },
  msecs: { f: 'section', src: 'items', addT: 'Новая группа меню', editT: 'Группа меню', note: 'Группы меню общие для всего предприятия и могут быть вложенными. Из них позиции в меню выбирают свою группу, по ним собираются разделы горячих клавиш. Новое название сразу меняется у всех позиций меню. Порядок меняйте стрелками или перетаскиванием строк.' },
  vats: { f: 'vat', addT: 'Новая ставка НДС', editT: 'Ставка НДС', note: 'Ставки, из которых выбирается НДС позиции. Новое название сразу меняется у всех позиций.' },
};
const dRows = k => D[DICT[k].src || 'cat'];
const dictUse = (k, n) => dRows(k).filter(c => c[DICT[k].f] === n).length + (k === 'units' ? D.packs.filter(p => p.unit === n).length : 0);
function dictCols(k) {
  return {
    name: { t: 'Название', must: 1, def: 1, cls: 'wrap', csv: r => r.id, td: r => `<b>${esc(r.id)}</b>` },
    cat: { t: k === 'msecs' ? 'Позиций в меню' : 'Позиций', def: 1, cls: 'r num', csv: r => dictUse(k, r.id), td: r => dictUse(k, r.id) || '' },
    ...(k === 'units' ? { pk: { t: 'Фасовок', def: 1, cls: 'r num', csv: r => D.packs.filter(p => p.unit === r.id).length, td: r => D.packs.filter(p => p.unit === r.id).length || '' } } : {}),
  };
}
const stdBar = (pre, n, copy) => [{ a: pre + '-add', i: 'plus', t: 'Добавить (Ins)', c: 'g big', k: 'ins' }, ...(copy ? [{ a: pre + '-copy', i: 'copy-plus', t: 'Добавить копированием (F9)', c: 'g', need: '1', k: 'copy' }] : []), '|', { a: pre + '-del-sel', i: 'trash', t: 'Удалить (Del)', c: 'r', need: '+', k: 'del' }, '|', xlsBtn(pre + '-csv', n)];
function cDict(k) {
  const rows = D[k].map(n => ({ id: n }));
  return ['', `<div class="note">${ico('info')}<span>${DICT[k].note}</span></div>` + gridCard(k, rows, stdBar('dict', rows.length), 'dict-edit', 'Список пуст.')];
}

/* группы меню: дерево любой вложенности. D.msecs — названия в порядке обхода дерева (по ним сортируется меню), D.msx[название] = {parent, code} */
const msKids = p => D.msecs.filter(n => D.msx[n].parent === p);
const msWalk = (p = '', d = 0) => msKids(p).flatMap(n => [[n, d], ...msWalk(n, d + 1)]);
const msSub = n => [n, ...msKids(n).flatMap(msSub)];
const msNextCode = () => D.msecs.reduce((m, n) => Math.max(m, +D.msx[n].code || 0), 299999) + 1;
const msSync = () => { D.msecs = msWalk().map(([n]) => n); };
/* свёрнутые группы прячут подгруппы, как дерево каталога */
/* g[i]: у предка уровня i ниже есть ещё братья, по ним рисуется вертикальная линия дерева; last: последний среди братьев */
const msTree = (p = '', d = 0, g = []) => { const ks = msKids(p); return ks.flatMap((n, i) => { const k = msKids(n).length, last = i === ks.length - 1; return [{ id: n, d, k, g, last }, ...(k && !S.msShut?.[n] ? msTree(n, d + 1, [...g, !last]) : [])]; }); };
const msRows = () => msTree();
/* группы, включённые в меню; у старых меню без списка: группы с позициями и их родители */
const msOn = m => m.groups || (() => { const has = new Set(D.items.filter(i => i.menu === m.id).map(i => i.section)); return D.msecs.filter(x => msSub(x).some(y => has.has(y))); })();
/* линии дерева: шаг 22 px, линия под центром стрелки родителя (отступ ячейки 20 + 11 минус половина толщины) */
/* x(k): левый край линии под стрелкой предка глубины k; fh: половина высоты стрелки */
const msLines = (r, x = i => 30.25 + i * 22, fh = 11) => { let h = '';
  for (let i = 1; i < r.d; i++) if (r.g[i]) h += `<i class="tl v" style="left:${x(i - 1)}px"></i>`;
  if (r.d) h += `<i class="tl ${r.last ? 'e' : 'v'}" style="left:${x(r.d - 1)}px"></i><i class="tl h" style="left:${x(r.d - 1)}px"></i>`;
  if (r.k && !S.msShut?.[r.id]) h += `<i class="tl s" style="left:${x(r.d)}px;top:calc(50% + ${fh}px)"></i>`;
  return h; };
function cMsecs() {
  const rows = msRows(), one = selOf('msecs').length === 1 && selOf('msecs')[0], sib = one ? msKids(D.msx[one].parent) : [], gi = sib.indexOf(one);
  return ['', `<div class="note">${ico('info')}<span>${DICT.msecs.note}</span></div>` + gridCard('msecs', rows, [{ a: 'ms-add', i: 'folder-plus', t: 'Добавить группу или подгруппу (Ins)', c: 'g big', k: 'ins' }, { a: 'ms-edit-sel', i: 'pencil', t: 'Изменить', c: 'y', need: '1' }, '|', { a: 'ms-del-sel', i: 'trash', t: 'Удалить (Del)', c: 'r', need: '+', k: 'del' }, '|',
    { a: 'ms-mv', i: 'arrow-up', t: 'Выше', c: 'b', id: -1, need: '1', dis: gi < 1 }, { a: 'ms-mv', i: 'arrow-down', t: 'Ниже', c: 'b', id: 1, need: '1', dis: !one || gi === sib.length - 1 }, '|', xlsBtn('ms-csv', rows.length)], 'ms-edit', 'Групп пока нет.')];
}
const msSel = (cur, skip) => `<select class="input" id="f-parent" name="parent"><option value="">Верхний уровень</option>${msWalk().filter(([n]) => !skip.includes(n)).map(([n, d]) => `<option value="${esc(n)}" ${n === cur ? 'selected' : ''}>${'— '.repeat(d)}${esc(n)}</option>`).join('')}</select>`;
const msForm = (n, parent) => `<div class="field"><label for="f-gcode">Код группы</label><input class="input" id="f-gcode" name="code" inputmode="numeric" value="${n ? D.msx[n].code : msNextCode()}"></div>
  <div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" placeholder="Например: Первые блюда" value="${esc(n || '')}"></div>
  <div class="field"><label for="f-parent">Внутри</label>${msSel(parent, n ? msSub(n) : [])}</div>`;
const msOpen = (title, parent) => openModal({ title, body: msForm('', parent), save: fd => saveMs(fd, null) });
const msEdit = n => { if (D.msx[n]) openModal({ title: n, body: msForm(n, D.msx[n].parent), save: fd => saveMs(fd, n) }); };
function saveMs(fd, old) {
  const name = String(fd.get('name')).trim(), parent = fd.get('parent') || '', craw = String(fd.get('code') ?? '').trim(), code = craw === '' ? (old ? D.msx[old].code : msNextCode()) : +craw;
  if (!name) { toast('Введите название'); return false; }
  if (!(Number.isInteger(code) && code > 0)) { toast('Код группы — целое число больше нуля'); return false; }
  if (D.msecs.some(x => x !== old && D.msx[x].code === code)) { toast('Код ' + code + ' уже занят другой группой'); return false; }
  if (D.msecs.some(x => x !== old && x.toLowerCase() === name.toLowerCase())) { toast('Такая группа меню уже есть'); return false; }
  if (!old) { D.msecs.push(name); D.msx[name] = { parent, code }; msSync(); logAct(`Новая группа меню: «${name}»`, S.org, S.org); return; }
  const m = D.msx[old], moved = m.parent !== parent;
  if (name !== old) {
    D.msecs[D.msecs.indexOf(old)] = name; D.msx[name] = m; delete D.msx[old];
    D.msecs.forEach(x => { if (D.msx[x].parent === old) D.msx[x].parent = name; }); D.items.forEach(i => { if (i.section === old) i.section = name; }); D.menus.forEach(m => { if (m.groups) m.groups = m.groups.map(x => x === old ? name : x); }); S.sel = null;
  }
  Object.assign(m, { parent, code });
  if (moved) { D.msecs.splice(D.msecs.indexOf(name), 1); D.msecs.push(name); }
  msSync(); logAct(`Группа меню: «${old}»${name !== old ? ` → «${name}»` : ' изменена'}`, S.org, S.org);
}
/* удалить группы: позиции меню переходят в выбранную, вложенные группы поднимаются на уровень выше */
function msDel(names) {
  if (!names.length) return;
  const dead = new Set(names), rest = D.msecs.filter(n => !dead.has(n)); if (!rest.length) { toast('Должна остаться хотя бы одна группа'); return; }
  const used = names.reduce((a, n) => a + dictUse('msecs', n), 0), kids = rest.filter(n => dead.has(D.msx[n].parent)), one = names.length === 1 ? names[0] : null;
  const up = n => { let p = D.msx[n].parent; while (dead.has(p)) p = D.msx[p].parent; return p; };
  const what = n => { const c = dictUse('msecs', n), k = msKids(n).length; return [c && `позиций: ${c}`, k && `вложенных: ${k}`].filter(Boolean).join(', ') || 'пустая'; };
  const kidsTxt = kids.length ? ` Вложенные группы (${kids.length}) поднимутся на уровень выше.` : '';
  delAsk(one ? `Удалить группу «${one}»?` : `Удалить групп: ${names.length}?`, delList(names.map(n => `<b>${esc(n)}</b><span class="muted"> · ${what(n)}</span>`), one && (used || kids.length ? `В ней ${what(one)}.` : 'Группа пустая.'))
    + (used ? `<div class="field" style="margin-top:12px"><label for="f-to">Куда перенести позиции меню</label><select class="input" id="f-to">${msWalk().filter(([n]) => !dead.has(n)).map(([n, d]) => `<option value="${esc(n)}">${'— '.repeat(d)}${esc(n)}</option>`).join('')}</select></div>` : ''),
    used ? delOpt('move', 'folder', 'Перенести позиции и удалить', `${used} ${plural(used, 'позиция перейдёт', 'позиции перейдут', 'позиций перейдут')} в выбранную группу.${kidsTxt} Отменить нельзя.`, 1)
      : kids.length ? delOpt('up', 'trash', 'Поднять вложенные и удалить', `Вложенные группы (${kids.length}) поднимутся на уровень выше. Отменить нельзя.`, 1) : delOpt('del', 'trash', 'Удалить', 'Группа пустая. Отменить нельзя.', 1),
    () => {
      const to = ($('#f-to') || {}).value; if (to) D.items.forEach(i => { if (dead.has(i.section)) i.section = to; });
      kids.forEach(n => { D.msx[n].parent = up(n); }); names.forEach(n => delete D.msx[n]); D.msecs = rest; msSync();
      logAct(`Удалены группы меню: ${names.map(n => '«' + n + '»').join(', ')}`, S.org, S.org); delDone('msecs', `Удалено групп: ${names.length}`);
    });
}
/* перетащили строку: «в» — подгруппа цели, «до»/«после» — рядом с целью */
function moveMs(n, t, z) {
  if (!D.msx[n] || !D.msx[t] || msSub(n).includes(t)) return;
  const x = D.msx[n]; D.msecs.splice(D.msecs.indexOf(n), 1);
  if (z === 'in') { x.parent = t; D.msecs.push(n); } else { x.parent = D.msx[t].parent; D.msecs.splice(D.msecs.indexOf(t) + (z === 'a' ? 1 : 0), 0, n); }
  msSync(); logAct(`Группа меню «${n}» перемещена`, S.org, S.org); save(); render();
}
function dictSet(k, old, v) {
  if (k === 'vats') {
    const m = v.match(/^(\d{1,2}(?:[.,]\d+)?)\s*%?$/);
    if (/^без\s*ндс$/i.test(v)) v = 'Без НДС';
    else if (m) v = m[1].replace('.', ',') + '%';
    else { toast('Ставка — число, например 20 или 7,5. Или «Без НДС»'); return false; }
  }
  if (D[k].some(x => x.toLowerCase() === v.toLowerCase() && x !== old)) { toast('Такая запись уже есть'); return false; }
  if (old === null) { D[k].push(v); logAct(`${DICT[k].addT}: «${v}»`, S.org, S.org); return; }
  D[k][D[k].indexOf(old)] = v;
  dRows(k).forEach(c => { if (c[DICT[k].f] === old) c[DICT[k].f] = v; });
  if (k === 'units') D.packs.forEach(p => { if (p.unit === old) p.unit = v; });
  if (S.sel && S.sel.tbl === k) S.sel = null;
  logAct(`${DICT[k].editT}: «${old}» → «${v}»`, S.org, S.org);
}

/* окно удаления с вариантами: каждый вариант — кнопка, по нажатию всё делается само (data-act="del-do", вариант в data-id) */
let DEL_DO = null;
const delOpt = (id, ic, t, d, bad) => `<button type="button" class="dopt${bad ? ' bad' : ''}" data-act="del-do" data-id="${id}">${ico(ic)}<span><b>${t}</b><span class="muted">${d}</span></span></button>`;
const delList = (names, more) => names.length > 1 ? `<ul class="dlist">${names.slice(0, 8).map(n => `<li>${n}</li>`).join('')}${names.length > 8 ? `<li class="muted">и ещё ${names.length - 8}</li>` : ''}</ul>` : more ? `<p class="muted">${more}</p>` : '';
function delAsk(title, body, opts, run) { DEL_DO = run; openModal({ title, cancel: 'Отмена', body: body + `<div class="dopts">${opts}</div>` }); }
const delDone = (tbl, msg) => { if (S.sel && S.sel.tbl === tbl) S.sel = null; DEL_DO = null; closeModal(); save(); render(); toast(msg); };

/* виды цен: розничная, для сотрудников, для другой столовой. Меню берёт цены своего вида */
const ptMenus = p => D.menus.filter(m => m.org === p.org && menuPt(m) === p);
const ptSet = p => (p.base ? 0 : new Set(D.prices.filter(x => x.pt === p.id).map(x => x.cat)).size);
function cPtypes() {
  const rows = ptsOf(S.org);
  return ['', `<div class="note">${ico('info')}<span>Вид цен — набор цен для группы меню: розничная, для сотрудников, для другой столовой. У каждого меню выбирается вид цен, и все меню одного вида продают по одним ценам. Основной вид — цена из карточки каталога. Цены других видов задаются в карточке позиции и переоценкой; если не задана, берётся основная.</span></div>` + gridCard('ptypes', rows, stdBar('pt', rows.length, 1), 'pt-edit', 'Видов цен пока нет.')];
}
const PT_ROUND = [0.01, 0.1, 0.5, 1, 5, 10, 50, 100];
const ptForm = p => `<div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" placeholder="Например: Для сотрудников" value="${esc(p.name)}"></div>
  <div class="frow"><div class="field"><label for="f-round">Порядок округления, ₽</label><select class="input" id="f-round" name="round">${PT_ROUND.map(v => `<option value="${v}" ${v === (p.round || 0.01) ? 'selected' : ''}>${v.toLocaleString('ru-RU')}</option>`).join('')}</select></div>
    <div class="field"><label for="f-rmode">Способ округления</label><select class="input" id="f-rmode" name="rmode"><option value="arith">Арифметически</option><option value="up" ${p.rmode === 'up' ? 'selected' : ''}>Всегда в большую сторону</option></select></div></div>
  <label class="chk"><input type="checkbox" name="vat" ${p.vat !== false ? 'checked' : ''}><span>Цена включает НДС</span></label>
  <div class="field"><label for="f-note">Комментарий</label><textarea class="input" id="f-note" name="note" rows="2" placeholder="Где действует, для кого">${esc(p.note || '')}</textarea></div>`;
function savePt(fd, p, from) {
  const name = String(fd.get('name')).trim(), note = String(fd.get('note')).trim(), round = num(fd.get('round')) || 0.01, rmode = fd.get('rmode') === 'up' ? 'up' : 'arith', vat = fd.get('vat') === 'on';
  if (!name) { toast('Введите название'); return false; }
  if (ptsOf(S.org).some(x => x !== p && x.name.toLowerCase() === name.toLowerCase())) { toast('Такой вид цен уже есть'); return false; }
  if (p) { Object.assign(p, { name, note, round, rmode, vat }); logAct(`Изменён вид цен «${name}»`, S.org, S.org); return; }
  const n = { id: uid('pt'), org: S.org, name, note, round, rmode, vat };
  D.ptypes.push(n);
  if (from) D.cat.forEach(c => { if (c.org === S.org && (from.base || priceRec(c.id, from.id, nowLocal()))) D.prices.push({ id: uid('pr'), org: S.org, pt: n.id, cat: c.id, at: nowLocal(), price: catPrice(c, from.id), doc: null }); });
  logAct(`Добавлен вид цен «${name}»${from ? ` (копия «${from.name}»)` : ''}`, S.org, S.org);
}

/* фасовка: банка 300 г, бутылка 0,5 л */
const packUse = id => D.cat.filter(c => c.pack === id).length;
const packRows = () => D.packs.filter(p => p.org === S.org);
function cPacks() {
  const rows = packRows();
  return ['', `<div class="note">${ico('info')}<span>Фасовка — упаковка товара: банка горошка 300 г, бутылка 0,5 л. В позиции каталога выбирается из этого списка, единица измерения берётся из фасовки.</span></div>` + gridCard('packs', rows, stdBar('pack', rows.length, 1), 'pack-edit', 'Фасовок пока нет.')];
}
function packForm(p) {
  return `<div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" placeholder="Например: Банка 300 г" value="${esc(p.name)}"></div>
    <div class="frow"><div class="field"><label for="f-qty">Количество</label><input class="input" id="f-qty" name="qty" inputmode="decimal" placeholder="0,5" value="${p.qty === '' ? '' : p.qty}"></div>
      <div class="field"><label for="f-unit">Единица</label><select class="input" id="f-unit" name="unit">${D.units.map(u => `<option ${u === p.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div></div>`;
}
function savePack(fd, p) {
  const name = String(fd.get('name')).trim(), qty = num(fd.get('qty')), unit = fd.get('unit');
  if (!name || !(qty > 0)) { toast('Введите название и количество больше нуля'); return false; }
  if (D.packs.some(x => x !== p && x.org === S.org && x.name.toLowerCase() === name.toLowerCase())) { toast('Такая фасовка уже есть'); return false; }
  if (p) { Object.assign(p, { name, qty, unit }); D.cat.forEach(c => { if (c.pack === p.id) c.unit = unit; }); logAct(`Изменена фасовка «${name}»`, S.org, S.org); }
  else { D.packs.push({ id: uid('pk'), org: S.org, name, qty, unit }); logAct(`Добавлена фасовка «${name}»`, S.org, S.org); }
}

/* категории: дерево, вложенность любая; в таблице — с отступами, без сортировки колонками */
function cGroups() {
  const rows = grpRows(), one = selOf('groups').length === 1 && gById(selOf('groups')[0]), sib = one ? gKids(one.parent) : [], gi = sib.indexOf(one);
  return ['', `<div class="note">${ico('info')}<span>Дерево категорий каталога: овощи, фрукты, первые блюда. Нужно, чтобы находить позиции, когда их тысячи. Порядок меняйте стрелками или перетаскиванием в дереве каталога.</span></div>`
    + gridCard('groups', rows, [{ a: 'cg-add', i: 'folder-plus', t: 'Добавить (Ins)', c: 'g big', k: 'ins', id: '' }, { a: 'cg-add-in', i: 'plus', t: 'Добавить вложенную', c: 'g', need: '1' }, '|', { a: 'cg-del-sel', i: 'trash', t: 'Удалить (Del)', c: 'r', need: '+', k: 'del' }, '|',
      { a: 'cgt-mv', i: 'arrow-up', t: 'Выше', c: 'b', id: -1, need: '1', dis: gi < 1 }, { a: 'cgt-mv', i: 'arrow-down', t: 'Ниже', c: 'b', id: 1, need: '1', dis: !one || gi === sib.length - 1 }, '|', xlsBtn('cg-csv', rows.length)], 'cg-edit', 'Категорий пока нет.')];
}
const grpRows = () => { const counts = gCounts(D.cat.filter(c => c.org === S.org)); return gWalk().map(([g, d]) => ({ id: g.id, name: g.name, d, n: counts[g.id] || 0 })); };
function gSwap(g, dir) {
  if (!g) return;
  const sib = gKids(g.parent), o = sib[sib.indexOf(g) + dir]; if (!o) return;
  const a = D.groups.indexOf(g), b = D.groups.indexOf(o); D.groups[a] = o; D.groups[b] = g; save(); render();
}
/* удалить категории: позиции переносятся в выбранную, вложенные категории поднимаются к ближайшему уцелевшему родителю */
function cgDel(ids) {
  const gs = ids.map(gById).filter(Boolean), dead = new Set(gs.map(g => g.id)); if (!gs.length) return;
  const items = D.cat.filter(c => c.org === S.org && dead.has(c.group)), kids = orgGroups().filter(g => dead.has(g.parent) && !dead.has(g.id)), one = gs.length === 1 ? gs[0] : null;
  const up = g => { let p = g.parent; while (dead.has(p)) p = gById(p).parent; return p; };
  const what = g => { const n = D.cat.filter(c => c.group === g.id).length, k = gKids(g.id).length; return [n && `позиций: ${n}`, k && `вложенных: ${k}`].filter(Boolean).join(', ') || 'пустая'; };
  const kidsTxt = kids.length ? ` Вложенные категории (${kids.length}) поднимутся на уровень выше.` : '';
  delAsk(one ? `Удалить категорию «${one.name}»?` : `Удалить категорий: ${gs.length}?`, delList(gs.map(g => `<b>${esc(gPath(g.id))}</b><span class="muted"> · ${what(g)}</span>`), one && (items.length || kids.length ? `В ней ${what(one)}.` : 'Категория пустая.'))
    + (items.length ? `<div class="field" style="margin-top:12px"><label for="f-to">Куда перенести позиции</label>${groupSel('to', one ? one.parent : '', [...dead])}</div>` : ''),
    items.length ? delOpt('move', 'folder', 'Перенести позиции и удалить', `${items.length} ${plural(items.length, 'позиция перейдёт', 'позиции перейдут', 'позиций перейдут')} в выбранную категорию.${kidsTxt} Отменить нельзя.`, 1)
      : kids.length ? delOpt('up', 'trash', 'Поднять вложенные и удалить', `Вложенные категории (${kids.length}) поднимутся на уровень выше. Отменить нельзя.`, 1) : delOpt('del', 'trash', 'Удалить', 'Категория пустая. Отменить нельзя.', 1),
    () => {
      const to = ($('#f-to') || {}).value || '';
      items.forEach(c => { c.group = to; }); kids.forEach(g => { g.parent = up(g); });
      D.groups = D.groups.filter(g => !dead.has(g.id)); if (dead.has(S.cgrp)) S.cgrp = '';
      logAct(`Удалены категории: ${gs.map(g => '«' + g.name + '»').join(', ')}`, S.org, S.org); delDone('groups', `Удалено категорий: ${gs.length}`);
    });
}
/* код группы для кассы: число на всё предприятие, с 300000 — чтобы не путать с кодами позиций */
const nextGCode = () => D.groups.reduce((m, g) => Math.max(m, +g.code || 0), 299999) + 1;
function cgForm(g, parent) {
  return `<div class="field"><label for="f-gcode">Код группы</label><input class="input" id="f-gcode" name="code" inputmode="numeric" value="${esc(g.code || nextGCode())}"></div>
    <div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" placeholder="Например: Овощи" value="${esc(g.name)}"></div>
    <div class="field"><label for="f-parent">Внутри</label>${groupSel('parent', parent, g.id ? gSub(g.id) : [], 'Верхний уровень')}</div>`;
}
function saveCg(fd, g) {
  const name = String(fd.get('name')).trim(), parent = fd.get('parent') || '', craw = String(fd.get('code') ?? '').trim(), code = craw === '' ? (g && +g.code) || nextGCode() : +craw;
  if (!name) { toast('Введите название'); return false; }
  if (!(Number.isInteger(code) && code > 0)) { toast('Код группы — целое число больше нуля'); return false; }
  if (D.groups.some(x => x !== g && +x.code === code)) { toast('Код ' + code + ' уже занят другой группой'); return false; }
  if (orgGroups().some(x => x !== g && x.parent === parent && x.name.toLowerCase() === name.toLowerCase())) { toast('Такая категория уже есть на этом уровне'); return false; }
  if (g) { Object.assign(g, { name, parent, code }); logAct(`Изменена категория «${name}»`, S.org, S.org); }
  else { D.groups.push({ id: uid('g'), org: S.org, name, parent, code }); logAct(`Добавлена категория «${name}»`, S.org, S.org); }
}

/* Пользователи и шаблоны касс общие на всю организацию, поэтому живут отдельно от дерева мест */
function pUsersPage() { const [acts, body] = pUsers(); return pane(head('Пользователи', acts, S.org, 'Организация') + body); }

/* ---------- Обзор ---------- */
function pOverview() {
  const sc = S.org, s = salesFor(sc, S.period), ks = mineK(sc), pn = periodName(S.period);
  const on = ks.filter(k => statusOf(k) === 'online').length, quiet = ks.filter(k => statusOf(k) !== 'online').length;
  const fnWarn = ks.map(k => ({ k, days: Math.ceil((Date.parse(k.eq.kkt.fnTill) - Date.now()) / 864e5) })).filter(x => x.days <= 30).sort((a, b) => a.days - b.days);
  const max = Math.max(1, ...s.rows.map(r => r.sum));
  const list = [...ks].sort((a, b) => a.last - b.last);
  const secT = secEvents(sc, 'today'), secP = secT.length ? 'today' : 'week', sec = secT.length ? secT : secEvents(sc, 'week'), secHi = sec.filter(e => e.hi && !D.secOk[e.id]).length;
  return pane(`${head('Обзор', '', S.org)}
    ${periodBar()}
    ${sec.length ? `<div class="note ${secHi ? 'w' : ''}">${ico('shield')}<span style="flex:1"><b>Журнал безопасности:</b> ${secP === 'today' ? 'сегодня' : 'за 7 дней'} ${sec.length} ${plural(sec.length, 'событие', 'события', 'событий')}${secHi ? `, из них ${secHi} ${plural(secHi, 'требует', 'требуют', 'требуют')} внимания` : ''}.</span><button class="btn sm" data-act="sec-open" data-id="${secP}">Открыть</button></div>` : ''}
    ${fnWarn.length ? `<div class="note w">${ico('warn')}<span><b>Срок ФН заканчивается:</b> ${fnWarn.slice(0, 3).map(x => `${esc(x.k.name)} (${esc(nameOf(x.k.parent))}, ${esc(nameOf(nodeById(x.k.parent).parent))}) — ${dmy(x.k.eq.kkt.fnTill)}, ${x.days < 0 ? 'уже истёк' : 'осталось ' + x.days + ' дн'}`).join('; ')}${fnWarn.length > 3 ? ` и ещё ${fnWarn.length - 3}` : ''}.</span></div>` : ''}
    <div class="kpis">
      <div class="kpi"><div class="l">${S.period === 'today' ? 'Выручка сегодня' : 'Выручка · ' + esc(pn.toLowerCase())}</div><div class="v m">${rub(s.tot.sum)}</div><div class="d">по ${s.kassas} кассам</div></div>
      <div class="kpi"><div class="l">Чеков</div><div class="v">${nm(s.tot.checks)}</div><div class="d">${S.period === 'today' ? 'с начала дня' : 'за период'}</div></div>
      <div class="kpi"><div class="l">Средний чек</div><div class="v">${rub(s.avg)}</div><div class="d">наличные, карта, СБП</div></div>
      <div class="kpi"><div class="l">Кассы на связи</div><div class="v">${on} из ${ks.length}</div><div class="d">${quiet ? quiet + ' давно не выходили' : 'все на связи'}</div></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>Выручка: ${esc(s.levelLabel.toLowerCase())}</h3><div class="bars">${s.rows.map(r => `<div class="bar"><span class="nm">${esc(r.name)}</span><span class="t"><i style="width:${r.sum / max * 100}%"></i></span><span class="vl num">${rub(r.sum)}</span></div>`).join('') || '<div class="empty">Нет данных</div>'}</div></div>
      <div class="card flush"><h3 style="padding:10px 14px 0">Кассы</h3>${list.length ? `<table><tr><th>Касса</th><th>Где</th><th>Продажа</th></tr>${list.slice(0, 8).map(k => `<tr><td>${esc(k.name)}</td><td class="muted">${esc(nameOf(k.parent))}, ${esc(nameOf(nodeById(k.parent).parent))}</td><td><span class="dot ${ST[statusOf(k)][0]}"></span> ${ago(k.last)}</td></tr>`).join('')}</table>${list.length > 8 ? `<div class="muted" style="padding:8px 14px">и ещё ${list.length - 8}, полный список: Управление кассами › Кассы</div>` : ''}` : '<div class="empty">Касс нет</div>'}</div>
    </div>`);
}

/* ---------- Структура ---------- */
/* ---------- Структура предприятия: вкладка «Структура» и карточка кассы ---------- */
const CHILD_OF = { org: ['unit', 'Подразделение'], unit: ['hall', 'Столовая'], hall: ['kassa', 'Касса'] };
const ICON_OF = { org: 'home', unit: 'pin', hall: 'shop', kassa: 'reg' };
const LEVEL_OF = { org: 'Подразделения', unit: 'Столовые', hall: 'Кассы' };
const fnDays = k => Math.ceil((Date.parse(k.eq.kkt.fnTill) - Date.now()) / 864e5);

/* значки оборудования: что стоит на кассе, горит, что нет, приглушено */
const eqChips = e => `<span class="eqi">${[['print', true, 'Принтер чеков'], ['card', acqOn(e), 'Эквайринг'], ['scale', e.scale.on, 'Весы'], ['screen', e.display.on, 'Дисплей покупателя'], ['qr', e.sbp, 'СБП']]
  .map(([ic, v, t]) => `<svg class="i ${v ? '' : 'off'}" role="img" aria-label="${t}: ${v ? 'есть' : 'нет'}"><title>${t}: ${v ? 'есть' : 'нет'}</title><use href="#i-${ic}"/></svg>`).join('')}</span>`;

function ncard(n) {
  const go = ico('chev', 'nc-go');
  if (n.type === 'kassa') {
    const st = statusOf(n);
    return `<button class="ncard" data-act="pick" data-id="${n.id}"><div class="nc-h"><span class="tpl-ic">${ico('reg')}</span><div class="nc-t"><b>${esc(n.name)}</b><span class="tag ${ST[st][0]}">${ST[st][1]}</span></div>${go}</div>${eqChips(n.eq)}</button>`;
  }
  const ks = kassasUnder(n.id), on = ks.filter(k => statusOf(k) === 'online').length, sub = children(n.id).length;
  return `<button class="ncard" data-act="pick" data-id="${n.id}"><div class="nc-h"><span class="tpl-ic">${ico(ICON_OF[n.type])}</span><div class="nc-t"><b>${esc(n.name)}</b><span class="muted sm">${TYPE_LABEL[n.type]}</span></div>${go}</div>
    <div class="nc-m"><span>${ks.length} ${plural(ks.length, 'касса', 'кассы', 'касс')}</span><span>${on} на связи</span>${n.type === 'unit' ? `<span>${sub} ${plural(sub, 'столовая', 'столовые', 'столовых')}</span>` : ''}</div></button>`;
}

function cStructure() {
  const id = scope(), t = typeOf(id), n = nodeById(id);
  if (t === 'kassa') return ['', kassaView(n)];
  const kids = children(id), ch = CHILD_OF[t], ks = kassasUnder(id);
  const on = ks.filter(k => statusOf(k) === 'online').length, fnW = ks.filter(k => fnDays(k) <= 30).length;
  const acts = tbIcons([ch && { a: 'add', i: 'plus', t: 'Добавить: ' + ch[1].toLowerCase(), c: 'g big', id }, { a: 'rename', i: 'pencil', t: `Переименовать «${nameOf(id)}»`, c: 'y', id }, t !== 'org' && { a: 'del', i: 'trash', t: `Удалить «${nameOf(id)}»`, c: 'r', id }]);
  return ['', `<div class="kpis k3">
      <div class="kpi"><div class="l">Касс</div><div class="v">${ks.length}</div><div class="d">${esc(nameOf(id))}</div></div>
      <div class="kpi"><div class="l">На связи</div><div class="v">${on} из ${ks.length}</div><div class="d">${ks.length - on ? ks.length - on + ' давно не выходили' : 'все на связи'}</div></div>
      <div class="kpi"><div class="l">Срок ФН заканчивается</div><div class="v ${fnW ? '' : 'm'}">${fnW || 'нет'}</div><div class="d">в ближайшие 30 дней</div></div>
    </div>
    <div class="lvl lvlb">${LEVEL_OF[t]} <span class="muted">· ${kids.length}</span>${RO() ? '' : `<span class="lvl-tb">${acts}</span>`}</div>
    ${kids.length ? `<div class="ncards">${kids.map(ncard).join('')}</div>` : `<div class="card"><div class="empty">Здесь пока пусто.${ch ? ` Добавьте: ${ch[1].toLowerCase()}.` : ''}</div></div>`}`];
}

/* карточка оборудования; key — переключатель включено/выключено прямо на карточке */
function eqCard({ ic, title, on = null, line, sub = '', key = '', k, extra = '' }) {
  const tag = on === true ? '<span class="tag">включено</span>' : on === false ? '<span class="tag n">выключено</span>' : '';
  const sw = key ? `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${!!on}" aria-label="${esc(title)}" data-act="eq-toggle" data-id="${k.id}" data-key="${key}"><i></i></button>` : '';
  return `<div class="eqc ${on === false ? 'off' : ''}"><div class="eqh"><span class="tpl-ic">${ico(ic)}</span><div class="eqt"><b>${title}</b>${tag}</div>${sw}</div><div class="eqv">${line}</div>${sub ? `<div class="muted sm">${sub}</div>` : ''}${extra}</div>`;
}
function kassaView(k) {
  const e = k.eq, st = statusOf(k), days = fnDays(k), t = k.tpl && tplById(k.tpl), acq = acqOn(e);
  const mn = menuOf(k.id), menuN = mn ? activeRows(mn.id).length : 0;
  const go = (tab, label) => `<button class="btn sm" data-act="goto" data-tab="${tab}">${label}</button>`;
  const cards = [
    { ic: 'chip', title: 'Касса (ККТ)', line: `${esc(e.kkt.model)} · ${esc(e.kkt.conn)}${e.kkt.ip ? ' · ' + esc(e.kkt.ip) : ''}`, sub: `ФН № ${esc(e.kkt.fn || '—')}, до ${dmy(e.kkt.fnTill)}${days <= 30 ? ` <span class="warn-t">· ${days < 0 ? 'уже истёк' : 'осталось ' + days + ' дн'}</span>` : ''}` },
    { ic: 'print', title: 'Принтер чеков', line: `${esc(e.printer.model)} · ${esc(e.printer.conn)}` },
    { ic: 'card', title: 'Эквайринг', key: 'acq', on: acq, line: acq ? `${esc(e.acq.model)} · ${esc(e.acq.conn)}` : 'Оплата картой на кассе недоступна' },
    { ic: 'scale', title: 'Весы', key: 'scale', on: !!e.scale.on, line: e.scale.on ? `${esc(e.scale.model)} · ${esc(e.scale.conn)}` : 'Не подключены' },
    { ic: 'screen', title: 'Дисплей покупателя', key: 'display', on: !!e.display.on, line: e.display.on ? `Подключён · ${esc(e.display.conn)}` : 'Не подключён' },
    { ic: 'qr', title: 'Оплата по СБП', key: 'sbp', on: !!e.sbp, line: e.sbp ? 'Покупатель платит по QR-коду' : 'Выключена' },
    { ic: 'tpl', title: 'Шаблон', line: t ? esc(t.name) : 'Без шаблона', sub: t ? (tplMatch(k, t) ? 'Настройки совпадают с шаблоном' : '<span class="warn-t">Изменена вручную после применения</span>') : 'Эту кассу можно сохранить как шаблон', extra: go('tpls', 'Все шаблоны') },
    { ic: 'menu', title: 'Меню', line: mn ? `«${esc(mn.name)}» · ${menuN} ${plural(menuN, 'позиция', 'позиции', 'позиций')}` : 'Меню не назначено', sub: mn ? 'Меню можно сменить именно для этой кассы' : 'Назначьте меню в разделе «Меню»', extra: `<button class="btn sm" data-act="goto" data-tab="menu" data-id="${mn ? mn.id : ''}">Открыть меню</button>` },
    { ic: 'ad', title: 'Реклама', line: 'Не настроена', sub: 'Видео и фото на экране покупателя', extra: go('ads', 'Настроить') },
  ];
  return `<div class="card"><div class="kh"><span class="tpl-ic big">${ico('reg')}</span>
      <div style="flex:1;min-width:200px"><h2 style="font-size:20px">${esc(k.name)}</h2><div class="muted">${esc(nameOf(k.parent))}, ${esc(nameOf(nodeById(k.parent).parent))}</div></div>
      <div class="khs"><span class="tag ${ST[st][0]}">${ST[st][1]}</span><span class="muted sm">последняя продажа ${ago(k.last)} назад</span></div>
      <div class="khb"><button class="btn p" data-act="kassa-open" data-id="${k.id}">${ico('chip')}Изменить оборудование</button><button class="btn" data-act="tpl-from" data-id="${k.id}">${ico('tpl')}Сохранить как шаблон</button></div></div></div>
    <div class="note">${ico('info')}<span>Здесь видно, что стоит на кассе. Переключатели и правки уходят на кассу удалённо: она применит их при ближайшей связи.</span></div>
    <div class="eqgrid">${cards.map(c => eqCard({ ...c, k })).join('')}</div>`;
}

/* вкладка «Кассы»: список с оборудованием; если выбрана одна касса, показываем её карточку */
function cKassas() {
  const sc = scope();
  if (typeOf(sc) === 'kassa') return ['', kassaView(nodeById(sc))];
  const ks = kassasUnder(sc);
  return ['', `<div class="note">${ico('info')}<span>Нажмите на кассу, чтобы увидеть, что на ней стоит, и поменять настройки. Касса применит их сама при ближайшей связи.</span></div>
    <div class="card flush">${ks.length ? `<table><tr><th>Касса</th><th>Где</th><th>Связь</th><th>Оборудование</th><th>ККТ · ФН до</th><th>Шаблон</th></tr>${ks.map(k => {
      const st = statusOf(k), days = fnDays(k);
      return `<tr class="click" data-act="pick" data-id="${k.id}"><td><b>${esc(k.name)}</b></td><td class="muted">${esc(nameOf(k.parent))}, ${esc(nameOf(nodeById(k.parent).parent))}</td>
        <td><span class="tag ${ST[st][0]}">${ST[st][1]}</span> <span class="muted">${ago(k.last)}</span></td><td>${eqChips(k.eq)}</td>
        <td>${esc(k.eq.kkt.model)} · <span class="${days <= 30 ? 'tag w' : ''}">${dmy(k.eq.kkt.fnTill)}</span></td><td>${tplTag(k)}</td></tr>`;
    }).join('')}</table>` : '<div class="empty">Касс нет.</div>'}</div>`];
}

/* ---------- каркасы вкладок, которые заполним позже ---------- */
const SOON = {
  assign: ['list', 'Время продажи комплексов', 'В какие дни и часы продаётся каждый комплекс и на каких кассах.', ['Дни недели и часы продажи', 'Столовые и кассы, где действует комплекс', 'Замена блюд на конкретный день']],
  ads: ['ad', 'Показ рекламы', 'Что показывать, в каком порядке и когда, и на какие кассы это отправить.', ['Загрузка видео и фото', 'Порядок и длительность показа', 'Расписание по времени суток', 'На какие столовые и кассы отправить']],
};
const soon = ([ic, title, text, plan]) => `<div class="card soon"><span class="tpl-ic big">${ico(ic)}</span><div><h3>${title}</h3><p class="muted">${text}</p><div class="muted sm" style="margin-top:10px">Что здесь будет:</div><ul class="plan">${plan.map(x => `<li>${x}</li>`).join('')}</ul><span class="tag n">Каркас: поля заполним позже</span></div></div>`;
const pubDot = '<i class="pdot" aria-hidden="true"></i>';
const menuSeg = () => { const m = menuCtx().m; return `<div class="seg">${MTABS.map(([id, l]) => `<button class="${S.mtab === id ? 'on' : ''}" data-act="tab" data-key="mtab" data-id="${id}">${l}${m && (id === 'day' ? pubDirty(m, 'menu') : id === 'keys' && pubDirty(m, 'hk')) ? pubDot : ''}</button>`).join('')}</div>`; };

function cAds() {
  const sc = scope(), n = kassasUnder(sc).length;
  const v = (ic, title, text) => `<div class="eqc dashed"><div class="eqh"><span class="tpl-ic">${ico(ic)}</span><div class="eqt"><b>${title}</b><span class="tag n">скоро</span></div></div><div class="muted">${text}</div></div>`;
  return ['', `<div class="note">${ico('info')}<span>Рекламу настраивают здесь и отправляют на кассы выбранного места (сейчас ${n} ${plural(n, 'касса', 'кассы', 'касс')}), как и меню: на организацию, подразделение или столовую. Показывается на экране покупателя.</span></div>
    <div class="lvl">Варианты рекламы</div>
    <div class="eqgrid">${v('play', 'Видео', 'Ролик на экране покупателя, пока касса свободна.')}${v('photo', 'Фото и слайд-шоу', 'Картинки с акциями, сменяются по кругу.')}${v('plus', 'Другие варианты', 'Добавим позже, когда определимся, что нужно.')}</div>
    ${soon(SOON.ads)}`];
}

/* ---------- Меню ---------- */
/* ---------- Меню: самостоятельные шаблоны; к каждому привязаны места, где оно действует ---------- */
const kassaWord = n => `${n} ${plural(n, 'касса', 'кассы', 'касс')}`;
const mScope = m => m.nodes[0] || m.org;
/* на какие места указывает меню: «Серов (3 кассы)», у кассы без числа */
const menuWhere = m => m.nodes.map(x => (isOrg(x) ? 'Вся организация' : nameOf(x)) + (typeOf(x) === 'kassa' ? '' : ` (${kassaWord(kassasUnder(x).filter(k => menuOf(k.id) === m).length)})`));
/* какое меню сейчас открыто: выбранное, иначе меню выбранной кассы, иначе первое из видимых здесь */
function menuCtx() {
  const sc = scope(), ms = menusHere(sc), own = typeOf(sc) === 'kassa' ? menuOf(sc) : null;
  return { sc, ms, m: ms.find(x => x.id === S.menu) || (own && ms.includes(own) ? own : null) || ms[0] || null };
}
function menuBar({ sc, ms, m }) {
  const onK = typeOf(sc) === 'kassa', own = onK ? menuOf(sc) : null;
  /* свёрнуто виден один выбранный пункт; список всех меню открывается по нажатию */
  const seg = ms.length ? `<div class="mdd"><button class="mdd-b${S.menuDd ? ' open' : ''}" data-act="menu-dd" aria-haspopup="listbox" aria-expanded="${!!S.menuDd}">${ico('menu')}<b>${esc(m.name)}</b>${ico('chev')}</button>${S.menuDd ? `<div class="mdd-l" role="listbox">${ms.map(x => `<button class="mdd-i${x === m ? ' on' : ''}" role="option" aria-selected="${x === m}" data-act="menu-pick" data-id="${x.id}"><span>${esc(x.name)}</span><em>${menuKassas(x).length ? kassaWord(menuKassas(x).length) : 'нигде'}</em>${x === m ? ico('check') : ''}</button>`).join('')}</div>` : ''}</div>` : '<span class="muted">Меню ещё нет</span>';
  let info = '';
  if (m) {
    const n = menuKassas(m).length, pts = ptsOf(m.org), pt = menuPt(m);
    info = `<button class="btn lnk" data-act="menu-where" data-tip="Где применено: открыть список мест">${ico('tree')}${n ? `Действует на ${kassaWord(n)}` : 'Нигде не применено'}</button>
      <label class="mb-pt" data-tip="Цены, по которым продаёт это меню. Виды цен — в каталоге">Вид цен<select class="input" id="menu-pt">${pts.map(p => `<option value="${p.id}" ${p === pt ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`;
  }
  const tb = (a, i, t, c = '') => `<button class="tb ${c}" data-act="${a}" data-tip="${t}" aria-label="${t}">${ico(i)}</button>`;
  const acts = `<div class="mb-a">${tb('menu-new', 'plus', 'Создать новое меню', 'g big')}${m ? tb('menu-ren', 'pencil', 'Переименовать меню', 'y') + tb('menu-copy', 'copy-plus', 'Создать копию меню', 'g') + tb('menu-del', 'trash', 'Удалить меню', 'r') : ''}</div>`;
  const kinfo = onK ? `<div class="mb-k"><span>Касса «${esc(nameOf(sc))}»: ${own ? `работает по меню «${esc(own.name)}»${own === m ? '' : ', вы смотрите другое'}` : 'меню не назначено'}.</span><button class="btn sm" data-act="menu-set" data-id="${sc}">${own ? 'Сменить меню кассы' : 'Назначить меню'}</button></div>` : '';
  const dirty = pubDirty(m, 'menu'), pub = m ? `<button class="btn pubb" data-act="pub-menu" ${dirty ? '' : 'disabled'} data-tip="${dirty ? 'Отправить меню на кассы: есть неопубликованные правки' : 'Все правки меню уже на кассах'}">${dirty ? pubDot : ''}Опубликовать</button>` : '';
  return `<div class="card mbar"><div class="mb-top">${seg}${acts}${info}${pub}</div>${kinfo}</div>`;
}
function pMenu() {
  const c = menuCtx(), m = c.m, SUB = { day: mDay, combo: mCombo, keys: () => ['', ''] /* вместо страницы открывается окно, см. hkWin */ };
  const [acts, body] = !m ? ['', '<div class="card"><div class="empty">Меню ещё нет. Нажмите «+» — «Создать новое меню».</div></div>'] : SUB[S.mtab] ? SUB[S.mtab](m) : ['', soon(SOON[S.mtab])];
  return [acts, menuBar(c) + menuSeg() + body];
}
function mDay(m) {
  const all = menuRows(m.id), inG = x => { const sub = msSub(x); return all.filter(r => sub.includes(r.item.section)); }, en0 = msOn(m), vis = x => en0.includes(x) && (!D.msx[x].parent || vis(D.msx[x].parent)), secs = D.msecs.filter(vis);
  if (S.msec && !secs.includes(S.msec)) S.msec = '';
  const rows = S.msec ? inG(S.msec) : all, off = all.filter(r => r.item.off).length;
  /* сортировка внутри разделов по щелчку на заголовок: название, цена, «В продаже» */
  const s = sortOf('mi'), MS = { name: r => itemName(r.item), price: r => r.price, sale: r => (r.item.off ? 1 : 0) }, sv = MS[s.k];
  if (sv) rows.sort((a, b) => s.d * (typeof sv(a) === 'string' ? sv(a).localeCompare(sv(b), 'ru') : sv(a) - sv(b)));
  const sth = (k, t, cls = '') => `<th class="srt ${cls}${s.k === k ? ' on' : ''}" data-act="sort" data-tbl="mi" data-id="${k}"><span class="tht">${t}</span>${s.k === k ? `<i class="ar">${s.d > 0 ? '▲' : '▼'}</i>` : ''}</th>`;
  const body = rows.map(r => {
    const it = r.item;
    const c = catById(it.cat) || { unit: '' }, mult = it.coef !== 1 ? ` <span class="muted sm">× ${it.coef.toLocaleString('ru-RU')} ${esc(c.unit)}</span>` : '';
    return `<tr class="in${it.off ? ' off' : ''}${rowCls('mi', it.id)}" data-row="${it.id}" data-dbl="item-edit" data-id="${it.id}"><td>${esc(itemName(it))}${mult}${it.off ? ' <span class="tag n">не продаётся</span>' : ''}</td><td class="r num"><b>${rub(r.price)}</b></td>
      <td class="tg"><button class="ck ${it.off ? '' : 'on'}" role="checkbox" aria-checked="${!it.off}" aria-label="В продаже: ${esc(itemName(it))}" data-tip="${it.off ? 'Вернуть в продажу' : 'Снять с продажи'}" data-act="item-toggle" data-id="${it.id}"><i>${ico('check')}</i></button></td></tr>`;
  }).join('');
  /* дерево групп меню, как дерево каталога: группа показывает и позиции подгрупп */
  /* в режиме выбора видны все группы из «Групп меню» с галочками; иначе только включённые в это меню */
  const ed = S.msEdit === m.id, en = msOn(m), shown = ed ? D.msecs : secs;
  /* линии как в «Группах меню»: шаг 22 px, стрелка в 21 px от края строки (отступ 12 + 9) */
  const mrec = (p, d, g = []) => { const ks = msKids(p).filter(x => shown.includes(x)); return ks.map((x, j) => { const k = msKids(x).some(y => shown.includes(y)), open = k && !S.msShut?.[x], on = en.includes(x), last = j === ks.length - 1;
    return `<div class="tn tl-row ${!ed && S.msec === x ? 'on' : ''}" style="margin-left:${12 + d * 22}px" ${ed ? '' : `data-act="msec" data-s="${esc(x)}"`}>${msLines({ id: x, d, k: k ? 1 : 0, g, last }, i => 20.25 - (d - i) * 22, 9)}<button class="fold ${k ? '' : 'none'} ${open ? '' : 'shut'}" data-act="msfold" data-id="${esc(x)}" aria-label="Свернуть или развернуть">${ico('chev')}</button><span class="nm">${esc(x)}</span>${ed ? `<button class="ck sm ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" aria-label="Показывать в меню: ${esc(x)}" data-tip="${on ? 'Скрыть группу в этом меню' : 'Показывать группу в этом меню'}" data-act="msgrp" data-s="${esc(x)}"><i>${ico('check')}</i></button>` : `<span class="cnt">${inG(x).length}</span>`}</div>` + (open ? mrec(x, d + 1, [...g, !last]) : ''); }).join(''); };
  const side = `<nav class="ctree" aria-label="Группы меню">${tbar('mgr', [{ a: 'msgrp-edit', i: ed ? 'check' : 'struct', t: ed ? 'Готово: закончить настройку списка групп' : 'Настроить список групп', c: ed ? 'g' : 'y' }])}<div class="tn root ${!ed && !S.msec ? 'on' : ''}" ${ed ? '' : 'data-act="msec" data-s=""'}>${ico('menu')}<span class="nm">Всё меню</span><span class="cnt">${all.length}</span></div>${mrec('', 0)}${off ? `<div class="mt-n muted sm">Не продаётся: ${off}</div>` : ''}</nav>`;
  const bar = tbar('mi', [{ a: 'item-add', i: 'plus', t: 'Добавить позицию (Ins)', c: 'g big', k: 'ins' }, '|', { a: 'item-sale', id: 'on', i: 'sale-on', t: 'В продажу', c: 'g', need: '+' }, { a: 'item-sale', id: 'off', i: 'sale-off', t: 'Снять с продажи', c: 'y', need: '+' }, '|', { a: 'item-del-sel', i: 'trash', t: 'Убрать из меню (Del)', c: 'r', need: '+', k: 'del' }, '|', { a: 'menu-resched', i: 'percent', t: 'Переоценить отмеченные позиции: создать документ переоценки', c: 'g', dis: !all.length }, '|', { a: 'menu-print', i: 'print', t: 'Печать позиций в продаже', c: 'b', dis: all.length === off }]);
  const tbl = `<div class="card flush">${bar}${rows.length ? `<table class="mi" data-tbl="mi"><tr>${sth('name', 'Позиция')}${sth('price', 'Цена', 'r')}${sth('sale', 'В продаже', 'tg')}</tr>${body}</table>` : `<div class="empty">${all.length ? 'В этой группе пусто.' : 'В меню нет позиций. Добавьте первую.'}</div>`}</div>`;
  return ['', `<div class="mlay">${side}<div class="mmain">${tbl}</div></div>`];
}
/* окно «Добавить позицию»: слева группы справочника (как в горячих клавишах), справа поиск и список с галочками */
const secOfCat = c => { for (const id of gAnc(c.group)) { const n = gById(id).name; if (D.msecs.includes(n)) return n; } return D.msecs.includes('Прочее') ? 'Прочее' : D.msecs[D.msecs.length - 1]; };
function menuPickBody(list, pre, have = new Set(), pt = null, doc = false) {
  const w = doc ? 'в документе' : 'в меню';
  const cnt = gCounts(list), g0 = gWalk().find(([g]) => g.name === pre && cnt[g.id]);
  const side = gWalk().filter(([g]) => cnt[g.id]).map(([g, d]) => `<button type="button" class="pks ${g0 && g0[0] === g ? 'on' : ''}" style="--d:${d}" data-act="hk-pks" data-s="${g.id}">${ico('folder')}<span>${esc(g.name)}</span><em>${cnt[g.id]}</em></button>`).join('');
  return `<div class="pkw"><div class="pkside"><button type="button" class="pks ${g0 ? '' : 'on'}" data-act="hk-pks" data-s="">${ico('menu')}<span>Все позиции</span><em>${list.length}</em></button>${side}${cnt.none ? `<button type="button" class="pks" data-act="hk-pks" data-s="none">${ico('box')}<span>Без группы</span><em>${cnt.none}</em></button>` : ''}</div>
    <div class="pkmain"><input class="input" id="pk-q" type="search" placeholder="Поиск: название, код, штрихкод" aria-label="Поиск позиции">${have.size ? `<div class="seg pkf">${[['', 'Все'], ['new', 'Не добавленные'], ['have', 'Уже ' + w]].map(([v, l]) => `<button type="button" class="${v ? '' : 'on'}" data-act="pk-f" data-id="${v}">${l}</button>`).join('')}</div>` : ''}<div class="pkbar"><span class="muted sm" id="pk-n"></span><button type="button" class="btn sm" data-act="hk-pka">Выбрать всё найденное</button></div>
    <div class="pklist">${list.map(c => `<label class="pk" data-s="${gOwn(c) === 'none' ? 'none' : gAnc(c.group).join('|')}" data-n="${esc([c.name, c.code, ...(c.barcodes || [])].join(' ').toLowerCase())}"${have.has(c.id) ? ' data-h="1" data-tip="Уже ${w}"' : ''}><input type="checkbox" name="d" value="${c.id}"${have.has(c.id) ? ' checked disabled' : ''}><span class="pn">${esc(c.name)}<small class="muted">${c.code ? esc(c.code) + ' · ' : ''}${esc(catTypeName(c.type))}${have.has(c.id) ? ' · уже ' + w : ''}</small></span><b class="num">${rub(catPrice(c, pt))}</b></label>`).join('')}<div class="muted" id="pk-empty" hidden>Ничего не найдено.</div></div>
    ${doc ? '' : `<div class="pkfoot"><label for="f-sec">Раздел меню</label><select class="input" id="f-sec" name="sec"><option value="">Как в справочнике (по группе)</option>${D.msecs.map(x => `<option ${x === pre ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`}</div></div>`;
}
/* Позиция меню = карточка справочника + раздел + коэффициент. Цена — из вида цен меню, меняется только переоценкой */
function itemForm(row, m) {
  const it = row ? row.item : { cat: '', section: D.msecs[0], coef: 1 }, cat = catById(it.cat), pt = menuPt(m);
  const pick = `<div class="field"><span class="lbl">Позиция</span><div><b>${esc(itemName(it))}</b> <span class="muted">· «${esc(pt.name)}» ${rub(catPrice(cat, pt.id))}/${esc(cat ? cat.unit : '')}</span></div></div>`;
  return `${pick}<div class="frow"><div class="field"><label for="f-sec">Раздел</label><select class="input" id="f-sec" name="section">${D.msecs.map(s => `<option ${s === it.section ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
    <div class="field"><label for="f-coef" data-tip="Сколько единицы справочника уходит на одну позицию меню: 100 г из килограмма = 0,1">Коэффициент</label><input class="input" id="f-coef" name="coef" inputmode="decimal" value="${it.coef}"></div></div>
    <div class="muted sm">Цена в меню берётся из вида цен «${esc(pt.name)}» и меняется только документом «Переоценка».</div>`;
}
/* Окно «Где применено»: дерево мест с галочками. Место привязано только к одному меню: отмеченное забирается у другого. */
function menuWhereForm(m) {
  const org = m.org, row = (id, name, lvl, type) => {
    const other = D.menus.find(x => x !== m && x.nodes.includes(id)), n = kassasUnder(id).length;
    return `<label class="chk ind${lvl}"><input type="checkbox" name="n" value="${id}" ${m.nodes.includes(id) ? 'checked' : ''}><span>${esc(name)}${type === 'kassa' ? '' : ` <span class="muted sm">· ${kassaWord(n)}</span>`}${other ? `<br><span class="tag w">сейчас: ${esc(other.name)}</span>` : ''}</span></label>`;
  };
  const kids = (pid, lvl) => children(pid).map(n => row(n.id, n.name, lvl, n.type) + kids(n.id, lvl + 1)).join('');
  return `<p class="muted" style="margin:0 0 12px">Отметьте, где действует «${esc(m.name)}». Касса берёт ближайшее меню сверху: своё, потом столовой, подразделения, организации. Если отметить место, которое уже закреплено за другим меню, оно перейдёт сюда.</p><div class="checks tree">${row(org, 'Вся организация', 0, 'org')}${kids(org, 1)}</div>`;
}

/* ---------- Комплексы: группы блюд с правилом и одна цена ---------- */
function mCombo(m) {
  const list = combosFor(m.id);
  return ['', `
    <div class="note">${ico('info')}<span>Комплекс — набор блюд за одну цену. Блюда собраны в группы (салат, первое, напиток), у каждой группы своё правило: сколько позиций можно взять. Комплексы принадлежат меню «${esc(m.name)}» и работают на всех его кассах.</span></div>
    ${gridCard('combos', list, uBar('combo', 'комплекс', list.length), 'combo-edit', 'Комплексов пока нет. Добавьте первый.')}`];
}
function grpRow(g, i) {
  const dishes = D.cat.filter(c => c.org === S.org && c.type === 'dish' && !c.archived).sort(byName);
  return `<div class="grp"><input type="hidden" name="gi" value="${i}">
    <div class="frow3"><div class="field"><label>Группа</label><input class="input" name="gn${i}" placeholder="Например: Первое" value="${esc(g.name)}"></div>
      <div class="field"><label>Правило</label><select class="input" name="gr${i}">${COMBO_RULES.map(([id, l]) => `<option value="${id}" ${id === g.rule ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field"><label>Сколько</label><input class="input" name="gk${i}" inputmode="numeric" value="${g.n}"></div></div>
    <div class="checks">${dishes.map(d => `<label class="chk"><input type="checkbox" name="gd${i}" value="${d.id}" ${g.cats.includes(d.id) ? 'checked' : ''}><span>${esc(d.name)}</span></label>`).join('') || '<span class="muted">В справочнике нет блюд</span>'}</div>
    <button type="button" class="tb r" data-act="grp-del" data-tip="Убрать группу" aria-label="Убрать группу">${ico('trash')}</button></div>`;
}
let grpN = 0;
function comboForm(c) {
  grpN = c.groups.length;
  return `<div class="frow"><div class="field"><label for="f-name">Название комплекса</label><input class="input" id="f-name" name="name" required value="${esc(c.name)}"></div>
    <div class="field"><label for="f-price">Цена комплекса, ₽</label><input class="input" id="f-price" name="price" inputmode="decimal" required value="${c.price}"></div></div>
    <div class="lvl lvlb" style="margin-top:4px">Группы блюд<button type="button" class="tb g big" data-act="grp-add" data-tip="Добавить группу блюд" aria-label="Добавить группу блюд">${ico('plus')}</button></div><div id="grps">${c.groups.map((g, i) => grpRow(g, i)).join('')}</div>`;
}
function saveCombo(fd, c) {
  const name = String(fd.get('name')).trim(), price = num(fd.get('price')), m = menuCtx().m;
  if (!name || !(price >= 0)) { toast('Введите название и цену'); return false; }
  const groups = fd.getAll('gi').map(i => ({ id: uid('g'), name: String(fd.get('gn' + i)).trim(), rule: fd.get('gr' + i), n: Math.round(num(fd.get('gk' + i))), cats: fd.getAll('gd' + i) }));
  if (!groups.length) { toast('Добавьте хотя бы одну группу'); return false; }
  const bad = groups.find(g => !g.name || !(g.n >= 1) || !g.cats.length);
  if (bad) { toast('В каждой группе нужны название, число от 1 и хотя бы одно блюдо'); return false; }
  if (c) { Object.assign(c, { name, price, groups }); logAct(`Изменён комплекс «${name}» (${rub(price)})`, mScope(m), S.org); }
  else { D.combos.push({ id: uid('cb'), menu: m.id, name, price, groups }); logAct(`Создан комплекс «${name}» (${rub(price)})`, mScope(m), S.org); }
}

/* ---------- Горячие клавиши: окно ровно 1024×768, как на кассе. Входишь — остальное скрыто, выходишь — всё как было ---------- */
const HK_COLORS = ['#3fbf8f', '#e0a43a', '#5aa0e6', '#c77be0', '#e5705f', '#4fc3c3'];
const HK_W = 1024, HK_H = 768, HK_DEPTH = 3; /* глубже трёх уровней группы не вкладываются */
const hkOn = () => S.page === 'company' && S.ctab === 'menu' && S.mtab === 'keys';
function hkCtx(el) {
  const m = menuCtx().m, modes = m ? hkFor(m.id) : [], id = el && el.dataset && el.dataset.id || S.hkMode;
  return { m, modes, cur: modes.find(x => x.id === id) || modes[0] };
}
/* окно «Режимы горячих клавиш» — как в кассе: список с выбором, значки «переименовать / копия / удалить» и «Новый режим» */
function hkModesBody() {
  const { modes, cur } = hkCtx(), ro = RO();
  const n = x => x.groups.reduce((s, g) => s + hkCnt(g), 0);
  return `<div class="hk-modes">${modes.map((x, i) => `<div class="mrow ${x === cur ? 'on' : ''}"><button type="button" class="mpick" data-act="hk-mode" data-id="${x.id}"><span class="mr">${ico('check')}</span><span class="mtx"><b>${esc(x.name)}</b><span>${n(x) ? `${n(x)} ${plural(n(x), 'позиция', 'позиции', 'позиций')}` : 'пока пусто'}${i === 0 ? ' · при входе в смену' : ''}</span></span></button>${ro ? '' : `${i ? `<button type="button" class="tb b" data-act="hk-mode-main" data-id="${x.id}" data-tip="Сделать основным">${ico('check')}</button>` : '<span class="tb-ph"></span>'}<button type="button" class="tb y" data-act="hk-mode-ren" data-id="${x.id}" data-tip="Переименовать">${ico('pencil')}</button><button type="button" class="tb g" data-act="hk-mode-copy" data-id="${x.id}" data-tip="Сделать копию">${ico('copy')}</button><button type="button" class="tb r" data-act="hk-mode-del" data-id="${x.id}" data-tip="Удалить режим" ${modes.length < 2 ? 'disabled' : ''}>${ico('trash')}</button>`}</div>`).join('')}</div>${ro ? '' : `<div class="hk-madd"><button type="button" class="tb g big" data-act="hk-mode-add" data-tip="Добавить режим" aria-label="Добавить режим">${ico('plus')}</button></div>`}`;
}
function hkModesOpen() { openModal({ title: 'Режимы горячих клавиш', body: hkModesBody(), always: true, cancel: 'Закрыть' }); }
const hkColor = (g, i) => g.color || HK_COLORS[i % HK_COLORS.length];
const hkPush = () => { S.hkd.undo.push(JSON.stringify(S.hkd.groups)); S.hkd.redo = []; };
const hkDirty = () => !!(S.hkd && S.hkd.undo.length);
/* копия дерева групп; fresh = новые id (для копии режима), иначе id те же (черновик) */
const hkClone = (gs, fresh) => gs.map((g, i) => ({ ...g, id: fresh ? uid('hg') : g.id, color: hkColor(g, i), items: [...g.items], kids: hkClone(g.kids || [], fresh) }));
const hkUses = (gs, id) => gs.some(g => g.items.includes(id) || hkUses(g.kids || [], id));
const hkCnt = g => g.items.length + (g.kids || []).reduce((s, k) => s + hkCnt(k), 0);
const hkHeight = g => 1 + Math.max(0, ...(g.kids || []).map(hkHeight));
function hkFind(gs, id, par = null, depth = 1) {
  for (const g of gs) { if (g.id === id) return { g, list: gs, par, depth }; const r = hkFind(g.kids || [], id, g, depth + 1); if (r) return r; }
  return null;
}
function hkWalk(gs, f, d = 1) { gs.forEach(g => { f(g, d); hkWalk(g.kids || [], f, d + 1); }); }
/* открытая группа по S.hkPath; битый путь (группу удалили или переместили) обрезается */
function hkNode(groups) {
  const p = []; let list = groups, node = null;
  for (const id of S.hkPath || []) { const g = list.find(x => x.id === id); if (!g) break; p.push(id); node = g; list = g.kids || []; }
  S.hkPath = p; return node;
}
const hkList = () => { const node = hkNode(S.hkd.groups); return node ? (node.kids = node.kids || []) : S.hkd.groups; };
const hkFit = () => Math.min(1, (innerWidth - 16) / HK_W, (innerHeight - 16) / HK_H);
function hkWin() {
  if (!hkOn()) return '';
  const { m, modes, cur } = hkCtx(); if (!m) return '';
  const ro = RO();
  if (!ro && cur && (!S.hkd || S.hkd.id !== cur.id)) S.hkd = { id: cur.id, groups: hkClone(cur.groups, false), undo: [], redo: [] };
  if (!cur || ro) S.hkd = null;
  const ed = !!S.hkd, groups = ed ? S.hkd.groups : cur ? cur.groups : [];
  const node = hkNode(groups), path = S.hkPath, open = S.hkOpen = S.hkOpen || {};
  const inMenu = new Map(activeRows(m.id).map(r => [r.item.cat, r]));
  const total = groups.reduce((s, g) => s + hkCnt(g), 0);
  /* дерево слева: строки как в кассе (значок-перетаскивание, стрелка, папка/квадрат цвета группы, название, число) */
  const trow = (g, lvl, trail, i) => {
    const kids = g.kids || [], p = [...trail, g.id], on = path.join() === p.join(), isOpen = open[g.id] ?? path.includes(g.id);
    return `<div class="tr ${on ? 'on' : ''}" data-act="hk-open" data-path="${p.join(',')}" data-drop="${g.id}" ${ed && !S.hkSel ? `draggable="true" data-hkdrag="g" data-id="${g.id}"` : ''} style="padding-left:${10 + lvl * 18}px;--c:${hkColor(g, i)}"><span class="grip">${ico('grip')}</span><span class="chv ${kids.length ? (isOpen ? 'open' : '') : 'leaf'}" data-act="hk-fold" data-id="${g.id}">${ico('chev')}</span>${lvl === 1 ? `<span class="fi">${ico('folder')}</span>` : '<span class="cd"></span>'}<span class="nm">${esc(g.name)}</span><span class="cnt">${hkCnt(g)}</span></div>` + (kids.length && isOpen ? kids.map((k, j) => trow(k, lvl + 1, p, j)).join('') : '');
  };
  const tree = `<div class="tr ${path.length ? '' : 'on'}" data-act="hk-open" data-path="" data-drop="" style="padding-left:10px"><span class="grip" style="visibility:hidden">${ico('grip')}</span><span class="cd" style="--c:var(--acc)"></span><span class="nm">Все группы</span><span class="cnt">${groups.length}</span></div>` + groups.map((g, i) => trow(g, 1, [], i)).join('');
  /* лента внутри группы: «назад» и группы первого уровня */
  const ribbon = path.length ? `<div class="ribbon"><button class="rb-back" data-act="hk-open" data-path="${path.slice(0, -1).join(',')}" data-tip="Назад на один шаг" aria-label="Назад">${ico('back')}</button><div class="rb-list">${groups.map((g, i) => `<button class="rb ${g.id === path[0] ? 'on' : ''}" data-act="hk-open" data-path="${g.id}" style="--c:${hkColor(g, i)}"><i></i><span>${esc(g.name)}</span></button>`).join('')}</div></div>` : '';
  /* плитки */
  const list = node ? (node.kids || []) : groups, items = node ? node.items : [];
  const sel = ed && S.hkSel ? S.hkSel : null, pk = id => !!sel && sel.includes(id);
  const dots = (a, id, t) => sel ? `<span class="hk-cb">${ico('check')}</span>` : ed ? `<span class="em" data-act="${a}" data-id="${id}" data-pop data-tip="${t}" role="button" aria-label="${t}">${ico('dots')}</span>` : '';
  let tiles = list.map((g, i) => `<div class="hkt group ${ed ? 'edit' : ''} ${pk(g.id) ? 'picked' : ''}" role="button" tabindex="0" style="--c:${hkColor(g, i)}" ${ed && !sel ? 'draggable="true" data-hkdrag="g"' : ''} data-id="${g.id}" data-act="${sel ? 'hk-selt' : 'hk-open'}" data-path="${[...path, g.id].join(',')}">${dots('hk-tile', g.id, 'Действия с группой')}<span class="gi">${ico('folder')}</span><span class="nm">${esc(g.name)}</span></div>`).join('') + items.map(id => {
    const r = inMenu.get(id), c = catById(id);
    return `<div class="hkt dish ${r ? '' : 'off'} ${ed ? 'edit' : ''} ${pk(id) ? 'picked' : ''}" ${ed && !sel ? `draggable="true" data-hkdrag="d"` : ''} data-id="${id}" ${sel ? 'data-act="hk-selt" role="button" tabindex="0"' : ''}>${dots('hk-tile-d', id, 'Действия с блюдом')}<span class="nm">${esc(r ? itemName(r.item) : c ? c.name : '—')}</span><span class="bot">${r ? `<span class="pr num">${rub(r.price)}</span>` : '<span class="off-tag">не продаётся</span>'}</span></div>`;
  }).join('');
  if (!tiles) tiles = `<div class="hk-empty">${ico('folder')}<div class="t">${node ? 'В этой группе пока пусто' : cur ? 'Витрина пуста' : 'Режимов пока нет'}</div><div class="h">${ro ? 'Правки вам не разрешены.' : !cur ? 'Откройте список режимов вверху и добавьте первый.' : 'Добавьте блюда из каталога или создайте подгруппу. Быстрее всего — «Собрать из групп»: готовые группы появятся за один шаг.'}</div></div>`;
  /* всплывающие меню: в координатах окна, окно может быть уменьшено */
  let pop = '';
  const P = S.hkPop;
  if (P && P.k === 'tile' && ed && hkFind(groups, P.id)) {
    const b = (a, ic, t, cls = '') => `<button class="${cls}" data-act="${a}" data-id="${P.id}">${ico(ic)}${t}</button>`;
    const tf = hkFind(groups, P.id), ti = tf.list.indexOf(tf.g), nb = (j, a, c, t) => `<button ${tf.list[j] ? '' : 'disabled style="opacity:.35"'} data-act="${a}" data-id="${P.id}">${ico('back', c)}${t}</button>`;
    pop = `<div class="hkpop" style="left:${Math.max(8, Math.min(P.x, HK_W - 232))}px;top:${Math.min(P.y, HK_H - 292)}px">${b('hk-grp-edit', 'pencil', 'Переименовать и цвет')}${b('hk-grp-dup', 'copy', 'Дублировать группу')}${b('hk-grp-move', 'move', 'Переместить в…')}<hr>${nb(ti - 1, 'hk-grp-left', '', 'Сдвинуть левее')}${nb(ti + 1, 'hk-grp-right', 'fl', 'Сдвинуть правее')}<hr>${b('hk-grp-del', 'trash', 'Убрать с витрины', 'bad')}</div>`;
  } else if (P && P.k === 'dish' && ed && node && node.items.includes(P.id)) {
    const b = (a, ic, t, cls = '', x = '') => `<button class="${cls}" data-act="${a}" data-id="${node.id}" data-dish="${P.id}" ${x}>${ico(ic)}${t}</button>`;
    pop = `<div class="hkpop" style="left:${Math.max(8, Math.min(P.x, HK_W - 232))}px;top:${Math.min(P.y, HK_H - 190)}px">${b('hk-dish-sh', 'back', 'Сдвинуть левее', '', 'data-dir="-1"')}${b('hk-dish-sh', 'back', 'Сдвинуть правее', '', 'data-dir="1"').replace('<svg class="i "', '<svg class="i fl"')}<hr>${b('hk-dish-del', 'trash', 'Убрать с витрины', 'bad')}</div>`;
  }
  const k = hkFit(), dirty = hkDirty(), below = path.length < HK_DEPTH;
  return `<div class="hkwin-veil"><div class="hkwin" style="transform:scale(${k})" role="dialog" aria-label="Горячие клавиши">
    <header class="hk-top"><div class="tl-l">${ed ? `<button class="hkb gh ic" data-act="hk-undo" data-tip="Отменить" aria-label="Отменить" ${dirty ? '' : 'disabled'}>${ico('undo')}</button><button class="hkb gh ic" data-act="hk-redo" data-tip="Вернуть" aria-label="Вернуть" ${S.hkd && S.hkd.redo.length ? '' : 'disabled'}>${ico('undo', 'flip')}</button><button class="hkb gh ${sel ? 'on' : ''}" data-act="hk-sel">Выбрать</button><button class="hkb pri" data-act="hk-commit" ${dirty ? '' : 'disabled'}>Сохранить</button>` : `<span class="sub">Только просмотр. Правки вам не разрешены</span>`}</div><h2>Настройка горячих клавиш</h2><div class="tl-r">${ed ? `<button class="hkb pubb" data-act="pub-hk" ${pubDirty(hkCtx().m, 'hk') || dirty ? '' : 'disabled'}>${pubDirty(hkCtx().m, 'hk') || dirty ? pubDot : ''}Опубликовать</button>` : ''}<button class="hkb bad" data-act="hk-exit">Выйти</button></div></header>
    <div class="hk-body"><aside class="hk-tree" aria-label="Структура кнопок"><div class="tl">${tree}</div></aside>
      <main class="hk-main"><div class="hk-head"><div class="hk-bar"><button class="mode-btn" data-act="hk-modes" aria-haspopup="dialog"><span class="mn">${cur ? esc(cur.name) : 'Нет режимов'}</span>${ico('chev')}</button>
        ${ed ? `<button class="hkb" data-act="hk-fromcat" ${below ? '' : 'disabled'}>${ico('magic')}Собрать из групп</button><button class="hkb" data-act="hk-grp-add" ${below ? '' : 'disabled'}>${ico('folder-plus')}Добавить группу</button><button class="hkb pri" data-act="hk-pick" ${node ? '' : 'disabled'}>${ico('plus')}Добавить товары</button>` : ''}</div>
        ${path.length ? ribbon : '<div class="mode-row"></div>'}</div>
        <div class="hk-grid ${sel ? 'selmode' : ''} ${sel && sel.length ? 'has-sel' : ''}" data-p="${path.join()}">${tiles}</div>
        ${sel ? `<div class="hk-selbar"><button class="hkb" data-act="hk-sel">Отмена</button><span class="cnt">Выбрано: ${sel.length}</span><button class="hkb" data-act="hk-sel-all">Выбрать все</button><button class="hkb" data-act="hk-sel-move" ${sel.length ? '' : 'disabled'}>Переместить</button><button class="hkb bad" data-act="hk-sel-del" ${sel.length ? '' : 'disabled'}>Удалить</button></div>` : ''}</main></div>
    <div class="hk-trash" id="hkTrash"><div class="tbin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g class="lid"><path d="M8.9 5.5C9.2 3.4 9.6 2.7 11 2.7h2c1.4 0 1.8.7 2.1 2.8"/><path d="M3.9 5.5h16.2" stroke-width="1.8"/></g><path d="M5.4 5.6l.6 13.7a1.9 1.9 0 0 0 1.9 1.9h8.2a1.9 1.9 0 0 0 1.9-1.9l.6-13.7"/><path d="M9.2 9.5v8M12 9.5v8M14.8 9.5v8"/></svg></div></div>
    ${pop}</div></div>`;
}
/* как fitGroupIcons в кассе: плитку растянули соседи — значок растёт вместе с ней (offsetHeight: окно может быть уменьшено transform) */
function hkFitIcons() {
  const rl = $('.hkwin .rb-list');
  if (rl) { rl.scrollLeft = HK_RB; const on = rl.querySelector('.rb.on'); if (on) { if (on.offsetLeft < rl.scrollLeft) rl.scrollLeft = on.offsetLeft; else if (on.offsetLeft + on.offsetWidth > rl.scrollLeft + rl.clientWidth) rl.scrollLeft = on.offsetLeft + on.offsetWidth - rl.clientWidth; } }
  document.querySelectorAll('.hkt.group').forEach(t => { t.style.removeProperty('--gi'); const g = Math.min(36, Math.max(24, Math.round(t.offsetHeight * 0.28))); if (g > 24) t.style.setProperty('--gi', g + 'px'); });
}
/* окно уменьшается целиком, пока экран меньше 1024×768, и ничего не перекраивается */
addEventListener('resize', () => { const w = $('.hkwin'); if (w) w.style.transform = `scale(${hkFit()})`; });
const hkPopAt = (el, right) => { const w = $('.hkwin').getBoundingClientRect(), b = el.getBoundingClientRect(), k = w.width / HK_W; return { x: ((right ? b.right : b.left) - w.left) / k - (right ? 224 : 0), y: (b.bottom - w.top) / k + 4 }; };
const hkSwatches = c => `<div class="field"><label>Цвет плитки</label><div class="hkcols">${HK_COLORS.map(x => `<label class="hksw" data-tip="${x}"><input type="radio" name="color" value="${x}" ${c === x ? 'checked' : ''}><i style="--c:${x}"></i></label>`).join('')}</div></div>`;
const hkNameForm = (name, color) => `<div class="field"><label for="f-name">Название группы</label><input class="input" id="f-name" name="name" required placeholder="Например: Первые блюда" value="${esc(name)}"></div>${hkSwatches(color)}`;
/* окно «Добавить товары»: слева разделы меню, справа блюда с поиском. Фильтр и счётчик работают на месте, без перерисовки */
function pkFilter() {
  const fa = $('#fc-add');
  if (fa) { const n = document.querySelectorAll('#mform input:checked').length; fa.disabled = !n; fa.textContent = n ? `Создать ${n} ${plural(n, 'группу', 'группы', 'групп')}` : 'Создать группы'; return; }
  const on = $('.pks.on'), q = ($('#pk-q').value || '').trim().toLowerCase(), s = on ? on.dataset.s : '', g = on ? on.dataset.g || '' : '', f = ($('.pkf .on') || { dataset: {} }).dataset.id || '';
  let found = 0, sel = 0;
  document.querySelectorAll('.pklist .pk').forEach(r => {
    const ok = (!s || ('|' + r.dataset.s + '|').includes('|' + s + '|')) && (!g || r.dataset.g === g) && (!q || r.dataset.n.includes(q)) && (!f || (f === 'have') === !!r.dataset.h); r.hidden = !ok;
    const c = r.querySelector('input'); if (ok) found++; if (c.checked && !c.disabled) sel++;
  });
  const nn = $('#pk-n'); if (nn) nn.textContent = `Найдено: ${found}. Отмечено: ${sel}`;
  const pc = $('#pk-c'); if (pc) pc.textContent = sel;
  const pa = $('#pk-add'); if (pa) { pa.disabled = !sel; pa.textContent = sel ? `Добавить ${sel}` : 'Добавить'; }
  const e = $('#pk-empty'); if (e) e.hidden = found > 0;
}
function hkPickBody(m, node) {
  const rows = activeRows(m.id), have = new Set(node.items), secs = D.msecs.filter(s => rows.some(r => r.item.section === s));
  const grp = r => (catById(r.item.cat) || {}).group || '';
  const side = secs.map((s, k) => {
    const rs = rows.filter(r => r.item.section === s), gs = [...new Set(rs.map(grp).filter(Boolean))];
    return `<button type="button" class="pks" data-act="hk-pks" data-s="${esc(s)}" data-k="${k}"><span class="chv ${gs.length ? '' : 'leaf'}">${ico('chev')}</span><span class="l">${esc(s)}</span><em>${rs.length}</em></button>` +
      gs.map(g => `<button type="button" class="pks l1" hidden data-act="hk-pks" data-s="${esc(s)}" data-g="${g}" data-par="${k}"><span class="chv leaf">${ico('chev')}</span><span class="l">${esc((gById(g) || {}).name || '')}</span><em>${rs.filter(r => grp(r) === g).length}</em></button>`).join('');
  }).join('');
  return `<div class="pkw pc"><div class="pkside"><button type="button" class="pks on" data-act="hk-pks" data-s=""><span class="chv leaf">${ico('chev')}</span><span class="l">Все</span><em>${rows.length}</em></button>${side}</div>
    <div class="pkmain"><div class="pksrch">${ico('search')}<input class="input" id="pk-q" type="search" placeholder="Название блюда — например, «капучино»" aria-label="Поиск блюда"></div>
    <div class="pklist">${rows.map(r => `<label class="pk" data-s="${esc(r.item.section)}" data-g="${grp(r)}" data-n="${esc(itemName(r.item).toLowerCase())}"><input type="checkbox" name="d" value="${r.item.cat}" ${have.has(r.item.cat) ? 'checked disabled' : ''}><span class="pn">${esc(itemName(r.item))}</span>${have.has(r.item.cat) ? '<span class="pcn">уже в группе</span>' : `<b class="num">${rub(r.price)}</b>`}</label>`).join('') || '<div class="muted">В меню нет блюд. Сначала добавьте их в «Меню».</div>'}<div class="muted" id="pk-empty" hidden>Ничего не найдено.</div></div></div></div>`;
}
/* убрать группы и блюда по id из открытой группы (одно действие «Отменить») */
function hkRemove(ids) {
  const node = hkNode(S.hkd.groups), root = S.hkd.groups; hkPush();
  ids.forEach(id => { const f = hkFind(root, id); if (f) f.list.splice(f.list.indexOf(f.g), 1); else if (node) node.items = node.items.filter(x => x !== id); });
}
/* перенос групп gs и блюд ds в группу dest (null — на верхний уровень, только для групп) */
function hkMoveMany(gs, ds, dest) {
  const node = hkNode(S.hkd.groups), root = S.hkd.groups; hkPush();
  gs.forEach(id => { const f = hkFind(root, id); if (!f) return; f.list.splice(f.list.indexOf(f.g), 1); (dest ? (dest.kids = dest.kids || []) : root).push(f.g); });
  if (dest && node) ds.forEach(id => { node.items = node.items.filter(x => x !== id); if (!dest.items.includes(id)) dest.items.push(id); });
  if (dest) (S.hkOpen = S.hkOpen || {})[dest.id] = true;
}
/* перетаскивание: плитки и строки дерева. Порядок — между плитками; «внутрь» — на строку дерева или плитку группы; в корзину — убрать */
let HK_DRAG = null;
const hkClear = () => { document.querySelectorAll('.hkt.over,.hkt.after,.hkt.drag,.hkt.into,.hkwin .tr.into').forEach(x => x.classList.remove('over', 'after', 'drag', 'into')); const t = $('#hkTrash'); if (t) t.classList.remove('show', 'hot'); };
/* можно ли тащимое положить в группу dest (id; '' — верх) */
function hkCanInto(dest) {
  const root = S.hkd.groups, node = hkNode(root), d = dest ? hkFind(root, dest) : null;
  if (dest && !d) return false;
  if (HK_DRAG.kind === 'd') return !!d && d.g !== node;
  const f = hkFind(root, HK_DRAG.id); if (!f || (f.par ? f.par.id : '') === dest) return false;
  if (d && (d.g === f.g || hkFind([f.g], dest))) return false;
  return (d ? d.depth : 0) + hkHeight(f.g) <= HK_DEPTH;
}
document.addEventListener('dragstart', e => {
  const t = e.target.closest && e.target.closest('[data-hkdrag]'); if (!t || !S.hkd) return;
  HK_DRAG = { id: t.dataset.id, kind: t.dataset.hkdrag }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.dataset.id); t.classList.add('drag');
  const tr = $('#hkTrash'); if (tr) tr.classList.add('show');
});
document.addEventListener('dragover', e => {
  if (!HK_DRAG || !S.hkd) return;
  document.querySelectorAll('.hkt.over,.hkt.after,.hkt.into,.hkwin .tr.into').forEach(x => x.classList.remove('over', 'after', 'into'));
  const tr = $('#hkTrash'), onTr = !!e.target.closest('#hkTrash'); if (tr) tr.classList.toggle('hot', onTr);
  if (onTr) { e.preventDefault(); return; }
  const row = e.target.closest('.hkwin .tr[data-drop]');
  if (row) { if (hkCanInto(row.dataset.drop)) { e.preventDefault(); row.classList.add('into'); } return; }
  const t = e.target.closest('.hkt'); if (!t || t.dataset.id === HK_DRAG.id) return;
  if (t.dataset.hkdrag === HK_DRAG.kind) { e.preventDefault(); const r = t.getBoundingClientRect(); t.classList.add(e.clientX > r.left + r.width / 2 ? 'after' : 'over'); }
  else if (HK_DRAG.kind === 'd' && t.classList.contains('group') && hkCanInto(t.dataset.id)) { e.preventDefault(); t.classList.add('into'); }
});
document.addEventListener('drop', e => {
  if (!HK_DRAG || !S.hkd) return;
  const drag = HK_DRAG; let did = false; e.preventDefault();
  if (e.target.closest('#hkTrash')) { hkRemove([drag.id]); did = true; }
  else {
    const row = e.target.closest('.hkwin .tr[data-drop]'), t = e.target.closest('.hkt');
    const into = row ? row.dataset.drop : t && t.dataset.hkdrag !== drag.kind && t.classList.contains('group') ? t.dataset.id : null;
    if (into !== null && hkCanInto(into)) { const root = S.hkd.groups; hkMoveMany(drag.kind === 'g' ? [drag.id] : [], drag.kind === 'd' ? [drag.id] : [], into ? hkFind(root, into).g : null); did = true; }
    else if (t && t.dataset.id !== drag.id && t.dataset.hkdrag === drag.kind) {
      const after = t.classList.contains('after'), node = hkNode(S.hkd.groups), list = drag.kind === 'g' ? hkList() : node && node.items;
      const idOf = x => drag.kind === 'g' ? x.id : x;
      if (list) { hkPush(); const from = list.findIndex(x => idOf(x) === drag.id), [it] = list.splice(from, 1), to = list.findIndex(x => idOf(x) === t.dataset.id); list.splice(to + (after ? 1 : 0), 0, it); did = true; }
    }
  }
  HK_DRAG = null; hkClear(); if (did) render();
});
document.addEventListener('dragend', () => { HK_DRAG = null; hkClear(); });
/* лента групп листается мышью: зажали левую или правую кнопку и повели; протащили — нажатие на группу не засчитывается */
{
  let list = null, x0 = 0, s0 = 0, moved = false;
  document.addEventListener('pointerdown', e => {
    moved = false; list = e.target.closest && e.target.closest('.hkwin .rb-list');
    if (!list || e.pointerType !== 'mouse' || (e.button !== 0 && e.button !== 2)) { list = null; return; }
    x0 = e.clientX; s0 = list.scrollLeft; moved = false;
  });
  addEventListener('pointermove', e => {
    if (!list) return; const dx = e.clientX - x0;
    if (!moved && Math.abs(dx) < 6) return;
    moved = true; list.scrollLeft = s0 - dx / hkFit();
  });
  addEventListener('pointerup', () => { list = null; });
  document.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); e.preventDefault(); moved = false; } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.hkwin .rb-list')) e.preventDefault(); });
}

/* перетаскивание в справочниках: строки таблицы — на группу дерева, группы — по дереву, колонки — в окне настройки списка */
let DRAG = null;
const dragClear = () => document.querySelectorAll('.drop,.drop-b,.drop-a,.drag').forEach(x => x.classList.remove('drop', 'drop-b', 'drop-a', 'drag'));
const dropZone = (e, t) => { const r = t.getBoundingClientRect(), y = (e.clientY - r.top) / r.height; return y < .3 ? 'b' : y > .7 ? 'a' : 'in'; };
function moveGroup(id, t, z) {
  const g = gById(id), to = t ? gById(t) : null;
  if (!g || id === t || (to && gSub(id).includes(t))) return;
  D.groups.splice(D.groups.indexOf(g), 1);
  if (!to) { g.parent = ''; D.groups.push(g); }
  else if (z === 'in') { g.parent = to.id; D.groups.push(g); (S.gopen = S.gopen || {})[to.id] = true; }
  else { g.parent = to.parent; D.groups.splice(D.groups.indexOf(to) + (z === 'a' ? 1 : 0), 0, g); }
  logAct(`Категория «${g.name}» перемещена`, S.org, S.org); save(); render();
}
function moveItems(ids, gid) {
  const cs = ids.map(catById).filter(c => c && (c.group || '') !== gid); if (!cs.length) return;
  const where = gid ? gPath(gid) : 'Без категории';
  openModal({ title: `Перенести в категорию «${where}» ${cs.length} ${plural(cs.length, 'позицию', 'позиции', 'позиций')}?`, label: 'Перенести', body: `<ul class="dlist">${cs.slice(0, 10).map(c => `<li>${esc(c.name)}</li>`).join('')}${cs.length > 10 ? `<li class="muted">и ещё ${cs.length - 10}</li>` : ''}</ul>`,
    save: () => { cs.forEach(c => { c.group = gid; }); S.sel = null; logAct(`Позиций перенесено в «${where}»: ${cs.length}`, S.org, S.org); } });
}
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('tr[data-row][draggable], .ctree .tn[draggable], #colist li, table.grid th[data-k]'); if (!el || HK_DRAG) return;
  if (el.matches('tr')) {
    const tbl = el.closest('table').dataset.tbl, id = el.dataset.row;
    if (tbl === 'msecs') { DRAG = { kind: 'ms', id }; el.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'ms'); return; }
    if (!selOf(tbl).includes(id)) rowPick(el, {});
    DRAG = { kind: 'rows', ids: selOf(tbl).slice() };
    document.querySelectorAll(`table[data-tbl="${tbl}"] tr.sel`).forEach(r => r.classList.add('drag'));
    /* своя плашка вместо полупрозрачного снимка всей строки */
    const n = DRAG.ids.length, c = n === 1 && catById(DRAG.ids[0]), gh = document.createElement('div');
    gh.className = 'dragghost'; gh.innerHTML = `${ico('box')}<span>${esc(c ? c.name : `Позиций: ${n}`)}</span>`;
    document.body.appendChild(gh); e.dataTransfer.setDragImage(gh, 14, 18); setTimeout(() => gh.remove());
  } else if (el.matches('th')) DRAG = { kind: 'th', tbl: el.closest('table').dataset.tbl, k: el.dataset.k, el };
  else if (el.matches('.tn')) DRAG = { kind: 'grp', id: el.dataset.id };
  else DRAG = { kind: 'col', el };
  if (DRAG.kind !== 'rows') el.classList.add('drag');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', DRAG.kind);
});
document.addEventListener('dragover', e => {
  if (!DRAG) return;
  if (DRAG.kind === 'th') { /* колонку таблицы тащат за заголовок: метка слева или справа от колонки под мышью */
    const t = e.target.closest(`table[data-tbl="${DRAG.tbl}"] th[data-k]`); if (!t) return;
    e.preventDefault(); dragClear(); const r = t.getBoundingClientRect(); t.classList.add(e.clientX < r.left + r.width / 2 ? 'drop-b' : 'drop-a'); return;
  }
  if (DRAG.kind === 'ms') { /* группа меню над строкой: сверху — перед ней, снизу — после, в середине — внутрь */
    const r = e.target.closest('table[data-tbl="msecs"] tr[data-row]'); if (!r || msSub(DRAG.id).includes(r.dataset.row)) return;
    e.preventDefault(); dragClear(); const z = dropZone(e, r); r.classList.add(z === 'in' ? 'drop' : 'drop-' + z); return;
  }
  const t = DRAG.kind === 'col' ? e.target.closest('#colist li') : e.target.closest('.ctree .tn'); if (!t) return;
  if (DRAG.kind === 'grp' && (!t.dataset.id || t.dataset.id === 'none' || gSub(DRAG.id).includes(t.dataset.id))) return;
  if (DRAG.kind === 'rows' && t.dataset.id === '') return;
  e.preventDefault(); document.querySelectorAll('.drop,.drop-b,.drop-a').forEach(x => x.classList.remove('drop', 'drop-b', 'drop-a'));
  const z = DRAG.kind === 'rows' ? 'in' : DRAG.kind === 'col' ? (dropZone(e, t) === 'a' ? 'a' : 'b') : dropZone(e, t);
  t.classList.add(z === 'in' ? 'drop' : 'drop-' + z);
});
document.addEventListener('drop', e => {
  if (!DRAG) return;
  if (DRAG.kind === 'th') {
    const d = DRAG, t = e.target.closest(`table[data-tbl="${d.tbl}"] th[data-k]`), z = t && (t.classList.contains('drop-a') ? 1 : t.classList.contains('drop-b') ? 0 : -1); DRAG = null; dragClear();
    if (!t || z < 0 || t.dataset.k === d.k) return;
    e.preventDefault();
    const o = colOrder(d.tbl, GRIDS[d.tbl].cols).filter(k => k !== d.k); o.splice(o.indexOf(t.dataset.k) + z, 0, d.k);
    (S.cols = S.cols || {})[d.tbl] = { ...(S.cols[d.tbl] || {}), order: o };
    S.rzEnd = Date.now(); saveUI(); render(); return;
  }
  if (DRAG.kind === 'ms') {
    const d = DRAG, t = e.target.closest('table[data-tbl="msecs"] tr[data-row]'), z = t && (t.classList.contains('drop-b') ? 'b' : t.classList.contains('drop-a') ? 'a' : t.classList.contains('drop') ? 'in' : ''); DRAG = null; dragClear();
    if (!t || !z) return; e.preventDefault();
    if (RO()) { toast('Только просмотр: правка этого раздела вам не разрешена'); return; }
    moveMs(d.id, t.dataset.row, z); return;
  }
  const d = DRAG, t = d.kind === 'col' ? e.target.closest('#colist li') : e.target.closest('.ctree .tn'), z = t && (t.classList.contains('drop-b') ? 'b' : t.classList.contains('drop-a') ? 'a' : 'in');
  const ok = t && t.matches('.drop,.drop-b,.drop-a'); DRAG = null; dragClear(); if (!ok) return;
  e.preventDefault();
  if (d.kind === 'col') { if (t !== d.el) t.parentNode.insertBefore(d.el, z === 'a' ? t.nextSibling : t); return; }
  if (RO()) { toast('Только просмотр: правка этого раздела вам не разрешена'); return; }
  if (d.kind === 'grp') moveGroup(d.id, t.dataset.id, z);
  else moveItems(d.ids, t.dataset.id === 'none' ? '' : t.dataset.id);
});
document.addEventListener('dragend', () => { DRAG = null; dragClear(); });
/* ширина колонки: тянуть правый край заголовка */
document.addEventListener('mousedown', e => {
  const h = e.target.closest && e.target.closest('th .rz'); if (!h) return;
  e.preventDefault(); e.stopPropagation();
  const th = h.closest('th'), tbl = th.closest('table'), x0 = e.clientX, w0 = th.offsetWidth, k = h.dataset.rz;
  document.body.classList.add('rzing');
  const ths = [...tbl.querySelectorAll('th:not(.fill)')], fill = tbl.querySelector('th.fill');
  const mv = ev => { /* остаток забирают колонки без ширины или пустая колонка в конце — соседи не двигаются */
    th.style.width = Math.max(48, Math.round(w0 + ev.clientX - x0)) + 'px';
    if (ths.every(x => x.style.width)) fill.style.width = '';
    tbl.style.minWidth = ths.reduce((a, x) => a + (parseInt(x.style.width) || +x.dataset.min), 0) + 'px';
  };
  const up = () => {
    removeEventListener('mousemove', mv); removeEventListener('mouseup', up); document.body.classList.remove('rzing');
    const t = tbl.dataset.tbl, c = (S.cols = S.cols || {})[t] = S.cols[t] || {}; delete c.w; (c.wd = c.wd || {})[k] = th.offsetWidth; S.rzEnd = Date.now(); saveUI();
  };
  addEventListener('mousemove', mv); addEventListener('mouseup', up);
});
/* правая кнопка по заголовку колонки: подсветить колонку и выбрать выравнивание */
const alClose = () => { const m = $('.almenu'); if (m) m.remove(); document.querySelectorAll('.colsel').forEach(x => x.classList.remove('colsel')); };
document.addEventListener('contextmenu', e => {
  const th = e.target.closest && e.target.closest('table.grid th[data-k]'); alClose(); if (!th) return;
  e.preventDefault();
  const tbl = th.closest('table'), i = [...th.parentNode.children].indexOf(th), k = th.dataset.k, cur = alOf(tbl.dataset.tbl, k) || (th.classList.contains('r') ? 'r' : 'l');
  tbl.querySelectorAll('tr').forEach(tr => { const c = tr.children[i]; if (c) c.classList.add('colsel'); });
  const m = document.createElement('div'); m.className = 'almenu'; m.setAttribute('role', 'menu');
  m.innerHTML = [['l', 'По левому краю'], ['c', 'По центру'], ['r', 'По правому краю']].map(([v, t]) => `<button type="button" class="tb${cur === v ? ' on' : ''}" role="menuitem" data-act="col-al" data-tbl="${tbl.dataset.tbl}" data-k="${k}" data-v="${v}" data-tip="${t}" aria-label="${t}">${ico('al-' + v)}</button>`).join('');
  document.body.appendChild(m);
  m.style.left = Math.min(e.clientX, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.min(e.clientY + 4, innerHeight - m.offsetHeight - 8) + 'px';
});
document.addEventListener('mousedown', e => { if (!(e.target.closest && e.target.closest('.almenu'))) alClose(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('.almenu')) { alClose(); e.stopPropagation(); } }, true);
addEventListener('scroll', alClose, true);
/* двойной щелчок по краю — ширина снова по содержимому */
document.addEventListener('dblclick', e => {
  const h = e.target.closest && e.target.closest('th .rz'); if (!h) return;
  const w = ((S.cols || {})[h.closest('table').dataset.tbl] || {}).wd; if (w) delete w[h.dataset.rz];
  S.rzEnd = Date.now(); saveUI(); render();
});
function hkShift(el, dir) {
  if (!S.hkd) return; S.hkPop = null; const f = hkFind(S.hkd.groups, el.dataset.id); if (!f) return;
  const i = f.list.indexOf(f.g), j = i + dir;
  if (j < 0 || j >= f.list.length) { toast(dir < 0 ? 'Группа уже первая' : 'Группа уже последняя'); render(); return; }
  hkPush(); f.list.splice(i, 1); f.list.splice(j, 0, f.g); render();
}

/* ---------- Пользователи и профили ---------- */
const uProf = u => D.profiles.find(p => p.id === u.profile), uAcc = u => (u.access.length ? u.access.map(nameOf).join(', ') : 'нет допуска');
const uList = () => D.users.filter(u => u.org === S.org), pList = () => D.profiles.filter(p => p.org === S.org);
const rTags = r => SECS.filter(([id]) => r.admin || r.perms[id] !== 'none' && r.perms[id]).map(([id, l]) => `<span class="tag ${r.admin || r.perms[id] === 'edit' ? 'n' : 'i'}">${l} · ${r.admin || r.perms[id] === 'edit' ? 'правка' : 'просмотр'}</span>`).join('') || '<span class="muted">Ничего не видит</span>';
const rTxt = r => SECS.filter(([id]) => r.admin || r.perms[id] !== 'none' && r.perms[id]).map(([id, l]) => `${l}: ${r.admin || r.perms[id] === 'edit' ? 'правка' : 'просмотр'}`).join(', ');
const roleScope = r => r.admin ? 'Всё' : r.nodes.length ? r.nodes.map(nameOf).join(', ') : 'Вся компания';
const staffN = r => D.staff.filter(x => x.role === r.id).length;
const roleOf = x => D.roles.find(r => r.id === x.role);
Object.assign(GRIDS, {
  users: { cols: {
    name: { t: 'Пользователь', must: 1, def: 1, csv: u => u.name, td: u => `<b>${esc(u.name)}</b>` },
    profile: { t: 'Профиль', def: 1, csv: u => (uProf(u) || {}).name || '', td: u => (uProf(u) ? `<span class="tag i">${esc(uProf(u).name)}</span>` : '—') },
    access: { t: 'Допуск', def: 1, cls: 'wrap muted', csv: uAcc },
    pin: { t: 'PIN', def: 1, cls: 'muted', fit: () => txW('••••', fnt(400, 14)), td: () => '••••' },
  }, all: () => uList().map(u => u.id) },
  profiles: { cols: {
    name: { t: 'Профиль', must: 1, def: 1, csv: p => p.name, td: p => `<b>${esc(p.name)}</b>` },
    n: { t: 'Прав', def: 1, cls: 'r num', csv: p => p.rights.length, fit: p => txW(`${p.rights.length} из ${RIGHTS.length}`, fnt(400, 14)), td: p => `${p.rights.length} из ${RIGHTS.length}` },
    users: { t: 'Пользователей', def: 1, cls: 'r num', csv: p => D.users.filter(u => u.profile === p.id).length },
    rights: { t: 'Права', def: 1, cls: 'wrap', csv: p => RIGHTS.filter(r => p.rights.includes(r[0])).map(r => r[1]).join(', '), td: p => RIGHTS.filter(r => p.rights.includes(r[0])).map(r => `<span class="tag n">${r[1]}</span>`).join('') },
  }, all: () => pList().map(p => p.id) },
  roles: { cols: {
    name: { t: 'Роль', must: 1, def: 1, csv: r => r.name, td: r => `<b>${esc(r.name)}</b>` },
    scope: { t: 'Видит', def: 1, cls: 'wrap', csv: roleScope },
    staff: { t: 'Сотрудников', def: 1, cls: 'r num', csv: staffN },
    perms: { t: 'Разделы', def: 1, cls: 'wrap', csv: rTxt, td: rTags },
  }, all: () => D.roles.map(r => r.id) },
  staff: { cols: {
    name: { t: 'Сотрудник', must: 1, def: 1, csv: x => x.name, fit: x => txW(x.name, fnt(700, 14)) + (x.id === staffNow().id ? txW('сейчас вы', fnt(600, 12)) + 26 : 0), td: x => `<b>${esc(x.name)}</b>${x.id === staffNow().id ? ' <span class="tag n">сейчас вы</span>' : ''}` },
    role: { t: 'Роль', def: 1, csv: x => (roleOf(x) || {}).name || '', td: x => (roleOf(x) ? `<span class="tag i">${esc(roleOf(x).name)}</span>` : '—') },
    scope: { t: 'Видит', def: 1, cls: 'wrap muted', csv: x => (roleOf(x) ? roleScope(roleOf(x)) : '—') },
  }, all: () => D.staff.map(x => x.id) },
});
const tplKs = t => D.nodes.filter(k => k.type === 'kassa' && k.tpl === t.id);
const tplUse = t => { const ks = tplKs(t), diff = ks.filter(k => !tplMatch(k, t)).length; return ks.length ? `${ks.length} ${plural(ks.length, 'касса', 'кассы', 'касс')}${diff ? `, ${diff} ${plural(diff, 'изменена', 'изменены', 'изменены')} вручную` : ''}` : 'не применён'; };
const tplSrc = t => { const k = t.from && nodeById(t.from); return k ? `${k.name}, ${nameOf(k.parent)}` : 'создан вручную'; };
const comboGrps = c => c.groups.map(g => `${g.name}: ${ruleText(g)}`).join('; ');
Object.assign(GRIDS, {
  combos: { cols: {
    name: { t: 'Комплекс', must: 1, def: 1, csv: c => c.name, td: c => `<b>${esc(c.name)}</b>` },
    grps: { t: 'Группы блюд', def: 1, cls: 'wrap muted', csv: comboGrps },
    n: { t: 'Позиций', def: 1, cls: 'r num', csv: c => c.groups.reduce((x, g) => x + g.n, 0) },
    price: { t: 'Цена', def: 1, cls: 'r num', csv: c => c.price, fit: c => txW(rub(c.price), fnt(700, 14)), td: c => `<b>${rub(c.price)}</b>` },
  }, all: () => combosFor(menuCtx().m.id).map(c => c.id) },
  tpls: { cols: {
    name: { t: 'Шаблон', must: 1, def: 1, csv: t => t.name, td: t => `<b>${esc(t.name)}</b>` },
    src: { t: 'Снят с кассы', def: 1, cls: 'wrap muted', csv: tplSrc },
    eq: { t: 'Оборудование', def: 1, cls: 'wrap muted', csv: t => eqSummary(t.eq).map(([a, b]) => `${a}: ${b}`).join('; ') },
    use: { t: 'Применён', def: 1, cls: 'wrap', csv: tplUse },
  }, all: () => D.templates.filter(t => t.org === S.org).map(t => t.id) },
});
/* шапка значков, как у справочников: добавить, изменить, удалить, Excel */
const uBar = (pre, what, n, many) => [{ a: pre + '-add', i: 'plus', t: `Добавить ${what} (Ins)`, c: 'g big', k: 'ins' }, { a: pre + '-edit-sel', i: 'pencil', t: 'Изменить (Enter)', c: 'y', need: '1' }, '|', { a: pre + '-del-sel', i: 'trash', t: 'Удалить (Del)', c: 'r', need: many ? '+' : '1', k: 'del' }, '|', xlsBtn(pre + '-csv', n)];
function pUsers() {
  const tabs = `<div class="seg"><button class="${S.uTab === 'users' ? 'on' : ''}" data-act="utab" data-id="users">Пользователи</button><button class="${S.uTab === 'profiles' ? 'on' : ''}" data-act="utab" data-id="profiles">Профили прав</button><button class="${S.uTab === 'access' ? 'on' : ''}" data-act="utab" data-id="access">Доступ к сайту</button></div>`;
  if (S.uTab === 'access') return pAccess(tabs);
  if (S.uTab === 'profiles') {
    const ps = pList();
    return ['', `${tabs}
      <div class="note">${ico('info')}<span>Профиль — набор прав. Пользователю назначается готовый профиль, права по одному не настраиваются.</span></div>`
      + gridCard('profiles', ps, uBar('prof', 'профиль', ps.length), 'prof-edit', 'Профилей пока нет.')];
  }
  const us = uList();
  return ['', tabs + gridCard('users', us, uBar('user', 'пользователя', us.length, 1), 'user-edit', 'В этой части структуры пользователей нет.')];
}

/* ---------- Доступ к сайту: роли и сотрудники ---------- */
function pAccess(tabs) {
  return ['', `${tabs}
    <div class="note">${ico('info')}<span>Роль решает, какие места человек видит (город, столовую, одну кассу; пусто — вся компания) и что делает в каждом разделе: ничего, только смотрит или ещё и правит. Чтобы проверить роль, выберите сотрудника в списке вверху справа.</span></div>
    <h3 class="sech">Роли</h3>${gridCard('roles', D.roles, uBar('role', 'роль', D.roles.length), 'role-edit', 'Ролей пока нет.')}
    <h3 class="sech">Сотрудники сайта</h3>${gridCard('staff', D.staff, uBar('staff', 'сотрудника', D.staff.length), 'staff-edit', 'Сотрудников пока нет.')}`];
}
function roleForm(r) {
  const chk = (n, ind) => `<label class="chk ind${ind}"><input type="checkbox" name="sc" value="${n.id}" ${r.nodes.includes(n.id) ? 'checked' : ''}>${ico(ICON_OF[n.type || 'org'] || 'home')}<span>${esc(n.name)}</span></label>`;
  const walk = (pid, d) => children(pid).map(n => chk(n, d) + walk(n.id, d + 1)).join('');
  const orgs = D.orgs.map(o => chk({ id: o.id, name: o.name, type: 'org' }, 0) + walk(o.id, 1)).join('');
  const perms = SECS.map(([id, l]) => `<div class="prow"><span>${l}</span><select class="input" name="p_${id}" aria-label="${l}">${ACCESS.map(([v, t]) => `<option value="${v}" ${(r.perms[id] || 'none') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`).join('');
  return `<div class="field"><label for="f-name">Название роли</label><input class="input" id="f-name" name="name" required value="${esc(r.name)}"></div>
    <label class="chk"><input type="checkbox" name="admin" ${r.admin ? 'checked' : ''}><span>Администратор: видит всё и правит всё (остальное ниже не учитывается)</span></label>
    <div class="field"><span class="lbl">Что можно в каждом разделе</span><div class="perms">${perms}</div></div>
    <div class="field"><span class="lbl">Какие места видны</span><div class="checks tree">${orgs}</div><span class="hint">Отметьте город, столовую или кассу. Ничего не отмечено — видна вся компания.</span></div>`;
}
function saveRole(fd, r) {
  const name = String(fd.get('name')).trim();
  if (!name) { toast('Введите название роли'); return false; }
  const perms = Object.fromEntries(SECS.map(([id]) => [id, String(fd.get('p_' + id) || 'none')]));
  const picked = fd.getAll('sc'), nodes = picked.filter(id => !chain(id).slice(0, -1).some(x => picked.includes(x))); /* вложенное внутри отмеченного не храним */
  const x = { name, admin: fd.has('admin'), nodes, perms };
  if (r) { Object.assign(r, x); logAct(`Изменена роль «${name}»`, S.org, S.org); }
  else { D.roles.push({ id: uid('r'), ...x }); logAct(`Создана роль «${name}»`, S.org, S.org); }
}
function staffForm(x) {
  return `<div class="field"><label for="f-name">Имя</label><input class="input" id="f-name" name="name" required value="${esc(x.name)}"></div>
    <div class="field"><label for="f-role">Роль</label><select class="input" id="f-role" name="role">${D.roles.map(r => `<option value="${r.id}" ${r.id === x.role ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>`;
}
function saveStaff(fd, x) {
  const name = String(fd.get('name')).trim();
  if (!name) { toast('Введите имя'); return false; }
  if (x) { x.name = name; x.role = fd.get('role'); logAct(`Изменён сотрудник сайта «${name}»`, S.org, S.org); }
  else { D.staff.push({ id: uid('sf'), name, role: fd.get('role') }); logAct(`Добавлен сотрудник сайта «${name}»`, S.org, S.org); }
}

function userForm(u) {
  const ps = D.profiles.filter(p => p.org === S.org);
  const units = children(S.org).filter(n => n.type === 'unit');
  const chk = (n, ind) => `<label class="chk ${ind ? 'ind1' : ''}"><input type="checkbox" name="acc" value="${n.id}" ${u.access.includes(n.id) ? 'checked' : ''}>${ico(n.type === 'unit' ? 'pin' : 'shop')}<span>${esc(n.name)}</span></label>`;
  return `<div class="field"><label for="f-name">Имя</label><input class="input" id="f-name" name="name" required value="${esc(u.name)}"></div>
    <div class="row2"><div class="field"><label for="f-pin">PIN-код (4 цифры)</label><input class="input num" id="f-pin" name="pin" inputmode="numeric" maxlength="4" required value="${esc(u.pin)}"></div>
    <div class="field"><label for="f-prof">Профиль прав</label><select class="input" id="f-prof" name="profile">${ps.map(p => `<option value="${p.id}" ${p.id === u.profile ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div></div>
    <div class="field"><span class="lbl">Допуск: где может работать</span><div class="checks">${units.map(un => chk(un, false) + children(un.id).filter(h => h.type === 'hall').map(h => chk(h, true)).join('')).join('') || '<div class="muted" style="padding:8px">Сначала создайте подразделения и столовые.</div>'}</div><span class="hint">Допуск на подразделение — на все его столовые.</span></div>`;
}

function kassaForm(k) {
  const ts = D.templates.filter(t => t.org === S.org), cur = k.tpl && tplById(k.tpl);
  return `<div class="tplbar">${ico('tpl')}<span class="grow">${cur ? `Шаблон: <b>${esc(cur.name)}</b>${tplMatch(k, cur) ? '' : ' <span class="tag w">изменена вручную</span>'}` : 'Касса без шаблона'}</span>
    <div class="tplrow">${ts.length ? `<select class="input sm" name="tpl_pick" aria-label="Шаблон">${ts.map(t => `<option value="${t.id}" ${t.id === k.tpl ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select><button class="btn sm" type="button" data-act="tpl-fill">Подставить</button>` : ''}<button class="btn sm" type="button" data-act="tpl-from" data-id="${k.id}">${ico('plus')}Сохранить как шаблон</button></div></div>` + eqForm(k.eq, true);
}
function eqForm(e, full) {
  const sel = (name, opts, v) => `<select class="input" name="${name}">${opts.map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  const sw = (name, on, label) => `<label class="chk"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
  return `<div class="sec">Контрольно-кассовая техника</div>
    <div class="row2"><div class="field"><label>Модель</label>${sel('kkt_model', KKT_MODELS, e.kkt.model)}</div><div class="field"><label>Подключение</label>${sel('kkt_conn', CONNS, e.kkt.conn)}</div></div>
    ${full ? `<div class="row2"><div class="field"><label>Номер ФН</label><input class="input num" name="kkt_fn" value="${esc(e.kkt.fn)}"></div><div class="field"><label>ФН действует до</label><input class="input" type="date" name="kkt_till" value="${esc(e.kkt.fnTill)}"></div></div>
    <div class="field"><label>IP-адрес (если подключение по сети)</label><input class="input num" name="kkt_ip" placeholder="192.168.0.50" value="${esc(e.kkt.ip)}"></div>` : ''}
    <div class="sec">Эквайринг</div>
    ${sw('acq_on', e.acq.on !== false, 'Эквайринг включён')}
    <div class="row2"><div class="field"><label>Терминал</label>${sel('acq_model', ACQ_MODELS, e.acq.model)}</div><div class="field"><label>Подключение</label>${sel('acq_conn', CONNS, e.acq.conn)}</div></div>
    <div class="sec">Печать и периферия</div>
    <div class="row2"><div class="field"><label>Принтер чеков</label><input class="input" name="prn_model" value="${esc(e.printer.model)}"></div><div class="field"><label>Подключение</label>${sel('prn_conn', CONNS, e.printer.conn)}</div></div>
    ${sw('scale_on', e.scale.on, 'Весы подключены')}
    <div class="row2" style="margin-top:6px"><div class="field"><label>Модель весов</label><input class="input" name="scale_model" value="${esc(e.scale.model)}"></div><div class="field"><label>Подключение</label>${sel('scale_conn', CONNS, e.scale.conn)}</div></div>
    ${sw('disp_on', e.display.on, 'Дисплей покупателя')}
    <div class="sec">Оплата</div>
    ${sw('sbp', e.sbp, 'Оплата по СБП')}`;
}

function readEq(fd, e, full) {
  const g = n => String(fd.get(n) ?? '').trim();
  Object.assign(e.kkt, { model: g('kkt_model'), conn: g('kkt_conn') });
  if (full) Object.assign(e.kkt, { fn: g('kkt_fn'), fnTill: g('kkt_till') || e.kkt.fnTill, ip: g('kkt_ip') });
  Object.assign(e.acq, { model: g('acq_model'), conn: g('acq_conn'), on: fd.has('acq_on') });
  Object.assign(e.printer, { model: g('prn_model'), conn: g('prn_conn') });
  Object.assign(e.scale, { on: fd.has('scale_on'), model: g('scale_model'), conn: g('scale_conn') });
  e.display.on = fd.has('disp_on'); e.sbp = fd.has('sbp');
}

/* ---------- Шаблоны рабочих мест ---------- */
const tplById = id => D.templates.find(t => t.id === id);
function tplTag(k) {
  const t = k.tpl && tplById(k.tpl);
  if (!t) return '<span class="muted">без шаблона</span>';
  return tplMatch(k, t) ? `<span class="tag tn" data-tip="${esc(t.name)}">${esc(t.name)}</span>` : `<span class="tag w tn" data-tip="${esc(t.name)}: настройки кассы поменяли после применения шаблона">изменена · ${esc(t.name)}</span>`;
}
const eqSummary = e => [
  ['ККТ', `${e.kkt.model}, ${e.kkt.conn}`], ['Эквайринг', !acqOn(e) ? 'нет' : `${e.acq.model}, ${e.acq.conn}`],
  ['Принтер', `${e.printer.model}, ${e.printer.conn}`], ['Весы', e.scale.on ? `${e.scale.model}, ${e.scale.conn}` : 'нет'],
  ['Дисплей покупателя', e.display.on ? 'есть' : 'нет'], ['СБП', e.sbp ? 'включена' : 'выключена'],
];
function pTemplates() {
  const ts = D.templates.filter(t => t.org === S.org), bar = uBar('tpl', 'шаблон из кассы', ts.length);
  bar.splice(2, 0, { a: 'tpl-apply-sel', i: 'check', t: 'Применить шаблон к кассам', txt: 'Применить', need: '1' });
  return ['', `
    <div class="note">${ico('info')}<span>Настройте одну кассу, сохраните её как шаблон и примените к столовой целиком или к выбранным кассам. <b>Номер ФН, срок ФН и IP-адрес не переносятся:</b> они у каждой кассы свои. Кассы получат настройки при ближайшей связи.</span></div>
    ${gridCard('tpls', ts, bar, 'tpl-edit', 'Шаблонов пока нет. Настройте кассу и сохраните её как шаблон.')}`];
}
function tplApplyForm() {
  const pre = [];
  const halls = D.nodes.filter(n => n.type === 'hall' && n.org === S.org && children(n.id).length);
  return `<p class="muted" style="margin-bottom:12px">Отметьте столовую, чтобы взять все её кассы, или отдельные кассы.</p>
    <div class="checks">${halls.map(h => {
      const ks = children(h.id), all = ks.every(k => pre.includes(k.id));
      return `<label class="chk"><input type="checkbox" data-act="tpl-hall" data-id="${h.id}" ${all ? 'checked' : ''}>${ico('shop')}<span><b>${esc(h.name)}</b> <span class="muted">· ${esc(nameOf(h.parent))}</span></span></label>` +
        ks.map(k => `<label class="chk ind1"><input type="checkbox" name="k" value="${k.id}" data-h="${h.id}" ${pre.includes(k.id) ? 'checked' : ''}>${ico('reg')}<span style="flex:1">${esc(k.name)}</span>${tplTag(k)}</label>`).join('');
    }).join('')}</div>`;
}

/* ---------- Журнал безопасности ---------- */
function secFiltered(sc) {
  const all = secEvents(sc, S.period, selNow());
  return { all, rows: all.filter(e => (!S.secType || e.type === S.secType) && (!S.secWho || e.who === S.secWho) && (!S.secNew || !D.secOk[e.id])) };
}
const SEC_COLOR = { w: 'warn', b: 'bad', i: 'info' };
function pSecurity() {
  const sc = scope(), { all, rows } = secFiltered(sc);
  const pick = (list, ...types) => list.filter(e => types.includes(e.type));
  const sumOf = list => list.reduce((a, e) => a + (e.sum || 0), 0);
  const hi = rows.filter(e => e.hi && !D.secOk[e.id]).length;
  const byWho = new Map(), byType = new Map();
  for (const e of all) { byWho.set(e.who, (byWho.get(e.who) || 0) + 1); byType.set(e.type, (byType.get(e.type) || 0) + 1); }
  const who = [...byWho].sort((a, b) => b[1] - a[1]), types = Object.keys(SEC_TYPES).filter(t => byType.get(t)).map(t => [t, byType.get(t)]);
  const mxW = Math.max(1, ...who.map(x => x[1])), mxT = Math.max(1, ...types.map(x => x[1]));
  const cashiers = [...new Set(all.map(e => e.who))].sort((a, b) => a.localeCompare(b, 'ru'));
  if (S.secWho && !cashiers.includes(S.secWho)) cashiers.unshift(S.secWho);
  const LIM = 200, cr = pick(rows, 'cancel', 'refund'), rm = pick(rows, 'remove'), ds = pick(rows, 'discount');
  return ['', `
    ${periodBar()}${placeBar()}
    <div class="filters">
      <select class="input sm" data-chg="secType" aria-label="Вид события"><option value="">Все события</option>${Object.entries(SEC_TYPES).map(([k, v]) => `<option value="${k}" ${S.secType === k ? 'selected' : ''}>${v[0]}</option>`).join('')}</select>
      <select class="input sm" data-chg="secWho" aria-label="Кассир"><option value="">Все кассиры</option>${cashiers.map(c => `<option ${S.secWho === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
      <label class="chk"><input type="checkbox" data-chg="secNew" ${S.secNew ? 'checked' : ''}><span>Только непроверенные</span></label></div>
    <div class="kpis">
      <div class="kpi"><div class="l">Событий</div><div class="v">${nm(rows.length)}</div><div class="d">${hi ? `<span class="warn-t">${hi} ${plural(hi, 'требует', 'требуют', 'требуют')} внимания</span>` : 'срочных нет'}</div></div>
      <div class="kpi"><div class="l">Отмены и возвраты</div><div class="v">${rub(sumOf(cr))}</div><div class="d">${cr.length} шт.</div></div>
      <div class="kpi"><div class="l">Убрано из чеков</div><div class="v">${rub(sumOf(rm))}</div><div class="d">${rm.length} шт.</div></div>
      <div class="kpi"><div class="l">Скидки вручную</div><div class="v">${rub(sumOf(ds))}</div><div class="d">${ds.length} шт.</div></div>
    </div>
    <div class="grid2">
      <div class="card"><h3>По кассирам</h3><div class="bars">${who.map(([w, c]) => `<button class="bar link ${S.secWho === w ? 'on' : ''}" data-act="sec-who" data-id="${esc(w)}" data-tip="Показать только этого кассира"><span class="nm">${esc(w)}</span><span class="t"><i style="width:${c / mxW * 100}%"></i></span><span class="vl num">${c}</span></button>`).join('') || '<div class="empty">Нет событий</div>'}</div></div>
      <div class="card"><h3>По видам</h3><div class="bars">${types.map(([t, c]) => `<button class="bar link ${S.secType === t ? 'on' : ''}" data-act="sec-type" data-id="${t}" data-tip="Показать только этот вид"><span class="nm">${SEC_TYPES[t][0]}</span><span class="t"><i style="width:${c / mxT * 100}%;background:var(--${SEC_COLOR[SEC_TYPES[t][1]]})"></i></span><span class="vl num">${c}</span></button>`).join('') || '<div class="empty">Нет событий</div>'}</div></div>
    </div>
    <div class="card flush"><div class="tbar"><b class="tbh">События</b><span class="sep"></span>${tbIcons([{ a: 'sec-export', i: 'excel', t: 'Выгрузить журнал в Excel', c: 'g' }])}</div>${rows.length ? `<table><tr><th>Когда</th><th>Кассир и касса</th><th>Событие</th><th class="r">Чек</th><th class="r">Сумма</th><th class="acts"></th></tr>${rows.slice(0, LIM).map(e => {
      const k = nodeById(e.kassa), ok = D.secOk[e.id], ty = SEC_TYPES[e.type];
      return `<tr class="${ok ? 'dim' : ''}"><td class="num muted" style="white-space:nowrap">${stamp(e.t)}</td><td><span style="white-space:nowrap">${esc(e.who)}</span><div class="muted sm">${esc(k.name)} · ${esc(nameOf(k.parent))}, ${esc(nameOf(nodeById(k.parent).parent))}</div></td>
        <td><span class="tag ${ty[1]}">${ty[0]}</span>${e.hi && !ok ? ' <span class="tag b">внимание</span>' : ''}<div class="muted sm">${esc(e.text)}</div></td><td class="r num muted" style="white-space:nowrap">${e.chk ? '№ ' + e.chk : '—'}</td><td class="r num" style="white-space:nowrap">${e.sum != null ? `<b>${rub(e.sum)}</b>` : '—'}</td>
        <td class="acts"><button class="ibtn ${ok ? 'ok' : ''}" data-act="sec-ok" data-id="${e.id}" data-tip="${ok ? 'Снять отметку' : 'Отметить проверенным'}" aria-pressed="${!!ok}">${ico('check')}</button></td></tr>`;
    }).join('')}</table>${rows.length > LIM ? `<div class="muted" style="padding:8px 14px">Показаны последние ${LIM} из ${rows.length}. Сузьте период или выберите кассира.</div>` : ''}` : `<div class="empty">За этот период событий нет.${S.period === 'today' || S.period === 'yesterday' ? `<div style="margin-top:10px"><button class="btn sm" data-act="period" data-id="week">Показать за 7 дней</button></div>` : ''}</div>`}</div>`];
}
const plural = (n, one, few, many) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; };

/* ---------- Отчёты ---------- */
const PERIODS = [['today', 'Сегодня'], ['yesterday', 'Вчера'], ['week', '7 дней'], ['month', '30 дней']];
const dmyShort = s => s.split('-').reverse().join('.');
const periodName = p => isRange(p) ? p.split('..').sort().map(dmyShort).join(' — ') : (PERIODS.find(x => x[0] === p) || PERIODS[0])[1];
/* Один и тот же выбор периода на всех страницах: быстрые кнопки и свой период по календарю */
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
/* календарь: первое нажатие ставит начало (календарь остаётся), второе — конец; период между ними выделяется */
function calHtml() {
  const [y, mo] = (S.calM || ymd(new Date()).slice(0, 7)).split('-').map(Number), first = new Date(y, mo - 1, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, mo, 0).getDate();
  const [a, b] = S.calA ? [S.calA, S.calA] : isRange(S.period) ? S.period.split('..') : ['', ''], tod = ymd(new Date());
  let cells = '<i></i>'.repeat(lead);
  for (let d = 1; d <= days; d++) {
    const id = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`, ed = id === a || id === b, mid = a && b && id > a && id < b;
    cells += `<button type="button" class="cd${ed ? ' ed' : ''}${mid ? ' mid' : ''}${id === a && b !== a ? ' s' : ''}${id === b && b !== a ? ' e' : ''}${id === tod ? ' td' : ''}" data-act="cal-day" data-id="${id}">${d}</button>`;
  }
  return `<div class="cal" role="dialog" aria-label="Выбор периода"><div class="cal-h"><button type="button" class="ibtn l" data-act="cal-mon" data-d="-1" aria-label="Прошлый месяц">${ico('chev')}</button><b>${MONTHS[mo - 1]} ${y}</b><button type="button" class="ibtn r" data-act="cal-mon" data-d="1" aria-label="Следующий месяц">${ico('chev')}</button></div>
    <div class="cal-w">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => `<span>${x}</span>`).join('')}</div><div class="cal-g">${cells}</div>
    <div class="cal-f muted sm">${S.calA ? `Начало: ${dmyShort(S.calA)}. Выберите конец периода.` : 'Выберите первую дату, затем последнюю.'}</div></div>`;
}
function periodBar() {
  const rng = isRange(S.period);
  return `<div class="pbar"><div class="seg">${PERIODS.map(([id, l]) => `<button class="${S.period === id ? 'on' : ''}" data-act="period" data-id="${id}">${l}</button>`).join('')}</div>
    <div class="calw"><button class="btn calb${rng ? ' on' : ''}${S.calOpen ? ' open' : ''}" data-act="cal-open" aria-haspopup="dialog" aria-expanded="${!!S.calOpen}">${ico('calendar')}${rng ? esc(periodName(S.period)) : 'Свой период'}</button>${S.calOpen ? calHtml() : ''}</div></div>`;
}
/* выбранные места в отчётах: берутся только из мест на один уровень ниже текущего */
function selNow() { const sc = scope(); if (typeOf(sc) === 'kassa') return []; const ids = children(sc).map(c => c.id); return (Array.isArray(S.sel) ? S.sel : []).filter(id => ids.includes(id)); }
function placeBar() {
  const sc = scope(), kids = typeOf(sc) === 'kassa' ? [] : children(sc).filter(c => seeNode(c.id)), sel = selNow();
  if (kids.length < 2) return '';
  return `<div class="ptiles" role="group" aria-label="Где смотреть"><button class="ptile ${sel.length ? '' : 'on'}" data-act="psel" data-id="">Все</button>${kids.map(c => { const n = mineK(c.id).length; return `<label class="ptile ${sel.includes(c.id) ? 'on' : ''}"><input type="checkbox" data-act="psel" data-id="${c.id}" ${sel.includes(c.id) ? 'checked' : ''}>${ico(ICON_OF[c.type])}<span class="pt-n">${esc(c.name)}</span><span class="muted sm">${n} ${plural(n, 'касса', 'кассы', 'касс')}</span></label>`; }).join('')}</div>`;
}
function pReports() {
  const sc = scope(), s = salesFor(sc, S.period, selNow()), max = Math.max(1, ...s.rows.map(r => r.sum));
  const pay = [['Карта', s.tot.card, '--m-card'], ['СБП', s.tot.qr, '--m-qr'], ['Наличные', s.tot.cash, '--m-cash']];
  return ['', `
    ${periodBar()}${placeBar()}
    <div class="kpis">
      <div class="kpi"><div class="l">Выручка</div><div class="v m">${rub(s.tot.sum)}</div></div>
      <div class="kpi"><div class="l">Чеков</div><div class="v">${nm(s.tot.checks)}</div></div>
      <div class="kpi"><div class="l">Средний чек</div><div class="v">${rub(s.avg)}</div></div>
      <div class="kpi"><div class="l">Касс в отчёте</div><div class="v">${s.kassas}</div></div>
    </div>
    <div class="card flush"><div class="tbar"><b class="tbh">${esc(s.levelLabel)}</b><span class="sep"></span>${tbIcons([{ a: 'export', i: 'excel', t: 'Выгрузить отчёт в Excel', c: 'g' }])}</div>${s.rows.length ? `<table><tr><th>${s.levelLabel === 'Дни' ? 'День' : 'Название'}</th><th></th><th class="r">Чеков</th><th class="r">Средний чек</th><th class="r">Выручка</th></tr>${s.rows.map(r => `<tr><td>${esc(r.name)}</td><td style="width:26%"><div class="bar" style="grid-template-columns:1fr"><span class="t"><i style="width:${r.sum / max * 100}%"></i></span></div></td><td class="r num">${nm(r.checks)}</td><td class="r num">${rub(r.avg)}</td><td class="r num"><b>${rub(r.sum)}</b></td></tr>`).join('')}</table>` : '<div class="empty">Нет данных</div>'}</div>
    <div class="grid2">
      <div class="card"><h3>Способы оплаты</h3><div class="bars">${pay.map(([l, v, c]) => `<div class="bar"><span>${l}</span><span class="t"><i style="width:${v / Math.max(1, s.tot.sum) * 100}%;background:var(${c})"></i></span><span class="vl num">${nm(v / Math.max(1, s.tot.sum) * 100)}%</span></div>`).join('')}</div></div>
      <div class="card flush"><h3 style="padding:10px 14px 0">Популярные позиции</h3><table><tr><th>Позиция</th><th class="r">Шт.</th><th class="r">Сумма</th></tr>${s.top.map(t => `<tr><td>${esc(t.name)}</td><td class="r num">${nm(t.qty)}</td><td class="r num">${rub(t.sum)}</td></tr>`).join('')}</table></div>
    </div>`];
}

/* ---------- Журнал ---------- */
function pJournal() {
  const sc = scope();
  const days = periodDays(S.period), rows = D.log.filter(e => e.org === S.org && (sc === S.org || related(e.scope, sc)) && days.includes(ymd(new Date(e.t))));
  return ['', `
    ${periodBar()}
    <div class="card flush">${rows.length ? `<table><tr><th>Когда</th><th>Кто</th><th>Что</th><th>Где</th></tr>${rows.map(e => `<tr><td class="num muted" style="white-space:nowrap">${stamp(e.t)}</td><td>${esc(e.who)}</td><td>${esc(e.act)}</td><td class="muted">${esc(chain(e.scope).length ? chain(e.scope).slice(1).map(nameOf).join(' › ') || 'вся организация' : '—')}</td></tr>`).join('')}</table>` : '<div class="empty">За этот период записей нет.</div>'}</div>`];
}

/* ---------- окна ---------- */
let mSave = null;
let HK_GO = null;
/* Публикация: запоминаем отпечаток опубликованного; отправку на кассы делает сервер (в демо её нет) */
function pubDo(m, part) {
  if (!m || !pubDirty(m, part)) return;
  D.pub[m.id][part] = pubNow(m, part);
  logAct(`${part === 'hk' ? 'Горячие клавиши' : 'Меню'} «${m.name}»: опубликовано на кассы`, mScope(m), S.org); toast('Опубликовано: кассы получат обновление'); save();
}
function openModal({ title, body, save, label = 'Сохранить', sheet = false, danger = false, always = false, cancel = 'Отмена', sub = '', cls = '', foot = '' }) {
  if (RO() && !always) save = null; /* только просмотр: окно без кнопки «Сохранить» */
  mSave = save;
  /* sheet = форма с длинным содержимым: то же окно по центру, только шире */
  $('#modal').innerHTML = `<div class="veil"><div class="modal ${sheet ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="mh">${sub ? `<div class="mht"><h2>${esc(title)}</h2><div class="msub">${sub}</div></div>` : `<h2>${esc(title)}</h2>`}<button class="ibtn" data-act="mclose" aria-label="Закрыть">${ico('close')}</button></div>
    <form class="mb" id="mform" autocomplete="off" novalidate>${body}</form>
    ${foot ? `<div class="mf pcf">${foot}</div>` : `<div class="mf"><button class="btn" data-act="mclose" type="button">${cancel}</button>${save ? `<button class="btn ${danger ? 'bad' : 'p'}" data-act="msave" type="button">${label}</button>` : ''}</div>`}</div></div>`;
  const f = $('#mform input:not([type=checkbox]),#mform select'); if (f) f.focus();
  grow();
}
/* поле-абзац само растёт по тексту: без полосы прокрутки и без ручки */
function grow(t) { (t ? [t] : document.querySelectorAll('textarea.input')).forEach(x => { x.style.height = 'auto'; x.style.height = x.scrollHeight + 2 + 'px'; }); }
function closeModal() { $('#modal').innerHTML = ''; mSave = null; }
function submitModal() {
  if (!mSave) return;
  if (mSave(new FormData($('#mform'))) !== false) { closeModal(); save(); render(); }
}
let toastT;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }
const num = v => parseFloat(String(v).replace(',', '.'));

function askName(title, value, done) {
  openModal({ title, body: `<div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" required value="${esc(value)}"></div>`, save: fd => { const v = String(fd.get('name')).trim(); if (!v) { toast('Введите название'); return false; } return done(v); } });
}

/* ---------- действия ---------- */
const A = {
  nav(el) { S.page = el.dataset.id; S.orgOpen = false; render(); },
  find() { openFind(); },
  'find-go'(el) { findGo(FIND.shown[+el.dataset.i]); },
  'tree-toggle'() { S.treeOff = !S.treeOff; render(); },
  help() { openModal({ title: `Справка: ${$('.ph h1')?.textContent || ''}`, body: HELP.map(t => `<p class="hp">${t}</p>`).join(''), always: true, cancel: 'Закрыть' }); },
  pick(el) { const id = el.dataset.id; S.sel = []; S.node = id === S.org ? null : id; S.orgOpen = false; render(); },
  tab(el) { S[el.dataset.key] = el.dataset.id; render(); },
  'menu-dd'() { S.menuDd = !S.menuDd; render(); },
  'menu-pick'(el) { S.menuDd = false; if (S.menu !== el.dataset.id) { S.menu = el.dataset.id; S.hkMode = null; S.hkPath = []; } render(); },
  up() { const p = nodeById(S.node)?.parent; S.node = !p || p === S.org ? null : p; render(); },
  goto(el) { const t = el.dataset.tab; S.page = 'company'; S.ctab = t === 'templates' ? 'tpls' : t; if (t === 'menu') { S.mtab = 'day'; if (el.dataset.id) S.menu = el.dataset.id; } render(); },
  'eq-toggle'(el) {
    const k = nodeById(el.dataset.id); if (!k || k.type !== 'kassa') return;
    const key = el.dataset.key, e = k.eq, label = { acq: 'Эквайринг', scale: 'Весы', display: 'Дисплей покупателя', sbp: 'СБП' }[key];
    if (!label) return;
    let on;
    if (key === 'acq') { on = !acqOn(e); e.acq.on = on; if (on && e.acq.model === 'Без терминала') e.acq.model = ACQ_MODELS[0]; }
    else if (key === 'sbp') { on = !e.sbp; e.sbp = on; }
    else { on = !e[key].on; e[key].on = on; }
    logAct(`${k.name}: ${label} — ${on ? 'включено' : 'выключено'}`, k.id, S.org);
    save(); render(); toast('Сохранено. Касса применит настройки при ближайшей связи');
  },
  fold(el) { const id = el.dataset.id, cur = S.opened[id] ?? chain(scope()).includes(id); S.opened[id] = !cur; render(); },
  orgmenu() { S.orgOpen = !S.orgOpen; render(); },
  org(el) { S.org = el.dataset.id; S.node = null; S.opened = {}; S.orgOpen = false; render(); },
  neworg() {
    S.orgOpen = false; render();
    askName('Новая организация', '', v => { const id = uid('o'); D.orgs.push({ id, name: v }); D.ptypes.push({ id: uid('pt'), org: id, name: 'Розничная', note: 'Цена из карточки каталога', base: true }); D.profiles.push({ id: uid('p'), org: id, name: 'Кассир', rights: ['sale', 'shift'] }); S.org = id; S.node = null; logAct('Создана организация «' + v + '»', id, id); });
  },
  theme() { const l = document.documentElement.dataset.theme === 'light'; if (l) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = 'light'; try { localStorage.setItem('asoft-mgr-theme', l ? 'dark' : 'light'); } catch (_) {} render(); },
  reset() { openModal({ title: 'Сбросить демо-данные?', body: '<p class="muted">Все ваши правки в этой тестовой версии пропадут, вернётся исходный набор.</p>', label: 'Сбросить', danger: true, save: () => { resetData(); S.org = D.orgs[0].id; S.node = null; } }); },
  period(el) { S.period = el.dataset.id; S.calOpen = false; S.calA = ''; render(); },
  'cal-open'() { S.calOpen = !S.calOpen; S.calA = ''; if (S.calOpen) S.calM = (isRange(S.period) ? S.period.split('..')[1] : ymd(new Date())).slice(0, 7); render(); },
  'cal-mon'(el) { const [y, m] = S.calM.split('-').map(Number), d = new Date(y, m - 1 + Number(el.dataset.d), 1); S.calM = ymd(d).slice(0, 7); render(); },
  'cal-day'(el) {
    const id = el.dataset.id;
    if (!S.calA) { S.calA = id; render(); return; }
    S.period = [S.calA, id].sort().join('..'); S.calA = ''; S.calOpen = false; render();
  },
  psel(el) { const id = el.dataset.id; S.sel = !id ? [] : selNow().includes(id) ? selNow().filter(x => x !== id) : [...selNow(), id]; render(); },
  utab(el) { S.uTab = el.dataset.id; render(); },

  /* структура */
  add(el) {
    const pid = el.dataset.id, [type, label] = CHILD_OF[typeOf(pid)];
    const auto = type === 'kassa' ? 'Касса №' + (D.nodes.filter(n => n.type === 'kassa' && n.org === S.org).reduce((m, k) => Math.max(m, parseInt(k.name.replace(/\D/g, '')) || 0), 0) + 1) : '';
    askName('Новое: ' + label.toLowerCase(), auto, v => {
      const n = { id: uid('n'), org: S.org, parent: pid, type, name: v };
      if (type === 'kassa') Object.assign(n, { last: 9999, eq: { kkt: { model: KKT_MODELS[0], fn: '', fnTill: ymd(new Date(Date.now() + 365 * 864e5)), conn: 'USB', ip: '' }, acq: { model: ACQ_MODELS[0], conn: 'LAN' }, printer: { model: 'Чековый принтер 80 мм', conn: 'USB' }, scale: { on: false, model: '', conn: 'COM' }, display: { on: false, conn: 'USB' }, sbp: true } });
      D.nodes.push(n); S.node = n.id; logAct(`Создан${type === 'kassa' ? 'а' : ''} ${label.toLowerCase()} «${v}»`, n.id, S.org);
    });
  },
  rename(el) {
    const id = el.dataset.id, o = orgById(id) || nodeById(id);
    askName('Переименовать', o.name, v => { logAct(`«${o.name}» переименовано в «${v}»`, id, S.org); o.name = v; });
  },
  del(el) {
    const id = el.dataset.id, n = nodeById(id), ids = subtreeIds(id), ks = kassasUnder(id).length;
    openModal({
      title: 'Удалить «' + n.name + '»?', label: 'Удалить', danger: true,
      body: `<p class="muted">${ks ? `Вместе с ним удалятся вложенные элементы, касс: ${ks}. ` : ''}Меню останутся, но перестанут к нему применяться. Действие нельзя отменить.</p>`,
      save: () => {
        const parent = n.parent; logAct(`Удалено «${n.name}»`, parent, S.org);
        D.nodes = D.nodes.filter(x => !ids.includes(x.id));
        D.menus.forEach(m => { m.nodes = m.nodes.filter(x => !ids.includes(x)); });
        D.users.forEach(u => { u.access = u.access.filter(a => !ids.includes(a)); });
        S.node = parent === S.org ? null : parent;
      },
    });
  },

  /* меню */
  'menu-new'() {
    const n = D.menus.filter(m => m.org === S.org).length + 1;
    askName('Новое меню', 'Меню №' + n, v => { const m = { id: uid('m'), org: S.org, name: v, nodes: [] }; D.menus.push(m); D.pub[m.id] = {}; S.menu = m.id; S.hkMode = null; S.hkPath = []; logAct(`Создано меню «${v}»`, S.org, S.org); });
  },
  'menu-ren'() { const m = menuCtx().m; askName('Название меню', m.name, v => { logAct(`Меню «${m.name}» переименовано в «${v}»`, mScope(m), S.org); m.name = v; }); },
  'menu-copy'() {
    const m = menuCtx().m;
    askName('Копия меню', m.name + ' (копия)', v => {
      const c = { id: uid('m'), org: m.org, name: v, nodes: [] }; D.menus.push(c); D.pub[c.id] = {};
      D.items.filter(i => i.menu === m.id).forEach(i => D.items.push({ ...i, id: uid('i'), menu: c.id }));
      combosFor(m.id).forEach(x => D.combos.push({ ...x, id: uid('cb'), menu: c.id, groups: x.groups.map(g => ({ ...g, id: uid('g'), cats: [...g.cats] })) }));
      hkFor(m.id).forEach(x => D.hk.push({ ...x, id: uid('hk'), menu: c.id, groups: hkClone(x.groups, true) }));
      S.menu = c.id; S.hkMode = null; S.hkPath = []; logAct(`Создано меню «${v}» (копия «${m.name}»)`, S.org, S.org);
    });
  },
  'menu-del'() {
    const m = menuCtx().m, n = menuKassas(m).length;
    openModal({ title: 'Удалить «' + m.name + '»?', label: 'Удалить', danger: true,
      body: `<p class="muted">${n ? `Меню сейчас работает на кассах: ${n}. После удаления они получат меню сверху по структуре, а если его нет, останутся без меню. ` : ''}Позиции, комплексы и режимы горячих клавиш этого меню удалятся. В справочнике блюда останутся. Действие нельзя отменить.</p>`,
      save: () => { logAct(`Удалено меню «${m.name}»`, mScope(m), S.org); D.menus = D.menus.filter(x => x !== m); D.items = D.items.filter(i => i.menu !== m.id); D.combos = D.combos.filter(c => c.menu !== m.id); D.hk = D.hk.filter(h => h.menu !== m.id); S.menu = null; S.hkMode = null; S.hkPath = []; } });
  },
  'menu-where'() {
    const m = menuCtx().m;
    openModal({ title: 'Где применено «' + m.name + '»', label: 'Сохранить', body: menuWhereForm(m), save: fd => {
      const on = fd.getAll('n');
      D.menus.forEach(x => { if (x !== m) x.nodes = x.nodes.filter(id => !on.includes(id)); });
      m.nodes = on; logAct(`Меню «${m.name}»: изменено, где применено (мест: ${on.length})`, S.org, S.org);
    } });
  },
  'menu-set'(el) {
    const k = nodeById(el.dataset.id), ms = D.menus.filter(m => m.org === k.org).sort(byMenuName), cur = menuOf(k.id);
    if (!ms.length) { toast('Сначала создайте меню'); return; }
    openModal({ title: 'Меню для «' + k.name + '»', label: 'Назначить',
      body: `<div class="field"><label for="f-m">Меню</label><select class="input" id="f-m" name="m">${ms.map(m => `<option value="${m.id}" ${m === cur ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div><p class="muted">Меню закрепится за этой кассой. Остальные кассы не изменятся.</p>`,
      save: fd => {
        const m = menuById(fd.get('m')); D.menus.forEach(x => { x.nodes = x.nodes.filter(id => id !== k.id); });
        if (menuOf(k.id) !== m) m.nodes.push(k.id);
        S.menu = m.id; logAct(`${k.name}: назначено меню «${m.name}»`, k.id, S.org);
      } });
  },
  me() { S.profOpen = !S.profOpen; S.orgOpen = false; render(); },
  'me-edit'() {
    S.profOpen = false; const s = staffNow(), r = roleNow(), on = s.notif || { offline: true, sec: true };
    openModal({ title: 'Профиль и уведомления', always: true, body: `<div class="field"><label for="f-pn">Имя</label><input class="input" id="f-pn" name="name" required value="${esc(s.name)}"></div>
      <div class="field"><span class="lbl">Роль</span><div><b>${esc(r.name)}</b> <span class="muted">· её меняет администратор в разделе «Пользователи»</span></div></div>
      <div class="field"><span class="lbl">Присылать уведомления</span><div class="checks">${NOTIFS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="n" value="${k}" ${on[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>`,
      save: fd => { const v = String(fd.get('name')).trim(); if (!v) { toast('Введите имя'); return false; } s.name = v; s.notif = Object.fromEntries(NOTIFS.map(([k]) => [k, fd.getAll('n').includes(k)])); toast('Профиль сохранён'); } });
  },
  'me-hints'() { S.profOpen = false; openModal({ title: 'Подсказки', always: true, label: 'Понятно', body: `<div class="hints">${HINTS.map(([t, x]) => `<div class="hint"><b>${t}</b><p class="muted">${x}</p></div>`).join('')}</div>` , save: () => {} }); },
  'me-out'() { S.profOpen = false; openModal({ title: 'Выйти из системы?', always: true, label: 'Выйти', danger: true, body: '<p class="muted">Несохранённого здесь нет: все правки записываются сразу. Вернуться можно кнопкой «Войти снова».</p>', save: () => { S.out = true; } }); },
  signin() { S.out = false; render(); },
  msec(el) { S.msec = el.dataset.s || ''; render(); },
  'item-toggle'(el) {
    const it = D.items.find(i => i.id === el.dataset.id), m = menuCtx().m; if (!it) return;
    it.off = !it.off; logAct(`Меню «${m.name}»: «${itemName(it)}» ${it.off ? 'снята с продажи' : 'снова в продаже'}`, mScope(m), S.org); save(); render();
  },
  'item-add'(el) {
    const m = menuCtx().m, have = new Set(D.items.filter(i => i.menu === m.id).map(i => i.cat));
    const list = D.cat.filter(c => c.org === S.org && !c.archived).sort(byName), pre = D.items.find(i => i.id === (curOf('mi') || selOf('mi')[0]))?.section || S.msec || ''; // раздел строки, на которой стоим
    if (!list.length) { toast('Сначала добавьте позиции в каталог'); return; }
    openModal({ title: 'Добавить в меню «' + m.name + '» из каталога', sheet: true, label: 'Добавить', body: menuPickBody(list, pre, have, menuPt(m).id), save: fd => {
      const ids = fd.getAll('d').filter(id => !have.has(id)), forced = String(fd.get('sec'));
      if (!ids.length) { toast('Отметьте хотя бы одну позицию'); return false; }
      const names = ids.map(id => { const c = catById(id); D.items.push({ id: uid('i'), menu: m.id, cat: id, coef: 1, section: forced || secOfCat(c) }); c.hist = true; return c.name; });
      logAct(`В меню «${m.name}» добавлено: ${names.length > 3 ? names.length + ' ' + plural(names.length, 'позиция', 'позиции', 'позиций') : names.map(x => '«' + x + '»').join(', ')}`, mScope(m), S.org);
      toast('Добавлено в меню: ' + names.length);
    } });
    pkFilter();
  },
  /* создать на основании: документ переоценки с видом цен меню и его позициями */
  'cat-resched'() {
    if (can('docs') !== 'edit') { toast('Нет права на документы'); return; }
    const ids = selOf('cat'); if (!ids.length) { toast('Отметьте в каталоге позиции, которые нужно переоценить'); return; }
    S.rsd = rsDraft(cptCur().id, [...ids]);
    S.rsv = null; S.page = 'docs'; S.dview = 'resched'; render();
  },
  'menu-resched'() {
    const m = menuCtx().m, pick = D.items.filter(i => i.menu === m.id && selOf('mi').includes(i.id));
    if (can('docs') !== 'edit') { toast('Нет права на документы'); return; }
    if (!pick.length) { toast('Отметьте в меню позиции, которые нужно переоценить'); return; }
    S.rsd = rsDraft(menuPt(m).id, [...new Set(pick.map(i => i.cat))]);
    S.rsv = null; S.page = 'docs'; S.dview = 'resched'; render();
  },
  'item-edit'(el) {
    const m = menuCtx().m, it = D.items.find(i => i.id === el.dataset.id), name = itemName(it);
    openModal({ title: 'Позиция «' + name + '»', body: itemForm({ item: it }, m), save: fd => {
      const coef = num(fd.get('coef'));
      if (!(coef > 0)) { toast('Коэффициент больше нуля'); return false; }
      it.section = fd.get('section'); it.coef = coef; delete it.price;
      logAct(`Меню «${m.name}»: изменена позиция «${name}»`, mScope(m), S.org);
    } });
  },
  /* отмеченные строки меню: в продажу / снять с продажи одним нажатием */
  'item-sale'(el) {
    const m = menuCtx().m, off = el.dataset.id === 'off', its = D.items.filter(i => selOf('mi').includes(i.id) && !!i.off !== off);
    if (!its.length) { toast(off ? 'Отмеченные уже сняты с продажи' : 'Отмеченные уже в продаже'); return; }
    its.forEach(i => { i.off = off; });
    logAct(`Меню «${m.name}»: ${off ? 'сняты с продажи' : 'возвращены в продажу'} ${its.length > 3 ? its.length + ' ' + plural(its.length, 'позиция', 'позиции', 'позиций') : its.map(i => '«' + itemName(i) + '»').join(', ')}`, mScope(m), S.org);
    save(); render();
  },
  'item-del-sel'() {
    const m = menuCtx().m, ids = selOf('mi').filter(id => D.items.some(i => i.id === id && i.menu === m.id)); if (!ids.length) return;
    const names = ids.map(id => itemName(D.items.find(i => i.id === id)));
    openModal({ title: ids.length === 1 ? `Убрать «${names[0]}» из меню?` : `Убрать из меню позиций: ${ids.length}?`, label: 'Убрать', danger: true, body: `<p class="muted">Позиции пропадут из меню «${esc(m.name)}» на всех его кассах. В справочнике они останутся.</p>${ids.length > 1 ? `<p class="sm">${esc(names.slice(0, 8).join(', '))}${ids.length > 8 ? '…' : ''}</p>` : ''}`, save: () => {
      D.items = D.items.filter(i => !ids.includes(i.id)); S.sel = null;
      logAct(`Из меню «${m.name}» убрано: ${ids.length > 3 ? ids.length + ' ' + plural(ids.length, 'позиция', 'позиции', 'позиций') : names.map(x => '«' + x + '»').join(', ')}`, mScope(m), S.org);
    } });
  },
  /* печатная форма: позиции в продаже по разделам, с ценами */
  'menu-print'() {
    const m = menuCtx().m, rows = menuRows(m.id).filter(r => !r.item.off), w = window.open('', '_blank');
    if (!w) { toast('Браузер не дал открыть окно печати'); return; }
    let sect = '';
    const body = rows.map(r => (r.item.section !== sect ? `<tr><th colspan="2">${esc(sect = r.item.section)}</th></tr>` : '') + `<tr><td>${esc(itemName(r.item))}</td><td>${rub(r.price)}</td></tr>`).join('');
    w.document.write(`<!doctype html><meta charset="utf-8"><title>${esc(m.name)}</title><style>body{font:14px/1.4 Arial,sans-serif;margin:24px;color:#000}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#555}table{width:100%;border-collapse:collapse}th{text-align:left;font-size:15px;padding:14px 0 4px;border-bottom:2px solid #000}td{padding:5px 0;border-bottom:1px solid #ddd}td+td{text-align:right;white-space:nowrap;font-weight:bold}</style><h1>${esc(m.name)}</h1><p>${esc((D.orgs.find(o => o.id === S.org) || {}).name || '')} · ${new Date().toLocaleDateString('ru-RU')} · позиций в продаже: ${rows.length}</p><table>${body}</table>`);
    w.document.close(); w.focus(); w.print();
  },
  'item-del'(el) {
    const m = menuCtx().m, id = el.dataset.id, name = itemName(D.items.find(i => i.id === id));
    openModal({ title: 'Убрать «' + name + '» из меню?', label: 'Убрать', danger: true, body: '<p class="muted">Позиция пропадёт из меню «' + esc(m.name) + '» на всех его кассах. В справочнике она останется.</p>', save: () => { D.items = D.items.filter(i => i.id !== id); logAct(`Из меню «${m.name}» убрана позиция «${name}»`, mScope(m), S.org); } });
  },

  /* справочники */
  'cat-add'() { openModal({ title: 'Новая позиция', sheet: true, body: catForm({ code: nextCode(), name: '', print: '', type: 'dish', group: S.cgrp && S.cgrp !== 'none' ? S.cgrp : '', unit: D.units[0], pack: '', vat: D.vats[0], price: '', barcodes: [], photo: '', nutr: {}, tech: {} }, true), save: fd => saveCat(fd, null) }); },
  'cat-edit'(el) { const c = catById(el.dataset.id); openModal({ title: c.name, sheet: true, body: catForm(c, false), save: fd => saveCat(fd, c) }); },
  'cat-del'(el) { catDel([el.dataset.id]); },
  'cat-del-sel'() { catDel(selOf('cat')); },
  'cat-do'(el) {
    if (RO()) { toast('Только просмотр: правка этого раздела вам не разрешена'); return; }
    const cs = CAT_DEL.map(catById).filter(Boolean), del = el.dataset.id === 'del' ? cs.filter(c => !c.hist) : [], arch = cs.filter(c => !del.includes(c));
    catUnuse(CAT_DEL); arch.forEach(c => { c.archived = true; }); D.cat = D.cat.filter(c => !del.includes(c));
    logAct(cs.length === 1 ? (del.length ? `Из каталога удалено «${cs[0].name}»` : `Позиция «${cs[0].name}» убрана в архив`) : `Каталог: удалено ${del.length}, в архив ${arch.length}`, S.org, S.org);
    S.sel = null; CAT_DEL = []; closeModal(); save(); render(); toast(del.length ? (arch.length ? `Удалено: ${del.length}, в архив: ${arch.length}` : `Удалено: ${del.length}`) : `Убрано в архив: ${arch.length}`);
  },
  'cat-restore-sel'() { const cs = selOf('cat').map(catById).filter(c => c && c.archived); if (!cs.length) { toast('Среди отмеченных нет архивных позиций'); return; } cs.forEach(c => { c.archived = false; logAct(`Позиция «${c.name}» возвращена из архива`, S.org, S.org); }); S.sel = null; save(); render(); toast(`Возвращено из архива: ${cs.length}`); },
  /* копия выбранной позиции: открывается форма новой позиции с теми же полями; штрихкоды и фото не копируем (штрихкод должен быть уникальным) */
  'cat-copy'() {
    const c = catById(selOf('cat')[0]); if (!c) return;
    openModal({ title: 'Новая позиция (копия)', sheet: true, body: catForm({ code: nextCode(), name: c.name + ' (копия)', print: c.print, type: c.type, group: c.group, unit: c.unit, pack: c.pack, vat: c.vat, price: catPrice(c, (ptBase(c.org) || {}).id), barcodes: [], photo: '', nutr: { ...c.nutr }, tech: { ...c.tech } }, true), save: fd => saveCat(fd, null) });
  },
  'cat-restore'(el) { const c = catById(el.dataset.id); c.archived = false; logAct(`Позиция «${c.name}» возвращена из архива`, S.org, S.org); closeModal(); save(); render(); },
  'price-doc'(el) { const r = D.resched.find(x => x.id === el.dataset.id); if (!r) return; closeModal(); S.page = 'docs'; S.dview = 'resched'; S.rsv = null; S.rsd = null; if (r.done) S.rsv = r.id; else S.rsd = rsLoad(r); render(); },
  'cat-goto'(el) { closeModal(); S.page = 'company'; S.ctab = 'menu'; S.mtab = 'day'; S.node = null; S.menu = el.dataset.id; render(); },
  'cat-csv'() { xlsxOut('Каталог ' + new Date().toLocaleDateString('ru-RU'), 'cat', catRows().rows); },
  /* таблицы: сортировка по заголовку, настройка колонок */
  sort(el) {
    if (S.rzEnd && Date.now() - S.rzEnd < 300) return; /* щелчок после растягивания колонки — не сортировка */
    const t = el.dataset.tbl, k = el.dataset.id, s = sortOf(t); (S.sort = S.sort || {})[t] = { k, d: s.k === k ? -s.d : 1 }; render();
  },
  cols(el) {
    const t = el.dataset.tbl, g = GRIDS[t];
    openModal({ title: 'Настройка списка', body: colsForm(t), label: 'Применить', always: true, save: () => {
      const lis = [...document.querySelectorAll('#colist li')], order = lis.map(li => li.dataset.k), show = lis.filter(li => li.querySelector('input').checked || g.cols[li.dataset.k].must).map(li => li.dataset.k);
      (S.cols = S.cols || {})[t] = { ...(S.cols[t] || {}), order, show };
    } });
  },
  'col-al'(el) { const t = el.dataset.tbl, c = (S.cols = S.cols || {})[t] = S.cols[t] || {}; (c.al = c.al || {})[el.dataset.k] = el.dataset.v; alClose(); saveUI(); render(); },
  'cols-reset'(el) { delete (S.cols || {})[el.dataset.tbl]; closeModal(); render(); },
  /* порядок групп: меняем местами с соседом того же уровня прямо в D.groups */
  'cg-mv'(el) { gSwap(gById(S.cgrp), +el.dataset.id); },
  cpage(el) { S.cpage = (S.cpage || 0) + +el.dataset.id; render(); },
  gpick(el) { S.cgrp = el.dataset.id; render(); },
  msgrp(el) { const m = menuCtx().m, x = el.dataset.s; if (!m) return; const on = new Set(msOn(m));
    /* включение подгруппы включает и её родителей, иначе её не видно в дереве */
    if (on.has(x)) on.delete(x); else for (let y = x; y; y = D.msx[y]?.parent) on.add(y);
    m.groups = D.msecs.filter(y => on.has(y)); logAct(`Меню «${m.name}»: группа «${x}» ${on.has(x) ? 'показана' : 'скрыта'}`, mScope(m), S.org); save(); render(); },
  'msgrp-edit'() { const m = menuCtx().m; S.msEdit = S.msEdit === m?.id ? '' : m?.id; render(); },
  msfold(el) { const id = el.dataset.id; (S.msShut = S.msShut || {})[id] = !S.msShut[id]; render(); },
  gfold(el) { const id = el.dataset.id; (S.gopen = S.gopen || {})[id] = !(S.gopen[id] ?? (!gById(id).parent || gAnc(S.cgrp).includes(id))); render(); },
  ftab(el) {
    const m = el.closest('.modal'), id = el.dataset.id;
    m.querySelectorAll('.ftabs .tab').forEach(b => b.classList.toggle('on', b === el));
    m.querySelectorAll('.fpane').forEach(p => p.classList.toggle('on', p.dataset.p === id));
    grow();
  },
  'bc-add'() {
    const inp = $('#f-bcnew'), v = inp.value.trim(), box = $('#f-bc'), list = box.value ? box.value.split(',') : [];
    if (!v) { inp.focus(); return; }
    if (!/^\d{8,14}$/.test(v)) { toast('Штрихкод — от 8 до 14 цифр'); inp.focus(); return; }
    if (list.includes(v)) { toast('Этот штрихкод уже добавлен'); return; }
    const dup = D.cat.find(x => x.org === S.org && x.barcodes.includes(v) && x.id !== (box.dataset.cat || ''));
    if (dup) { toast('Такой штрихкод уже у «' + dup.name + '»'); return; }
    list.push(v); box.value = list.join(','); $('#bclist').innerHTML = bcChips(list); inp.value = ''; inp.focus();
  },
  'bc-del'(el) { const box = $('#f-bc'), list = box.value.split(',').filter(x => x && x !== el.dataset.bc); box.value = list.join(','); $('#bclist').innerHTML = bcChips(list); },
  /* справочники: Ins добавить, двойной щелчок/Enter открыть, Del — окно удаления с вариантами */
  'dict-add'(el) { const k = el.closest('[data-tbl]').dataset.tbl; askName(DICT[k].addT, '', v => dictSet(k, null, v)); },
  'dict-edit'(el) { const k = el.closest('[data-tbl]').dataset.tbl, old = el.dataset.id; askName(DICT[k].editT, old, v => (v === old ? undefined : dictSet(k, old, v))); },
  'dict-del-sel'(el) {
    const k = el.closest('[data-tbl]').dataset.tbl, f = DICT[k].f, names = selOf(k), rest = D[k].filter(x => !names.includes(x)), used = names.filter(n => dictUse(k, n));
    if (!names.length) return;
    if (!rest.length) { toast('Должна остаться хотя бы одна запись'); return; }
    const where = n => { const c = dRows(k).filter(x => x[f] === n).length, p = k === 'units' ? D.packs.filter(x => x.unit === n).length : 0; return [c && `позиций: ${c}`, p && `фасовок: ${p}`].filter(Boolean).join(', ') || 'не используется'; };
    const one = names.length === 1 ? names[0] : null;
    delAsk(one ? `Удалить «${one}»?` : `Удалить записей: ${names.length}?`, delList(names.map(n => `<b>${esc(n)}</b><span class="muted"> · ${where(n)}</span>`), one && (used.length ? `Используется — ${where(one)}.` : 'Нигде не используется.'))
      + (used.length ? `<div class="field" style="margin-top:12px"><label for="f-to">Заменить на</label><select class="input" id="f-to">${rest.map(x => `<option>${esc(x)}</option>`).join('')}</select></div>` : ''),
      used.length ? delOpt('repl', 'trash', 'Заменить и удалить', `Там, где ${one ? 'стоит' : 'стоят'} ${one ? `«${esc(one)}»` : 'эти записи'}, встанет выбранная. Отменить нельзя.`, 1) : delOpt('del', 'trash', 'Удалить', 'Отменить нельзя.', 1),
      () => {
        const to = ($('#f-to') || {}).value;
        if (to) { dRows(k).forEach(c => { if (names.includes(c[f])) c[f] = to; }); if (k === 'units') D.packs.forEach(p => { if (names.includes(p.unit)) p.unit = to; }); }
        D[k] = rest; logAct(`${DICT[k].editT}: удалено ${names.map(n => '«' + n + '»').join(', ')}${to ? ` (замена на «${to}»)` : ''}`, S.org, S.org); delDone(k, `Удалено: ${names.length}`);
      });
  },
  'dict-csv'(el) { const k = el.closest('[data-tbl]').dataset.tbl; xlsxOut(DICT[k].editT, k, sortRows(k, D[k].map(n => ({ id: n })))); },
  'ms-add'() {
    const s = selOf('msecs'), n = s.length === 1 && s[0]; if (!n) { msOpen('Новая группа меню', ''); return; }
    DEL_DO = id => (id === 'sub' ? msOpen(`Добавить подгруппу в группу «${n}»`, n) : msOpen('Новая группа меню', D.msx[n].parent));
    openModal({ title: 'Добавить', cancel: 'Отмена', body: `<div class="dopts">${delOpt('grp', 'folder-plus', 'Добавить группу', `На одном уровне с «${esc(n)}».`)}${delOpt('sub', 'plus', 'Добавить подгруппу', `В группу «${esc(n)}».`)}</div>` });
  },
  'ms-edit'(el) { msEdit(el.dataset.id); },
  'ms-edit-sel'() { msEdit(selOf('msecs')[0]); },
  'ms-del-sel'() { msDel(selOf('msecs')); },
  'ms-mv'(el) { const n = selOf('msecs')[0]; if (!n) return; const sib = msKids(D.msx[n].parent), o = sib[sib.indexOf(n) + +el.dataset.id]; if (!o) return; const a = D.msecs.indexOf(n), b = D.msecs.indexOf(o); D.msecs[a] = o; D.msecs[b] = n; msSync(); save(); render(); },
  'ms-csv'() { xlsxOut('Группы меню', 'msecs', msWalk().map(([id, d]) => ({ id, d }))); },
  'del-do'(el) { if (DEL_DO) DEL_DO(el.dataset.id); },
  'pt-add'() { openModal({ title: 'Новый вид цен', body: ptForm({ name: '', note: '' }), save: fd => savePt(fd, null) }); },
  'pt-copy'() { const p = ptById(selOf('ptypes')[0]); if (p) openModal({ title: 'Новый вид цен (копия)', body: ptForm({ ...p, name: p.name + ' (копия)', base: false }) + '<p class="muted sm">Цены скопируются из «' + esc(p.name) + '».</p>', save: fd => savePt(fd, null, p) }); },
  'pt-edit'(el) { const p = ptById(el.dataset.id); if (p) openModal({ title: p.name, body: ptForm(p), save: fd => savePt(fd, p) }); },
  'pt-del-sel'() {
    const ps = selOf('ptypes').map(ptById).filter(p => p && !p.base), base = ptBase(S.org);
    if (!ps.length) { toast('Основной вид цен удалить нельзя'); return; }
    const ids = ps.map(p => p.id), ms = D.menus.filter(m => ids.includes(m.pt)), rest = ptsOf(S.org).filter(p => !ids.includes(p.id)), one = ps.length === 1 ? ps[0] : null;
    const where = p => [ptMenus(p).length && `меню: ${ptMenus(p).length}`, ptSet(p) && `своих цен: ${ptSet(p)}`].filter(Boolean).join(', ') || 'не используется';
    delAsk(one ? `Удалить «${one.name}»?` : `Удалить видов цен: ${ps.length}?`, delList(ps.map(p => `<b>${esc(p.name)}</b><span class="muted"> · ${where(p)}</span>`), one && `Используется — ${where(one)}.`)
      + (ms.length ? `<div class="field" style="margin-top:12px"><label for="f-to">В меню заменить на</label><select class="input" id="f-to">${rest.map(x => `<option value="${x.id}" ${x === base ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>` : ''),
      delOpt('del', 'trash', ms.length ? 'Заменить в меню и удалить' : 'Удалить', `${ms.length ? 'Меню перейдут на выбранный вид цен. ' : ''}Свои цены этого вида пропадут. Отменить нельзя.`, 1),
      () => {
        const to = ($('#f-to') || {}).value || base.id;
        ms.forEach(m => { m.pt = to; }); D.prices = D.prices.filter(x => !ids.includes(x.pt));
        D.ptypes = D.ptypes.filter(p => !ids.includes(p.id)); logAct(`Удалены виды цен: ${ps.map(p => '«' + p.name + '»').join(', ')}`, S.org, S.org); delDone('ptypes', `Удалено: ${ps.length}`);
      });
  },
  'pt-csv'() { xlsxOut('Виды цен', 'ptypes', sortRows('ptypes', ptsOf(S.org))); },
  'menu-pt'(el) { const m = menuCtx().m, p = ptById(el.value); if (!m || !p) return; m.pt = p.id; logAct(`Меню «${m.name}»: вид цен «${p.name}»`, mScope(m), S.org); save(); render(); },
  'pack-add'() { openModal({ title: 'Новая фасовка', body: packForm({ name: '', qty: '', unit: D.units[0] }), save: fd => savePack(fd, null) }); },
  'pack-copy'() { const p = D.packs.find(x => x.id === selOf('packs')[0]); if (p) openModal({ title: 'Новая фасовка', body: packForm({ ...p, name: p.name + ' (копия)' }), save: fd => savePack(fd, null) }); },
  'pack-edit'(el) { const p = D.packs.find(x => x.id === el.dataset.id); openModal({ title: p.name, body: packForm(p), save: fd => savePack(fd, p) }); },
  'pack-del-sel'() {
    const ps = selOf('packs').map(id => D.packs.find(x => x.id === id)).filter(Boolean), ids = ps.map(p => p.id), n = D.cat.filter(c => ids.includes(c.pack)).length, one = ps.length === 1 ? ps[0] : null;
    if (!ps.length) return;
    delAsk(one ? `Удалить «${one.name}»?` : `Удалить фасовок: ${ps.length}?`, delList(ps.map(p => `<b>${esc(p.name)}</b><span class="muted"> · ${packUse(p.id) ? 'позиций: ' + packUse(p.id) : 'не используется'}</span>`), one && (n ? `Стоит у позиций: ${n}.` : 'Нигде не используется.')),
      n ? delOpt('off', 'trash', 'Убрать у позиций и удалить', `У ${n} ${plural(n, 'позиции', 'позиций', 'позиций')} фасовка станет пустой, единица измерения останется. Отменить нельзя.`, 1) : delOpt('del', 'trash', 'Удалить', 'Отменить нельзя.', 1),
      () => { D.cat.forEach(c => { if (ids.includes(c.pack)) c.pack = ''; }); D.packs = D.packs.filter(p => !ids.includes(p.id)); logAct(`Удалены фасовки: ${ps.map(p => '«' + p.name + '»').join(', ')}`, S.org, S.org); delDone('packs', `Удалено: ${ps.length}`); });
  },
  'pack-csv'() { xlsxOut('Фасовка', 'packs', sortRows('packs', packRows())); },
  'cg-add'(el) { openModal({ title: 'Новая категория', body: cgForm({ name: '', id: '' }, el.dataset.id || ''), save: fd => saveCg(fd, null) }); },
  'cg-add-in'() { openModal({ title: 'Новая категория', body: cgForm({ name: '', id: '' }, selOf('groups')[0] || ''), save: fd => saveCg(fd, null) }); },
  'cg-edit'(el) { const g = gById(el.dataset.id); if (g) openModal({ title: g.name, body: cgForm(g, g.parent), save: fd => saveCg(fd, g) }); },
  'cg-del'(el) { cgDel([el.dataset.id]); },
  'cg-del-sel'() { cgDel(selOf('groups')); },
  'cgt-mv'(el) { gSwap(gById(selOf('groups')[0]), +el.dataset.id); },
  'cg-csv'() { xlsxOut('Категории', 'groups', grpRows()); },
  'rs-del-sel'() { const r = D.resched.find(x => x.id === selOf('resched')[0]); if (!r) return; if (r.done) { toast('Проведённую переоценку удалить нельзя: цены уже поменялись'); return; } A['rs-del']({ dataset: { id: r.id } }); },
  'rs-copy'(el) { const r = D.resched.find(x => x.id === ((el && el.dataset.id) || selOf('resched')[0])); if (!r) return; S.rsd = rsLoad(r, true); S.rsv = null; render(); toast('Копия переоценки №' + r.no + '. Поставьте даты и новые цены.'); },
  'rs-csv'() { xlsxOut('Переоценки', 'resched', rsList()); },
  /* переоценка */
  'rs-new'() { S.rsd = rsDraft(ptBase(S.org).id, []); S.rsv = null; render(); },
  /* подбор позиций в документ из каталога: то же окно, что «Добавить в меню» */
  'rs-add'() {
    const d = S.rsd, have = new Set(d.cats), list = D.cat.filter(c => c.org === S.org && !c.archived).sort(byName);
    if (!list.length) { toast('Сначала добавьте позиции в каталог'); return; }
    openModal({ title: 'Добавить позиции в переоценку', sheet: true, label: 'Добавить', body: menuPickBody(list, '', have, d.pt, true), save: fd => {
      const ids = fd.getAll('d').filter(id => !have.has(id));
      if (!ids.length) { toast('Отметьте хотя бы одну позицию'); return false; }
      d.cats.push(...ids); toast('Добавлено в документ: ' + ids.length);
    } });
    pkFilter();
  },
  'rs-rm'() { const d = S.rsd; d.cats = d.cats.filter(id => !d.sel.includes(id)); d.sel = []; RS_KEEP = true; render(); },
  'rs-allt'(el) { const d = S.rsd; d.sel = el.checked ? [...d.cats] : []; RS_KEEP = true; render(); },
  'rs-back'() { S.rsd = null; S.rsv = null; render(); },
  'rs-open'(el) { const r = D.resched.find(x => x.id === el.dataset.id); if (!r) return; if (r.done) S.rsv = r.id; else S.rsd = rsLoad(r); render(); },
  'rs-del'(el) {
    const r = D.resched.find(x => x.id === el.dataset.id); if (!r) return;
    openModal({ title: 'Удалить переоценку №' + (r.no || '') + '?', label: 'Удалить документ', danger: true, body: `<p class="muted">${r.draft ? 'Цены не изменятся.' : 'Записанные документом цены, которые ещё не вступили в силу, исчезнут.'} Документ исчезнет из списка.</p>`,
      save: () => { D.prices = D.prices.filter(x => x.doc !== r.id); D.resched = D.resched.filter(x => x !== r); if (S.rsv === r.id) S.rsv = null; if (S.rsd && S.rsd.id === r.id) S.rsd = null; logAct('Удалена переоценка №' + (r.no || '') + ' на ' + rsAt(r.at), S.org, S.org); } });
  },
  'rs-pick'(el) {
    const d = S.rsd, id = el.dataset.id, f = d.cats, a = f.indexOf(d.anchor), b = f.indexOf(id);
    const ids = RS_SHIFT && a >= 0 && b >= 0 ? f.slice(Math.min(a, b), Math.max(a, b) + 1) : [id]; /* Shift+щелчок — диапазон от прошлой отметки */
    d.sel = el.checked ? [...new Set([...d.sel, ...ids])] : d.sel.filter(x => !ids.includes(x)); d.anchor = id; RS_KEEP = true; render();
  },
  'rs-all'() { const d = S.rsd; d.sel = [...d.cats]; RS_KEEP = true; render(); },
  'rs-save'() { saveResched(false); },
  'rs-post'() { saveResched(true); },
  'chk-all'(el) { const bx = [...el.closest('.field').querySelectorAll('input[type=checkbox]')], on = bx.some(b => !b.checked); bx.forEach(b => { b.checked = on; }); el.textContent = on ? 'Снять все' : 'Выбрать все'; },

  /* комплексы */
  'combo-add'() { openModal({ title: 'Новый комплекс', sheet: true, body: comboForm({ name: '', price: '', groups: [{ name: '', rule: 'exact', n: 1, cats: [] }] }), save: fd => saveCombo(fd, null) }); },
  'combo-edit'(el) { const c = D.combos.find(x => x.id === el.dataset.id); openModal({ title: c.name, sheet: true, body: comboForm(c), save: fd => saveCombo(fd, c) }); },
  'combo-del'(el) {
    const c = D.combos.find(x => x.id === el.dataset.id);
    openModal({ title: 'Удалить комплекс «' + c.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Комплекс пропадёт на всех кассах этого меню. Блюда останутся.</p>', save: () => { D.combos = D.combos.filter(x => x !== c); logAct(`Удалён комплекс «${c.name}»`, S.org, S.org); } });
  },
  'combo-edit-sel'() { A['combo-edit']({ dataset: { id: selOf('combos')[0] } }); },
  'combo-del-sel'() { A['combo-del']({ dataset: { id: selOf('combos')[0] } }); },
  'combo-csv'() { xlsxOut('Комплексы', 'combos', sortRows('combos', combosFor(menuCtx().m.id))); },
  'grp-add'() { $('#grps').insertAdjacentHTML('beforeend', grpRow({ name: '', rule: 'exact', n: 1, cats: [] }, grpN++)); },
  'grp-del'(el) { el.closest('.grp').remove(); },
  /* горячие клавиши */
  'hk-open'(el) { S.hkPath = el.dataset.path ? el.dataset.path.split(',') : []; S.hkPop = null; if (S.hkSel) S.hkSel = []; S.hkPath.forEach(id => { (S.hkOpen = S.hkOpen || {})[id] = true; }); render(); },
  'hk-fold'(el) { const id = el.dataset.id, o = S.hkOpen = S.hkOpen || {}; o[id] = !(o[id] ?? S.hkPath.includes(id)); render(); },
  'hk-mode'(el) {
    const { cur } = hkCtx();
    if (hkDirty() && el.dataset.id !== cur.id) { toast('Сначала сохраните правки или нажмите «Отменить»'); return; }
    S.hkMode = el.dataset.id; S.hkPath = []; S.hkPop = null; S.hkSel = null; S.hkd = null; closeModal(); render();
  },
  'hk-modes'() { S.hkPop = null; hkModesOpen(); },
  'hk-tile-d'(el) { S.hkPop = S.hkPop && S.hkPop.id === el.dataset.id ? null : { k: 'dish', id: el.dataset.id, ...hkPopAt(el, true) }; render(); },
  'hk-tile'(el) { S.hkPop = S.hkPop && S.hkPop.id === el.dataset.id ? null : { k: 'tile', id: el.dataset.id, ...hkPopAt(el, true) }; render(); },
  'hk-undo'() { const d = S.hkd; if (d && d.undo.length) { d.redo.push(JSON.stringify(d.groups)); d.groups = JSON.parse(d.undo.pop()); S.hkPop = null; render(); } },
  'hk-redo'() { const d = S.hkd; if (d && d.redo.length) { d.undo.push(JSON.stringify(d.groups)); d.groups = JSON.parse(d.redo.pop()); S.hkPop = null; render(); } },
  'hk-exit'() {
    const go = () => { S.mtab = S.mtabPrev && S.mtabPrev !== 'keys' ? S.mtabPrev : 'day'; S.hkd = null; S.hkPath = []; S.hkPop = null; S.hkSel = null; };
    if (hkDirty()) openModal({ title: 'Выйти без сохранения?', label: 'Выйти', danger: true, body: '<p class="muted">Всё, что вы изменили с последнего сохранения, пропадёт. Данные останутся такими, какими были.</p>', save: go });
    else if (pubDirty(hkCtx().m, 'hk')) { HK_GO = go; openModal({ title: 'Сохранено, но не опубликовано', body: '<p class="muted">Раскладка горячих клавиш сохранена на сайте, но кассы её ещё не получили. Опубликовать сейчас или выйти и опубликовать позже?</p>', foot: '<button class="btn" data-act="hk-leave" type="button">Выйти</button><button class="btn p" data-act="hk-pub-exit" type="button">Опубликовать и выйти</button>' }); }
    else { go(); render(); }
  },
  'hk-leave'() { closeModal(); if (HK_GO) HK_GO(); render(); },
  'hk-pub-exit'() { const m = hkCtx().m; pubDo(m, 'hk'); closeModal(); if (HK_GO) HK_GO(); render(); },
  'pub-menu'() { pubDo(menuCtx().m, 'menu'); render(); },
  'pub-hk'() { const m = hkCtx().m; if (hkDirty()) { toast('Сначала нажмите «Сохранить», потом «Опубликовать»'); return; } pubDo(m, 'hk'); render(); },
  'hk-commit'() {
    const { m, cur } = hkCtx(), d = S.hkd; if (!d || !d.undo.length) return;
    let g = 0, n = 0; hkWalk(d.groups, x => { g++; n += x.items.length; });
    cur.groups = d.groups; S.hkd = { id: cur.id, groups: hkClone(d.groups, false), undo: [], redo: [] };
    logAct(`Режим «${cur.name}»: изменена раскладка кнопок, групп ${g}, блюд ${n}`, mScope(m), S.org); toast('Раскладка сохранена'); save(); render();
  },
  'hk-mode-add'() { if (hkDirty()) { toast('Сначала сохраните правки или нажмите «Отменить»'); return; } S.hkPop = null; const m = menuCtx().m; askName('Новый режим', '', v => { const x = { id: uid('hk'), menu: m.id, name: v, groups: [] }; D.hk.push(x); S.hkMode = x.id; S.hkPath = []; logAct(`Создан режим кассы «${v}»`, mScope(m), S.org); }); },
  'hk-mode-ren'(el) { S.hkPop = null; const { m, cur } = hkCtx(el); askName('Название режима', cur.name, v => { cur.name = v; logAct(`Режим кассы переименован в «${v}»`, mScope(m), S.org); }); },
  'hk-mode-copy'(el) {
    if (hkDirty()) { toast('Сначала сохраните правки или нажмите «Отменить»'); return; }
    S.hkPop = null; const { m, cur } = hkCtx(el);
    askName('Копия режима', cur.name + ' (копия)', v => { const x = { id: uid('hk'), menu: m.id, name: v, groups: hkClone(cur.groups, true) }; D.hk.push(x); S.hkMode = x.id; S.hkPath = []; logAct(`Создан режим кассы «${v}» (копия «${cur.name}»)`, mScope(m), S.org); });
  },
  'hk-mode-main'(el) { S.hkPop = null; const { m, cur } = hkCtx(el); D.hk = [cur, ...D.hk.filter(x => x !== cur)]; logAct(`Режим «${cur.name}» включается при входе`, mScope(m), S.org); closeModal(); save(); render(); },
  'hk-mode-del'(el) {
    S.hkPop = null; const { m, cur } = hkCtx(el), was = cur.id === hkCtx().cur.id;
    openModal({ title: 'Удалить режим «' + cur.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Режим пропадёт на кассах этого меню. Блюда останутся.</p>',
      save: () => { D.hk = D.hk.filter(x => x !== cur); if (was) { S.hkMode = null; S.hkPath = []; S.hkd = null; } logAct(`Удалён режим кассы «${cur.name}»`, mScope(m), S.org); } });
  },
  'hk-grp-add'() {
    if (!S.hkd) return; S.hkPop = null; const node = hkNode(S.hkd.groups), list = hkList();
    if ((S.hkPath.length || 0) >= HK_DEPTH) { toast('Глубже трёх уровней группы не вкладываются'); return; }
    openModal({ title: node ? `Новая подгруппа в «${node.name}»` : 'Новая группа', body: hkNameForm('', HK_COLORS[list.length % HK_COLORS.length]),
      save: fd => { const name = String(fd.get('name')).trim(); if (!name) { toast('Введите название группы'); return false; } hkPush(); list.push({ id: uid('hg'), name, color: fd.get('color') || HK_COLORS[list.length % HK_COLORS.length], items: [], kids: [] }); } });
  },
  'hk-grp-edit'(el) {
    if (!S.hkd) return; S.hkPop = null; const g = (hkFind(S.hkd.groups, el.dataset.id) || {}).g; if (!g) return;
    openModal({ title: 'Переименовать и цвет', body: hkNameForm(g.name, g.color),
      save: fd => { const name = String(fd.get('name')).trim(); if (!name) { toast('Введите название группы'); return false; } hkPush(); g.name = name; if (fd.get('color')) g.color = fd.get('color'); } });
  },
  'hk-grp-dup'(el) {
    if (!S.hkd) return; S.hkPop = null; const f = hkFind(S.hkd.groups, el.dataset.id); if (!f) return;
    hkPush(); const [c] = hkClone([f.g], true); c.name += ' (копия)'; f.list.splice(f.list.indexOf(f.g) + 1, 0, c); render();
  },
  'hk-grp-move'(el) {
    if (!S.hkd) return; S.hkPop = null; const f = hkFind(S.hkd.groups, el.dataset.id); if (!f) return;
    const h = hkHeight(f.g), opts = [['', 'Все группы (верхний уровень)', 0]];
    hkWalk(S.hkd.groups, (g, d) => { if (g === f.g || hkFind([f.g], g.id)) return; if (d + h <= HK_DEPTH) opts.push([g.id, g.name, d]); });
    openModal({ title: `Переместить «${f.g.name}»`, body: `<div class="field"><label for="f-to">Куда</label><select class="input" id="f-to" name="to">${opts.map(([id, n, d]) => `<option value="${id}" ${(f.par ? f.par.id : '') === id ? 'selected' : ''}>${'— '.repeat(Math.max(0, d - 1))}${esc(n)}</option>`).join('')}</select></div>`,
      save: fd => {
        const to = String(fd.get('to')), dest = to ? hkFind(S.hkd.groups, to).g : null; if ((f.par ? f.par.id : '') === to) return;
        hkPush(); f.list.splice(f.list.indexOf(f.g), 1); (dest ? (dest.kids = dest.kids || []) : S.hkd.groups).push(f.g); if (dest) (S.hkOpen = S.hkOpen || {})[dest.id] = true;
      } });
  },
  'hk-grp-left'(el) { hkShift(el, -1); },
  'hk-grp-right'(el) { hkShift(el, 1); },
  'hk-grp-del'(el) { if (!S.hkd) return; S.hkPop = null; const f = hkFind(S.hkd.groups, el.dataset.id); if (!f) return; hkPush(); f.list.splice(f.list.indexOf(f.g), 1); render(); },
  'hk-sel'() { S.hkPop = null; S.hkSel = S.hkSel ? null : []; render(); },
  'hk-selt'(el) { const a = S.hkSel || (S.hkSel = []), i = a.indexOf(el.dataset.id); if (i < 0) a.push(el.dataset.id); else a.splice(i, 1); render(); },
  'hk-sel-all'() { if (!S.hkd) return; const node = hkNode(S.hkd.groups), all = [...hkList().map(g => g.id), ...(node ? node.items : [])]; S.hkSel = S.hkSel && S.hkSel.length === all.length ? [] : all; render(); },
  'hk-sel-del'() {
    if (!S.hkd || !S.hkSel || !S.hkSel.length) return; const n = S.hkSel.length;
    openModal({ title: `Удалить выбранное (${n})?`, label: 'Удалить', danger: true, body: '<p class="muted">Группы уберутся вместе с вложенным, блюда — из этой группы. В каталоге блюда останутся. Это можно отменить кнопкой «Отменить» вверху.</p>',
      save: () => { hkRemove(S.hkSel); S.hkSel = []; } });
  },
  'hk-sel-move'() {
    if (!S.hkd || !S.hkSel || !S.hkSel.length) return; const node = hkNode(S.hkd.groups), root = S.hkd.groups;
    const gs = S.hkSel.filter(id => hkFind(root, id)), ds = S.hkSel.filter(id => !hkFind(root, id));
    const h = Math.max(0, ...gs.map(id => hkHeight(hkFind(root, id).g))), opts = [];
    if (!ds.length && node) opts.push(['', 'Все группы (верхний уровень)', 0]);
    hkWalk(root, (g, d) => { if (node && g === node) return; if (gs.some(id => id === g.id || hkFind([hkFind(root, id).g], g.id))) return; if (d + h <= HK_DEPTH) opts.push([g.id, g.name, d]); });
    if (!opts.length) { toast('Некуда переместить: глубже трёх уровней группы не вкладываются'); return; }
    openModal({ title: `Переместить выбранное (${S.hkSel.length})`, body: `<div class="field"><label for="f-to">Куда</label><select class="input" id="f-to" name="to">${opts.map(([id, n, d]) => `<option value="${id}">${'— '.repeat(Math.max(0, d - 1))}${esc(n)}</option>`).join('')}</select></div>`,
      save: fd => { const to = String(fd.get('to')); hkMoveMany(gs, ds, to ? hkFind(root, to).g : null); S.hkSel = []; } });
  },
  'hk-dish-sh'(el) {
    if (!S.hkd) return; S.hkPop = null; const node = hkNode(S.hkd.groups); if (!node) return;
    const i = node.items.indexOf(el.dataset.dish), j = i + +el.dataset.dir;
    if (i < 0 || j < 0 || j >= node.items.length) { toast(j < 0 ? 'Блюдо уже первое' : 'Блюдо уже последнее'); render(); return; }
    hkPush(); node.items.splice(i, 1); node.items.splice(j, 0, el.dataset.dish); render();
  },
  'hk-dish-del'(el) { if (!S.hkd) return; const g = (hkFind(S.hkd.groups, el.dataset.id) || {}).g; if (!g) return; hkPush(); g.items = g.items.filter(x => x !== el.dataset.dish); render(); },
  'hk-fromcat'() {
    if (!S.hkd) return; S.hkPop = null; const { m } = hkCtx(), rows = activeRows(m.id), secs = D.msecs.filter(s => rows.some(r => r.item.section === s));
    if (!secs.length) { toast('В меню нет блюд. Сначала добавьте их в «Меню».'); return; }
    const node = hkNode(S.hkd.groups), list = hkList();
    openModal({ title: 'Собрать из групп', cls: 'fromcat', sub: node ? `Каждый отмеченный раздел меню станет подгруппой в «${esc(node.name)}» со всеми своими блюдами` : 'Каждый отмеченный раздел меню станет группой на витрине со всеми своими блюдами',
      foot: '<button class="btn" type="button" data-act="mclose">Отмена</button><button class="btn p" id="fc-add" type="button" data-act="msave" disabled>Создать группы</button>',
      body: `<div class="pc"><div class="pklist fcl">${secs.map(s => { const n = rows.filter(r => r.item.section === s).length; return `<label class="pk"><input type="checkbox" name="s" value="${esc(s)}"><span class="pn">${esc(s)}</span><span class="pcn">${n} ${plural(n, 'позиция', 'позиции', 'позиций')}</span></label>`; }).join('')}</div></div>`,
      save: fd => {
        const want = fd.getAll('s'); if (!want.length) { toast('Отметьте хотя бы один раздел'); return false; }
        hkPush(); let made = 0;
        want.forEach(s => { if (list.some(g => g.name === s)) return; list.push({ id: uid('hg'), name: s, color: HK_COLORS[list.length % HK_COLORS.length], items: rows.filter(r => r.item.section === s).map(r => r.item.cat), kids: [] }); made++; });
        if (!made) { S.hkd.undo.pop(); toast('Такие группы здесь уже есть'); }
      } });
    pkFilter();
  },
  'hk-pick'() {
    if (!S.hkd) return; S.hkPop = null; const { m } = hkCtx(), node = hkNode(S.hkd.groups);
    if (!node) { toast('Сначала откройте группу, куда добавлять блюда'); return; }
    const where = (S.hkPath || []).map(id => (hkFind(S.hkd.groups, id) || { g: {} }).g.name).filter(Boolean).join(' › ') || node.name;
    openModal({ title: 'Добавить товары', sub: `В группу: ${esc(where)}`, cls: 'pickw', label: 'Добавить', body: hkPickBody(m, node),
      foot: '<span class="cnt">Выбрано: <b id="pk-c">0</b></span><span class="sp"></span><button class="btn" type="button" data-act="hk-pka">Выбрать всё найденное</button><button class="btn p" id="pk-add" type="button" data-act="msave" disabled>Добавить</button>',
      save: fd => { const add = fd.getAll('d'); if (!add.length) { toast('Отметьте хотя бы одно блюдо'); return false; } hkPush(); node.items.push(...add.filter(id => !node.items.includes(id))); } });
    pkFilter();
  },
  'pk-f'(el) { el.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); pkFilter(); },
  'hk-pks'(el) {
    document.querySelectorAll('.pks').forEach(b => b.classList.toggle('on', b === el));
    if (el.dataset.k) { const o = el.classList.toggle('open'); document.querySelectorAll(`.pks[data-par="${el.dataset.k}"]`).forEach(b => { b.hidden = !o; }); }
    pkFilter();
  },
  'hk-pka'() { document.querySelectorAll('.pklist .pk:not([hidden]) input:not(:disabled)').forEach(c => { c.checked = true; }); pkFilter(); },
  'ph-del'(el) { const [p] = PH.splice(+el.dataset.i, 1); if (p.main && PH[0]) PH[0].main = 1; phDraw(); },

  /* пользователи */
  'user-add'() {
    const sc = hallOf(scope()), t = typeOf(sc), u = { name: '', pin: '', profile: (D.profiles.find(p => p.org === S.org) || {}).id, access: ['unit', 'hall'].includes(t) ? [sc] : [] };
    openModal({ title: 'Новый пользователь', body: userForm(u), save: fd => saveUser(fd, null) });
  },
  'user-edit'(el) { const u = D.users.find(u => u.id === el.dataset.id); openModal({ title: u.name, body: userForm(u), save: fd => saveUser(fd, u) }); },
  'user-del'(el) { const u = D.users.find(u => u.id === el.dataset.id); openModal({ title: 'Удалить «' + u.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Он больше не сможет войти ни на одну кассу.</p>', save: () => { D.users = D.users.filter(x => x !== u); logAct(`Удалён пользователь «${u.name}»`, S.org, S.org); } }); },
  'user-edit-sel'() { A['user-edit']({ dataset: { id: selOf('users')[0] } }); },
  'user-del-sel'() {
    const ids = selOf('users'), us = D.users.filter(u => ids.includes(u.id));
    if (us.length < 2) { if (us.length) A['user-del']({ dataset: { id: us[0].id } }); return; }
    openModal({ title: `Удалить пользователей: ${us.length}?`, label: 'Удалить', danger: true, body: `<p class="muted">${us.map(u => esc(u.name)).join(', ')}. Они больше не смогут войти ни на одну кассу.</p>`, save: () => { D.users = D.users.filter(u => !ids.includes(u.id)); logAct(`Удалены пользователи: ${us.length}`, S.org, S.org); } });
  },
  'user-csv'() { xlsxOut('Пользователи', 'users', sortRows('users', uList())); },
  'prof-edit-sel'() { A['prof-edit']({ dataset: { id: selOf('profiles')[0] } }); },
  'prof-del-sel'() { A['prof-del']({ dataset: { id: selOf('profiles')[0] } }); },
  'prof-csv'() { xlsxOut('Профили прав', 'profiles', sortRows('profiles', pList())); },
  'role-edit-sel'() { A['role-edit']({ dataset: { id: selOf('roles')[0] } }); },
  'role-del-sel'() { A['role-del']({ dataset: { id: selOf('roles')[0] } }); },
  'role-csv'() { xlsxOut('Роли', 'roles', sortRows('roles', D.roles)); },
  'staff-edit-sel'() { A['staff-edit']({ dataset: { id: selOf('staff')[0] } }); },
  'staff-del-sel'() { A['staff-del']({ dataset: { id: selOf('staff')[0] } }); },
  'staff-csv'() { xlsxOut('Сотрудники сайта', 'staff', sortRows('staff', D.staff)); },
  'role-add'() { openModal({ title: 'Новая роль', sheet: true, body: roleForm({ name: '', admin: false, nodes: [], perms: { overview: 'view' } }), save: fd => saveRole(fd, null) }); },
  'role-edit'(el) { const r = D.roles.find(r => r.id === el.dataset.id); openModal({ title: 'Роль «' + r.name + '»', sheet: true, body: roleForm(r), save: fd => saveRole(fd, r) }); },
  'role-del'(el) {
    const r = D.roles.find(r => r.id === el.dataset.id), used = D.staff.filter(x => x.role === r.id).length;
    if (used) { toast(`Роль назначена сотрудникам: ${used}. Сначала смените им роль.`); return; }
    if (r.admin && D.roles.filter(x => x.admin).length < 2) { toast('Нельзя удалить единственного администратора'); return; }
    openModal({ title: 'Удалить роль «' + r.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Роль никому не назначена.</p>', save: () => { D.roles = D.roles.filter(x => x !== r); logAct(`Удалена роль «${r.name}»`, S.org, S.org); } });
  },
  'staff-add'() { openModal({ title: 'Новый сотрудник сайта', body: staffForm({ name: '', role: D.roles[D.roles.length - 1].id }), save: fd => saveStaff(fd, null) }); },
  'staff-edit'(el) { const x = D.staff.find(x => x.id === el.dataset.id); openModal({ title: x.name, body: staffForm(x), save: fd => saveStaff(fd, x) }); },
  'staff-del'(el) {
    const x = D.staff.find(x => x.id === el.dataset.id);
    if (x.id === staffNow().id) { toast('Себя удалить нельзя: выберите вверху другого сотрудника'); return; }
    openModal({ title: 'Удалить «' + x.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Он больше не сможет войти на сайт.</p>', save: () => { D.staff = D.staff.filter(s => s !== x); logAct(`Удалён сотрудник сайта «${x.name}»`, S.org, S.org); } });
  },
  'prof-add'() { openModal({ title: 'Новый профиль', body: profForm({ name: '', rights: ['sale'] }), save: fd => saveProf(fd, null) }); },
  'prof-edit'(el) { const p = D.profiles.find(p => p.id === el.dataset.id); openModal({ title: 'Профиль «' + p.name + '»', body: profForm(p), save: fd => saveProf(fd, p) }); },
  'prof-del'(el) {
    const p = D.profiles.find(p => p.id === el.dataset.id), used = D.users.filter(u => u.profile === p.id).length;
    if (used) { toast(`Профиль назначен ${used} польз., сначала смените им профиль`); return; }
    openModal({ title: 'Удалить профиль «' + p.name + '»?', label: 'Удалить', danger: true, body: '<p class="muted">Профиль никому не назначен.</p>', save: () => { D.profiles = D.profiles.filter(x => x !== p); logAct(`Удалён профиль «${p.name}»`, S.org, S.org); } });
  },

  /* кассы */
  'kassa-open'(el) {
    const k = nodeById(el.dataset.id);
    openModal({ title: k.name + ' · ' + nameOf(k.parent), sheet: true, body: kassaForm(k), save: fd => {
      readEq(fd, k.eq, true);
      const ft = $('#mform').dataset.tpl, tf = ft && tplById(ft);
      if (tf && tplMatch(k, tf)) k.tpl = ft;
      logAct(`${k.name}: изменены настройки оборудования`, k.id, S.org);
      toast('Сохранено. Касса применит настройки при ближайшей связи');
    } });
  },

  /* шаблоны */
  'tpl-add'() {
    const ks = kassasUnder(S.org);
    if (!ks.length) { toast('Сначала заведите кассу'); return; }
    const pre = kassasUnder(scope())[0] || ks[0];
    openModal({ title: 'Шаблон из кассы', label: 'Создать', body: `<div class="field"><label for="f-k">Касса-образец</label><select class="input" id="f-k" name="k">${ks.map(k => `<option value="${k.id}" ${k === pre ? 'selected' : ''}>${esc(k.name)} · ${esc(nameOf(k.parent))}, ${esc(nameOf(nodeById(k.parent).parent))}</option>`).join('')}</select></div>
      <div class="field"><label for="f-name">Название шаблона</label><input class="input" id="f-name" name="name" required placeholder="Например: касса раздачи"></div>`, save: fd => tplCreate(nodeById(fd.get('k')), String(fd.get('name')).trim()) });
  },
  'tpl-from'(el) {
    const k = nodeById(el.dataset.id);
    closeModal();
    askName('Шаблон из «' + k.name + '»', '', v => tplCreate(k, v));
  },
  'tpl-fill'() {
    const f = $('#mform'), t = tplById(f.elements.tpl_pick.value), e = t.eq;
    const set = (n, v) => { const x = f.elements[n]; if (x) { if (x.type === 'checkbox') x.checked = v; else x.value = v; } };
    set('kkt_model', e.kkt.model); set('kkt_conn', e.kkt.conn); set('acq_model', e.acq.model); set('acq_conn', e.acq.conn); set('acq_on', e.acq.on !== false);
    set('prn_model', e.printer.model); set('prn_conn', e.printer.conn); set('scale_on', e.scale.on); set('scale_model', e.scale.model); set('scale_conn', e.scale.conn);
    set('disp_on', e.display.on); set('sbp', e.sbp);
    f.dataset.tpl = t.id;
    toast('Подставлено. Нажмите «Сохранить», чтобы отправить на кассу');
  },
  'tpl-edit-sel'() { A['tpl-edit']({ dataset: { id: selOf('tpls')[0] } }); },
  'tpl-del-sel'() { A['tpl-del']({ dataset: { id: selOf('tpls')[0] } }); },
  'tpl-apply-sel'() { A['tpl-apply']({ dataset: { id: selOf('tpls')[0] } }); },
  'tpl-csv'() { xlsxOut('Шаблоны касс', 'tpls', sortRows('tpls', D.templates.filter(t => t.org === S.org))); },
  'tpl-edit'(el) {
    const t = tplById(el.dataset.id);
    openModal({ title: 'Шаблон «' + t.name + '»', sheet: true, body: `<div class="field"><label for="f-name">Название</label><input class="input" id="f-name" name="name" required value="${esc(t.name)}"></div>${eqForm(t.eq, false)}
      <p class="hint" style="margin-top:8px">Правка шаблона сама на кассы не уходит. Чтобы отправить её, выберите шаблон в списке и нажмите «Применить».</p>`, save: fd => {
      const name = String(fd.get('name')).trim(); if (!name) { toast('Введите название'); return false; }
      t.name = name; readEq(fd, t.eq, false); logAct(`Изменён шаблон «${name}»`, S.org, S.org);
    } });
  },
  'tpl-del'(el) {
    const t = tplById(el.dataset.id), used = D.nodes.filter(k => k.tpl === t.id).length;
    openModal({ title: 'Удалить шаблон «' + t.name + '»?', label: 'Удалить', danger: true, body: `<p class="muted">${used ? `Кассы (${used}) сохранят свои настройки и останутся без шаблона.` : 'Шаблон ни к одной кассе не применён.'}</p>`, save: () => {
      D.nodes.forEach(k => { if (k.tpl === t.id) delete k.tpl; }); D.templates = D.templates.filter(x => x !== t); logAct(`Удалён шаблон «${t.name}»`, S.org, S.org);
    } });
  },
  'tpl-apply'(el) {
    const t = tplById(el.dataset.id);
    openModal({ title: 'Применить «' + t.name + '»', body: tplApplyForm(), label: 'Применить', save: fd => {
      const ks = fd.getAll('k').map(nodeById);
      if (!ks.length) { toast('Отметьте кассы'); return false; }
      ks.forEach(k => applyTpl(k, t));
      [...new Set(ks.map(k => k.parent))].forEach(h => logAct(`Шаблон «${t.name}» применён: ${ks.filter(k => k.parent === h).map(k => k.name).join(', ')}`, h, S.org));
      toast(`Применено к ${ks.length} ${plural(ks.length, 'кассе', 'кассам', 'кассам')}. Кассы получат настройки при ближайшей связи`);
    } });
  },
  'tpl-hall'(el) { document.querySelectorAll(`#mform input[data-h="${el.dataset.id}"]`).forEach(x => { x.checked = el.checked; }); },

  /* безопасность */
  'sec-open'(el) { S.period = el.dataset.id; S.page = 'reports'; S.rtab = 'security'; render(); },
  'sec-ok'(el) { const id = el.dataset.id; if (D.secOk[id]) delete D.secOk[id]; else D.secOk[id] = 1; save(); render(); },
  'sec-who'(el) { S.secWho = S.secWho === el.dataset.id ? '' : el.dataset.id; render(); },
  'sec-type'(el) { S.secType = S.secType === el.dataset.id ? '' : el.dataset.id; render(); },
  'sec-export'() {
    const sc = scope(), { rows } = secFiltered(sc), p = periodName(S.period);
    const lines = [['Когда', 'Касса', 'Где', 'Кассир', 'Событие', 'Подробно', 'Чек', 'Сумма', 'Внимание', 'Проверено'], ...rows.map(e => { const k = nodeById(e.kassa); return [new Date(e.t).toLocaleString('ru-RU'), k.name, nameOf(k.parent) + ', ' + nameOf(nodeById(k.parent).parent), e.who, SEC_TYPES[e.type][0], e.text, e.chk || '', e.sum ?? '', e.hi ? 'да' : '', D.secOk[e.id] ? 'да' : '']; })];
    downloadCsv(lines, `bezopasnost-${nameOf(sc)}-${p}.csv`);
    toast('Журнал скачан');
  },

  export() {
    const sc = scope(), s = salesFor(sc, S.period, selNow()), p = periodName(S.period);
    const lines = [[s.levelLabel === 'Дни' ? 'День' : 'Название', 'Чеков', 'Средний чек', 'Выручка'], ...s.rows.map(r => [r.name, r.checks, Math.round(r.avg), Math.round(r.sum)]), ['Итого', s.tot.checks, Math.round(s.avg), Math.round(s.tot.sum)]];
    downloadCsv(lines, `otchet-${nameOf(sc)}-${p}.csv`);
    toast('Отчёт скачан');
  },

  mclose() { closeModal(); },
  msave() { submitModal(); },
};

function downloadCsv(lines, name) {
  const csv = '﻿' + lines.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function tplCreate(k, name) {
  if (!name) { toast('Введите название'); return false; }
  const t = { id: uid('t'), org: S.org, name, eq: tplEq(k.eq), from: k.id };
  D.templates.push(t); k.tpl = t.id;
  logAct(`Создан шаблон «${name}» из «${k.name}»`, k.id, S.org);
  S.page = 'company'; S.ctab = 'tpls';
  toast('Шаблон создан. Примените его к столовой или кассам');
}

function saveUser(fd, u) {
  const name = String(fd.get('name')).trim(), pin = String(fd.get('pin')).trim(), access = fd.getAll('acc');
  if (!name) { toast('Введите имя'); return false; }
  if (!/^\d{4}$/.test(pin)) { toast('PIN — ровно 4 цифры'); return false; }
  if (!access.length) { toast('Выберите, где пользователь может работать'); return false; }
  if (D.users.some(x => x !== u && x.org === S.org && x.pin === pin)) { toast('Такой PIN уже занят'); return false; }
  if (u) { Object.assign(u, { name, pin, profile: fd.get('profile'), access }); logAct(`Изменён пользователь «${name}»`, access[0], S.org); }
  else { D.users.push({ id: uid('us'), org: S.org, name, pin, profile: fd.get('profile'), access }); logAct(`Добавлен пользователь «${name}»`, access[0], S.org); }
}
function profForm(p) {
  return `<div class="field"><label for="f-name">Название профиля</label><input class="input" id="f-name" name="name" required value="${esc(p.name)}"></div>
    <div class="field"><span class="lbl">Права</span><div class="checks">${RIGHTS.map(([k, l]) => `<label class="chk"><input type="checkbox" name="r" value="${k}" ${p.rights.includes(k) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>`;
}
function saveProf(fd, p) {
  const name = String(fd.get('name')).trim(), rights = fd.getAll('r');
  if (!name) { toast('Введите название'); return false; }
  if (p) { p.name = name; p.rights = rights; logAct(`Изменён профиль «${name}»`, S.org, S.org); }
  else { D.profiles.push({ id: uid('p'), org: S.org, name, rights }); logAct(`Создан профиль «${name}»`, S.org, S.org); }
}

/* ---------- Навигация по сайту: вводишь слово, получаешь переходы к разделам, местам, позициям, людям ---------- */
let FIND = { list: [], shown: [], on: 0 };
function findIndex() {
  const o = S.org, out = [], add = (label, kind, path, ico_, words, go) => out.push({ label, kind, path, ico: ico_, key: (label + ' ' + kind + ' ' + path + ' ' + (words || '')).toLowerCase(), go });
  PAGES.forEach(([id, l, ic]) => add(l, 'Раздел', '', ic, '', () => { S.page = id; }));
  CTABS.forEach(([id, l, ic]) => add(l, 'Вкладка', 'Управление кассами', ic, '', () => { S.page = 'company'; S.ctab = id; }));
  MTABS.forEach(([id, l]) => add(l, 'Вкладка', 'Управление кассами › Меню', 'menu', '', () => { S.page = 'company'; S.ctab = 'menu'; S.mtab = id; }));
  RTABS.forEach(([id, l, ic]) => add(l, 'Вкладка', 'Отчёты и безопасность', ic, '', () => { S.page = 'reports'; S.rtab = id; }));
  CAT_VIEWS.forEach(([id, l, ic]) => add(l, 'Справочник', 'Справочники', ic, ({ items: 'позиции блюда продукты товары номенклатура', units: 'ед изм кг литр штука', vats: 'ндс налог ставка', packs: 'упаковка банка бутылка', groups: 'группы папки дерево' })[id], () => { S.page = 'catalog'; S.cview = id; }));
  DOC_VIEWS.forEach(([id, l, ic]) => add(l, 'Документ', 'Документы', ic, 'цена цены изменить переоценка', () => { S.page = 'docs'; S.dview = id; }));
  add('Профили прав', 'Вкладка', 'Пользователи', 'users', 'роли доступ права', () => { S.page = 'users'; S.uTab = 'profiles'; });
  add('Сменить тему', 'Действие', 'Светлая и тёмная', 'sun', 'светлая тёмная оформление', () => A.theme());
  D.orgs.forEach(x => add(x.name, 'Организация', '', 'home', 'предприятие', () => { S.org = x.id; S.node = null; S.opened = {}; S.page = 'company'; }));
  D.nodes.filter(n => n.org === o).forEach(n => add(n.name, TYPE_LABEL[n.type], chain(n.id).slice(0, -1).map(nameOf).join(' › '), ICON_OF[n.type], n.type === 'kassa' ? 'касса кассы' : '', () => { S.page = S.page === 'reports' ? 'reports' : 'company'; S.node = n.id; }));
  D.cat.filter(c => c.org === o && !c.archived).forEach(c => add(c.name, catTypeName(c.type), 'Справочники › Каталог', 'list', (c.barcodes || []).join(' '), () => { S.page = 'catalog'; S.cview = 'items'; S.cq = c.name; S.ctype = ''; S.cgrp = ''; }));
  D.combos.filter(c => (menuById(c.menu) || {}).org === o).forEach(c => add(c.name, 'Комплекс', menuById(c.menu).name, 'combo', 'бизнес-ланч', () => { S.page = 'company'; S.ctab = 'menu'; S.mtab = 'combo'; S.node = null; S.menu = c.menu; }));
  D.hk.filter(m => (menuById(m.menu) || {}).org === o).forEach(m => add(m.name, 'Режим касс', menuById(m.menu).name + ' › Горячие клавиши', 'menu', 'кнопки', () => { S.page = 'company'; S.ctab = 'menu'; S.mtab = 'keys'; S.node = null; S.menu = m.menu; S.hkMode = m.id; S.hkPath = []; }));
  D.users.filter(u => u.org === o).forEach(u => add(u.name, 'Пользователь', '', 'users', 'кассир сотрудник', () => { S.page = 'users'; S.uTab = 'users'; }));
  D.templates.filter(t => t.org === o).forEach(t => add(t.name, 'Шаблон кассы', '', 'tpl', '', () => { S.page = 'company'; S.ctab = 'tpls'; }));
  return out;
}
function findShow() {
  const q = ($('#find-q') || {}).value || '', ts = q.toLowerCase().split(/\s+/).filter(Boolean);
  const sc = e => { const l = e.label.toLowerCase(); return (l === ts.join(' ') ? 0 : l.startsWith(ts[0]) ? 1 : l.includes(ts[0]) ? 2 : 3); };
  FIND.shown = (ts.length ? FIND.list.filter(e => ts.every(t => e.key.includes(t))).sort((a, b) => sc(a) - sc(b)) : FIND.list.filter(e => e.kind === 'Раздел')).slice(0, 12);
  FIND.on = 0; findPaint();
}
function findPaint() {
  const box = $('#find-res'); if (!box) return;
  box.innerHTML = FIND.shown.length ? FIND.shown.map((e, i) => `<button class="fr ${i === FIND.on ? 'on' : ''}" type="button" data-act="find-go" data-i="${i}"><span class="fi">${ico(e.ico)}</span><span class="ft"><b>${esc(e.label)}</b>${e.path ? `<em>${esc(e.path)}</em>` : ''}</span><span class="tag n">${esc(e.kind)}</span></button>`).join('') : '<div class="empty">Ничего не найдено. Попробуйте другое слово.</div>';
  const cur = box.querySelector('.fr.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
}
function openFind() {
  S.orgOpen = false; FIND.list = findIndex();
  $('#modal').innerHTML = `<div class="veil find"><div class="modal fbox" role="dialog" aria-modal="true" aria-label="Навигация по сайту">
    <div class="fq">${ico('search')}<input class="input" id="find-q" type="search" placeholder="Что найти? Раздел, касса, блюдо, человек" aria-label="Навигация по сайту" autocomplete="off"><button class="ibtn" data-act="mclose" aria-label="Закрыть">${ico('close')}</button></div>
    <div class="fres" id="find-res"></div>
    <div class="ffoot"><span><kbd>↑</kbd><kbd>↓</kbd> выбрать</span><span><kbd>Enter</kbd> перейти</span><span><kbd>Esc</kbd> закрыть</span></div></div></div>`;
  mSave = null; findShow(); $('#find-q').focus();
}
function findGo(e) { closeModal(); e.go(); render(); }

/* ---------- события ---------- */
document.addEventListener('click', e => {
  if (e.target.classList.contains('veil')) { closeModal(); return; }
  if (S.hkPop && !e.target.closest('.hkpop,[data-pop]')) { S.hkPop = null; if (!e.target.closest('[data-act]')) render(); }
  if (S.profOpen && !e.target.closest('.me')) { S.profOpen = false; render(); }
  if (S.menuDd && !e.target.closest('.mdd')) { S.menuDd = false; render(); }
  if (S.calOpen && !e.target.closest('.calw')) { S.calOpen = false; S.calA = ''; render(); }
  if (S.orgOpen && !e.target.closest('.flyout') && !e.target.closest('[data-act="orgmenu"]')) { S.orgOpen = false; render(); }
  const el = e.target.closest('[data-act]');
  if (el) { runAct(el.dataset.act, el); return; }
  /* нажатие на строку таблицы: выделить; Shift — диапазон, Ctrl — добавить; на телефоне сразу открыть */
  const tr = e.target.closest('tr[data-row]');
  if (!tr || e.target.closest('button,input,label,select,a')) return;
  if (matchMedia('(hover:none)').matches && !e.shiftKey) runAct(tr.dataset.dbl, tr); else rowPick(tr, e);
});
/* двойной щелчок по строке открывает правку */
document.addEventListener('dblclick', e => {
  const tr = e.target.closest('tr[data-dbl]');
  if (tr && !e.target.closest('button,input,label,select,a')) runAct(tr.dataset.dbl, tr);
});
function runAct(name, el) {
  if (!A[name]) return;
  if (!RO()) { A[name](el); return; }
  /* только просмотр: действие может открыть окно или перейти, но данные менять не вправе; если изменило, откатываем */
  const snap = JSON.stringify(D); A[name](el);
  if (JSON.stringify(D) !== snap) { D = JSON.parse(snap); save(); render(); toast('Только просмотр: правка этого раздела вам не разрешена'); }
}
/* пока выбрана первая дата, период тянется за курсором */
document.addEventListener('mouseover', e => {
  const d = e.target.closest && e.target.closest('.cal .cd'); if (!S.calA || !d) return;
  const [lo, hi] = [S.calA, d.dataset.id].sort();
  document.querySelectorAll('.cal .cd').forEach(x => { const id = x.dataset.id; x.classList.toggle('mid', id > lo && id < hi); x.classList.toggle('s', id === lo && lo !== hi); x.classList.toggle('e', id === hi && lo !== hi); });
});
/* переоценка: Shift+щелчок отмечает диапазон, Ctrl+A — все найденные (не в поле ввода) */
let RS_SHIFT = false;
document.addEventListener('click', e => { RS_SHIFT = e.shiftKey; }, true);
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.code !== 'KeyA' || !$('.rslist [data-act="rs-pick"]') || (e.target.matches && e.target.matches('input:not([type=checkbox]),select,textarea'))) return;
  e.preventDefault(); e.stopPropagation(); A['rs-all']();
}, true);
/* фото позиции: уменьшаем до 240 px по длинной стороне и храним как JPEG прямо в данных */
document.addEventListener('change', e => {
  if (e.target.dataset.phm) { PH.forEach((p, i) => p.main = i === +e.target.dataset.phm ? 1 : 0); return; }
  if (!e.target.matches('[data-photo]')) return;
  [...e.target.files].forEach(phLoad); e.target.value = '';
});
function phLoad(f) {
  const img = new Image(), url = URL.createObjectURL(f);
  img.onload = () => {
    const k = Math.min(1, 240 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const data = cv.toDataURL('image/jpeg', 0.8); URL.revokeObjectURL(url);
    PH.push({ src: data, main: PH.some(p => p.main) ? 0 : 1 }); phDraw();
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Не удалось открыть изображение: ' + f.name); };
  img.src = url;
}
document.addEventListener('change', e => {
  const k = e.target.dataset.chg; if (!k || RENDERING) return;
  if (k === 'cq') { cqRun(e.target.value); return; }
  S[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  render();
});
/* ручная цена в переоценке: запоминаем без перерисовки, чтобы курсор оставался в поле */
document.addEventListener('input', e => { const id = e.target.dataset && e.target.dataset.rsv; if (id && S.rsd) S.rsd.vals[id] = e.target.value; if (e.target.dataset && e.target.dataset.rsc && S.rsd) S.rsd.cm = e.target.value; });
document.addEventListener('change', e => {
  const k = e.target.dataset.rsd; if (!k || !S.rsd) return;
  S.rsd[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; RS_KEEP = true; render();
});
document.addEventListener('change', e => { if (e.target.closest && e.target.closest('.pklist')) pkFilter(); if (e.target.id === 'menu-pt') A['menu-pt'](e.target); });
document.addEventListener('submit', e => { if (e.target.id === 'mform') { e.preventDefault(); submitModal(); } });
/* поиск каталога ищет с первой буквы, на каждую следующую уточняет; курсор остаётся в поле */
let CQ_T = 0;
const cqRun = v => { clearTimeout(CQ_T); if (v === (S.cq || '')) return; S.cq = v; S.cpage = 0; render(); const f = $('[data-chg="cq"]'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } };
const cqReset = el => cqRun(el.value);
document.addEventListener('input', e => { if (e.target.matches && e.target.matches('[data-chg="cq"]')) { const v = e.target.value; clearTimeout(CQ_T); CQ_T = setTimeout(() => cqRun(v), v ? 120 : 0); } if (e.target.id === 'pk-q') pkFilter(); if (e.target.id === 'find-q') findShow(); if (e.target.matches('textarea.input')) grow(e.target); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openFind(); return; }
  if ($('#find-q')) {
    const n = FIND.shown.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { FIND.on = (FIND.on + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; findPaint(); } return; }
    if (e.key === 'Enter') { e.preventDefault(); if (FIND.shown[FIND.on]) findGo(FIND.shown[FIND.on]); return; }
  }
  if (!$('#modal').firstChild && !$('#find-q') && !hkOn() && !S.profOpen && !S.menuDd && !S.calOpen && !S.orgOpen && !(e.target.matches && e.target.matches('input,textarea,select,[contenteditable]')) && gridKey(e)) { e.preventDefault(); return; }
  if (e.key === 'Escape') { if ($('#modal').firstChild) closeModal(); else if (S.profOpen) { S.profOpen = false; render(); } else if (S.menuDd) { S.menuDd = false; render(); } else if (S.calOpen) { S.calOpen = false; S.calA = ''; render(); } else if (S.orgOpen) { S.orgOpen = false; render(); } else if (hkOn()) { if (S.hkPop) { S.hkPop = null; render(); } else A['hk-exit'](); } }
  if (e.key === 'Escape' && e.target.matches && e.target.matches('[data-chg="cq"]') && e.target.value) { e.preventDefault(); e.target.value = ''; cqReset(e.target); return; }
  if (e.key === 'Enter' && e.target.id === 'pk-q') { e.preventDefault(); return; } /* поиск в окне блюд: Enter не отправляет форму */
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.hkt[role=button]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === 'Enter' && $('#mform') && e.target.matches('#mform input:not([type=checkbox])')) { e.preventDefault(); if (e.target.id === 'f-bcnew') A['bc-add'](); else submitModal(); }
});

D.resched.forEach(r => { if (!r.draft && !r.done && !D.prices.some(x => x.doc === r.id)) postResched(r); }); /* проведённые документы, у которых в таблице цен записей ещё нет */
dueResched(); /* демо: сервера нет, поэтому сроки проверяет сама страница, при входе и раз в минуту */
setInterval(dueResched, 60000);
render();

/* подсказки data-tip: у значков сразу, у кнопок и полей с текстом через 2 секунды; один элемент в body, поверх всего */
{
  let T = null, tipEl = null, cur = null;
  const hide = () => { clearTimeout(T); cur = null; if (tipEl) tipEl.remove(); tipEl = null; };
  const show = el => {
    if (!el.isConnected || !el.matches(':hover') || (document.querySelector('.hkpop') && !el.closest('.hkpop'))) return;
    tipEl = document.createElement('div'); tipEl.id = 'tip'; tipEl.setAttribute('role', 'tooltip'); tipEl.textContent = el.dataset.tip; document.body.appendChild(tipEl);
    const r = el.getBoundingClientRect(), w = tipEl.offsetWidth, h = tipEl.offsetHeight, W = innerWidth, H = innerHeight;
    let x = Math.min(Math.max(8, r.left), W - w - 8), y = r.bottom + 6; if (y + h > H - 8) y = Math.max(8, r.top - h - 6);
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  };
  document.addEventListener('mouseover', e => {
    if (!e.target.closest) return; let el = e.target.closest('[data-tip],[title]:not([title=""])'); if (el && !el.dataset.tip && el.getAttribute('title')) { el.dataset.tip = el.getAttribute('title'); el.removeAttribute('title'); } if (el === cur) return;
    hide(); if (!el || !matchMedia('(hover:hover)').matches) return; cur = el;
    const icon = !el.textContent.trim() || el.matches('.qh,.ck');
    T = setTimeout(() => show(el), icon ? 0 : 2000);
  });
  ['mousedown', 'keydown', 'wheel', 'scroll', 'blur'].forEach(t => addEventListener(t, hide, true));
}
