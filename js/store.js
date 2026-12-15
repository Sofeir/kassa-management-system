'use strict';
/* Тестовое хранилище «ASOFT Управление»: всё лежит в localStorage браузера.
   Настоящие данные придут из центральной БД (PostgreSQL, делает Ваня). Здесь только то, что нужно показать интерфейс.

   Структура: организация (org) → подразделение (unit) → столовая (hall, группа касс) → касса (kassa).
   Меню (menus) — самостоятельные объекты: «Меню №1», «Меню №2». К меню привязаны места (nodes): организация, подразделение,
   столовая или одна касса. Касса получает ближайшее меню вверх по структуре от неё самой. У меню свои позиции (items),
   комплексы (combos) и режимы горячих клавиш (hk): поле menu указывает на меню. */

const STORE_KEY = 'asoft-mgr-v2';
let ME = 'Ирина'; /* имя того, от чьего лица сейчас работает сайт (меняется переключателем в шапке) */

const SECTIONS = ['Завтраки', 'Первые блюда', 'Вторые блюда', 'Гарниры', 'Салаты', 'Закуски', 'Выпечка', 'Кондитерские изделия', 'Напитки', 'Хлеб', 'Буфет', 'Прочее'];
/* Блюда из меню кассы (seed.js кассы): название, цена, единица, раздел. Комплексы заведены отдельно (combos). */
const POS_DISHES = [
  ["Каша овсяная молочная 250г",70,'порция','Завтраки'],
  ["Каша рисовая молочная 250г",70,'порция','Завтраки'],
  ["Омлет натуральный 180г",95,'порция','Завтраки'],
  ["Сырники со сметаной 150г",130,'порция','Завтраки'],
  ["Запеканка творожная 150г",110,'порция','Завтраки'],
  ["Яйцо варёное",25,'шт','Завтраки'],
  ["Блины с творогом 2 шт",120,'порция','Завтраки'],
  ["Каша гречневая с маслом 200г",65,'порция','Завтраки'],
  ["Щи из свежей капусты 300мл",120,'порция','Первые блюда'],
  ["Солянка мясная 300мл",175,'порция','Первые блюда'],
  ["Рассольник 300мл",125,'порция','Первые блюда'],
  ["Суп гороховый с копчёностями 300мл",135,'порция','Первые блюда'],
  ["Суп овощной постный 300мл",105,'порция','Первые блюда'],
  ["Уха по-домашнему 300мл",165,'порция','Первые блюда'],
  ["Котлета куриная паровая с тыквой 250г",250,'порция','Вторые блюда'],
  ["Бефстроганов из говядины 150г",265,'порция','Вторые блюда'],
  ["Гуляш из говядины 150г",240,'порция','Вторые блюда'],
  ["Печень тушёная в сметане 150г",195,'порция','Вторые блюда'],
  ["Рыба запечённая 150г",235,'порция','Вторые блюда'],
  ["Куриная отбивная 120г",215,'порция','Вторые блюда'],
  ["Тефтели в томатном соусе 150г",185,'порция','Вторые блюда'],
  ["Плов с говядиной 250г",230,'порция','Вторые блюда'],
  ["Голубцы ленивые 200г",190,'порция','Вторые блюда'],
  ["Жаркое по-домашнему 250г",245,'порция','Вторые блюда'],
  ["Курица гриль 1/4",210,'порция','Вторые блюда'],
  ["Картофель отварной с укропом 200г",70,'порция','Гарниры'],
  ["Картофель фри 150г",110,'порция','Гарниры'],
  ["Рис припущенный 200г",70,'порция','Гарниры'],
  ["Макароны отварные 200г",65,'порция','Гарниры'],
  ["Овощи на пару 180г",95,'порция','Гарниры'],
  ["Капуста тушёная 200г",80,'порция','Гарниры'],
  ["Салат Ассорти овощное 150г",150,'порция','Салаты'],
  ["Салат Оливье 150г",130,'порция','Салаты'],
  ["Цезарь с курицей 180г",195,'порция','Салаты'],
  ["Греческий салат 150г",165,'порция','Салаты'],
  ["Селёдка под шубой 150г",140,'порция','Салаты'],
  ["Морковь по-корейски 100г",85,'порция','Салаты'],
  ["Салат Оленька",500,'кг','Салаты'],
  ["Салат Айсберг с огурцом и перцем",900,'кг','Салаты'],
  ["Салат Айсберг с помидором и тунцом",1200,'кг','Салаты'],
  ["Салат Ак Идель",900,'кг','Салаты'],
  ["Салат Аджика",400,'кг','Салаты'],
  ["Конвертик с ветчиной и морковью 120г",120,'порция','Закуски'],
  ["Профитроль с салатом Бостон 30г",100,'шт','Закуски'],
  ["Рулет из лаваша с курицей 150г",155,'порция','Закуски'],
  ["Брускета с томатом 80г",95,'шт','Закуски'],
  ["Сырная тарелка 100г",210,'порция','Закуски'],
  ["Икра кабачковая 100г",60,'порция','Закуски'],
  ["Красная булочка с сахарной посыпкой, с маком и малиновым джемом",65,'шт','Выпечка'],
  ["Беляш по-уральски 105г",55,'шт','Выпечка'],
  ["Беляш с мясом 100г",65,'шт','Выпечка'],
  ["Вак балеш с картофелем и мясом 100г",75,'шт','Выпечка'],
  ["Слойка дрожжевая с яблоком 75г",60,'шт','Выпечка'],
  ["Хачапури с сыром 120г",90,'шт','Выпечка'],
  ["Самса с курицей по-узбекски 95г",75,'шт','Выпечка'],
  ["Сосиска в тесте с сыром 130г",75,'шт','Выпечка'],
  ["Сосиска в тесте 105г",65,'шт','Выпечка'],
  ["Чебурек с мясом жареный 100г",80,'шт','Выпечка'],
  ["Пирожок с картофелем 90г",45,'шт','Выпечка'],
  ["Ляуш с ягодами 100г",80,'шт','Выпечка'],
  ["Турбинка 100г",55,'шт','Кондитерские изделия'],
  ["Коржик молочный 75г",35,'шт','Кондитерские изделия'],
  ["Трубочка вафельная со сгущёнкой 80г",80,'шт','Кондитерские изделия'],
  ["Песочник глазированный 70г",50,'шт','Кондитерские изделия'],
  ["Лакомка песочная 100г",70,'шт','Кондитерские изделия'],
  ["Пирог к чаю 130г",85,'шт','Кондитерские изделия'],
  ["Сметанник 90г",50,'шт','Кондитерские изделия'],
  ["Пряник Берёзка 100г",50,'шт','Кондитерские изделия'],
  ["Пирожное с кокосом 100г",70,'шт','Кондитерские изделия'],
  ["Кекс творожный 90г",55,'шт','Кондитерские изделия'],
  ["Круассан с шоколадом 80г",95,'шт','Кондитерские изделия'],
  ["Чай зелёный 200мл",30,'шт','Напитки'],
  ["Кофе растворимый 200мл",55,'шт','Напитки'],
  ["Капучино 300мл",125,'шт','Напитки'],
  ["Морс клюквенный 250мл",60,'шт','Напитки'],
  ["Кисель ягодный 250мл",45,'шт','Напитки'],
  ["Вода минеральная 0,5л",55,'шт','Напитки'],
  ["Сок в ассортименте 0,2л",45,'шт','Напитки'],
  ["Молоко 0,2л",40,'шт','Напитки'],
  ["Хлеб пшеничный",8,'шт','Хлеб'],
  ["Батон нарезной",12,'шт','Хлеб'],
  ["Лаваш тонкий",20,'шт','Хлеб'],
  ["Шоколад молочный 90г",120,'шт','Буфет'],
  ["Батончик злаковый 40г",65,'шт','Буфет'],
  ["Печенье овсяное 100г",55,'шт','Буфет'],
  ["Йогурт питьевой 0,2л",70,'шт','Буфет'],
  ["Чипсы 50г",95,'шт','Буфет'],
  ["Жевательная резинка",45,'шт','Буфет'],
  ["Пакет-майка",6,'шт','Буфет'],
  ["Приборы одноразовые",5,'шт','Буфет'],
];
const RIGHTS = [
  ['sale', 'Продажа'], ['refund', 'Возврат'], ['discount', 'Скидка'], ['cancel', 'Отмена чека'],
  ['correction', 'Коррекция'], ['shift', 'Открытие и закрытие смены'], ['xz', 'X- и Z-отчёты'],
  ['cashio', 'Внесение и изъятие'], ['price', 'Изменение цены в чеке'], ['settings', 'Настройки кассы'],
];
const KKT_MODELS = ['АТОЛ 30Ф', 'АТОЛ 91Ф', 'Штрих-М', 'Эвотор 7.3'];
const ACQ_MODELS = ['Сбер PAX S300', 'Т-Банк эквайринг', 'Без терминала'];
const CONNS = ['USB', 'COM', 'LAN', 'Wi-Fi'];

