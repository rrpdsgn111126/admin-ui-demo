
// ── значки (IC из src/admin.py, то же перо 24 × 24) ──────────────────────────
const IC = { search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>', pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', down: '<path d="M6 9l6 6 6-6"/>', bang: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.1"/>' };
const icon = (n, s) => '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[n] + '</svg>';
const DOWN = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
const nn = n => n + ' ' + plural(n, 'сотрудника', 'сотрудников', 'сотрудников');      // «у 3 сотрудников»
const nm1 = n => n + ' ' + plural(n, 'сотрудник', 'сотрудника', 'сотрудников');      // «3 сотрудника»
function toast(t, kind) { const bad = kind === 'err' || kind === true; const el = document.createElement('div'); el.className = 'toast' + (bad ? ' err' : ''); el.textContent = t; document.getElementById('toasts').appendChild(el); setTimeout(() => el.remove(), bad ? 5200 : 3200); }

// ── данные макета (выдуманные) ───────────────────────────────────────────────
// Разделы — в порядке меню (ТЗ § 5.4). acts — действия, lock — чувствительные (класс «З», без замка),
// own — «только у владельца, не раздаётся». ownerOnly — раздел целиком у владельца.
const IC2 = { back: '<path d="m15 5-7 7 7 7"/>', chev: '<path d="M9.5 6l6 6-6 6"/>', clock: '<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>' };
Object.assign(IC, IC2);
const SEC_ALT = [
  { id: 'dash', name: 'Сводка', acts: [['view', 'Смотреть сводку'], ['fin', 'Финансовая отчётность']] },
  { id: 'clients', name: 'Клиенты', acts: [['find', 'Найти клиента и открыть карточку'], ['list', 'Видеть список всех клиентов'], ['contacts', 'Видеть контакты клиента без звёздочек'],
      ['note', 'Писать заметки в карточке'], ['card', 'Заморозить или закрыть карту'], ['freeze', 'Приостановить выводы, заморозить счёт, вернуть в работу'], ['archive', 'Убрать клиента в архив']],
    lock: [['doc', 'Документ клиента'], ['data', 'Править данные клиента (почта, телефон, паспорт)'], ['reset', 'Сбросить почту, телефон или проверку'], ['kyc', 'Подтвердить личность вручную'],
      ['nokyc', 'Ссылка без проверки личности'], ['price', 'Цена выпуска карты клиенту'], ['balance', 'Изменить баланс'], ['block', 'Заблокировать клиента'], ['anon', 'Обезличить'], ['fees', 'Индивидуальные тарифы'], ['unref', 'Отвязать от пригласившего']],
    own: ['Поднять лимит карты', 'Личные разрешения клиенту'] },
  { id: 'atx', name: 'Транзакции', acts: [['view', 'Смотреть все операции']] },
  { id: 'fun', name: 'Воронка', acts: [['view', 'Смотреть цифры'], ['edit', 'Править тексты и настройки']], own: ['Включить цепочки сообщений'] },
  { id: 'wlpart', name: 'Партнёрка', acts: [['view', 'Смотреть настройки'], ['edit', 'Менять доли и скидки']] },
  { id: 'sup', name: 'Поддержка', acts: [['read', 'Читать обращения'], ['reply', 'Отвечать клиентам']], lock: [['rule', 'Общее правило в знаниях агента']], own: ['«Мозг» ИИ-агента'] },
  { id: 'wl', name: 'WL', acts: [['view', 'Смотреть свои бренды'], ['apply', 'Подавать заявки на бренд'], ['exec', 'Заводить бренды по заявкам'], ['build', 'Все бренды и визард: создать и править'], ['fin', 'Цены, доли, выводы брендов, мерчанты, страны']], own: ['Менять «Наш слой»'] },
  { id: 'mail', name: 'Почта брендов', acts: [['view', 'Alt Mail: подключить почту бренда']] },
  { id: 'aml', name: 'Проверка пополнений', acts: [['view', 'Смотреть очередь'], ['esc', 'Комментарий и «Эскалировать»']],
    lock: [['decide', 'Решение «Зачислить» / «Заморозить»'], ['sanc', 'Видеть санкционные причины']], own: ['Настройки'] },
  { id: 'plastic', name: 'Пластик', acts: [['view', 'Смотреть очередь'], ['steps', 'Отмечать шаги отправки']], own: ['Пулы'] },
  { id: 'agents', name: 'Агенты', acts: [['view', 'Смотреть'], ['stop', 'Остановить выпуск или отключить']] },
  { id: 'news', name: 'Что нового', acts: [['read', 'Читать'], ['ideas', 'Смотреть идеи и ошибки брендов']], own: ['Отвечать и публиковать'] },
  { id: 'tlog', name: 'Журнал изменений', acts: [['view', 'Смотреть журнал']] },
  { id: 'team', name: 'Команда', acts: [], own: ['Вести сотрудников — владелец (все роли), админ (кроме владельца), руководитель поддержки (служба поддержки)'] },
  { id: 'wal', name: 'Кошельки', acts: [['view', 'Смотреть кошельки и мастер-счёт']], own: ['Курс QR'] }, { id: 'gifts', name: 'Подарки', ownerOnly: 1 }, { id: 'rb', name: 'Откат выкатки', ownerOnly: 1 },
];
const SEC_BR = [                        // по листу «Матрица бренда»: С — acts, З — lock, Н («Никто») — own
  { id: 'dash', name: 'Сводка', acts: [['view', 'Смотреть базовые цифры']], lock: [['brand', 'Сводка бренда']] },
  { id: 'clients', name: 'Клиенты', acts: [['find', 'Найти клиента и открыть карточку'], ['contacts', 'Раскрыть контакт или имя'], ['note', 'Писать заметки в карточке'],
      ['card', 'Заморозить или закрыть карту'], ['freeze', 'Приостановить выводы, заморозить счёт, вернуть в работу']],
    lock: [['list', 'Видеть список всех клиентов'], ['manual', 'Завести клиента вручную'], ['archive', 'Убрать клиента в архив'], ['data', 'Править данные клиента (почта, телефон, страна)'],
      ['reset', 'Сбросить почту, телефон или проверку'], ['kyc', 'Подтвердить личность вручную'], ['fees', 'Индивидуальные тарифы']],
    own: ['Раскрыть документ', 'Ссылка без проверки личности', 'Изменить баланс', 'Заблокировать, обезличить', 'Отвязать от пригласившего', 'Подарить карту'] },
  { id: 'atx', name: 'Транзакции', acts: [], lock: [['view', 'Смотреть все операции']] },
  { id: 'fun', name: 'Маркетинг · Воронка', acts: [['view', 'Смотреть цифры']], lock: [['edit', 'Править тексты и настройки']] },
  { id: 'wlpart', name: 'Маркетинг · Партнёрка', acts: [['view', 'Смотреть']], lock: [['edit', 'Менять доли и скидки']] },
  { id: 'chan', name: 'Маркетинг · Каналы', acts: [['view', 'Смотреть ссылки']], lock: [['edit', 'Менять ссылки']] },
  { id: 'fin', name: 'Финансы', acts: [], lock: [['view', 'Доход бренда'], ['set', 'Настройки бренда'], ['prices', 'Менять цены']], own: ['Группы клиентов', 'Вывести доход'] },
  { id: 'sup', name: 'Поддержка', acts: [['read', 'Читать обращения'], ['reply', 'Отвечать клиентам']], own: ['«Мозг» агента'] },
  { id: 'news', name: 'Что нового', acts: [['read', 'Читать'], ['bug', 'Сообщать об ошибках']], own: ['Отправлять идеи'] },
  { id: 'tlog', name: 'Журнал изменений', acts: [['view', 'Смотреть журнал']] },
  { id: 'team', name: 'Команда', acts: [], own: ['Вести сотрудников — только суперадмин'] },
];
// gets — встроенные роли, которым функцию дал релиз (строка матрицы; права в коде, руками не вводятся).
const FN = { sec: 'clients', code: 'tags', name: 'Метки клиента', day: '16.12.2026', time: '09:00',
  gets: ['owner', 'admin', 'support_head', 'support_lead', 'support'],
  hint: 'Пометить клиента метками: «VIP», «жалоба», «ждёт звонка».' };
const SECS = () => S.cab === 'brand' ? SEC_BR : SEC_ALT;
const secById = id => SECS().find(x => x.id === id);
const actsOf = c => (c.acts || []).concat(c.id === FN.sec && S.rel && S.cab === 'alt' ? [[FN.code, FN.name, 1]] : []);
// lock — чувствительные действия (класс «З»): замка нет (17.12.2026), включает любой, кто собирает роль,
// в пределах своих прав; добавление пишется в журнал с пометкой (без тревоги в Telegram, 17.12.2026).
const lockOf = c => c.lock || [];
const total = c => actsOf(c).length + lockOf(c).length;
const ALL = { all: 1 };                                    // галка раздела: все действия, и будущие

// Роли. acc: { раздел: 'all' | [коды] }; 'all' — галка раздела (будущие действия тоже).
const ALL_ACC = () => Object.fromEntries(SECS().filter(c => !c.ownerOnly).map(c => [c.id, 'all']));
const ROLES_ALT = [
  { id: 'owner', name: 'Владелец', b: 1, owner: 1, desc: 'всё · назначает любые роли, в том числе владельца', acc: 'ALL' },
  { id: 'admin', name: 'Админ', b: 1, adm: 1, desc: 'всё, кроме «Нашего слоя» · назначает роли, кроме владельца', acc: 'ALL' },
  { id: 'support_head', name: 'Руководитель поддержки', b: 1, sup: 1, head: 1, nb: 1, desc: 'поддержка + «Команда» службы поддержки, сводка смены', acc: { dash: ['view'], clients: ['find', 'list', 'note', 'card', 'freeze', 'data', 'reset', 'kyc', 'nokyc', 'price'], atx: ['view'], sup: 'all', aml: ['view', 'esc'], plastic: ['view'] } },
  { id: 'support_lead', name: 'Старшая поддержка', b: 1, sup: 1, desc: 'сложные обращения: как поддержка + цена выпуска, подарок карты', acc: { dash: ['view'], clients: ['find', 'list', 'note', 'card', 'freeze', 'data', 'reset', 'kyc', 'nokyc', 'price'], atx: ['view'], sup: 'all', aml: ['view', 'esc'], plastic: ['view'] } },
  { id: 'support', name: 'Поддержка', b: 1, sup: 1, desc: 'первая линия: клиенты и транзакции под маской, чат поддержки', acc: { dash: ['view'], clients: ['find', 'list', 'note', 'card', 'freeze', 'data', 'reset', 'kyc', 'nokyc'], atx: ['view'], sup: ['read', 'reply'], aml: ['view', 'esc'], plastic: ['view'] } },
  { id: 'account_manager', name: 'Аккаунт-менеджер', b: 1, am: 1, desc: 'подаёт заявки на бренды, ведёт закреплённые бренды', acc: { wl: ['view', 'apply'], fun: ['view'] } },
  { id: 'wl_builder', name: 'Сборщик WL', b: 1, nb: 1, desc: 'вкладка WL и почта брендов; «Наш слой» — только смотреть', acc: { wl: ['view', 'apply', 'exec', 'build', 'fin'], mail: 'all' } },
  { id: 'fin_auditor', name: 'Финансовый аудитор', b: 1, nb: 1, desc: 'сводка с финансовой отчётностью и кошельки, только смотреть', acc: { dash: 'all', wal: ['view'] } },
  { id: 'tester', name: 'Тестировщик', b: 1, desc: 'только «Проверки»: что выкатили и как проверить', acc: {} },
  { id: 'office', name: 'Офис и склады', b: 1, desc: 'только «Пластик» своего города', acc: { plastic: 'all' } },
  { id: 2, name: 'Маркетолог', desc: 'воронка и партнёрка для маркетинга', acc: { dash: 'all', fun: 'all', wlpart: ['view'] }, ver: 3, ch: ['12.12.2026', 'Ник'] },
  { id: 5, name: 'Дизайнер', desc: 'смотрит сводку', acc: { dash: 'all' }, ver: 1, ch: ['02.12.2026', 'Ник'] },
  { id: 9, name: 'Карты клиентов', desc: 'найти клиента, заметка, заморозить карту — для офиса', acc: { clients: ['find', 'note', 'card'] }, ver: 2, ch: ['20.11.2026', 'Ник'] },
  { id: 8, name: 'Журнал изменений', desc: 'только смотреть журнал', acc: { tlog: 'all' }, ver: 1, ch: ['10.12.2026', 'Ник'] },
];
const ROLES_BR = [
  { id: 'wl_owner', name: 'Владелец бренда', b: 1, owner: 1, desc: 'всё · назначает alt.vu', acc: 'ALL' },
  { id: 'super', name: 'Суперадмин', b: 1, owner: 1, desc: 'всё, кроме передачи бренда · назначает владелец бренда', acc: 'ALL' },
  { id: 21, name: 'Оператор поддержки', desc: 'клиенты и чат поддержки', acc: { clients: ['find', 'note', 'freeze'], sup: 'all' }, ver: 2, ch: ['11.12.2026', 'Руслан А.'] },
  { id: 22, name: 'Маркетинг', desc: 'воронка, партнёрка, каналы', acc: { dash: 'all', fun: 'all', wlpart: 'all', chan: 'all' }, ver: 1, ch: ['05.12.2026', 'Руслан А.'] },
];
// Люди. roles: [id, кто назначил, когда, до (необяз.)]. need: причина «Нужно действие».
const STAFF_ALT = [
  { id: 1, name: 'Ник', mail: 'nick@example.com', title: 'Основатель', roles: [['owner', 'alt.vu', '01.09.2026']], way: 'ключ', keys: 2, last: 'сегодня, 09:12' },
  { id: 2, name: 'Елена Орлова', mail: 'elena@example.com', title: 'Финансовый директор', roles: [['owner', 'Ник', '03.09.2026']], way: 'ключ', keys: 1, last: '15.12.2026' },
  { id: 3, name: 'Анна Королёва', mail: 'anna@example.com', title: 'Руководитель поддержки', tg: '@anna_k', roles: [['support_head', 'Ник', '10.10.2026'], [8, 'Ник', '10.12.2026']], way: 'ключ', keys: 1, last: 'сегодня, 08:40' },
  { id: 4, name: 'Илья Смирнов', mail: 'ilya@example.com', title: 'Оператор поддержки', roles: [['support', 'Анна Королёва', '14.12.2026']], way: 'ключ', keys: 0, last: '', added: '14.12.2026', need: 'nokey' },
  { id: 5, name: 'Мария Петрова', mail: 'maria@example.com', title: 'Оператор поддержки', roles: [['support', 'Анна Королёва', '04.12.2026']], way: 'почта', keys: 0, last: '', added: '04.12.2026', need: 'never' },
  { id: 6, name: 'Сергей Лим', mail: 'sergey@example.com', title: 'Оператор поддержки', roles: [['support', 'Ник', '01.10.2026']], way: 'ключ', keys: 1, last: '20.10.2026', ips: ['203.0.113.7'] },
  { id: 7, name: 'Дарья Волкова', mail: 'darya@example.com', title: 'Оператор поддержки', roles: [['support', 'Ник', '15.12.2026'], [2, 'Ник', '15.12.2026', '31.12.2026']], way: 'ключ', keys: 0, last: '', added: '15.12.2026', need: 'expired' },
  { id: 8, name: 'Олег Ким', mail: 'oleg@example.com', title: 'Маркетолог', roles: [[2, 'Ник', '01.11.2026'], [5, 'Ник', '01.11.2026', '30.11.2026']], way: 'ключ', keys: 1, last: '16.12.2026' },
  { id: 9, name: 'Павел Зуев', mail: 'pavel@example.com', title: 'Аккаунт-менеджер', roles: [['account_manager', 'Ник', '01.10.2026']], way: 'ключ', keys: 0, last: '12.12.2026', need: 'revoked', brands: ['AURUM', 'МТС', 'Atlant'] },
  { id: 10, name: 'Вера Ли', mail: 'vera@example.com', title: 'Склад', roles: [['office', 'Ник', '20.09.2026'], [9, 'Ник', '20.11.2026']], way: 'ключ', keys: 1, last: '16.12.2026', city: 'Дубай' },
  { id: 11, name: 'Ирина Тен', mail: 'irina@example.com', title: 'Аккаунт-менеджер', roles: [['account_manager', 'Ник', '05.11.2026']], way: 'ключ', keys: 1, last: '16.12.2026', brands: ['magic'] },
  { id: 13, name: 'Артём Гусев', mail: 'artem@example.com', title: 'Операционный директор', roles: [['admin', 'Ник', '02.10.2026']], way: 'ключ', keys: 2, last: 'сегодня, 09:40' },
  { id: 14, name: 'Кирилл Фомин', mail: 'kirill@example.com', title: 'Старший смены', roles: [['support_lead', 'Анна Королёва', '12.11.2026']], way: 'ключ', keys: 1, last: 'сегодня, 08:55' },
  { id: 15, name: 'Ольга Белова', mail: 'olga@example.com', title: 'Сборщик WL', roles: [['wl_builder', 'Артём Гусев', '01.12.2026']], way: 'ключ', keys: 1, last: '16.12.2026' },
  { id: 16, name: 'Денис Ковалёв', mail: 'denis@example.com', title: 'Финансист', roles: [['fin_auditor', 'Ник', '05.12.2026']], way: 'ключ', keys: 1, last: '15.12.2026' },
  { id: 12, name: 'Игорь Носов', mail: 'old@example.com', title: 'Оператор поддержки', roles: [['support', 'Ник', '01.10.2026']], way: 'почта', keys: 0, last: '12.12.2026', off: '13.12.2026', offBy: 'Ник' },
];
const STAFF_BR = [
  { id: 101, name: 'Руслан Ахмедов', mail: 'ruslan@aurum.example', title: 'Владелец', roles: [['wl_owner', 'alt.vu', '01.10.2026']], way: 'ключ', keys: 1, last: 'сегодня, 10:05', principal: 1 },
  { id: 102, name: 'Эльдар Рахимов', mail: 'eldar@aurum.example', title: 'Операционный директор', roles: [['super', 'Руслан Ахмедов', '02.10.2026']], way: 'ключ', keys: 1, last: '16.12.2026' },
  { id: 103, name: 'Камила Юсупова', mail: 'kamila@aurum.example', title: 'Финансист', roles: [['super', 'Руслан Ахмедов', '05.10.2026']], way: 'ключ', keys: 1, last: '15.12.2026' },
  { id: 104, name: 'Тимур Алиев', mail: 'timur@aurum.example', title: 'Оператор', roles: [[21, 'Эльдар Рахимов', '10.12.2026']], way: 'Telegram', keys: 0, last: '', added: '10.12.2026', need: 'tg' },
  { id: 105, name: 'Лейла Каримова', mail: 'leila@aurum.example', title: 'Маркетолог', roles: [[22, 'Эльдар Рахимов', '05.12.2026'], [21, 'Эльдар Рахимов', '05.12.2026', '31.12.2026']], way: 'почта', keys: 0, last: '14.12.2026' },
];
const NEED = { nokey: ['Не привязал ключ — отправьте ссылку', 'Ссылка на ключ', 'inv'], expired: ['Ссылка на ключ истекла', 'Новая ссылка', 'inv'],
  revoked: ['Ключи отозваны', 'Ссылка на ключ', 'inv'], tg: ['Telegram не привязан', 'Ссылка для Telegram', 'tglink'], never: ['Ни разу не входил · заведён 12 дн назад', 'Письмо со входом', 'guide'] };
const STALE = ['20.10.2026'];                                   // «Не входил 30 дней»
const LOG0 = [
  ['15.12.2026', '18:42', 'Анна Королёва', 'Руководитель поддержки', 'Изменение клиента', 'clients', 'Клиенты', 'Мария К. · DEMO-0417', [['Телефон', '+7 900 000-00-11', '+7 900 000-00-12']]],
  ['15.12.2026', '16:05', 'Ник', 'Владелец', 'Роль добавлена', 'team', 'Команда', 'darya@example.com', [['Роль', '', 'Маркетолог, до 31.12.2026']]],
  ['15.12.2026', '11:20', 'Ник', 'Владелец', 'Изменение роли', 'team', 'Команда', 'Маркетолог', [['Воронка', '—', 'весь раздел']]],
  ['14.12.2026', '20:10', 'Илья Смирнов', 'Поддержка', 'Изменение клиента', 'clients', 'Клиенты', 'Ахмед Р. · DEMO-0388', [['Язык', 'en', 'ru']]],
  ['14.12.2026', '13:33', 'Елена Орлова', 'Владелец', 'Изменение ставки', 'clients', 'Клиенты', 'Ли Вэй · DEMO-0102', [['Покупки картой', '1,5 %', '1 %']]],
  ['14.12.2026', '12:00', 'Анна Королёва', 'Руководитель поддержки', 'Новый сотрудник', 'team', 'Команда', 'ilya@example.com', [['Роли', '', 'Поддержка'], ['Вход', '', 'ключ']]],
  ['13.12.2026', '10:02', 'Ник', 'Владелец', 'Отключение', 'team', 'Команда', 'old@example.com', [['Статус', 'активен', 'отключён']]],
  ['12.12.2026', '17:48', 'Олег Ким', 'Маркетолог', 'Изменение настроек', 'fun', 'Воронка', 'Шаг «Пополнение»', [['Порог', '50 $', '30 $']]],
  ['12.12.2026', '09:30', 'Ник', 'Владелец', 'Ключи отозваны', 'team', 'Команда', 'pavel@example.com', [['Ключи', '1 устройство', 'нет']]],
].map(([d, t, who, role, title, grp, area, target, ch]) => ({ d, t, who, role, title, grp, area, target, ch }));
const HIST0 = { 2: [['12.12.2026', 'Ник', 'открыл «Партнёрку» на просмотр']],
  5: [['02.12.2026', 'Ник', 'создал роль']], 8: [['10.12.2026', 'Ник', 'создал роль']], 21: [['11.12.2026', 'Руслан А.', 'открыл «Приостановить выводы»']], 22: [['05.12.2026', 'Руслан А.', 'создал роль']] };
const GROUPS = [['clients', 'Клиенты'], ['fun', 'Воронка'], ['team', 'Права и доступ']];
const PER = [['all', 'всё время'], ['today', 'сегодня'], ['7', '7 дней'], ['30', '30 дней']];
const TITLES0 = ['Основатель', 'Финансовый директор', 'Операционный директор', 'Руководитель поддержки', 'Старший смены', 'Оператор поддержки', 'Маркетолог', 'Аккаунт-менеджер', 'Сборщик WL', 'Финансист', 'Склад'];

// ── состояние ────────────────────────────────────────────────────────────────
let S;
const clone = x => JSON.parse(JSON.stringify(x));
function reset(keep) {
  const who = keep ? S.who : 'owner', rel = keep ? S.rel : true, cab = keep ? S.cab : 'alt';
  S = { who: cab === 'brand' ? 'owner' : who, rel, cab, tab: (location.hash.match(/^#(staff|roles|log)$/) || [, 'staff'])[1],
    roles: clone(cab === 'brand' ? ROLES_BR : ROLES_ALT), staff: clone(cab === 'brand' ? STAFF_BR : STAFF_ALT), log: cab === 'brand' ? [] : LOG0.slice(), hist: clone(HIST0),
    titles: TITLES0.slice(), view: null, add: null, ed: null, ra: null, rk: null, fresh: null, open: {}, menu: null, done: false, hidden: false, pick: {},
    sf: { q: '', role: '', title: '', sec: '', way: '', quick: '' }, f: { q: '', qa: '', grp: '', who: '', act: '', area: '', per: 'all' }, seq: 200, rseq: 30 };
  S.roles.forEach(r => { if (r.acc === 'ALL') r.acc = ALL_ACC(); });
  if (rel && cab === 'alt') {
    // Выкатка: встроенным ролям из матрицы право пришло кодом; своим — по галке раздела.
    S.roles.forEach(r => { if (FN.gets.indexOf(r.id) >= 0 && Array.isArray(r.acc[FN.sec])) r.acc[FN.sec].push(FN.code); });
    const rp = relParts();
    S.log.unshift({ d: '16.12.2026', t: FN.time, who: 'Выпуск', role: 'система', title: 'Новая функция', grp: 'team', area: 'Команда', target: FN.name,
      ch: [['Получили сами', '', rp.got.join(', ')], ['Не получили', '', rp.miss.length ? rp.miss.map(r => r.name + ' (' + nm1(nIn(r.id)) + ')').join(', ') + ' — отмечены отдельные действия' : 'все получили']] });
  }
  paint();
}
const lead = () => S.cab === 'alt' && S.who === 'lead';
const adminV = () => S.cab === 'alt' && S.who === 'admin';
const me = () => S.cab === 'brand' ? 101 : lead() ? 3 : adminV() ? 13 : 1;
const meS = () => S.staff.find(s => s.id === me());
const actor = () => { const s = meS(); return [s.name, lead() ? 'Руководитель поддержки' : adminV() ? 'Админ' : S.cab === 'brand' ? 'Владелец бренда' : 'Владелец']; };
const roleById = id => S.roles.find(r => r.id === id);
const rname = id => (roleById(id) || {}).name || '—';
function today() { return '16.12.2026'; }
function now() { const d = new Date(); return [today(), String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')]; }
function addLog(title, target, ch, grp) { const [d, t] = now(), [who, role] = actor(); S.log.unshift({ d, t, who, role, title, grp: grp || 'team', area: grp === 'clients' ? 'Клиенты' : 'Команда', target, ch }); }
const dnum = d => { const [a, b, c] = d.split('.'); return +(c + b + a); };
const expired = r => r[3] && dnum(r[3]) < dnum(today());
const liveRoles = s => s.roles.filter(r => !expired(r));
const nIn = id => S.staff.filter(s => !s.off && liveRoles(s).some(r => r[0] === id)).length;
const peopleIn = id => S.staff.filter(s => !s.off && liveRoles(s).some(r => r[0] === id));
const isOwner = s => liveRoles(s).some(r => (roleById(r[0]) || {}).owner && r[0] !== 'super');
const isAdm = s => liveRoles(s).some(r => (roleById(r[0]) || {}).adm);
const owners = () => S.staff.filter(s => !s.off && isOwner(s));
const supOnly = s => s.roles.every(r => (roleById(r[0]) || {}).sup);
const staffSeen = () => S.staff.filter(s => !lead() || s.id === me() || s.roles.some(r => (roleById(r[0]) || {}).sup));
const rolesSeen = () => S.roles.filter(r => !r.archived && (!lead() || r.sup));

// Доступ: сколько действий открыто в разделе по роли и итог по человеку (роли складываются).
function codesOf(acc, c) { const v = acc[c.id]; if (!v) return []; const a = actsOf(c).map(x => x[0]), l = lockOf(c).map(x => x[0]);
  return v === 'all' ? a.concat(l) : v.filter(x => a.indexOf(x) >= 0 || l.indexOf(x) >= 0); }
function personCodes(s, c) { const set = new Set(), from = [];
  liveRoles(s).forEach(r => { const ro = roleById(r[0]); if (!ro) return; const cs = codesOf(ro.acc, c); if (cs.length) { from.push(ro.name); cs.forEach(x => set.add(x)); } });
  return { codes: [...set], from, all: liveRoles(s).some(r => (roleById(r[0]) || {}).acc[c.id] === 'all') }; }
function lvTxt(n, c, all) { return !n ? 'нет' : all || n === total(c) ? 'весь раздел' : n + ' из ' + total(c) + ' ' + plural(total(c), 'действия', 'действий', 'действий'); }
function accLabels(s) {
  if (isOwner(s)) return ['всё'];
  if (isAdm(s)) return ['всё, кроме «Нашего слоя»'];
  return SECS().filter(c => !c.ownerOnly).map(c => { const p = personCodes(s, c); if (!p.codes.length) return '';
    return p.all || p.codes.length === total(c) ? c.name : c.name + ' · ' + p.codes.length + ' из ' + total(c); }).filter(Boolean);
}
function actorHas(acc) {                       // «никто не даёт больше, чем есть у него самого»
  const m = meS(); if (isOwner(m)) return true;
  return SECS().every(c => { const need = codesOf(acc, c); if (!need.length) return true; const have = personCodes(m, c).codes; return need.every(x => have.indexOf(x) >= 0); });
}
// Может ли текущий сотрудник назначить роль: встроенные «Владелец/Суперадмин» — владелец;
// админ — всё, кроме роли владельца; руководитель поддержки — роли поддержки; и не больше, чем есть у него.
function canGive(r) {
  if (r.owner) return S.cab === 'brand' ? (r.id === 'super' ? '' : 'назначает alt.vu') : S.who !== 'owner' ? 'назначает владелец' : '';
  if (lead()) { if (!r.sup || r.head) return 'назначает владелец или админ'; }
  if (!actorHas(r.acc)) return 'у вас нет этого доступа';
  return '';
}

// ── общие куски (с боя) ──────────────────────────────────────────────────────
const wzErr = m => '<span class="wz-err">' + icon('bang', 15) + '<span>' + esc(m) + '</span></span>';
const hint = h => '<span class="wz-hint">' + h + '</span>';
const row = (k, v, top) => '<div class="row' + (top ? ' wz-top' : '') + '"><span class="k">' + k + '</span><div class="v">' + v + '</div></div>';
const grp = (b, note) => '<div class="km-grp"><b>' + b + '</b>' + (note ? '<span>' + note + '</span>' : '') + '</div>';
const back = (lbl, a) => '<button class="backbtn" type="button" data-pa="' + a + '"><span class="rb">' + icon('back', 18) + '</span><span>' + esc(lbl) + '</span></button>';
const swI = (on, a, label) => '<input type="checkbox" class="wz-sw-in" data-a="' + a + '"' + (on ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span class="wz-sw"></span>';
const keyTouch = (fn, ms) => { toast('Коснитесь ключа…'); setTimeout(fn, ms || 800); };
const ipOK = v => /^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(v.trim());
function dd(key, cur, items, open) {      // выпадающий список .wz-dd (kmRoleDD)
  const txt = (items.find(i => i.v === cur) || { name: '—' }).name;
  return '<div class="wz-dd km-dd' + (open ? ' open' : '') + '"><button type="button" class="wz-ddb" data-dd="' + key + '" aria-haspopup="listbox" aria-expanded="' + !!open + '"><span>' + esc(txt) + '</span>' + icon('down', 16) + '</button>' +
    '<div class="wz-ddm" role="listbox">' + items.map(i => '<button type="button" role="option" data-pick="' + key + ':' + esc(i.v) + '"' + (i.v === cur ? ' class="on" aria-selected="true"' : '') +
      (i.dis ? ' disabled aria-disabled="true"' : '') + '><span><b>' + esc(i.name) + '</b>' + (i.sub ? '<i>' + esc(i.sub) + '</i>' : '') + '</span>' + icon('check', 16).replace('<svg', '<svg class="tick"') + '</button>').join('') + '</div></div>';
}
function modal(h, body, yes, cls) {
  return new Promise(done => {
    const scrim = document.createElement('div'); scrim.className = 'scrim';
    scrim.innerHTML = '<div class="modal km-modal" role="dialog" aria-modal="true" aria-labelledby="mk-h"><h3 id="mk-h">' + esc(h) + '</h3>' + body +
      '<div class="acts"><span class="sp"></span><button class="btn quiet" type="button" data-x="no">Отмена</button><button class="btn ' + (cls || 'danger') + '" type="button" data-x="yes">' + yes + '</button></div></div>';
    document.body.appendChild(scrim);
    scrim.addEventListener('click', ev => { ev.stopPropagation(); const b = ev.target.closest('button'); if (!b && ev.target !== scrim) return;
      if (b && b.dataset.x === 'yes') { const r = scrim.querySelector('[data-reason]'); if (r && !r.value.trim()) { r.classList.add('bad'); r.focus(); return; }
        const pick = scrim.querySelector('.seg .on'); scrim.remove(); done({ reason: r ? r.value.trim() : '', pick: pick ? pick.dataset.v : '' }); return; }
      if (b && b.closest('.seg')) { b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
      if (b && b.dataset.x !== 'no') return; scrim.remove(); done(null); });
    const f = scrim.querySelector('[data-reason]') || scrim.querySelector('[data-x="yes"]'); f.focus();
  });
}

// ── шапка раздела: переключатель (.dash-head .seg + .wz-m, как шаги «WL») ─────
const TABS = [['staff', 'Сотрудники'], ['roles', 'Роли'], ['log', 'Журнал изменений']];
function headHTML() {
  const cnt = { staff: staffSeen().filter(s => !s.off).length, roles: rolesSeen().length, log: null };
  return '<div class="dash-head"><h1>Команда</h1><span class="sp"></span>' +
    '<div class="seg" role="tablist" aria-label="Команда">' + TABS.map(([k, t]) =>
      '<button type="button" role="tab" data-tab="' + k + '" aria-selected="' + (S.tab === k) + '"' + (S.tab === k ? ' class="on"' : '') + '>' +
      esc(t) + (cnt[k] != null ? '<span class="wz-m">' + cnt[k] + '</span>' : '') + '</button>').join('') +
    '</div><span class="mk-d" title="Переключатель вместо длинной ленты">Δ</span></div>';
}

// ── вкладка «Сотрудники» (ТЗ § 4.1–4.3) ─────────────────────────────────────
const needOf = s => !s.off && s.need ? NEED[s.need] : null;
function staffMatch(s) {
  const f = S.sf, low = x => String(x || '').toLowerCase();
  if (f.quick === 'off') { if (!s.off) return false; } else if (s.off) return false;
  if (f.quick === 'need' && !needOf(s)) return false;
  if (f.quick === 'stale' && STALE.indexOf(s.last) < 0) return false;
  if (f.q) { const hay = [s.name, s.mail, s.title].concat(liveRoles(s).map(r => rname(r[0]))).map(low).join(' ');
    if (!low(f.q).split(/\s+/).filter(Boolean).every(w => hay.indexOf(w) >= 0)) return false; }
  if (f.role && !liveRoles(s).some(r => String(r[0]) === f.role)) return false;
  if (f.title && (s.title || '') !== f.title) return false;
  if (f.sec && !(isOwner(s) || personCodes(s, secById(f.sec)).codes.length)) return false;
  if (f.way && s.way !== f.way) return false;
  return true;
}
const opt = (attr, val, label, on) => '<button type="button" class="at-opt' + (on ? ' on' : '') + '" ' + attr + '="' + esc(val) + '">' + esc(label) +
  '<span class="tick">' + icon('check', 16) + '</span></button>';
function cap(key, label, value, def, items, attr, cur) {
  return '<div class="at-f' + (S.menu === key ? ' open' : '') + '"><span>' + label + '</span><button type="button" class="at-fv' + (def ? ' def' : '') +
    '" data-m="' + key + '" aria-expanded="' + (S.menu === key) + '"><em>' + esc(value) + '</em>' + DOWN + '</button>' +
    (S.menu === key ? '<div class="at-menu sm tl-menu" role="listbox">' + items.map(([v, l]) => opt(attr, v, l, cur === v)).join('') + '</div>' : '') + '</div>';
}
const am = () => S.cab === 'alt';
const narrow = () => innerWidth < 900;          // ТЗ § 10: узкое окно — «Доступ» сворачивается, лишние колонки уходят
const STAFF_COLS = () => narrow() ? '--wt-c:minmax(0,1.4fr) minmax(0,1fr) 96px' : '--wt-c:minmax(0,1.5fr) minmax(0,.9fr) minmax(0,1fr) minmax(0,1.5fr) 72px' + (am() ? ' 104px' : '') + ' 148px';
function hl(t) {
  const ws = String(S.sf.q || '').toLowerCase().split(/\s+/).filter(Boolean); let h = esc(t);
  if (!ws.length) return h;
  ws.forEach(w => { const e = esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); h = h.replace(new RegExp('(?![^<]*>)(' + e + ')', 'gi'), '<mark>$1</mark>'); });
  return h;
}
function personRow(s) {
  const nd = needOf(s), lr = liveRoles(s), labels = accLabels(s), oR = S.open['r' + s.id], oA = S.open['a' + s.id], oB = S.open['b' + s.id];
  const rolesTxt = lr.length <= 2 ? lr.map(r => hl(rname(r[0]))).join(', ') : hl(rname(lr[0][0])) + ' <button type="button" class="km-ledb" data-open="r' + s.id + '" aria-expanded="' + !!oR + '">+' + (lr.length - 1) + '</button>';
  const accTxt = narrow() ? (isOwner(s) ? 'всё' : '<button type="button" class="km-ledb" data-open="a' + s.id + '" aria-expanded="' + !!oA + '">' + labels.length + ' ' + plural(labels.length, 'раздел', 'раздела', 'разделов') + '</button>') : labels.length <= 3 ? labels.map(esc).join(' · ') : labels.slice(0, 2).map(esc).join(' · ') + ' <button type="button" class="km-ledb" data-open="a' + s.id + '" aria-expanded="' + !!oA + '">+' + (labels.length - 2) + '</button>';
  const isAM = lr.some(r => (roleById(r[0]) || {}).am), nb = (s.brands || []).length;
  const act = s.off ? (canTouch(s) ? '<button class="btn quiet btn-sm" type="button" data-pa="on" data-id="' + s.id + '">Вернуть</button>' : '')
    : nd && canTouch(s) ? '<button class="btn quiet btn-sm" type="button" data-pa="' + nd[2] + '" data-id="' + s.id + '">' + nd[1] + '</button>' : '';
  return '<div class="wt-r km-pr' + (s.off ? ' km-off' : '') + '" data-person="' + s.id + '" tabindex="0" role="button" aria-label="Открыть карточку: ' + esc(s.name || s.mail) + '">' +
    '<span class="wt-p"><b>' + hl(s.name || s.mail) + (s.id === me() ? ' · вы' : '') + '</b><i class="km-em">' + hl(s.mail) + '</i>' +
      (s.off ? '<i>отключён ' + esc(s.off) + ' · ' + esc(s.offBy) + '</i>' : nd ? '<i class="warn"><span>' + nd[0] + '</span></i>' : s.principal ? '<i>назначает alt.vu</i>' : '') + '</span>' +
    (narrow() ? '<span class="km-role">' + rolesTxt + '</span><span class="km-way">' + accTxt + '</span>' :
    '<span class="km-role sys">' + (s.title ? hl(s.title) : '—') + '</span>' +
    '<span class="km-role">' + rolesTxt + '</span>' +
    '<span class="km-way">' + accTxt + '</span>' +
    '<span class="km-way">' + esc(s.way) + '</span>' +
    (am() ? (isAM ? '<span class="km-led' + (nb ? '' : ' z') + '">' + (nb ? '<button type="button" class="km-ledb" data-open="b' + s.id + '" aria-expanded="' + !!oB + '">' + nb + ' ' + plural(nb, 'бренд', 'бренда', 'брендов') + '</button>' : '—') + '</span>' : '<span class="km-led"></span>') : '')) +
    (narrow() ? '' : '<span class="wt-act">' + act + '</span>') + '</div>' +
    (oR ? '<div class="km-ledl"><span>Роли:</span>' + lr.map(r => '<span>' + esc(rname(r[0])) + (r[3] ? ' · до ' + r[3] : '') + '</span>').join('') + '</div>' : '') +
    (oA ? '<div class="km-ledl"><span>Доступ:</span>' + labels.map(l => '<span>' + esc(l) + '</span>').join('') + '</div>' : '') +
    (oB ? '<div class="km-ledl"><span>Ведёт аккаунт-менеджером:</span>' + s.brands.map(b => '<button type="button" class="km-ledw" data-pa="wlx">' + esc(b) + '</button>').join('') + '</div>' : '') +
    (S.fresh && S.fresh.id === s.id ? keyLinkHTML(S.fresh) : '');
}
function staffHTML() {
  const all = staffSeen(), list = all.filter(staffMatch), f = S.sf;
  const needN = all.filter(needOf).length, offN = all.filter(s => s.off).length, staleN = all.filter(s => !s.off && STALE.indexOf(s.last) >= 0).length;
  const any = f.q || f.role || f.title || f.sec || f.way || f.quick;
  const roleItems = [['', 'все']].concat(rolesSeen().map(r => [String(r.id), r.name]));
  const secItems = [['', 'все']].concat(SECS().filter(c => !c.ownerOnly).map(c => [c.id, c.name]));
  const titleItems = [['', 'все']].concat([...new Set(all.filter(s => !s.off || f.quick === 'off').map(s => s.title).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru')).map(t => [t, t]));
  const wayItems = [['', 'все'], ['ключ', 'ключ'], ['почта', 'почта']].concat(S.cab === 'brand' ? [['Telegram', 'Telegram']] : []);
  return addHTML() + '<div class="block km km-st" style="' + STAFF_COLS() + '"><div class="bh"><h2>Сотрудники</h2><span class="sp"></span>' +
    (needN && !S.add ? '<button type="button" class="pill warn" data-quick="need" aria-pressed="' + (f.quick === 'need') + '">' + icon('bang', 14) + 'Нужно действие · ' + needN + '</button>' : '') +
    (S.add || !canAdd() ? '' : '<button class="btn ico" type="button" data-a="add">' + icon('plus', 16) + 'Добавить сотрудника</button>') + '</div>' +
    '<div class="tl-bar"><div class="tl-qs"><div class="qwrap"><span class="si">' + icon('search', 18) + '</span>' +
    '<input class="q" data-sq type="search" autocomplete="off" placeholder="Имя, почта, должность или роль" aria-label="Поиск сотрудника" value="' + esc(f.q) + '"></div></div>' +
    '<div class="tl-grp"><div class="seg tx-sm" role="group" aria-label="Быстрый фильтр">' +
      [['', 'Все'], ['need', 'Нужно действие', needN], ['stale', 'Не входил 30 дней', staleN], ['off', 'Отключённые', offN]].map(([k, t, n]) =>
        '<button type="button" data-quick="' + k + '"' + (f.quick === k ? ' class="on"' : '') + '>' + t + (n ? '<span class="wz-m">' + n + '</span>' : '') + '</button>').join('') + '</div></div>' +
    '<div class="at-fl">' +
      cap('srole', 'Роль', f.role ? rname(isNaN(+f.role) ? f.role : +f.role) : 'все', !f.role, roleItems, 'data-fsr', f.role) +
      cap('stitle', 'Должность', f.title || 'все', !f.title, titleItems, 'data-fst', f.title) +
      cap('ssec', 'Раздел', f.sec ? secById(f.sec).name : 'все', !f.sec, secItems, 'data-fss', f.sec) +
      cap('sway', 'Способ входа', f.way || 'все', !f.way, wayItems, 'data-fsw', f.way) +
      (any ? '<button type="button" class="at-reset" data-a="sreset">Сбросить</button>' : '') + '</div></div>' +
    (narrow() ? '<div class="wt-h"><span>Имя и почта</span><span>Роли</span><span>Доступ</span></div>' : '<div class="wt-h"><span>Имя и почта</span><span>Должность</span><span>Роли</span><span>Доступ</span><span>Вход</span>' + (am() ? '<span>Ведёт брендов</span>' : '') + '<span></span></div>') +
    (list.length ? list.map(personRow).join('') : '<div class="emptyrow"><div><b>Никого с таким фильтром</b><i>Измените фильтры или нажмите «Сбросить».</i></div><button type="button" class="at-reset" data-a="sreset">Сбросить</button></div>') +
    '<div class="wt-f">' + (lead() ? 'Вам видна служба поддержки: заводите, даёте вход, добавляете и снимаете роли поддержки, отключаете.'
      : 'Строка открывает карточку сотрудника. Доступы ролей складываются. Отключённый выходит сразу: сессии гаснут; запись остаётся — в журнале и в фильтре «Отключённые».') + '</div></div>';
}
const canAdd = () => true;
// Кого текущий сотрудник может менять: себя — нет; владельца бренда — нет; админ — всех, кроме владельца;
// руководитель поддержки — только поддержку (без других руководителей).
function canTouch(s) {
  if (s.id === me() || s.principal) return false;
  if (lead()) return supOnly(s) && !s.roles.some(r => (roleById(r[0]) || {}).head);
  if (adminV()) return !isOwner(s);
  if (S.cab === 'brand' && liveRoles(s).some(r => r[0] === 'super') && me() !== 101) return false;
  return true;
}

// ── «Добавить сотрудника» (ТЗ § 4.5) ────────────────────────────────────────
function addHTML() {
  const a = S.add; if (!a) return '';
  const err = f => a.efield === f ? wzErr(a.err) : '', bad = f => a.efield === f ? ' bad' : '';
  const em = a.email.trim().toLowerCase(), dup = em && S.staff.find(s => s.mail === em);
  const dupHint = !dup ? '' : dup.off
    ? '<div class="wza-new"><label>Этот сотрудник отключён ' + esc(dup.off.slice(0, 5)) + '. Вернуть?</label><button class="btn btn-sm" type="button" data-pa="on" data-id="' + dup.id + '">Вернуть</button></div>'
    : '<div class="wza-new"><label>Уже в команде: ' + esc(dup.name) + ', ' + esc(liveRoles(dup).map(r => rname(r[0])).join(', ')) + '. Добавить ему роль?</label>' +
      '<button class="btn btn-sm" type="button" data-pa="dupadd" data-id="' + dup.id + '">Добавить роль</button></div>';
  const titleItems = S.titles.map(t => ({ v: t, name: t })).concat([{ v: '+', name: '+ Вписать новую' }]);
  const roles = rolesSeen().filter(r => S.cab === 'alt' || r.id !== 'wl_owner');
  const gives = a.roles.map(roleById), acc = sumAcc(gives);
  const mail = gives.length && gives.every(r => ['support', 'support_lead', 'support_head'].indexOf(r.id) >= 0);
  return '<div class="block km km-add"><div class="bh"><h2>Новый сотрудник</h2><span class="sp"></span><span class="note">ссылку на ключ покажем после добавления</span></div>' +
    row('Почта', '<input class="wz-in' + bad('email') + '" data-af="email" value="' + esc(a.email) + '" placeholder="name@company.com" spellcheck="false" autocomplete="off">' + err('email') + dupHint +
      hint('Почта из другой админки (человек работает и у нас, и в бренде) не мешает.')) +
    row('Имя', '<input class="wz-in' + bad('sname') + '" data-af="sname" value="' + esc(a.sname) + '" placeholder="не задано" maxlength="60" autocomplete="off" spellcheck="false">' + err('sname')) +
    row('Должность', (a.tnew ? '<input class="wz-in" data-af="title" value="' + esc(a.title) + '" placeholder="Новая должность" maxlength="40">' : dd('atitle', a.title, titleItems, S.menu === 'dd:atitle')) +
      hint('Подпись под именем, на доступ не влияет.'), true) +
    row('Роли', '<div class="cks">' + roles.map(r => { const no = canGive(r);
      return '<label class="ck' + (no ? ' off' : '') + '"><input type="checkbox" data-arole="' + r.id + '"' + (a.roles.indexOf(r.id) >= 0 ? ' checked' : '') + (no ? ' disabled' : '') + '><span><b>' + esc(r.name) +
        (r.b ? ' · встроенная' : '') + '</b><i>' + esc(r.desc) + (no ? ' · ' + no : '') + '</i></span></label>'; }).join('') + '</div>' + err('roles') +
      hint('Можно несколько — доступы складываются.'), true) +
    row('Вход', mail ? '<div class="seg" role="group" aria-label="Способ входа">' + [['key', 'Ключ'], ['email', 'Почта']].map(x => '<button type="button" data-way="' + x[0] + '"' + (x[0] === a.way ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</div>' +
      hint(a.way === 'email' ? 'Код из письма слабее ключа. По коду — поиск клиента и «Поддержка»; правка данных клиента — только с ключом.' : 'Ключ — Touch ID, Face ID или Windows Hello. После добавления покажем ссылку на ключ.')
      : '<span class="km-way">только ключ</span>' + hint(S.cab === 'brand' ? 'Ключ, почта или Telegram — по настройкам бренда.' : 'Кодом из письма у нас входит только служба поддержки.'), mail) +
    '<div class="km-acts"><span><b>Получит доступ:</b> ' + esc(accSummary(acc) || '—') + '. Добавление — касанием вашего ключа.</span>' +
    '<button class="btn quiet" type="button" data-a="addcancel">Отмена</button><button class="btn go" type="button" data-a="addgo">Добавить сотрудника</button></div></div>';
}
function sumAcc(rs) { const acc = {}; rs.forEach(r => SECS().forEach(c => { const v = r.acc[c.id]; if (!v) return;
  if (v === 'all' || acc[c.id] === 'all') { acc[c.id] = 'all'; return; } acc[c.id] = [...new Set((acc[c.id] || []).concat(v))]; })); return acc; }
function accSummary(acc) { return SECS().filter(c => !c.ownerOnly).map(c => { const n = codesOf(acc, c).length; if (!n) return '';
  return acc[c.id] === 'all' || n === total(c) ? c.name : c.name + ' (' + n + ' из ' + total(c) + ')'; }).filter(Boolean).join(', '); }
function addGo() {
  const a = S.add, set = (f, m) => { a.efield = f; a.err = m; paint(); };
  a.efield = null; a.err = null;
  const email = a.email.trim().toLowerCase(), name = a.sname.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return set('email', 'не похоже на почту: ' + (email || '—'));
  if (S.staff.some(s => s.mail === email)) return set('email', 'Эта почта уже в команде — выберите действие ниже.');
  if (!a.roles.length) return set('roles', 'Отметьте хотя бы одну роль.');
  keyTouch(() => {
    const title = a.title.trim(); if (title && S.titles.indexOf(title) < 0) S.titles.push(title);
    const mail = a.roles.every(id => ['support', 'support_lead', 'support_head'].indexOf(id) >= 0) && a.way === 'email';
    const s = { id: S.seq++, name, mail: email, title, roles: a.roles.map(id => [id, actor()[0], today()]), way: mail ? 'почта' : 'ключ', keys: 0, last: '', added: today(), need: mail ? 'never' : 'nokey' };
    S.staff.push(s);
    addLog('Новый сотрудник', email, [['Должность', '', title || '—'], ['Роли', '', a.roles.map(rname).join(', ')], ['Вход', '', s.way]]);
    S.add = null; S.sf.quick = '';
    S.fresh = s.way === 'ключ' ? { id: s.id, email, link: 'https://example.invalid/k/' + Math.random().toString(36).slice(2, 10) } : null;
    paint(); toast(s.way === 'ключ' ? 'Сотрудник добавлен — отправьте ему ссылку на ключ' : 'Сотрудник добавлен — письмо со входом ушло на ' + email);
    const l = document.getElementById('km-link'); if (l) l.scrollIntoView({ block: 'center' });
  });
}
function keyLinkHTML(f) {
  return '<div class="wza-new"><label for="km-link">Ссылка на ключ для ' + esc(f.email) + ' — видна только сейчас</label>' +
    '<div class="rl-url"><input id="km-link" class="mono" readonly value="' + esc(f.link) + '"><button class="btn btn-sm" type="button" data-a="copy">Скопировать</button></div>' +
    '<span class="wz-hint"><span>Отправьте в мессенджер, не почтой. Одноразовая, действует до 17.12.2026, ' + now()[1] + '. Сотрудник откроет её на своём устройстве и коснётся ключа — Touch ID, Face ID или Windows Hello.</span></span></div>';
}

// ── карточка сотрудника — страницей с «‹ Назад» (ТЗ § 4.4, решение: как карточка клиента) ──
function personHTML(s) {
  const mine = s.id === me(), touch = canTouch(s) && !s.off, lastOwner = isOwner(s) && owners().length === 1;
  const e = S.ed && S.ed.id === s.id ? S.ed : null;
  const lr = s.roles, isAM = liveRoles(s).some(r => (roleById(r[0]) || {}).am);
  const head = '<div class="dash-head"><h1>' + esc(s.name || s.mail) + (mine ? ' · вы' : '') + '</h1><span class="sp"></span>' +
    (touch && !e ? '<button class="btn ico" type="button" data-pa="ed" data-id="' + s.id + '">' + icon('pencil', 15) + 'Изменить</button>' +
      (lastOwner ? '' : '<button class="btn" type="button" data-pa="off" data-id="' + s.id + '">Отключить</button>') : '') +
    (s.off && canTouch(s) ? '<button class="btn go" type="button" data-pa="on" data-id="' + s.id + '">Вернуть</button>' : '') + '</div>';
  const why = s.principal ? '<p class="km-why">Владельца бренда назначает alt.vu — его строку здесь не меняют.</p>' : mine ? '<p class="km-why">Ваш доступ меняет другой сотрудник.</p>'
    : lastOwner ? '<p class="km-why">Последнего владельца нельзя снять или отключить.</p>' : !canTouch(s) && !s.off ? '<p class="km-why">Этого сотрудника меняет владелец.</p>' : '';
  const info = '<div class="block km"><div class="bh"><h2>Сотрудник</h2>' + (s.off ? '<span class="sp"></span><span class="badge bad">отключён ' + esc(s.off) + '</span>' : '') + '</div>' +
    (e ? row('Имя', '<input class="wz-in" data-ef="name" value="' + esc(e.name) + '" maxlength="60">') +
      row('Должность', e.tnew ? '<input class="wz-in" data-ef="title" value="' + esc(e.title) + '" placeholder="Новая должность" maxlength="40">' : dd('etitle', e.title, S.titles.map(t => ({ v: t, name: t })).concat([{ v: '+', name: '+ Вписать новую' }]), S.menu === 'dd:etitle'), true) +
      row('Почта', '<span class="km-mail">' + esc(s.mail) + '</span>' + hint('Почту не меняют: это вход сотрудника.')) +
      row('Telegram', '<input class="wz-in" data-ef="tg" value="' + esc(e.tg) + '" placeholder="@username" maxlength="64">') +
      '<div class="km-acts"><span>Сохранение — касанием вашего ключа.</span><button class="btn quiet" type="button" data-pa="edcancel">Отмена</button><button class="btn go" type="button" data-pa="edsave" data-id="' + s.id + '">Сохранить</button></div>'
      : row('Должность', esc(s.title || '—')) + row('Почта', '<span class="km-mail">' + esc(s.mail) + '</span>') + row('Telegram', esc(s.tg || '—'))) + '</div>';
  const nd = needOf(s);
  const login = '<div class="block km"><div class="bh"><h2>Вход</h2><span class="sp"></span>' +
    (touch ? (s.way === 'почта' ? '<button class="btn btn-sm" type="button" data-pa="guide" data-id="' + s.id + '">' + (s.need === 'never' ? 'Письмо со входом' : 'Письмо ещё раз') + '</button>'
      : s.way === 'Telegram' ? '<button class="btn btn-sm" type="button" data-pa="tglink" data-id="' + s.id + '">Ссылка для Telegram</button>'
      : '<button class="btn btn-sm" type="button" data-pa="inv" data-id="' + s.id + '">' + (nd ? nd[1] : 'Ещё ключ') + '</button>') : '') + '</div>' +
    row('Способ', esc(s.way) + (nd ? '<span class="wz-hint warn">' + nd[0] + '</span>' : '')) +
    (s.way === 'ключ' ? row('Устройства с ключом', s.keys ? s.keys + ' ' + plural(s.keys, 'устройство', 'устройства', 'устройств') : 'нет') : '') +
    row('Последний вход', s.last || 'ни разу' + (s.added ? ' · заведён ' + s.added : '')) +
    (s.ips && s.ips.length ? row('Адреса входа', 'только с ' + s.ips.map(esc).join(', ')) : '') + '</div>' + (S.fresh && S.fresh.id === s.id ? keyLinkHTML(S.fresh) : '');
  const ra = S.ra && S.ra.id === s.id ? S.ra : null;
  const items = rolesSeen().filter(r => !s.roles.some(x => x[0] === r.id && !expired(x))).map(r => ({ v: String(r.id), name: r.name, sub: canGive(r) || r.desc, dis: !!canGive(r) }));
  const rolesB = '<div class="block km"><div class="bh"><h2>Роли</h2><span class="sp"></span>' +
    (touch && !ra ? '<button class="btn btn-sm ico" type="button" data-pa="radd" data-id="' + s.id + '">' + icon('plus', 15) + 'Добавить роль</button>' : '') + '</div>' +
    lr.map((r, i) => { const ro = roleById(r[0]) || {}, ex = expired(r), no = canGive(ro) || (lastOwner && ro.owner);
      return '<div class="row"><span class="k' + (ex ? ' mute' : '') + '">' + esc(ro.name) + (ro.b ? ' · встроенная' : '') + '</span><div class="v' + (ex ? ' mute' : '') + '">' +
        'назначил ' + esc(r[1]) + ' · ' + esc(r[2]) + (r[3] ? (ex ? ' · <b>истекла ' + esc(r[3]) + '</b>' : ' · до ' + esc(r[3])) : '') +
        (touch && !ex && !no ? '<button type="button" class="wzip-x" data-pa="rdel" data-id="' + s.id + '" data-i="' + i + '" aria-label="Снять роль ' + esc(ro.name) + '" title="Снять роль">' + icon('x', 14) + '</button>' : '') + '</div></div>'; }).join('') +
    (ra ? '<div class="km-ed">' + row('Роль', dd('rarole', ra.role, items, S.menu === 'dd:rarole') + (ra.err ? wzErr(ra.err) : ''), true) +
      row('Срок', '<label class="wz-inl">' + swI(ra.timed, 'rtimed', 'На время') + (ra.timed ? 'до' : 'бессрочно') + '</label>' +
        (ra.timed ? '<input class="wz-in" data-rauntil value="' + esc(ra.until) + '" placeholder="31.12.2026" maxlength="10" style="max-width:160px">' : '') +
        hint('По сроку роль снимается сама; в карточке строка остаётся серой. Например, человек подменяет коллегу в отпуске.'), true) +
      '<div class="km-acts"><span>Доступ откроется сразу — со следующего действия сотрудника. Касанием вашего ключа.</span><button class="btn quiet" type="button" data-pa="racancel">Отмена</button>' +
      '<button class="btn go" type="button" data-pa="rago" data-id="' + s.id + '">Добавить роль</button></div></div>' : '') + '</div>';
  const accB = '<div class="block km"><div class="bh"><h2>Итоговый доступ</h2><span class="sp"></span><span class="note">' + (isOwner(s) ? 'владелец — всё' : 'складывается из ролей') + '</span></div>' +
    SECS().map(c => { const p = c.ownerOnly ? null : personCodes(s, c), op = S.open['p' + s.id + c.id];
      if (c.ownerOnly) return row(c.name, '<span class="mute">' + (isOwner(s) ? 'весь раздел' : 'только у владельца и админа') + '</span>');
      const n = isOwner(s) ? total(c) : p.codes.length;
      return '<div class="row"><span class="k">' + (n ? '<button type="button" class="km-ledb" data-open="p' + s.id + c.id + '" aria-expanded="' + !!op + '">' + esc(c.name) + '</button>' : esc(c.name)) + '</span><div class="v' + (n ? '' : ' mute') + '">' +
        lvTxt(n, c, p.all) + (n && !isOwner(s) ? ' · <span class="mute">из роли ' + p.from.map(x => '«' + esc(x) + '»').join(', ') + '</span>' : '') +
        (op ? '<div class="cks km-exs">' + actsOf(c).concat(lockOf(c)).map(x => { const on = isOwner(s) || p.codes.indexOf(x[0]) >= 0;
          return '<span class="ck' + (on ? '' : ' off') + '"><span><b>' + (on ? '✓ ' : '— ') + esc(x[1]) + '</b></span></span>'; }).join('') + '</div>' : '') + '</div></div>'; }).join('') + '</div>';
  const brB = isAM ? '<div class="block km"><div class="bh"><h2>Бренды</h2><span class="sp"></span><span class="note">ведёт аккаунт-менеджером</span></div>' +
    row('Ведёт', (s.brands || []).length ? s.brands.map(esc).join(', ') : '—') + '</div>' : '';
  const logB = '<div class="block km"><div class="bh"><h2>Журнал</h2></div><div class="km-acts"><span>Откроет вкладку «Журнал изменений» с готовым фильтром.</span>' +
    '<button class="btn btn-sm" type="button" data-pa="logby" data-id="' + s.id + '">Что он менял</button><button class="btn btn-sm" type="button" data-pa="logof" data-id="' + s.id + '">Что меняли у него</button></div></div>';
  return back('Сотрудники', 'home') + head + why + info + login + rolesB + accB + brB + logB;
}

// ── вкладка «Роли»: список (ТЗ § 5.1) ───────────────────────────────────────
const cands = () => !S.rel || S.done || S.cab !== 'alt' ? [] : rolesSeen().filter(r => !r.b && Array.isArray(r.acc[FN.sec]) && r.acc[FN.sec].length && r.acc[FN.sec].indexOf(FN.code) < 0);
// Кто получил новую функцию с выкаткой: встроенные — по матрице (кодом), свои — если отмечен весь раздел.
function relParts() {
  const built = S.roles.filter(r => r.b && FN.gets.indexOf(r.id) >= 0).map(r => r.name);
  const whole = S.roles.filter(r => !r.b && !r.archived && r.acc[FN.sec] === 'all').map(r => r.name);
  return { got: built.concat(whole.length ? whole : []), whole, miss: S.roles.filter(r => !r.b && !r.archived && Array.isArray(r.acc[FN.sec]) && r.acc[FN.sec].length && r.acc[FN.sec].indexOf(FN.code) < 0) };
}
function noticeHTML() {
  if (lead() || !S.rel || S.cab !== 'alt' || S.done) return '';
  const c = cands(); if (!c.length) return '';
  if (S.hidden) return '<p class="km-why"><b>Новая функция «' + esc(FN.name) + '»</b> не попала в ' + c.map(r => '«' + esc(r.name) + '»').join(', ') + '. Добавить — «Изменить» у роли.<span class="mk-d">Δ</span></p>';
  const picked = c.filter(r => S.pick[r.id]), rp = relParts();
  return '<div class="block km km-add"><div class="bh"><h2>Новая функция после выкатки: «' + esc(FN.name) + '»</h2><span class="mk-d">Δ</span><span class="sp"></span><span class="note">' + FN.day.slice(0, 5) + ', ' + FN.time + ' · раздел «Клиенты»</span></div>' +
    row('Что делает', esc(FN.hint)) +
    row('Получили сами', esc(rp.got.join(', ')) + hint('Встроенные роли — по матрице, права пришли с выкаткой. Свои роли — если в них отмечены «Клиенты» целиком' + (rp.whole.length ? '.' : ': таких сейчас нет.'))) +
    grp('Не получили', 'в этих ролях отмечены отдельные действия «Клиентов» — новое само не добавляется') +
    row('Добавить в', '<div class="cks one">' + c.map(r => '<label class="ck"><input type="checkbox" data-npick="' + r.id + '"' + (S.pick[r.id] ? ' checked' : '') + '><span><b>' + esc(r.name) +
      '</b><i>' + nm1(nIn(r.id)) + '</i></span></label>').join('') + '</div>' + hint('Не нужна — нажмите «Скрыть»: роль останется как есть, добавить можно позже через «Изменить».'), true) +
    '<div class="km-acts"><span>Добавление — касанием вашего ключа.</span><button class="btn quiet" type="button" data-a="nhide">Скрыть</button>' +
    '<button class="btn go" type="button" data-a="nadd"' + (picked.length ? '' : ' disabled') + '>Добавить в роли' + (picked.length ? ' (' + picked.length + ')' : '') + '</button></div></div>';
}
function rolesHTML() {
  return '<div class="block km km-st" style="--wt-c:minmax(0,1.1fr) minmax(0,1.6fr) 72px 150px"><div class="bh"><h2>Роли</h2><span class="sp"></span>' +
    '<button class="btn ico" type="button" data-pa="rnew">' + icon('plus', 16) + 'Новая роль</button></div>' +
    '<div class="wt-h"><span>Роль</span><span>Описание</span><span>Людей</span><span>Изменена</span></div>' +
    rolesSeen().map(r => { const n = nIn(r.id);
      return '<div class="wt-r km-pr" data-role="' + r.id + '" tabindex="0" role="button"><span class="wt-p"><b>' + esc(r.name) + (r.nb ? '<span class="mk-d" title="Новая роль по матрице 17.12.2026">Δ</span>' : '') + '</b><i>' + (r.b ? 'встроенная' : 'своя') + (r.sup ? ' · служба поддержки' : '') + (r.am ? ' · для мастера бренда' : '') + '</i></span>' +
        '<span class="km-way">' + esc(r.desc) + '</span><span class="km-led' + (n ? '' : ' z') + '">' + (n || '—') + '</span><span class="km-way">' + (r.ch ? esc(r.ch[0]) + ' · ' + esc(r.ch[1]) : '—') + '</span></div>'; }).join('') +
    '<div class="wt-f">Встроенные роли не меняют: только смотрят и делают копию. «Аккаунт-менеджер» нельзя переименовать или убрать в архив — по нему мастер бренда ищет, кого назначить.' +
    (lead() ? ' Вам видны роли службы поддержки; новая роль и копия — тоже для службы поддержки, в них — только то, что есть у вас.' : '') + '</div></div>';
}

// ── карточка роли и настройка доступа (ТЗ § 5.2–5.3, 5.6) ───────────────────
function accEditor(k, ro) {
  return SECS().map(c => {
    if (c.ownerOnly) return '<div class="row"><span class="k mute">' + esc(c.name) + '</span><div class="v mute">только у владельца и админа</div></div>';
    const n = codesOf(k.acc, c).length, all = k.acc[c.id] === 'all', op = S.open['e' + c.id], T = total(c);
    const head = ro ? '<button type="button" class="km-ledb" data-open="e' + c.id + '" aria-expanded="' + !!op + '">' + esc(c.name) + '</button>'
      : '<label class="ck"><input type="checkbox" data-sec="' + c.id + '"' + (all ? ' checked' : '') + (T ? '' : ' disabled') + '><span><b>' + esc(c.name) + '</b></span></label>';
    const lines = actsOf(c).map(x => [x, 0]).concat(lockOf(c).map(x => [x, 1]));
    const body = !op ? '' : '<div class="cks km-exs">' + lines.map(([x, lk]) => { const on = all && (!lk || codesOf(k.acc, c).indexOf(x[0]) >= 0) || (Array.isArray(k.acc[c.id]) && k.acc[c.id].indexOf(x[0]) >= 0);
        const mine = !lead() || personCodes(S.staff.find(z => z.id === me()), c).codes.indexOf(x[0]) >= 0;   // в роль — не больше, чем есть у самого
        const dis = ro || !mine;
        return '<label class="ck' + (dis && !ro ? ' off' : '') + '"><input type="checkbox" data-act="' + c.id + ':' + x[0] + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '><span><b>' +
          esc(x[1]) + (x[2] ? ' <span class="badge pending">новое</span>' : '') + '</b>' + (!ro && !mine ? '<i>нет у вас — включает владелец или админ</i>' : '') + '</span></label>'; }).join('') +
      (c.own || []).map(t => '<span class="ck off"><span><b>— ' + esc(t) + '</b><i>только у владельца — не раздаётся</i></span></span>').join('') + '</div>';
    return '<div class="row wz-top"><span class="k">' + head + '</span><div class="v"><span class="' + (n ? '' : 'mute') + '">' + (!T ? 'только у владельца и админа' : all && n === T ? 'весь раздел' : all ? 'весь раздел' : 'выбрано ' + n + ' из ' + T) + '</span>' +
      (T && !ro ? ' <button type="button" class="km-ledb" data-open="e' + c.id + '" aria-expanded="' + !!op + '">' + (op ? 'свернуть' : 'действия') + '</button>' : '') + body + '</div></div>';
  }).join('');
}
function roleHTML(r) {
  const k = S.rk && S.rk.id === r.id ? S.rk : null, n = nIn(r.id), ppl = peopleIn(r.id);
  const can = !r.b && !lead() || (lead() && r.sup && !r.b);
  const head = '<div class="dash-head"><h1>' + esc(k ? (k.name || 'Новая роль') : r.name) + '</h1><span class="sp"></span>' + (k ? '' :
    (can ? '<button class="btn ico" type="button" data-pa="redit" data-id="' + r.id + '">' + icon('pencil', 15) + 'Изменить</button>' : '') +
    (lead() && !r.sup ? '' : '<button class="btn" type="button" data-pa="rcopy" data-id="' + r.id + '">Создать копию</button>') +
    (can && !n && !r.am ? '<button class="btn" type="button" data-pa="rarch" data-id="' + r.id + '">В архив</button>' : '')) + '</div>';
  const info = '<div class="block km"><div class="bh"><h2>Роль</h2>' + (r.b ? '<span class="sp"></span><span class="badge">встроенная — изменить нельзя</span>' : '') + '</div>' +
    (k ? row('Название', '<input class="wz-in' + (k.efield === 'name' ? ' bad' : '') + '" data-rk="name" value="' + esc(k.name) + '" maxlength="40" placeholder="Название роли">' + (k.efield === 'name' ? wzErr(k.err) : '')) +
      row('Описание', '<input class="wz-in" data-rk="desc" value="' + esc(k.desc) + '" maxlength="80" placeholder="что открывает, коротко">')
      : row('Описание', esc(r.desc)) + row('Кто в роли', ppl.length ? ppl.map(s => '<button type="button" class="km-ledw" data-person="' + s.id + '">' + esc(s.name) + '</button>').join(' ') : '—') +
        row('Изменена', r.ch ? esc(r.ch[0]) + ' · ' + esc(r.ch[1]) + ' · версия ' + r.ver : '—')) + '</div>';
  const acc = '<div class="block km"><div class="bh"><h2>Доступ по разделам</h2><span class="sp"></span><span class="note">в порядке меню</span></div>' +
    (k ? '<p class="km-why">Галка раздела — все действия, и те, что добавят потом. Отдельные действия — только они; новые сами не откроются.' + '</p>' : '') +
    accEditor(k || r, !k) +
    (k ? '<div class="km-acts"><span>Перед сохранением покажем, что откроется и закроется.</span>' + (k.err && k.efield !== 'name' ? wzErr(k.err) : '') +
      '<button class="btn quiet" type="button" data-pa="rcancel">Отмена</button><button class="btn go" type="button" data-pa="rsave">' + (k.isNew ? 'Создать роль' : 'Сохранить') + '</button></div>' : '') + '</div>';
  const h = (S.hist[r.id] || []);
  const hist = k || r.b ? '' : '<div class="block km"><div class="bh"><h2>История роли</h2></div>' + (h.length ? h.map(x => row(esc(x[0]), esc(x[1]) + ': ' + esc(x[2]))).join('') : row('—', 'изменений не было')) + '</div>';
  return back('Роли', 'home') + head + info + acc + hist;
}
function rkDiff(r, k) {
  const opened = [], closed = [], locks = [];
  SECS().filter(c => !c.ownerOnly).forEach(c => { const a = codesOf(r.acc, c), b = codesOf(k.acc, c), nm = x => (actsOf(c).concat(lockOf(c)).find(y => y[0] === x) || [, x])[1];
    const isL = x => lockOf(c).some(y => y[0] === x);
    if (!a.length && b.length) opened.push(c.name + (k.acc[c.id] === 'all' ? '' : ' — ' + b.map(nm).join(', ')));
    else if (a.length && !b.length) closed.push(c.name);
    else { const plus = b.filter(x => a.indexOf(x) < 0), minus = a.filter(x => b.indexOf(x) < 0);
      if (plus.length) opened.push(c.name + ' — ' + plus.map(nm).join(', ')); if (minus.length) closed.push(c.name + ' — ' + minus.map(nm).join(', ')); }
    b.filter(x => isL(x) && a.indexOf(x) < 0).forEach(x => locks.push(c.name + ' — ' + nm(x)));
    if ((r.acc[c.id] === 'all') !== (k.acc[c.id] === 'all') && a.length && b.length && !opened.concat(closed).some(t => t.indexOf(c.name) === 0)) (k.acc[c.id] === 'all' ? opened : closed).push(c.name + ' — ' + (k.acc[c.id] === 'all' ? 'галка раздела: и новые действия' : 'только отмеченные действия'));
  });
  return { opened, closed, locks };
}
function rSave() {
  const k = S.rk, r = k.isNew ? { acc: {} } : roleById(k.id), rn = k.name.trim();
  k.err = null; k.efield = null;
  if (!rn || rn.length > 40) { k.err = 'название роли — от 1 до 40 знаков'; k.efield = 'name'; return paint(); }
  if (S.roles.some(x => x.id !== k.id && x.name.toLowerCase() === rn.toLowerCase())) { k.err = 'роль с таким названием уже есть'; k.efield = 'name'; return paint(); }
  if (!SECS().some(c => codesOf(k.acc, c).length)) { k.err = 'Отметьте хотя бы один раздел или действие.'; k.efield = 'acc'; return paint(); }
  const d = rkDiff(r, k), n = k.isNew ? 0 : nIn(k.id), ren = !k.isNew && rn !== r.name;
  if (!k.isNew && !d.opened.length && !d.closed.length && !ren && k.desc === r.desc) { S.rk = null; return paint(); }
  const body = (d.opened.length ? '<p class="lead"><b>Откроется:</b> ' + d.opened.map(esc).join('; ') + '.</p>' : '') +
    (d.closed.length ? '<p class="lead"><b>Закроется:</b> ' + d.closed.map(esc).join('; ') + '.</p>' : '') + (ren ? '<p class="lead"><b>Название:</b> ' + esc(r.name) + ' → ' + esc(rn) + '.</p>' : '') +
    '<p class="lead">' + (k.isNew ? 'Роль новая — пока ни у кого.' : 'Коснётся ' + nn(n) + ' — изменения подействуют сразу.') + '</p>' +
    (d.locks.length ? '<p class="lead"><b>Чувствительные действия:</b> ' + d.locks.map(esc).join('; ') + '. Запишем в журнал изменений с пометкой.</p>' : '');
  modal(k.isNew ? 'Создать роль «' + rn + '»?' : 'Сохранить роль «' + rn + '»?', body, 'Сохранить — коснуться ключа', 'go').then(res => { if (!res) return;
    keyTouch(() => {
      let ro = r;
      if (k.isNew) { ro = { id: S.rseq++, name: rn, desc: k.desc, acc: k.acc, ver: 1, sup: lead() ? 1 : 0, ch: [today(), actor()[0]] }; S.roles.push(ro); S.hist[ro.id] = [[today(), actor()[0], 'создал роль']]; }
      else { ro.name = rn; ro.desc = k.desc; ro.acc = clone(k.acc); ro.ver = (ro.ver || 1) + 1; ro.ch = [today(), actor()[0]]; }
      const line = (d.opened.length ? 'открыл ' + d.opened.join('; ') : '') + (d.closed.length ? (d.opened.length ? '; ' : '') + 'закрыл ' + d.closed.join('; ') : '') + (ren ? ' переименовал' : '');
      if (!k.isNew) (S.hist[ro.id] = S.hist[ro.id] || []).unshift([today(), actor()[0], line.trim() || 'изменил описание']);
      addLog(k.isNew ? 'Новая роль' : 'Изменение роли', rn, d.opened.map(x => ['Откроется', '', x]).concat(d.closed.map(x => ['Закроется', x, '—']), d.locks.length ? [['Чувствительные действия', '', d.locks.join('; ')]] : []));
      S.done = !cands().length; S.rk = null; S.view = { k: 'role', id: ro.id }; paint(); toast(k.isNew ? 'Роль создана' : 'Роль сохранена: у ' + nn(n)); });
  });
}

// ── сравнить роли (ТЗ § 5.7) ────────────────────────────────────────────────

// ── вкладка «Журнал изменений» (как плита .tl на бою, раскрытая) ─────────────
function logMatch(x) {
  const f = S.f, low = s => String(s).toLowerCase();
  if (lead() && x.grp === 'team' && x.who !== 'Анна Королёва' && !/поддерж/i.test(x.target + x.ch.map(c => c[2]).join(' ')) && x.who !== 'Выпуск') return false;
  if (f.grp && x.grp !== f.grp) return false;
  if (f.who && x.who !== f.who) return false;
  if (f.act && x.title !== f.act) return false;
  if (f.area && x.area !== f.area) return false;
  if (f.per === 'today' && x.d !== today()) return false;
  if (f.per === '7' && dnum(x.d) < dnum('10.12.2026')) return false;
  if (f.q && low(x.target).indexOf(low(f.q)) < 0) return false;
  if (f.qa && low([x.who, x.role, x.title, x.area, x.target, x.ch.flat().join(' ')].join(' ')).indexOf(low(f.qa)) < 0) return false;
  return true;
}
function logHTML() {
  const f = S.f, all = S.log, rows = all.filter(logMatch), uniq = k => [...new Set(all.map(x => x[k]))];
  const any = f.q || f.qa || f.grp || f.who || f.act || f.area || f.per !== 'all';
  return '<div class="block tl open"><div class="bh"><h2>Журнал изменений</h2><span class="sp"></span><span class="note">записи нельзя изменить или удалить</span></div>' +
    '<div class="tl-bar"><div class="tl-qs"><div class="qwrap"><span class="si">' + icon('search', 18) + '</span>' +
    '<input class="q" data-fq="q" type="search" autocomplete="off" placeholder="Клиент или сотрудник: имя, почта, номер" aria-label="Поиск по клиенту" value="' + esc(f.q) + '"></div>' +
    '<div class="qwrap"><span class="si">' + icon('search', 18) + '</span>' +
    '<input class="q" data-fq="qa" type="search" autocomplete="off" placeholder="Всё: сотрудник, карта, событие, значение" aria-label="Поиск по журналу" value="' + esc(f.qa) + '"></div></div>' +
    '<div class="tl-grp"><div class="seg tx-sm" role="tablist" aria-label="Раздел меню"><button type="button" data-g=""' + (f.grp ? '' : ' class="on"') + '>Все</button>' +
    GROUPS.map(([g, t]) => '<button type="button" data-g="' + g + '"' + (f.grp === g ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div></div>' +
    '<div class="at-fl">' +
    cap('who', 'Сотрудник', f.who || 'все', !f.who, [['', 'все']].concat(uniq('who').map(w => [w, w])), 'data-fw', f.who) +
    cap('act', 'Действие', f.act || 'все', !f.act, [['', 'все']].concat(uniq('title').map(w => [w, w])), 'data-fa', f.act) +
    cap('area', 'Где', f.area || 'все', !f.area, [['', 'все']].concat(uniq('area').map(w => [w, w])), 'data-fr', f.area) +
    cap('per', 'Период', PER.find(p => p[0] === f.per)[1], f.per === 'all', PER, 'data-fp', f.per) +
    (any ? '<button type="button" class="at-reset" data-x="freset">Сбросить</button>' : '') + '</div></div>' +
    (rows.length ? rows.map(x => '<div class="wt-r"><span class="tl-t"><b>' + x.d + '</b><i>' + x.t + '</i></span>' +
      '<span class="tl-who"><b>' + esc(x.who) + '</b><i>' + esc(x.role) + '</i></span>' +
      '<span class="tl-what"><b>' + esc(x.title) + '</b><i><span>' + esc(x.area) + '</span><span> · </span><span>' + esc(x.target) + '</span></i></span>' +
      '<span class="tl-ch">' + x.ch.map(([k, b, a]) => '<span><em>' + esc(k) + '</em><em>: </em>' + (b ? '<i>' + esc(b) + '</i> → ' : '') + '<b>' + esc(a) + '</b></span>').join('') + '</span></div>').join('')
      : '<div class="emptyrow"><div><b>' + (any ? 'Ничего не нашли' : 'Записей пока нет') + '</b><i>' + (any ? 'Измените фильтры или нажмите «Сбросить».' : 'Здесь появится каждое изменение сотрудников кабинета.') + '</i></div></div>') +
    '<div class="wt-f">Изменения и действия сотрудников кабинета — с момента запуска журнала, просмотров здесь нет. Записи нельзя изменить или удалить никому, включая владельца. Время — по Дубаю.</div></div>';
}

// ── отрисовка ────────────────────────────────────────────────────────────────
var paint = function (focusSel) {
  document.getElementById('me-sub').textContent = ' · ' + (S.cab === 'brand' ? 'владелец бренда' : lead() ? 'руководитель поддержки' : adminV() ? 'админ' : 'владелец');
  document.getElementById('top-brand') && (document.getElementById('top-brand').textContent = S.cab === 'brand' ? 'AURUM' : 'alt.vu');
  document.querySelectorAll('#tabs > button').forEach(b => b.classList.toggle('on', S.page ? b.id === S.page.id : b.id === 't-team'));
  const v = S.view, el = document.getElementById('v-team');
  el.innerHTML = S.page ? '<div class="dash-head"><h1>' + esc(S.page.name) + '</h1><span class="mk-d">Δ</span></div><div class="block"><div class="emptyrow"><div><b>Раздел вне макета</b><i>Макет показывает только «Команду». Вернуться — вкладка «Команда» в шапке.</i></div></div></div>'
    : v && v.k === 'person' ? personHTML(S.staff.find(s => s.id === v.id))
    : v && v.k === 'role' ? roleHTML(v.id === 'new' ? { id: 'new', name: '', desc: '', acc: {} } : roleById(v.id))

    : headHTML() + (S.tab === 'staff' ? staffHTML() : S.tab === 'roles' ? noticeHTML() + rolesHTML() : logHTML());
  document.querySelectorAll('#mk-who button').forEach(b => { b.classList.toggle('on', b.dataset.v === S.who); b.disabled = S.cab === 'brand' && b.dataset.v !== 'owner'; });
  document.querySelectorAll('#mk-rel button').forEach(b => b.classList.toggle('on', b.dataset.v === (S.rel ? '1' : '0')));
  document.querySelectorAll('#mk-cab button').forEach(b => b.classList.toggle('on', b.dataset.v === S.cab));
  if (focusSel) { const f = document.querySelector(focusSel); if (f) { f.focus(); const x = f.value; f.value = ''; f.value = x; } }
};
function dirty() { return S.ed || S.rk || S.ra || (S.add && (S.add.email || S.add.sname)); }
// Уход с несохранённым — как wzLeave на бою (src/admin.py): первое нажатие оставляет
// на месте и говорит красной всплывашкой, второе в течение 6 секунд уходит без сохранения.
// Системного окна confirm() для этого на бою нет.
function leave(key) {
  if (!dirty() || (S.leave === key && Date.now() - S.leaveAt < 6000)) { S.leave = ''; return true; }
  S.leave = key; S.leaveAt = Date.now();
  const btn = S.add ? '«Добавить сотрудника»' : S.ra ? '«Добавить роль»' : S.rk && S.rk.isNew ? '«Создать роль»' : '«Сохранить»';
  toast('Изменения не сохранены — ' + btn + ' внизу. Нажмите ещё раз, чтобы уйти без них', true);
  return false;
}
function closeAll() { S.add = null; S.ed = null; S.ra = null; S.rk = null; S.fresh = null; S.menu = null; }
function go(tab) {
  if (!leave('tab:' + tab)) return;
  closeAll(); S.view = null; S.page = null; S.tab = tab;
  history.replaceState(null, '', '#' + tab); paint(); window.scrollTo(0, 0);
}
function openView(v) { if (!leave('view:' + JSON.stringify(v))) return; closeAll(); S.view = v; paint(); window.scrollTo(0, 0); }

// ── действия ─────────────────────────────────────────────────────────────────
function pa(a, id, btn) {
  const s = S.staff.find(x => x.id === id);
  if (a === 'home') { if (!leave('home')) return; closeAll(); S.view = null; paint(); window.scrollTo(0, 0); return; }
  if (a === 'inv') return keyTouch(() => { S.fresh = { id: s.id, email: s.mail, link: 'https://example.invalid/k/' + Math.random().toString(36).slice(2, 10) };
    addLog('Ссылка на ключ', s.mail, [['Ссылка', '', 'выдана, одноразовая, до 17.12.2026']]); paint(); const l = document.getElementById('km-link'); if (l) l.scrollIntoView({ block: 'center' }); });
  if (a === 'guide') return keyTouch(() => { addLog('Письмо со входом', s.mail, [['Письмо', '', 'ушло: адрес кабинета, роли, как войти']]); paint(); toast('Письмо ушло на ' + s.mail); }, 500);
  if (a === 'tglink') return keyTouch(() => { addLog('Ссылка для Telegram', s.mail, [['Ссылка', '', 'выдана']]); paint(); toast('Ссылка для Telegram ушла на ' + s.mail); }, 500);
  if (a === 'wlx') return toast('Мастер бренда — вне макета');
  if (a === 'ed') { S.ed = { id, name: s.name, title: s.title || '', tg: s.tg || '', tnew: false }; paint('[data-ef="name"]'); return; }
  if (a === 'edcancel') { S.ed = null; paint(); return; }
  if (a === 'edsave') { const e = S.ed, ch = [];
    if (e.name.trim() !== s.name) ch.push(['Имя', s.name, e.name.trim()]); if (e.title.trim() !== (s.title || '')) ch.push(['Должность', s.title || '', e.title.trim() || '—']);
    if (e.tg.trim() !== (s.tg || '')) { if (e.tg.trim() && !/^(@|https?:\/\/t\.me\/)?[A-Za-z0-9_]{5,32}$/.test(e.tg.trim())) return toast('Telegram — @name, от 5 до 32 латинских букв, цифр и _'); ch.push(['Telegram', s.tg || '', e.tg.trim() || '—']); }
    if (!ch.length) { S.ed = null; return paint(); }
    return keyTouch(() => { s.name = e.name.trim(); s.title = e.title.trim(); s.tg = e.tg.trim(); if (s.title && S.titles.indexOf(s.title) < 0) S.titles.push(s.title);
      addLog('Изменение сотрудника', s.mail, ch); S.ed = null; paint(); toast('Сохранено'); }); }
  if (a === 'off') { if ((s.brands || []).length) return handOver(s, 'off');
    return modal('Отключить ' + s.mail + '?', '<p class="lead">Сотрудник выйдет сразу: сессии погаснут, ключ перестанет открывать админку. Запись останется в журнале и в фильтре «Отключённые» — вернуть можно одной кнопкой, с теми же ролями.</p>', 'Отключить')
      .then(ok => ok && keyTouch(() => { s.off = today(); s.offBy = actor()[0]; addLog('Отключение', s.mail, [['Статус', 'активен', 'отключён']]); closeAll(); paint(); toast('Сотрудник отключён'); })); }
  if (a === 'on') return keyTouch(() => { s.off = null; addLog('Возврат', s.mail, [['Статус', 'отключён', 'активен'], ['Роли', '', liveRoles(s).map(r => rname(r[0])).join(', ')]]); S.add = null; paint(); toast('Сотрудник возвращён — с теми же ролями'); });
  if (a === 'dupadd') { const want = S.add.roles.slice(); closeAll(); S.view = { k: 'person', id }; const r0 = want.find(r => !s.roles.some(x => x[0] === r && !expired(x)));
    S.ra = { id, role: r0 != null ? String(r0) : '', timed: false, until: '' }; paint(); window.scrollTo(0, 0); toast('Карточка сотрудника: роль уже выбрана — проверьте и добавьте'); return; }
  if (a === 'radd') { S.ra = { id, role: '', timed: false, until: '' }; paint(); return; }
  if (a === 'racancel') { S.ra = null; paint(); return; }
  if (a === 'rago') { const ra = S.ra; ra.err = null;
    if (!ra.role) { ra.err = 'Выберите роль.'; return paint(); }
    if (ra.timed && (!/^\d{2}\.\d{2}\.\d{4}$/.test(ra.until) || dnum(ra.until) < dnum(today()))) { ra.err = 'Срок — дата в виде 31.12.2026, не раньше сегодняшней.'; return paint(); }
    const rid = isNaN(+ra.role) ? ra.role : +ra.role, ro = roleById(rid);
    const doIt = () => keyTouch(() => { s.roles.push([rid, actor()[0], today()].concat(ra.timed ? [ra.until] : []));
      addLog('Роль добавлена', s.mail, [['Роль', '', ro.name + (ra.timed ? ', до ' + ra.until : '')]]); S.ra = null; paint(); toast('Роль «' + ro.name + '» добавлена'); });
    if (ro.owner) return modal('Назначить ' + s.mail + ' «' + ro.name + '»?', '<p class="lead">Видит и меняет всё. Сессии сотрудника погаснут сразу — войдёт заново своим ключом. Подтверждение — касанием вашего ключа.</p>', 'Назначить').then(ok => ok && doIt());
    return doIt(); }
  if (a === 'rdel') { const i = +btn.dataset.i, r = s.roles[i], ro = roleById(r[0]);
    if (ro.am && (s.brands || []).length) return handOver(s, 'rdel', i);
    return modal('Снять роль «' + ro.name + '»?', '<p class="lead">Доступ роли закроется у ' + esc(s.name) + ' сразу — со следующего действия. В истории роль останется.</p>', 'Снять роль')
      .then(ok => ok && keyTouch(() => { s.roles.splice(i, 1); addLog('Роль снята', s.mail, [['Роль', ro.name, '—']]); paint(); toast('Роль снята'); })); }
  if (a === 'logby' || a === 'logof') { closeAll(); S.view = null; S.tab = 'log'; history.replaceState(null, '', '#log');
    S.f = { q: '', qa: '', grp: '', who: a === 'logby' ? s.name : '', act: '', area: '', per: 'all' }; if (a === 'logof') S.f.q = s.mail; paint(); window.scrollTo(0, 0); return; }
  if (a === 'rnew') { openView({ k: 'role', id: 'new' }); S.rk = { id: 'new', isNew: 1, name: '', desc: '', acc: {} }; paint('[data-rk="name"]'); return; }
  if (a === 'redit') { const r = roleById(id === 0 ? 0 : (isNaN(id) ? btn.dataset.id : id)); S.rk = { id: r.id, name: r.name, desc: r.desc, acc: clone(r.acc) }; paint('[data-rk="name"]'); return; }
  if (a === 'rcopy') { const rid = isNaN(id) ? btn.dataset.id : id, r = roleById(rid); S.view = { k: 'role', id: 'new' };
    S.rk = { id: 'new', isNew: 1, name: 'Копия — ' + r.name, desc: r.desc, acc: clone(r.acc) };
    paint('[data-rk="name"]'); window.scrollTo(0, 0); return; }
  if (a === 'rcancel') { const wasNew = S.rk.isNew; S.rk = null; if (wasNew) S.view = null; paint(); return; }
  if (a === 'rsave') return rSave();
  if (a === 'rarch') { const r = roleById(id); return modal('Убрать роль «' + r.name + '» в архив?', '<p class="lead">В роли никого нет. Её не будет в списках; запись и история останутся.</p>', 'В архив')
    .then(ok => ok && keyTouch(() => { r.archived = 1; addLog('Роль в архиве', r.name, [['Статус', 'действует', 'в архиве']]); S.view = null; paint(); toast('Роль в архиве'); })); }
}
// Снять «Аккаунт-менеджера» или отключить, когда за ним бренды: сначала передать (ТЗ § 4.4 п. 4).
function handOver(s, then, i) {
  const others = S.staff.filter(x => x.id !== s.id && !x.off && liveRoles(x).some(r => r[0] === 'account_manager'));
  if (!others.length) return modal('Сначала передайте бренды другому аккаунт-менеджеру', '<p class="lead">Других аккаунт-менеджеров нет — сначала назначьте кому-нибудь эту роль.</p>', 'Понятно', 'go');
  return modal('Сначала передайте бренды другому аккаунт-менеджеру', '<p class="lead">' + esc(s.name) + ' ведёт: ' + s.brands.map(esc).join(', ') + '. Кому передать?</p>' +
    '<div class="seg" role="group" aria-label="Кому передать">' + others.map((x, j) => '<button type="button" data-v="' + x.id + '"' + (j ? '' : ' class="on"') + '>' + esc(x.name) + '</button>').join('') + '</div>',
    then === 'off' ? 'Передать и отключить' : 'Передать и снять роль', 'danger').then(res => { if (!res) return;
    keyTouch(() => { const to = S.staff.find(x => x.id === +res.pick); to.brands = (to.brands || []).concat(s.brands);
      addLog('Бренды переданы', s.mail, [['Бренды', s.brands.join(', '), to.name]]); s.brands = [];
      if (then === 'off') { s.off = today(); s.offBy = actor()[0]; addLog('Отключение', s.mail, [['Статус', 'активен', 'отключён']]); }
      else { const ro = roleById(s.roles[i][0]); s.roles.splice(i, 1); addLog('Роль снята', s.mail, [['Роль', ro.name, '—']]); }
      paint(); toast('Бренды переданы: ' + to.name); }); });
}

// ── нажатия ──────────────────────────────────────────────────────────────────
document.addEventListener('click', e => {
  const t = e.target;
  const pb = t.closest('.mk-panel .seg button');
  if (pb) { if (pb.parentNode.id === 'mk-who') S.who = pb.dataset.v; else if (pb.parentNode.id === 'mk-cab') S.cab = pb.dataset.v; else S.rel = pb.dataset.v === '1'; reset(true); return; }
  if (t.closest('#mk-reset')) { reset(true); return; }
  if (t.closest('#mk-min')) { t.closest('.mk-panel').classList.toggle('min'); return; }
  const tb = t.closest('.top button');
  if (tb) {
    if (tb.closest('#tabs')) { closeAll(); S.view = null; S.page = tb.id === 't-team' ? null : { id: tb.id, name: tb.textContent.trim() }; paint(); window.scrollTo(0, 0); return; }
    return toast('«' + (tb.getAttribute('aria-label') || tb.title || tb.textContent.trim()).split(':')[0] + '» — вне макета');
  }
  const tab = t.closest('[data-tab]'); if (tab) { go(tab.dataset.tab); return; }
  // выпадающие .wz-dd
  const ddb = t.closest('[data-dd]'); if (ddb) { const k = 'dd:' + ddb.dataset.dd; S.menu = S.menu === k ? null : k; paint(); return; }
  const pk = t.closest('[data-pick]');
  if (pk && !pk.disabled) { const i = pk.dataset.pick.indexOf(':'), key = pk.dataset.pick.slice(0, i), v = pk.dataset.pick.slice(i + 1); S.menu = null;
    if (key === 'atitle') { if (v === '+') { S.add.tnew = true; S.add.title = ''; paint('[data-af="title"]'); return; } S.add.title = v; }
    if (key === 'etitle') { if (v === '+') { S.ed.tnew = true; S.ed.title = ''; paint('[data-ef="title"]'); return; } S.ed.title = v; }
    if (key === 'rarole') { S.ra.role = v; S.ra.err = null; }
    paint(); return; }
  if (S.menu && S.menu.indexOf('dd:') === 0 && !t.closest('.wz-dd')) { S.menu = null; paint(); }
  const P = t.closest('[data-pa]'); if (P && !P.disabled) { e.stopPropagation(); return pa(P.dataset.pa, +P.dataset.id, P); }
  const op = t.closest('[data-open]'); if (op) { S.open[op.dataset.open] = !S.open[op.dataset.open]; paint(); return; }
  const qk = t.closest('[data-quick]'); if (qk) { S.sf.quick = S.sf.quick === qk.dataset.quick && qk.classList.contains('pill') ? '' : qk.dataset.quick; paint(); return; }
  const A = t.closest('[data-a]'), av = A && A.dataset.a;
  if (av === 'add') { closeAll(); S.add = { email: '', sname: '', title: '', tnew: false, roles: lead() ? ['support'] : [], way: 'key' }; paint('[data-af="email"]'); return; }
  if (av === 'addcancel') { S.add = null; paint(); return; }
  if (av === 'addgo') return addGo();
  if (av === 'sreset') { S.sf = { q: '', role: '', title: '', sec: '', way: '', quick: '' }; paint(); return; }
  if (av === 'copy') { const i = document.getElementById('km-link'); i.select(); try { navigator.clipboard.writeText(i.value).catch(() => document.execCommand('copy')); } catch (er) { document.execCommand('copy'); } toast('Ссылка скопирована'); return; }
  if (av === 'nhide') { S.hidden = true; paint(); return; }
  if (av === 'nadd') { const list = cands().filter(r => S.pick[r.id]), n = list.reduce((x, r) => x + nIn(r.id), 0);
    return modal('Добавить «' + FN.name + '»', '<p class="lead">Действие откроется сразу у ' + nn(n) + ' — со следующего их действия: ' + list.map(r => '«' + esc(r.name) + '»').join(', ') + '.</p>', 'Коснуться ключа', 'go')
      .then(ok => ok && keyTouch(() => { list.forEach(r => { r.acc[FN.sec].push(FN.code); addLog('Изменение роли', r.name, [['Клиенты', '', '+ ' + FN.name]]); }); S.done = !cands().length; S.pick = {}; paint(); toast('Добавлено: у ' + nn(n)); })); }
  const wy = t.closest('[data-way]'); if (wy && S.add) { S.add.way = wy.dataset.way; paint(); return; }
  // журнал и фильтры списка: меню .at-f
  const m = t.closest('[data-m]'); if (m && m.closest('.at-f')) { S.menu = S.menu === m.dataset.m ? null : m.dataset.m; paint(); return; }
  const fo = t.closest('.at-opt');
  if (fo) { const at = [...fo.attributes].find(q => q.name.indexOf('data-f') === 0).name, v = fo.getAttribute(at);
    const k = { 'data-fw': 'who', 'data-fa': 'act', 'data-fr': 'area', 'data-fp': 'per' }[at], sk = { 'data-fsr': 'role', 'data-fst': 'title', 'data-fss': 'sec', 'data-fsw': 'way' }[at];
    if (k) S.f[k] = v; else S.sf[sk] = v; S.menu = null; paint(); return; }
  const g = t.closest('[data-g]'); if (g) { S.f.grp = g.dataset.g; paint(); return; }
  if (S.menu && !t.closest('.at-menu')) { S.menu = null; paint(); }
  const x = t.closest('[data-x]'); if (x && x.dataset.x === 'freset') { S.f = { q: '', qa: '', grp: '', who: '', act: '', area: '', per: 'all' }; paint(); return; }
  if (t.closest('button, input, label, a')) return;
  const pr = t.closest('[data-person]'); if (pr) return openView({ k: 'person', id: +pr.dataset.person });
  const rr = t.closest('[data-role]'); if (rr) { const v = rr.dataset.role; return openView({ k: 'role', id: isNaN(+v) ? v : +v }); }
});
document.addEventListener('click', e => { const b = e.target.closest('button[data-person]'); if (b) openView({ k: 'person', id: +b.dataset.person }); });
document.addEventListener('change', e => {
  const t = e.target;
  const ar = t.closest('[data-arole]'); if (ar) { const v = isNaN(+ar.dataset.arole) ? ar.dataset.arole : +ar.dataset.arole; S.add.roles = S.add.roles.filter(x => x !== v); if (ar.checked) S.add.roles.push(v);
    if (!S.add.roles.every(id => ['support', 'support_lead', 'support_head'].indexOf(id) >= 0)) S.add.way = 'key'; S.add.efield = null; paint(); return; }
  const np = t.closest('[data-npick]'); if (np) { S.pick[np.dataset.npick] = np.checked; paint(); return; }
  if (t.matches('[data-a="rtimed"]')) { S.ra.timed = t.checked; paint(t.checked ? '[data-rauntil]' : ''); return; }
  const sc = t.closest('[data-sec]'); if (sc) { const c = secById(sc.dataset.sec), k = S.rk;
    if (!sc.checked) delete k.acc[c.id];
    else if (!lead()) k.acc[c.id] = 'all';
    else { const have = personCodes(S.staff.find(z => z.id === me()), c).codes; k.acc[c.id] = actsOf(c).concat(lockOf(c)).map(x => x[0]).filter(x => have.indexOf(x) >= 0); if (!k.acc[c.id].length) delete k.acc[c.id]; }
    paint(); return; }
  const ac = t.closest('[data-act]'); if (ac) { const [cid, code] = ac.dataset.act.split(':'), c = secById(cid), k = S.rk;
    let cur = codesOf(k.acc, c).filter(x => x !== code); if (ac.checked) cur.push(code);
    const all = actsOf(c).concat(lockOf(c)).map(x => x[0]);
    if (!cur.length) delete k.acc[cid];
    else if (all.every(x => cur.indexOf(x) >= 0)) k.acc[cid] = 'all';   // отметили все по одному — галка раздела сама
    else k.acc[cid] = cur;
    paint(); return; }
});
document.addEventListener('input', e => {
  const t = e.target;
  const af = t.closest('[data-af]'); if (af) { S.add[af.dataset.af] = af.value; if (af.dataset.af === 'email') { const em = af.value.trim().toLowerCase(); const d = (S.staff.find(s => s.mail === em) || {}).id || 0; if (d !== (S.add._dup || 0)) { S.add._dup = d; paint('[data-af="email"]'); } } return; }
  const ef = t.closest('[data-ef]'); if (ef) { S.ed[ef.dataset.ef] = ef.value; return; }
  const rk = t.closest('[data-rk]'); if (rk) { S.rk[rk.dataset.rk] = rk.value; return; }
  if (t.matches('[data-rauntil]')) { S.ra.until = t.value; return; }
  if (t.matches('[data-sq]')) { S.sf.q = t.value; paint('[data-sq]'); return; }
  const q = t.closest('[data-fq]'); if (q) { S.f[q.dataset.fq] = q.value; paint('[data-fq="' + q.dataset.fq + '"]'); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('.scrim')) { document.querySelector('.scrim').click(); return; }
  if (e.key === 'Enter' && e.target.closest('.km-add [data-af]')) { e.preventDefault(); return addGo(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-person], [data-role]') && e.target.tagName !== 'BUTTON') { e.preventDefault(); e.target.click(); return; }
  const b = e.target.closest('[data-tab]'); if (!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
  const i = TABS.findIndex(x => x[0] === b.dataset.tab), n = TABS[(i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length][0];
  go(n); document.querySelector('[data-tab="' + n + '"]').focus();
});
let wasNarrow = null; addEventListener('resize', () => { if (narrow() !== wasNarrow) { wasNarrow = narrow(); paint(); } });
window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TABS.some(x => x[0] === h) && (h !== S.tab || S.view)) go(h); });

// Шапка владельца: вкладки «Сводка · Клиенты · Транзакции · Воронка · Команда».
(function () {
  document.querySelectorAll('#tabs > button, .top-in > button, .top-in a').forEach(b => b.classList.add('hidden'));
  ['tabs', 't-dash', 'b-clients', 't-atx', 't-fun', 't-team', 'b-wl', 'b-sup', 'b-aml', 'b-wal', 'b-chg', 'b-rb', 'b-lang', 'b-out']
    .forEach(id => { const el = document.getElementById(id); if (el) el.classList.remove('hidden'); });
  const tm = document.getElementById('t-team'); if (tm) tm.classList.add('on');
  // «Команда» на бою — широкий раздел (show() в src/admin.py): колонка и шапка
  // по 1320. Без этого шапка сжималась до 1040 и вкладки уезжали за край.
  document.querySelector('.wrap').classList.add('wide');
  document.getElementById('top-in').classList.add('wide');
  // Круг языка: подпись пишет i18n_admin.py — «RU».
  document.querySelectorAll('[data-lng]').forEach(b => { b.textContent = 'RU'; b.lang = 'ru'; });
  document.getElementById('me-sub').textContent = ' · владелец';
})();
// ── узкое окно: как на бою ───────────────────────────────────────────────────
// tabsFit — дословно src/admin.py: вкладки шапки «тесно» (без значков), не
// помогло — шапка в две строки (body.km-two), вкладки во всю ширину.
let tabsObs = null;
function tabsFit() {
  const t = document.getElementById('tabs');
  if (!t) return;
  if (!tabsObs) {
    tabsObs = new MutationObserver(ms => { if (ms.some(m => m.target !== t)) tabsFit(); });
    tabsObs.observe(t, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', tabsFit);
  }
  document.body.classList.remove('km-two');
  t.classList.remove('tight');
  if (t.scrollWidth > t.clientWidth + 1) t.classList.add('tight');
  if (t.classList.contains('hidden')) return;
  if (t.scrollWidth > t.clientWidth + 1) document.body.classList.add('km-two');
}
// Переключатель раздела: не встал рядом с «Командой» — своей строкой во всю
// ширину (.dash-head.wzh, как шаги визарда «WL»); текущая вкладка — на виду.
function segFit() {
  const h = document.querySelector('#v-team .dash-head'), s = h && h.querySelector('.seg');
  if (!s) return;
  h.classList.remove('wzh');
  if (s.scrollWidth > s.clientWidth + 1 || s.getBoundingClientRect().right > h.getBoundingClientRect().right + 1) h.classList.add('wzh');
  const on = s.querySelector('.on');
  if (on && s.scrollWidth > s.clientWidth)
    s.scrollLeft += on.getBoundingClientRect().left - s.getBoundingClientRect().left - (s.clientWidth - on.offsetWidth) / 2;
}
addEventListener('resize', segFit);
const paint0 = paint;
paint = function (f) { paint0(f); segFit(); };
reset();
tabsFit();

;(()=>{const b=document.createElement('button');b.type='button';b.className='b-out';b.title='Переключить тему';b.setAttribute('aria-label',b.title);b.textContent='◐';b.addEventListener('click',()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==='dark'?'light':'dark';});const p=document.querySelector('.who')||document.querySelector('.mk-panel');if(p)p.append(b);})();