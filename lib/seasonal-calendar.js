'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QuickJiraSeasonal = factory();
})(globalThis, function () {
  const DAY = 86400000;
  const VIETNAM_OFFSET = 7 * DAY / 24;
  const UNIX_JDN = 2440588;
  const SYNODIC = 29.530588853;
  const EPOCH = 2415021.076998695;
  const toISO = value => new Date(value).toISOString().slice(0, 10);
  const shift = (date, days) => toISO(Date.parse(date) + days * DAY);
  const today = (now = Date.now()) => toISO(now + VIETNAM_OFFSET);
  const untilMidnight = (now = Date.now()) => DAY - ((now + VIETNAM_OFFSET) % DAY);

  // Vietnamese civil lunar days use UTC+7. Month 11 contains the winter
  // solstice. In a 13-month cycle, the first month without a major solar
  // term following month 11 is intercalary (Meeus / Hồ Ngọc Đức method).
  const rad = Math.PI / 180;
  const sin = angle => Math.sin(angle * rad);
  function moonDay(cycle) {
    const t = cycle / 1236.85;
    const t2 = t * t;
    const t3 = t2 * t;
    const sun = 359.2242 + 29.10535608 * cycle - .0000333 * t2 - .00000347 * t3;
    const moon = 306.0253 + 385.81691806 * cycle + .0107306 * t2 + .00001236 * t3;
    const latitude = 21.2964 + 390.67050646 * cycle - .0016528 * t2 - .00000239 * t3;
    const mean = 2415020.75933 + SYNODIC * cycle + .0001178 * t2 - .000000155 * t3
      + .00033 * sin(166.56 + 132.87 * t - .009173 * t2);
    const correction = (.1734 - .000393 * t) * sin(sun) + .0021 * sin(2 * sun)
      - .4068 * sin(moon) + .0161 * sin(2 * moon) - .0004 * sin(3 * moon)
      + .0104 * sin(2 * latitude) - .0051 * sin(sun + moon) - .0074 * sin(sun - moon)
      + .0004 * sin(2 * latitude + sun) - .0004 * sin(2 * latitude - sun)
      - .0006 * sin(2 * latitude + moon) + .001 * sin(2 * latitude - moon)
      + .0005 * sin(2 * moon + sun);
    const delta = t < -11
      ? .001 + .000839 * t + .0002261 * t2 - .00000845 * t3 - .000000081 * t2 * t2
      : -.000278 + .000265 * t + .000262 * t2;
    return Math.floor(mean + correction - delta + .5 + 7 / 24);
  }

  function solarTerm(day) {
    const t = (day - .5 - 7 / 24 - 2451545) / 36525;
    const t2 = t * t;
    const anomaly = 357.52910 + 35999.05030 * t - .0001559 * t2 - .00000048 * t2 * t;
    const longitude = 280.46645 + 36000.76983 * t + .0003032 * t2
      + (1.914600 - .004817 * t - .000014 * t2) * sin(anomaly)
      + (.019993 - .000101 * t) * sin(2 * anomaly) + .000290 * sin(3 * anomaly);
    return Math.floor((((longitude % 360) + 360) % 360) / 30);
  }

  function monthEleven(year) {
    const yearEnd = Date.UTC(year, 11, 31) / DAY + UNIX_JDN;
    const cycle = Math.floor((yearEnd - 2415021) / SYNODIC);
    return solarTerm(moonDay(cycle)) >= 9 ? moonDay(cycle - 1) : moonDay(cycle);
  }

  function lunarDate(year, month, day) {
    const first = monthEleven(year - 1);
    const last = monthEleven(year);
    const cycle = Math.round((first - EPOCH) / SYNODIC);
    let offset = month + 1;
    if (last - first > 365) {
      for (let index = 1; index <= offset; index += 1) {
        if (solarTerm(moonDay(cycle + index)) === solarTerm(moonDay(cycle + index + 1))) {
          offset += 1;
          break;
        }
      }
    }
    return toISO((moonDay(cycle + offset) + day - 1 - UNIX_JDN) * DAY);
  }

  const themes = {
    tet: { name: 'Tết Nguyên đán', label: '27 tháng Chạp – mùng 5 Tết (âm lịch)', lunar: true,
      effects: ['Cánh mai rơi', 'Mưa cánh mai'] },
    vacation: { name: 'Nghỉ mát', effects: ['Sóng vỗ chậm', 'Lá dừa theo gió'] },
    april: { name: 'Ngày 30/04', dates: ['04-30', '05-01'], effects: ['Cờ bay theo gió', 'Cờ bay phấp phới'] },
    children: { name: 'Quốc tế Thiếu nhi', dates: ['06-01', '06-01'], effects: ['Dải đuôi diều trong gió', 'Bong bóng bay lên'] },
    birthday: { name: 'Sinh nhật', effects: ['Nến cháy', 'Nến cháy và giấy màu'] },
    moon: { name: 'Tết Trung thu', label: '13–15 tháng 8 âm lịch', lunar: true,
      effects: ['Mây trôi dưới trăng', 'Đèn ông sao đung đưa'] },
    school: { name: 'Khai giảng', dates: ['09-05', '09-05'], effects: ['Cánh phượng rơi', 'Mưa cánh phượng'] },
    halloween: { name: 'Halloween', dates: ['10-30', '10-31'], effects: ['Mắt bí ngô và dơi bay', 'Mắt bí ngô và đàn dơi'] },
    teachers: { name: 'Ngày 20/11', dates: ['11-19', '11-20'], effects: ['Cánh hướng dương rơi', 'Cánh hướng dương bay theo gió'] },
    christmas: { name: 'Giáng sinh', dates: ['12-20', '12-25'], effects: ['Tuyết nhẹ · Nắng ban ngày, đèn ban đêm', 'Tuyết dày · Nắng ban ngày, đèn ban đêm'] },
    newyear: { name: 'Tết Dương lịch', dates: ['01-01', '01-01'], effects: ['Bọt khí nổi', 'Bọt khí và ánh vàng'] },
    lantern: { name: 'Tết Nguyên Tiêu', label: 'Rằm tháng Giêng âm lịch', lunar: true, lunarMonth: 1, lunarDay: 15, effects: ["Đèn lồng đung đưa", "Ánh đèn phản chiếu mặt nước"] },
    womensday: { name: 'Quốc tế Phụ nữ', dates: ['03-08', '03-08'], effects: ["Cánh tulip chao rơi", "Tulip đung đưa trong nắng"] },
    hungking: { name: 'Giỗ Tổ Hùng Vương', label: 'Mùng 10 tháng 3 âm lịch', lunar: true, lunarMonth: 3, lunarDay: 10, effects: ["Sương trôi quanh bậc đền", "Cờ hội lay bên đền"] },
    doanngo: { name: 'Tết Đoan Ngọ', label: 'Mùng 5 tháng 5 âm lịch', lunar: true, lunarMonth: 5, lunarDay: 5, effects: ["Nhánh tre lay trong gió", "Lá tre xoay rơi"] },
    family: { name: 'Ngày Gia đình Việt Nam', dates: ['06-28', '06-28'], effects: ["Hơi trà bốc lên", "Tán lá lay ngoài cửa sổ"] },
    vulan: { name: 'Lễ Vu Lan', label: 'Rằm tháng 7 âm lịch', lunar: true, lunarMonth: 7, lunarDay: 15, effects: ["Nến cháy và gợn nước", "Nến cháy và cánh sen trôi"] },
    national: { name: 'Quốc khánh Việt Nam', dates: ['09-02', '09-02'], effects: ["Cờ lụa gợn theo gió", "Cờ lụa và nắng trên quảng trường"] },
    vietwomen: { name: 'Ngày Phụ nữ Việt Nam', dates: ['10-20', '10-20'], effects: ["Cánh hồng chao rơi", "Hoa hồng lay trong nắng"] },
    wealth: { name: 'Vía Thần Tài', lunar: true, lunarMonth: 1, lunarDay: 10, label: 'Mùng 10 tháng Giêng âm lịch', effects: ['Xu vàng xoay và lấp lánh', 'Mưa xu vàng'] },
    valentine: { name: 'Valentine', dates: ['02-14','02-14'], effects: ['Trái tim bay', 'Trái tim và ánh hồng'] },
    qixi: { name: 'Thất Tịch', lunar: true, lunarMonth: 7, lunarDay: 7, label: 'Mùng 7 tháng 7 âm lịch', effects: ['Sao băng và ngân hà', 'Ánh sao lấp lánh'] },
    kitchen: { name: 'Ông Công Ông Táo', lunar: true, label: '23 tháng Chạp âm lịch', effects: ['Hoa mai và bụi vàng', 'Bụi vàng bay'] },
    programmer: { name: 'Ngày Lập trình viên', label: 'Ngày thứ 256 trong năm', effects: ['Xung điện neon', 'Xung điện và màn hình phát sáng'] },
    eve: { name: 'Giao thừa Dương lịch', dates: ['12-31','12-31'], effects: ['Pháo hoa vàng', 'Pháo hoa và sao lấp lánh'] },
    culture: { name: 'Ngày Văn hóa Việt Nam', dates: ['11-24', '11-24'], effects: ["Ánh sáng trên trống đồng", "Ánh đèn lồng dao động"] }
  };

  const ids = Object.keys(themes);
  const priority = ['birthday', 'tet', 'april', 'children', 'moon', 'school', 'halloween', 'teachers', 'christmas', 'vacation', 'newyear', 'lantern', 'womensday', 'hungking', 'doanngo', 'family', 'vulan', 'national', 'vietwomen', 'culture', 'wealth', 'valentine', 'qixi', 'kitchen', 'programmer', 'eve'];
  function defaultRange(id, year) {
    if (id === 'kitchen' || id === 'programmer') {
      // Chạp 23 precedes the start of the Tết theme (Chạp 27) by four days.
      const day = id === 'kitchen' ? shift(defaultRange('tet', year)[0], -4) : shift(year + '-01-01', 255);
      return [day, day];
    }
    if (id === 'tet') {
      const first = lunarDate(year, 1, 1);
      // Derive the actual length of Chạp from the immediately preceding new moon.
      const firstDay = Date.parse(first) / DAY + UNIX_JDN;
      const cycle = Math.round((firstDay - EPOCH) / SYNODIC);
      const chapStart = moonDay(cycle - 1);
      return [toISO((chapStart + 26 - UNIX_JDN) * DAY), shift(first, 4)];
    }
    if (themes[id]?.lunarMonth) {
      const date = lunarDate(year, themes[id].lunarMonth, themes[id].lunarDay);
      return [date, date];
    }
    if (id === 'moon') return [lunarDate(year, 8, 13), lunarDate(year, 8, 15)];
    return themes[id]?.dates?.map(date => `${year}-${date}`) || null;
  }

  function validISO(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1900-01-01') return false;
    const millis = Date.parse(value);
    return Number.isFinite(millis) && toISO(millis) === value;
  }

  function validSchedule(value) {
    if (!value) return false;
    if (value.repeat === true) return [value.start, value.end].every(date =>
      typeof date === 'string' && /^\d{2}-\d{2}$/.test(date) && validISO(`2000-${date}`));
    return value.repeat === false && validISO(value.start) && validISO(value.end) && value.start <= value.end;
  }

  function validTheme(id) { return ids.includes(id); }
  function normalize(input) {
    const order = Array.isArray(input?.order) ? input.order.filter(validTheme) : [];
    return {
      motion: input?.motion !== false,
      fallback: input?.fallback === 'plain' ? 'plain' : 'default',
      order: [...new Set([...order, ...priority])],
      rules: Object.fromEntries(ids.map(id => {
        const rule = input?.rules?.[id];
        return [id, {
          enabled: rule?.enabled !== false,
          motion: rule?.motion !== false,
          effect: rule?.effect === 1 ? 1 : 0,
          schedule: validSchedule(rule?.schedule) ? rule.schedule : null
        }];
      }))
    };
  }

  function rangesFor(id, rule, date) {
    const year = Number(date.slice(0, 4));
    const schedule = rule.schedule;
    if (!schedule) return [defaultRange(id, year)].filter(Boolean);
    if (!schedule.repeat) return [[schedule.start, schedule.end]];
    return [year - 1, year].map(startYear => {
      const endYear = startYear + Number(schedule.end < schedule.start);
      return [`${startYear}-${schedule.start}`, `${endYear}-${schedule.end}`];
    }).filter(range => range.every(validISO));
  }

  function activeTheme(preferences, date, minute) {
    minute=minute||new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
    return preferences.order.find(id => {
      const rule = preferences.rules[id];
      return rule.enabled && rangesFor(id, rule, date).some(([start, end]) => start <= date && date <= end && (date!==start||minute>=(rule.schedule?.startTime||'00:00')) && (date!==end||minute<=(rule.schedule?.endTime||'23:59')));
    }) || '';
  }

  function accountKey(user) {
    const id = user?.accountId || user?.key || user?.username || user?.name;
    return id ? `qjl:seasonal:v1:${encodeURIComponent(String(id))}` : '';
  }

  function eventDate(id, year) {
    if (!Number.isInteger(year) || year < 1900 || year > 2199 || !validTheme(id)) return null;
    if (id === 'tet') return lunarDate(year, 1, 1);
    if (id === 'moon') return lunarDate(year, 8, 15);
    const theme = themes[id];
    if (theme.lunarMonth) return lunarDate(year, theme.lunarMonth, theme.lunarDay);
    if (id === 'halloween') return `${year}-10-31`;
    if (id === 'teachers') return `${year}-11-20`;
    if (id === 'christmas') return `${year}-12-25`;
    return defaultRange(id, year)?.[0] || null;
  }
  return { themes, ids, today, untilMidnight, defaultRange, eventDate, validSchedule, normalize, activeTheme, accountKey };
});