let D = null;

/* ---------- начальные данные ---------- */
function seedData() {
  const nodes = [];
  const unit = (id, org, name) => nodes.push({ id, org, parent: org, type: 'unit', name });
  const hall = (id, org, parent, name) => nodes.push({ id, org, parent, type: 'hall', name });
  const kassa = (id, org, parent, n, last, fnTill) => nodes.push({
    id, org, parent, type: 'kassa', name: 'Касса №' + n, last,
    eq: {
      kkt: { model: KKT_MODELS[n % 4], fn: String(9960440300000000 + n * 7331), fnTill, conn: 'USB', ip: '' },
      acq: { model: ACQ_MODELS[n % 2], conn: 'LAN' },
      printer: { model: 'Чековый принтер 80 мм', conn: 'USB' },
      scale: { on: n % 3 === 0, model: 'CAS AP-M', conn: 'COM' },
      display: { on: n % 2 === 0, conn: 'USB' },
      sbp: n !== 5,
    },
  });

  unit('u_ser', 'o1', 'Серов');
  hall('h_s1', 'o1', 'u_ser', 'Столовая 1');
  hall('h_buf', 'o1', 'u_ser', 'Буфет');
  kassa('k1', 'o1', 'h_s1', 1, 2, '2027-04-12');
  kassa('k3', 'o1', 'h_s1', 3, 5, '2027-02-03');
  kassa('k2', 'o1', 'h_buf', 2, 1, '2027-05-20');

  unit('u_kr', 'o1', 'Красноуральск');
  hall('h_kr', 'o1', 'u_kr', 'Столовая');
  kassa('k4', 'o1', 'h_kr', 4, 3, '2026-12-02');
  kassa('k5', 'o1', 'h_kr', 5, 7, '2027-06-01');

  unit('u_alt', 'o1', 'Алтай');
  hall('h_a1', 'o1', 'u_alt', 'Столовая 1');
  hall('h_a2', 'o1', 'u_alt', 'Столовая 2');
  kassa('k6', 'o1', 'h_a1', 6, 4, '2027-01-18');
  kassa('k7', 'o1', 'h_a1', 7, 9, '2026-11-19');
  kassa('k8', 'o1', 'h_a2', 8, 180, '2027-03-30');

  unit('u_pm', 'o1', 'Подмосковье');
  hall('h_pm', 'o1', 'u_pm', 'Столовая');
  kassa('k9', 'o1', 'h_pm', 9, 6, '2027-08-09');
  kassa('k10', 'o1', 'h_pm', 10, 1500, '2027-02-21');

  unit('u_ek', 'o2', 'Екатеринбург');
  hall('h_cafe', 'o2', 'u_ek', 'Кафе');
  kassa('k11', 'o2', 'h_cafe', 1, 4, '2027-07-07');

  // справочник: у каждой позиции меню есть карточка в справочнике своей организации
  const cat = [], items = [];
  const dish = (id, org, name, price, extra = {}) => { const c = { id: 'c' + id, org, type: 'dish', name, print: '', unit: 'порция', vat: 'Без НДС', price, barcodes: [], photo: '', ...extra }; cat.push(c); return c; };
  const onMenu = (id, scope, section) => items.push({ id: 'i' + id, scope, cat: 'c' + id, coef: 1, section, price: null });
  [[1, 'o1', 'Борщ с говядиной 300мл', 145, 'Первые блюда'], [2, 'o1', 'Суп-лапша куриная 300мл', 130, 'Первые блюда'], [3, 'o1', 'Котлета домашняя 100г', 130, 'Вторые блюда'],
    [4, 'o1', 'Греча отварная 200г', 70, 'Гарниры'], [5, 'o1', 'Картофельное пюре 200г', 75, 'Гарниры'], [6, 'o1', 'Винегрет 150г', 95, 'Салаты'],
    [7, 'o1', 'Компот из сухофруктов 250мл', 45, 'Напитки'], [8, 'o1', 'Чай чёрный 200мл', 30, 'Напитки'], [9, 'o1', 'Хлеб ржаной', 8, 'Хлеб', { barcodes: ['4600000000019'] }],
    [10, 'u_ser', 'Пирожок с капустой 90г', 45, 'Выпечка'], [11, 'u_ser', 'Булочка с корицей и глазурью 150г', 100, 'Кондитерские изделия'], [12, 'h_buf', 'Кофе зерновой 200мл', 95, 'Напитки'],
    [13, 'o2', 'Салат «Цезарь»', 290, 'Салаты'], [14, 'o2', 'Паста карбонара', 380, 'Вторые блюда'],
  ].forEach(([id, scope, name, price, section, extra]) => {
    const org = scope === 'o2' ? 'o2' : 'o1';
    dish(id, org, name, price, extra); onMenu(id, scope, section);
  });
  POS_DISHES.forEach(([name, price, unit, section], i) => { const id = 100 + i; dish(id, 'o1', name, price, { unit }); onMenu(id, 'o1', section); });
  const byName = n => cat.find(c => c.name === n).id, ofSec = s => items.filter(i => i.scope === 'o1' && i.section === s).map(i => i.cat);
  const stuff = (id, org, type, name, unit, price, extra = {}) => cat.push({ id, org, type, name, print: '', unit, vat: '20%', price, barcodes: [], photo: '', ...extra });
  stuff('cp1', 'o1', 'product', 'Картофель', 'кг', 45); stuff('cp2', 'o1', 'product', 'Говядина', 'кг', 520);
  stuff('cp3', 'o1', 'product', 'Мука пшеничная', 'кг', 60, { barcodes: ['4607000000011'] });
  stuff('cp4', 'o1', 'product', 'Водка 0,5 л', 'л', 800, { print: 'Водка «Урал» 0,5 л', barcodes: ['4607000000028', '4607000000035'] });
  stuff('cs1', 'o1', 'semi', 'Тесто дрожжевое', 'кг', 90);

  const over = [
    { scope: 'h_buf', item: 'i8', price: 25 },
    { scope: 'h_buf', item: 'i1', hidden: true },
    { scope: 'u_alt', item: 'i3', price: 95 },
  ];

  const profiles = [
    { id: 'p1', org: 'o1', name: 'Кассир', rights: ['sale', 'shift', 'cashio'] },
    { id: 'p2', org: 'o1', name: 'Старший кассир', rights: ['sale', 'refund', 'discount', 'cancel', 'shift', 'xz', 'cashio', 'price'] },
    { id: 'p3', org: 'o1', name: 'Администратор', rights: RIGHTS.map(r => r[0]) },
    { id: 'p4', org: 'o2', name: 'Кассир', rights: ['sale', 'shift'] },
  ];
  const users = [
    { id: 'us1', org: 'o1', name: 'Иванова Анна', pin: '1201', profile: 'p2', access: ['h_s1', 'h_buf'] },
    { id: 'us2', org: 'o1', name: 'Петров Андрей', pin: '3344', profile: 'p1', access: ['h_kr'] },
    { id: 'us3', org: 'o1', name: 'Смирнова Ольга', pin: '5610', profile: 'p1', access: ['u_alt'] },
    { id: 'us4', org: 'o1', name: 'Козлов Дмитрий', pin: '9000', profile: 'p3', access: ['u_ser', 'u_pm'] },
    { id: 'us5', org: 'o1', name: 'Никитина Елена', pin: '7788', profile: 'p1', access: ['h_s1'] },
  ];

  const now = Date.now(), m = 60000;
  const log = [
    { t: now - 12 * m, who: ME, act: 'Цена «Чай» → 25 ₽', scope: 'h_buf', org: 'o1' },
    { t: now - 95 * m, who: ME, act: 'Добавлен пользователь «Петров Андрей»', scope: 'h_kr', org: 'o1' },
    { t: now - 5 * 60 * m, who: 'Сергей', act: 'Цена «Котлета домашняя» → 95 ₽', scope: 'u_alt', org: 'o1' },
    { t: now - 26 * 60 * m, who: ME, act: 'Позиция «Борщ» скрыта', scope: 'h_buf', org: 'o1' },
    { t: now - 30 * 60 * m, who: 'Сергей', act: 'Касса №10: сменён терминал эквайринга', scope: 'k10', org: 'o1' },
    { t: now - 50 * 60 * m, who: ME, act: 'Создана столовая «Буфет»', scope: 'h_buf', org: 'o1' },
  ];

  // шаблон рабочего места: настройки, общие для касс (без номера ФН, срока ФН и IP: они у каждой кассы свои)
  const templates = [
    { id: 't1', org: 'o1', name: 'Касса столовой: АТОЛ + Т-Банк', eq: tplEq(nodes.find(n => n.id === 'k1').eq), from: 'k1' },
    { id: 't2', org: 'o1', name: 'Буфет без весов', eq: tplEq(nodes.find(n => n.id === 'k2').eq), from: 'k2' },
  ];
  nodes.find(n => n.id === 'k1').tpl = 't1';
  nodes.find(n => n.id === 'k2').tpl = 't2';

  // комплекс: группы блюд из справочника, правило выбора в каждой (ровно N / не меньше / не больше) и одна цена на весь комплекс
  const ids = (...n) => n.map(byName);
  const combo = (id, name, price, groups) => ({ id, scope: 'o1', name, price, groups: groups.map(([g, rule, n, ...c], i) => ({ id: id + 'g' + i, name: g, rule, n, cats: ids(...c) })) });
  const combos = [
    combo('cb1', 'Бизнес-ланч', 390, [
      ['Первое', 'exact', 1, 'Солянка мясная 300мл', 'Борщ с говядиной 300мл', 'Уха по-домашнему 300мл'],
      ['Второе', 'exact', 1, 'Бефстроганов из говядины 150г', 'Печень тушёная в сметане 150г', 'Жаркое по-домашнему 250г'],
      ['Гарнир', 'exact', 1, 'Картофельное пюре 200г', 'Греча отварная 200г', 'Рис припущенный 200г'],
      ['Салат', 'exact', 1, 'Цезарь с курицей 180г', 'Греческий салат 150г'],
      ['Напиток', 'max', 1, 'Капучино 300мл', 'Кофе зерновой 200мл', 'Чай чёрный 200мл']]),
    combo('cb2', 'Комплексный обед № 1', 285, [
      ['Первое', 'exact', 1, 'Борщ с говядиной 300мл', 'Щи из свежей капусты 300мл'],
      ['Второе', 'exact', 1, 'Котлета домашняя 100г', 'Гуляш из говядины 150г'],
      ['Гарнир', 'exact', 1, 'Картофельное пюре 200г', 'Греча отварная 200г'],
      ['Салат', 'exact', 1, 'Винегрет 150г', 'Салат Оливье 150г'],
      ['Хлеб', 'max', 1, 'Хлеб ржаной', 'Хлеб пшеничный'],
      ['Напиток', 'exact', 1, 'Компот из сухофруктов 250мл']]),
    combo('cb3', 'Комплексный обед № 2', 320, [
      ['Первое', 'exact', 1, 'Солянка мясная 300мл', 'Суп-лапша куриная 300мл', 'Рассольник 300мл'],
      ['Второе', 'exact', 1, 'Плов с говядиной 250г', 'Тефтели в томатном соусе 150г', 'Куриная отбивная 120г'],
      ['Салат', 'exact', 1, 'Греческий салат 150г', 'Морковь по-корейски 100г'],
      ['Напиток', 'max', 1, 'Чай чёрный 200мл', 'Чай зелёный 200мл', 'Компот из сухофруктов 250мл']]),
    combo('cb4', 'Детский обед', 210, [
      ['Первое', 'exact', 1, 'Суп-лапша куриная 300мл'],
      ['Второе', 'exact', 1, 'Котлета куриная паровая с тыквой 250г'],
      ['Гарнир', 'exact', 1, 'Макароны отварные 200г', 'Картофельное пюре 200г'],
      ['Напиток', 'exact', 1, 'Кисель ягодный 250мл', 'Молоко 0,2л']]),
  ];
  const resched = []; // переоценка по расписанию: см. «Справочник» → «Переоценка»

  // режимы горячих клавиш: у режима свои группы кнопок, в группе блюда из справочника
  const hk = [
    { id: 'hk1', scope: 'o1', name: 'Основной', groups: [
      { id: 'hg1', name: 'Первые блюда', items: ofSec('Первые блюда') }, { id: 'hg2', name: 'Вторые блюда', items: ofSec('Вторые блюда') },
      { id: 'hg3', name: 'Гарниры', items: ofSec('Гарниры') }, { id: 'hg4', name: 'Салаты', items: ofSec('Салаты') },
      { id: 'hg5', name: 'Напитки', items: ofSec('Напитки') }, { id: 'hg6', name: 'Хлеб', items: ofSec('Хлеб') },
      { id: 'hg12', name: 'Выпечка', items: ofSec('Выпечка') }] },
    { id: 'hk2', scope: 'o1', name: 'Завтрак', groups: [
      { id: 'hg13', name: 'Завтраки', items: ofSec('Завтраки') }, { id: 'hg7', name: 'К чаю', items: ofSec('Кондитерские изделия') }, { id: 'hg8', name: 'Напитки', items: ofSec('Напитки') }] },
    { id: 'hk3', scope: 'o1', name: 'Обед', groups: [
      { id: 'hg9', name: 'Первые блюда', items: ofSec('Первые блюда') }, { id: 'hg10', name: 'Вторые блюда с гарниром', items: [...ofSec('Вторые блюда'), ...ofSec('Гарниры')] },
      { id: 'hg11', name: 'Напитки', items: ofSec('Напитки') }] },
  ];

  cat.push({ id: 'cs2', org: 'o1', type: 'dish', name: 'Окрошка', print: '', unit: 'порция', vat: 'Без НДС', price: 85, barcodes: [], photo: '', archived: true, hist: true });
  return initDict({ v: 3, orgs: [{ id: 'o1', name: 'Столовая-Урал' }, { id: 'o2', name: 'Урал-Сервис' }], nodes, cat, items, over, combos, hk, resched, profiles, users, log, templates, secOk: {} });
}

/* Справочники: единицы, НДС, фасовка, категории. Поля позиции: group, pack, archived, hist (были продажи или она стояла в меню), nutr (БЖУ), tech (состав, описание). */
const PRODUCT_GROUPS = { cp1: 'Овощи', cp2: 'Мясо', cp3: 'Бакалея', cp4: 'Алкоголь' };
function initDict(d) {
  if (!d.units) d.units = ['порция', 'шт', 'г', 'кг', 'мл', 'л'];
  if (!d.msecs) d.msecs = SECTIONS.slice(); /* группы меню: общий справочник предприятия */
  (d.items || []).forEach(i => { if (i.section && !d.msecs.includes(i.section)) d.msecs.push(i.section); });
  if (!d.msx) d.msx = {}; /* дерево групп меню: название → родитель и код с 300000 */
  d.msecs.forEach(n => { if (!d.msx[n]) d.msx[n] = { parent: '', code: 0 }; });
  d.msecs.forEach(n => { if (!d.msx[n].code) d.msx[n].code = d.msecs.reduce((m, x) => Math.max(m, d.msx[x].code || 0), 299999) + 1; });
  if (!d.vats) d.vats = ['Без НДС', '0%', '10%', '20%'];
  if (!d.pub) d.pub = {}; /* что опубликовано в кассу: по меню — отпечатки меню и горячих клавиш */
  if (!d.ptypes) d.ptypes = d.orgs.map((o, i) => ({ id: 'pt' + (i + 1), org: o.id, name: 'Розничная', note: 'Цена из карточки каталога', base: true }));
  d.cat.forEach(c => { // у позиции могла быть единица или НДС, которых нет в списке
    if (c.unit && !d.units.includes(c.unit)) d.units.push(c.unit);
    if (c.vat && !d.vats.includes(c.vat)) d.vats.push(c.vat);
  });
  if (!d.groups) {
    d.groups = []; d.packs = [];
    const g = (org, name, parent = '') => { const x = { id: 'g' + (d.groups.length + 1), org, name, parent }; d.groups.push(x); return x; };
    const secOf = id => (d.items.find(i => i.cat === id) || {}).section;
    d.orgs.forEach(o => {
      const mine = d.cat.filter(c => c.org === o.id), dishes = g(o.id, 'Блюда'), prods = g(o.id, 'Продукты'), semi = g(o.id, 'Полуфабрикаты'), by = {};
      SECTIONS.forEach(s => { if (mine.some(c => c.type === 'dish' && secOf(c.id) === s)) by[s] = g(o.id, s, dishes.id).id; });
      [...new Set(mine.filter(c => PRODUCT_GROUPS[c.id]).map(c => PRODUCT_GROUPS[c.id]))].forEach(n => { by[n] = g(o.id, n, prods.id).id; });
      mine.forEach(c => { if (c.group === undefined) c.group = c.type === 'semi' ? semi.id : by[PRODUCT_GROUPS[c.id] || secOf(c.id)] || ''; });
    });
    if (d.orgs.some(o => o.id === 'o1')) {
      d.packs.push({ id: 'pk1', org: 'o1', name: 'Банка 300 г', qty: 300, unit: 'г' }, { id: 'pk2', org: 'o1', name: 'Бутылка 0,5 л', qty: 0.5, unit: 'л' });
      const v = d.cat.find(c => c.id === 'cp4'); if (v && v.pack === undefined) v.pack = 'pk2';
    }
  }
  d.cat.forEach(c => {
    if (c.group === undefined) c.group = '';
    if (c.pack === undefined) c.pack = '';
    if (c.archived === undefined) c.archived = false;
    if (c.hist === undefined) c.hist = d.items.some(i => i.cat === c.id);
    if (!c.nutr) c.nutr = { p: '', f: '', c: '', kcal: '' };
    if (!c.tech) c.tech = { comp: '', desc: '' };
    if (!c.prices) c.prices = {};
  });
  // цены лежат в отдельной таблице d.prices: организация, вид цен, позиция, с какого момента, цена, документ. Старые цены переносим один раз
  if (!d.prices) {
    d.prices = []; const rid = () => 'pr' + Math.random().toString(36).slice(2, 8), T0 = '2000-01-01T00:00';
    const add = (org, pt, cat, at, price, doc) => d.prices.push({ id: rid(), org, pt, cat, at, price, doc: doc || null });
    d.cat.forEach(c => {
      const b = d.ptypes.find(p => p.org === c.org && p.base);
      if (b && c.price != null && c.price !== '') add(c.org, b.id, c.id, T0, +c.price);
      Object.entries(c.prices || {}).forEach(([pt, v]) => { if (v != null && v !== '' && d.ptypes.some(p => p.id === pt)) add(c.org, pt, c.id, T0, +v); });
    });
    const seen = new Set();
    (d.resched || []).filter(r => r.done && r.rows).sort((a, b) => a.at.localeCompare(b.at)).forEach(r => r.rows.forEach(w => {
      const k = w.cat + '|' + r.pt, st = d.prices.find(x => x.cat === w.cat && x.pt === r.pt && x.at === T0);
      if (!seen.has(k)) { seen.add(k); if (st) st.price = w.old; }
      add(r.org, r.pt, w.cat, r.at, w.to, r.id);
    }));
  }
  // код позиции для кассы: число, одно на всё предприятие; старым позициям раздаём по порядку
  let n = d.cat.reduce((m, c) => Math.max(m, +c.code || 0), 0);
  d.cat.forEach(c => { if (!(+c.code > 0)) c.code = ++n; });
  // код группы: с 300000, чтобы не путать с кодами позиций
  let gn = (d.groups || []).reduce((m, g) => Math.max(m, +g.code || 0), 299999);
  (d.groups || []).forEach(g => { if (!(+g.code > 0)) g.code = ++gn; });
  return d;
}

function load() {
  try { D = JSON.parse(localStorage.getItem(STORE_KEY)); } catch (_) { D = null; }
  if (D && D.v === 2) { // позиции меню получили карточки в справочнике: создаём их из старых названий и цен
    D.cat = [];
    for (const it of D.items) {
      const org = isOrg(it.scope) ? it.scope : (nodeById(it.scope) || {}).org;
      const c = { id: uid('c'), org, type: 'dish', name: it.name, print: '', unit: 'порция', vat: 'Без НДС', price: it.price, barcodes: [], photo: '' };
      D.cat.push(c); Object.assign(it, { cat: c.id, coef: 1, price: null }); delete it.name;
    }
    D.v = 3; save();
  }
  if (!D || D.v !== 3) { D = seedData(); save(); }
  if (!D.combos) D.combos = [];
  if (!D.resched) D.resched = [];
  { const n = {}; D.resched.forEach(r => { r.no = r.no || (n[r.org] = (n[r.org] || 0) + 1); }); }
  if (!D.hk) D.hk = seedData().hk;
  initDict(D);
  if (!D.menus) { initMenus(); save(); }
  if (!D.roles) { initRoles(); save(); }
}

/* Старая модель: позиции, комплексы и режимы жили на уровне структуры и наследовались вниз, а правки уровня лежали в over.
   Новая: для каждого такого уровня создаётся меню с уже собранным составом, и привязывается к этому месту. Кассам достаётся то же, что видели раньше. */
function initMenus() {
  if (D.menus) return;
  const old = { items: D.items, over: D.over || [], combos: D.combos, hk: D.hk };
  const scopes = [...new Set([...old.items, ...old.over, ...old.combos, ...old.hk].map(x => x.scope))]
    .filter(sc => isOrg(sc) || nodeById(sc)).sort((a, b) => chain(a).length - chain(b).length);
  D.menus = []; D.items = []; D.combos = []; D.hk = []; delete D.over;
  const count = {};
  for (const sc of scopes) {
    const org = isOrg(sc) ? sc : nodeById(sc).org, ch = chain(sc);
    const m = { id: uid('m'), org, name: 'Меню №' + (count[org] = (count[org] || 0) + 1), nodes: [sc] };
    D.menus.push(m);
    const rows = new Map();
    for (const s of ch) {
      old.items.filter(i => i.scope === s).forEach(i => rows.set(i.id, { ...i }));
      old.over.filter(o => o.scope === s).forEach(o => { const r = rows.get(o.item); if (!r) return; if (o.price != null) r.price = o.price; if (o.hidden != null) r.hidden = o.hidden; });
    }
    rows.forEach(r => { if (!r.hidden) D.items.push({ id: uid('i'), menu: m.id, cat: r.cat, coef: r.coef, section: r.section }); });
    old.combos.filter(c => ch.includes(c.scope)).forEach(c => D.combos.push({ id: uid('cb'), menu: m.id, name: c.name, price: c.price, groups: c.groups.map(g => ({ ...g, id: uid('g'), cats: [...g.cats] })) }));
    const all = old.hk.filter(h => ch.includes(h.scope)), replaced = new Set(all.map(h => h.from));
    all.filter(h => !replaced.has(h.id)).forEach(h => D.hk.push({ id: uid('hk'), menu: m.id, name: h.name, groups: h.groups.map(g => ({ id: uid('hg'), name: g.name, items: [...g.items] })) }));
  }
}
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(D)); } catch (_) {} }
/* Доступ к сайту: роль = область (какие места видны; пусто = вся компания) + уровень на каждом разделе: нет / просмотр / правка */
const SECS = [['overview', 'Обзор'], ['company', 'Управление кассами'], ['catalog', 'Справочники'], ['docs', 'Документы'], ['users', 'Пользователи'], ['reports', 'Отчёты и безопасность']];
const ACCESS = [['none', 'Нет доступа'], ['view', 'Просмотр'], ['edit', 'Просмотр и правка']];
function initRoles() {
  const all = (v) => Object.fromEntries(SECS.map(([id]) => [id, v]));
  D.roles = [
    { id: 'r_adm', name: 'Администратор', admin: true, nodes: [], perms: all('edit') },
    { id: 'r_ser', name: 'Менеджер Серова', admin: false, nodes: ['u_ser'], perms: { ...all('none'), overview: 'view', company: 'edit', catalog: 'view' } },
    { id: 'r_two', name: 'Менеджер Красноуральска и Алтая', admin: false, nodes: ['u_kr', 'u_alt'], perms: { ...all('none'), overview: 'view', company: 'edit', catalog: 'view', reports: 'view' } },
    { id: 'r_acc', name: 'Бухгалтер', admin: false, nodes: [], perms: { ...all('none'), overview: 'view', reports: 'view' } },
  ];
  D.staff = [{ id: 'sf1', name: 'Ирина', role: 'r_adm' }, { id: 'sf2', name: 'Сергей', role: 'r_ser' }, { id: 'sf3', name: 'Марина', role: 'r_two' }, { id: 'sf4', name: 'Ольга', role: 'r_acc' }];
}
function resetData() { D = seedData(); initMenus(); initRoles(); save(); }
const uid = p => p + Math.random().toString(36).slice(2, 8);

/* ---------- справочник: продукты, полуфабрикаты, блюда ---------- */
const CAT_TYPES = [['dish', 'Блюдо'], ['semi', 'Полуфабрикат'], ['product', 'Продукт']];
const catById = id => D.cat.find(c => c.id === id);
const itemName = it => (catById(it.cat) || { name: '—' }).name;
// цена в меню: своя, если задана, иначе цена справочника за единицу × коэффициент (100 г из литра = 0,1)
/* виды цен: основной вид (base) — цена из карточки каталога c.price, у остальных цена в c.prices[вид]; если не задана — как в основном */
const ptsOf = org => D.ptypes.filter(p => p.org === org);
const ptBase = org => ptsOf(org).find(p => p.base) || ptsOf(org)[0];
const ptById = id => D.ptypes.find(p => p.id === id);
/* округление вида цен: шаг от 0,01 до 100 ₽, арифметически или всегда вверх */
const ptRound = (v, p) => { const st = (p && p.round) || 0.01, k = v / st; return Math.round((p && p.rmode === 'up' ? Math.ceil(k - 1e-9) : Math.round(k)) * st * 100) / 100; };
const ptRoundTxt = p => `до ${((p && p.round) || 0.01).toLocaleString('ru-RU')} ₽, ${p && p.rmode === 'up' ? 'вверх' : 'арифм.'}`;
const menuPt = m => (m && ptById(m.pt)) || ptBase(m ? m.org : S.org);
/* таблица цен D.prices: { org, pt (вид цен), cat (позиция), at (с какого момента), price, doc (переоценка или null) }. Цена на момент — последняя запись не позже него */
const PRICE_START = '2000-01-01T00:00';
const priceRec = (cat, pt, at, skip) => { let b = null; for (const r of D.prices) if (r.cat === cat && r.pt === pt && r.at <= at && r.doc !== skip && (!b || r.at >= b.at)) b = r; return b; };
/* нет записи по позиции у этого вида цен — цена 0 (розничные цены не подставляем) */
const catPrice = (c, pt, at = nowLocal(), skip) => {
  if (!c) return 0;
  const p = ptById(pt) || ptBase(c.org); if (!p) return 0;
  const r = priceRec(c.id, p.id, at, skip); return r ? (p.base ? ptRound(r.price, p) : r.price) : 0;
};
/* публикация в кассу: у меню и у горячих клавиш свой отпечаток опубликованного. Отличие от текущего = есть неопубликованные правки */
const hashStr = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return String(h); };
const pubNow = (m, part) => hashStr(JSON.stringify(part === 'hk' ? D.hk.filter(x => x.menu === m.id) : [m.name, m.pt || '', D.items.filter(i => i.menu === m.id), D.combos.filter(c => c.menu === m.id)]));
const pubDirty = (m, part) => { if (!m) return false; if (!D.pub[m.id]) D.pub[m.id] = { menu: pubNow(m, 'menu'), hk: pubNow(m, 'hk') }; return D.pub[m.id][part] !== pubNow(m, part); };
/* цена позиции меню = цена вида цен меню × коэффициент; своей цены у позиции меню нет (старое it.price не читаем) */
const itemPrice = it => Math.round(catPrice(catById(it.cat), (menuPt(D.menus.find(m => m.id === it.menu)) || {}).id) * (it.coef || 1) * 100) / 100;

/* ---------- дерево ---------- */
const isOrg = id => D.orgs.some(o => o.id === id);
const orgById = id => D.orgs.find(o => o.id === id);
const nodeById = id => D.nodes.find(n => n.id === id);
const nameOf = id => (orgById(id) || nodeById(id) || { name: '—' }).name;
const children = id => D.nodes.filter(n => n.parent === id);
function chain(id) { // от организации вниз до узла включительно
  if (isOrg(id)) return [id];
  const n = nodeById(id);
  return n ? chain(n.parent).concat(id) : [];
}
const related = (a, b) => chain(a).includes(b) || chain(b).includes(a);
/* кассы, которые видит текущая роль: отчёты и обзор считают только их */
const mineK = id => kassasUnder(id).filter(k => okNode(k.id));
/* кассы выбранных мест; если ничего не выбрано, все кассы места scope */
function placeKassas(scope, sel) { if (!sel || !sel.length) return mineK(scope); const m = new Map(); sel.forEach(id => mineK(id).forEach(k => m.set(k.id, k))); return [...m.values()]; }
function kassasUnder(id) {
  if (isOrg(id)) return D.nodes.filter(n => n.type === 'kassa' && n.org === id);
  const n = nodeById(id);
  if (!n) return [];
  if (n.type === 'kassa') return [n];
  return children(id).flatMap(c => kassasUnder(c.id));
}
function subtreeIds(id) { return [id].concat(children(id).flatMap(c => subtreeIds(c.id))); }
const hallOf = id => { const n = nodeById(id); return n && n.type === 'kassa' ? n.parent : id; };
const statusOf = k => k.last <= 15 ? 'online' : k.last <= 1440 ? 'late' : 'offline';
const TYPE_LABEL = { org: 'Организация', unit: 'Подразделение', hall: 'Столовая', kassa: 'Касса' };
const typeOf = id => isOrg(id) ? 'org' : (nodeById(id) || {}).type;
function pathNames(id) { return chain(id).map(nameOf); }

/* ---------- меню-объекты ---------- */
const menuById = id => D.menus.find(m => m.id === id);
const byMenuName = (a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true });
// меню места: ближайшая привязка от места вверх по структуре (сама касса, столовая, подразделение, организация)
function menuOf(id) {
  for (const x of chain(id).reverse()) { const m = D.menus.find(m => m.nodes.includes(x)); if (m) return m; }
  return null;
}
const menuKassas = m => D.nodes.filter(k => k.type === 'kassa' && k.org === m.org && menuOf(k.id) === m);
// какие меню видны на месте: меню его касс и меню, которые пока нигде не применены
function menusHere(id) {
  const org = isOrg(id) ? id : nodeById(id).org, used = new Set(kassasUnder(id).map(k => menuOf(k.id)));
  return D.menus.filter(m => m.org === org && (used.has(m) || !menuKassas(m).length)).sort(byMenuName);
}
function menuRows(menuId) {
  return D.items.filter(i => i.menu === menuId).map(item => ({ item, price: itemPrice(item) }))
    .sort((a, b) => D.msecs.indexOf(a.item.section) - D.msecs.indexOf(b.item.section) || itemName(a.item).localeCompare(itemName(b.item), 'ru'));
}
/* позиции «в продаже»: выключенные (off) остаются в меню, но на кассу и горячие клавиши не идут */
const activeRows = menuId => menuRows(menuId).filter(r => !r.item.off);
/* комплексы и режимы горячих клавиш принадлежат своему меню; первый режим в списке включается при входе кассира */
const COMBO_RULES = [['exact', 'ровно'], ['min', 'не меньше'], ['max', 'не больше']];
const ruleText = g => `${(COMBO_RULES.find(r => r[0] === g.rule) || COMBO_RULES[0])[1]} ${g.n}`;
const combosFor = menuId => D.combos.filter(c => c.menu === menuId).sort((a, b) => a.name.localeCompare(b.name, 'ru'));
const hkFor = menuId => D.hk.filter(m => m.menu === menuId);

/* ---------- шаблоны рабочих мест ---------- */
// Что переносит шаблон. Номер ФН, срок ФН и IP-адрес ККТ у каждой кассы свои и не переносятся.
const acqOn = e => e.acq.on !== false && e.acq.model !== 'Без терминала';
function tplEq(e) {
  return { kkt: { model: e.kkt.model, conn: e.kkt.conn }, acq: { model: e.acq.model, conn: e.acq.conn, on: e.acq.on !== false }, printer: { ...e.printer }, scale: { ...e.scale }, display: { ...e.display }, sbp: e.sbp };
}
function applyTpl(k, t) {
  const e = k.eq, s = t.eq;
  Object.assign(e.kkt, s.kkt); Object.assign(e.acq, s.acq); Object.assign(e.printer, s.printer);
  Object.assign(e.scale, s.scale); Object.assign(e.display, s.display); e.sbp = s.sbp;
  k.tpl = t.id;
}
// касса совпадает с шаблоном?
const tplMatch = (k, t) => JSON.stringify(tplEq(k.eq)) === JSON.stringify(tplEq(t.eq));

/* ---------- журнал безопасности ----------
   Касса сама пишет подозрительные действия кассира и присылает их вместе с продажами.
   Здесь события придуманы (стабильно по кассе и дню), чтобы показать интерфейс. */
const SEC_TYPES = {
  remove: ['Удаление из чека', 'w'], cancel: ['Отмена чека', 'b'], refund: ['Возврат', 'b'],
  discount: ['Скидка вручную', 'w'], cashout: ['Изъятие наличных', 'i'], drawer: ['Ящик без продажи', 'b'],
  pin: ['Неверный PIN', 'w'],
};
const SEC_WEIGHTS = [['remove', 34], ['discount', 20], ['refund', 12], ['cancel', 12], ['cashout', 9], ['drawer', 8], ['pin', 5]];
const SPARE_CASHIERS = ['Сидорова Мария', 'Орлов Игорь'];
function cashiersOf(k) {
  const c = chain(k.id);
  const us = D.users.filter(u => u.org === k.org && u.access.some(a => c.includes(a))).map(u => u.name);
  return us.length ? us : SPARE_CASHIERS;
}
function secDay(k, date) {
  const r = rng('sec' + k.id + date), out = [], who = cashiersOf(k);
  const n = Math.floor(r() * r() * 5);
  const mn = menuOf(k.id), menu = mn ? menuRows(mn.id) : [];
  const today = date === ymd(new Date()), nowT = Date.now();
  for (let i = 0; i < n; i++) {
    let x = r() * 100, type = 'remove';
    for (const [t, w] of SEC_WEIGHTS) { if (x < w) { type = t; break; } x -= w; }
    const [y, mo, d] = date.split('-').map(Number);
    const t = new Date(y, mo - 1, d, 8 + Math.floor(r() * 11), Math.floor(r() * 60)).getTime();
    if (today && t > nowT) continue;
    const chk = 100 + Math.floor(r() * 300), base = Math.round((180 + r() * 900) / 10) * 10;
    const e = { id: k.id + date + i, t, org: k.org, kassa: k.id, who: who[Math.floor(r() * who.length)], type, chk: null, sum: null, text: '', hi: false };
    if (type === 'remove') {
const it = menu.length ? menu[Math.floor(r() * menu.length)] : null;
      const q = r() < .8 ? 1 : 2;
      Object.assign(e, { chk, sum: (it ? it.price : 100) * q, text: `«${it ? itemName(it.item) : 'Позиция'}» × ${q} убрано из чека до оплаты` });
      e.hi = r() < .15; if (e.hi) e.text += ', после печати предчека';
    } else if (type === 'cancel') {
      Object.assign(e, { chk, sum: base, text: `Чек на ${2 + Math.floor(r() * 5)} позиции отменён целиком`, hi: base >= 700 });
    } else if (type === 'refund') {
      const pay = r() < .55 ? 'наличными' : 'на карту';
      Object.assign(e, { chk, sum: base, text: `Возврат ${pay} по чеку от ${r() < .7 ? 'этого дня' : 'прошлой смены'}`, hi: pay === 'наличными' && base >= 500 });
    } else if (type === 'discount') {
      const pct = [5, 10, 10, 15, 20, 30][Math.floor(r() * 6)];
      Object.assign(e, { chk, sum: Math.round(base * pct / 100), text: `Скидка ${pct}% на чек ${base} ₽`, hi: pct >= 20 });
    } else if (type === 'cashout') {
      const s = (2 + Math.floor(r() * 9)) * 1000;
      Object.assign(e, { sum: s, text: 'Изъятие наличных из ящика', hi: s >= 8000 });
    } else if (type === 'drawer') {
      Object.assign(e, { text: 'Денежный ящик открыт кнопкой, без продажи', hi: true });
    } else {
      Object.assign(e, { text: '3 неверных PIN подряд, вход закрыт на 5 минут', hi: r() < .4 });
    }
    out.push(e);
  }
  return out;
}
function secEvents(scope, period, sel) {
  const days = periodDays(period);
  return placeKassas(scope, sel).flatMap(k => days.flatMap(d => secDay(k, d))).sort((a, b) => b.t - a.t);
}

/* ---------- журнал ---------- */
function logAct(act, scope, org) { D.log.unshift({ t: Date.now(), who: ME, act, scope, org }); D.log.length = Math.min(D.log.length, 300); }

/* ---------- демо-продажи (псевдослучайные, но стабильные) ---------- */
function rng(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = h >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const isRange = p => /^\d{4}-\d\d-\d\d\.\.\d{4}-\d\d-\d\d$/.test(p || '');
function periodDays(p) {
  if (isRange(p)) { /* свой период: от и до включительно, не больше 92 дней */
    let [a, b] = p.split('..'); if (a > b) [a, b] = [b, a];
    const out = [], d = new Date(a + 'T12:00:00'), end = new Date(b + 'T12:00:00');
    while (d <= end && out.length < 92) { out.push(ymd(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  const n = { today: 1, yesterday: 1, week: 7, month: 30 }[p] || 1, shift = p === 'yesterday' ? 1 : 0, out = [];
  for (let i = 0; i < n; i++) { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - shift - i); out.push(ymd(d)); }
  return out.reverse();
}
function daySales(kassaId, date) {
  const r = rng(kassaId + date);
  let frac = 1;
  if (date === ymd(new Date())) { const now = new Date(); frac = Math.min(1, Math.max(.05, (now.getHours() + now.getMinutes() / 60 - 8) / 9)); }
  const checks = Math.round((90 + r() * 130) * frac), sum = Math.round(checks * (280 + r() * 140));
  const card = Math.round(sum * (.42 + r() * .16)), qr = Math.round(sum * (.08 + r() * .1));
  return { checks, sum, card, qr, cash: sum - card - qr };
}
function salesFor(scope, period, sel = []) {
  if (sel.length === 1) { scope = sel[0]; sel = []; }
  const multi = sel.length > 1, days = periodDays(period), ks = placeKassas(scope, sel), n = nodeById(scope);
  const tot = { checks: 0, sum: 0, cash: 0, card: 0, qr: 0 }, groups = new Map();
  const depth = chain(scope).length;
  const add = (a, b) => { for (const k of ['checks', 'sum', 'cash', 'card', 'qr']) a[k] += b[k]; };
  for (const k of ks) {
    for (const d of days) {
      const s = daySales(k.id, d);
      add(tot, s);
      const key = multi ? sel.find(id => chain(k.id).includes(id)) : n && n.type === 'kassa' ? d : chain(k.id)[depth];
      if (!groups.has(key)) groups.set(key, { key, checks: 0, sum: 0, cash: 0, card: 0, qr: 0 });
      add(groups.get(key), s);
    }
  }
  const rows = [...groups.values()].map(g => ({ ...g, name: n && n.type === 'kassa' ? g.key.split('-').reverse().join('.') : nameOf(g.key), avg: g.checks ? Math.round(g.sum / g.checks) : 0 }));
  if (n && n.type === 'kassa') rows.sort((a, b) => b.key.localeCompare(a.key)); else rows.sort((a, b) => b.sum - a.sum);
  const org = (isOrg(scope) ? scope : nodeById(scope).org);
  const top = D.cat.filter(c => c.org === org && c.type === 'dish' && !c.archived && D.items.some(i => i.cat === c.id)).map(c => {
    const qty = Math.round(tot.checks * (.03 + rng(c.id + scope)() * .16));
    return { name: c.name, qty, sum: qty * catPrice(c, (ptBase(c.org) || {}).id) };
  }).sort((a, b) => b.qty - a.qty).slice(0, 8);
  return { tot, rows, top, levelLabel: multi ? 'Выбранные места' : n && n.type === 'kassa' ? 'Дни' : { org: 'Подразделения', unit: 'Столовые', hall: 'Кассы' }[typeOf(scope)], avg: tot.checks ? Math.round(tot.sum / tot.checks) : 0, kassas: ks.length };
}
