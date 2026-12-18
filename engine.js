/* ============================================================
   浩然姓名学 · 推算引擎（纯本地，无网络请求）
   依赖 data/ 下各数据文件暴露的 window.NAME_DATA_* 与 window.BAZI_JIE_RAW
   同时兼容 Node 环境（module.exports）用于自测
   ============================================================ */
(function (root) {
  'use strict';
  var W = typeof window !== 'undefined' ? window : root;

  /* ---------- 基础常量 ---------- */
  var SHENG = { 木: '火', 火: '土', 土: '金', 金: '水', 水: '木' };
  var KE = { 木: '土', 土: '水', 水: '火', 火: '金', 金: '木' };
  var SHENG_A = [1, 2, 3, 4, 0], KE_A = [2, 3, 4, 0, 1]; // 0木 1火 2土 3金 4水
  var WX_NAME = ['木', '火', '土', '金', '水'];
  var GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
  var GAN_WX = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var ZHI_WX = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  var CANG = [['癸'], ['己', '癸', '辛'], ['甲', '丙', '戊'], ['乙'], ['戊', '乙', '癸'],
    ['丙', '戊', '庚'], ['丁', '己'], ['己', '丁', '乙'], ['庚', '壬', '戊'], ['辛'],
    ['戊', '辛', '丁'], ['壬', '甲']];
  var LV_SCORE = { '大吉': 100, '吉': 85, '半吉': 60, '凶': 30, '大凶': 12 };
  var LV_SANCAI = { '大吉': 95, '吉': 85, '半吉': 60, '凶': 35, '大凶': 20 };
  var LV_GUA = { '大吉': 96, '吉': 86, '平': 68, '凶': 44 };

  /* 生肖（序与地支一致） */
  var ANIMALS = ['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'];
  var ZHI_SX = { 子: '鼠', 丑: '牛', 寅: '虎', 卯: '兔', 辰: '龙', 巳: '蛇', 午: '马', 未: '羊', 申: '猴', 酉: '鸡', 戌: '狗', 亥: '猪' };
  var HABITS = {
    鼠: '米豆麦粟禾草宀口夕子辰申',
    牛: '艹禾宀田米豆车',
    虎: '山林木王宀午戌',
    兔: '艹木月禾宀米田未亥',
    龙: '水氵雨云日月宀申子辰',
    蛇: '口艹木禾虫巳酉丑',
    马: '艹禾木宀午寅戌',
    羊: '艹米禾木宀田未亥卯',
    猴: '木禾米宀山申子辰',
    鸡: '禾米豆虫宀山羽酉巳丑',
    狗: '宀口艹禾米戌寅午',
    猪: '宀口田禾米豆亥卯未'
  };
  var CHONG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  var HAI = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
  var HE6 = ['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'];
  var SANHE = ['申子辰', '寅午戌', '巳酉丑', '亥卯未'];
  var XING = ['寅巳', '巳申', '寅申', '丑戌', '戌未', '丑未', '子卯'];
  var SELF_XING = '辰午酉亥';
  var ZHI_CHARS = '子丑寅卯辰巳午未申酉戌亥';

  /* ---------- 字库解析 ---------- */
  function resolveChar(ch) {
    var C = W.NAME_DATA_CHARS || {}, A = W.NAME_DATA_ALIAS || {};
    if (C[ch]) return { ch: ch, key: ch, raw: C[ch], missing: false };
    if (A[ch] && C[A[ch]]) return { ch: ch, key: A[ch], raw: C[A[ch]], missing: false, mapped: true };
    return { ch: ch, key: ch, raw: null, missing: true };
  }
  function charInfo(ch) {
    var r = resolveChar(ch), v = r.raw;
    return {
      ch: ch, missing: r.missing,
      kx: v ? v[0] : 0, py: v ? v[1] : '', wx: v ? v[2] : '', rad: v ? v[3] : '',
      trad: v ? v[4] : '', ts: v ? v[5] : 0, struct: v ? v[6] : '', def: v ? v[7] : '',
      roots: (W.NAME_DATA_ROOTS || {})[r.key] || ''
    };
  }

  /* ---------- 姓氏 ---------- */
  var COMPOUND_SURNAMES = ('欧阳 太史 端木 上官 司马 东方 独孤 南宫 万俟 闻人 夏侯 诸葛 尉迟 公羊 赫连 澹台 皇甫 宗政 濮阳 公冶 太叔 申屠 公孙 慕容 仲孙 钟离 长孙 宇文 司徒 鲜于 司空 闾丘 子车 元官 司寇 巫马 公西 颛孙 壤驷 公良 漆雕 乐正 宰父 谷梁 拓跋 夹谷 轩辕 令狐 段干 百里 呼延 东郭 南门 羊舌 微生 公户 公玉 公仪 梁丘 公仲 公上 公门 公山 公坚 左丘 公伯 西门 公祖 第五 公乘 贯丘 公皙 南荣 东里 东宫 仲长 子书 子桑 即墨 达奚 褚师').split(' ');

  /* ---------- 五格 ---------- */
  function shuliWx(n) { return ['水', '木', '木', '火', '火', '土', '土', '金', '金', '水'][n % 10] || '水'; }
  function normShuli(n) { if (n > 81) { while (n > 81) n -= 80; } return n; }
  function wuge(sur, giv, infos) {
    var ks = infos.filter(function (i, idx) { return idx < sur.length; }).map(function (i) { return i.kx; });
    var kg = infos.filter(function (i, idx) { return idx >= sur.length; }).map(function (i) { return i.kx; });
    var s = sur.length, g = giv.length;
    var tian = s === 1 ? ks[0] + 1 : ks[0] + ks[1];
    var ren = ks[s - 1] + kg[0];
    var di = g === 1 ? kg[0] + 1 : kg[0] + kg[1];
    var zong = ks.reduce(function (a, b) { return a + b; }, 0) + kg.reduce(function (a, b) { return a + b; }, 0);
    var wai;
    if (s === 1 && g === 1) wai = 2;
    else if (s === 1) wai = kg[g - 1] + 1;
    else if (g === 1) wai = ks[0] + 1;
    else wai = ks[0] + kg[g - 1];
    return { tian: tian, ren: ren, di: di, wai: wai, zong: zong };
  }
  function shuliEntry(n) {
    var S = W.NAME_DATA_SHULI || {};
    var k = String(normShuli(n));
    return S[k] || { level: '平', poem: '—', text: '', keywords: '' };
  }

  /* ---------- 三才 / 三运 ---------- */
  function sancaiOf(wg) {
    var combo = shuliWx(wg.tian) + shuliWx(wg.ren) + shuliWx(wg.di);
    var S = W.NAME_DATA_SANCAI || {};
    var e = S[combo] || { level: '平', text: '' };
    return { combo: combo, level: e.level, text: e.text };
  }
  function rel(a, b) { // a 对 b 的五行关系
    if (a === b) return '比和';
    if (SHENG[a] === b) return a + '生' + b;
    if (SHENG[b] === a) return b + '生' + a;
    if (KE[a] === b) return a + '克' + b;
    return b + '克' + a;
  }
  function sanYun(wg) {
    var t = shuliWx(wg.tian), r = shuliWx(wg.ren), d = shuliWx(wg.di);
    var Y = W.NAME_DATA_YUNSHI || {};
    var k1 = 'base|' + r + '|' + d, k2 = 'succ|' + t + '|' + r, k3 = 'soc|' + t + '|' + r;
    return [
      { name: '基础运', key: 'base', rel: rel(r, d), src: r + '·' + d, e: Y[k1] || null },
      { name: '成功运', key: 'succ', rel: rel(t, r), src: t + '·' + r, e: Y[k2] || null },
      { name: '社交运', key: 'soc', rel: rel(t, r), src: t + '·' + r, e: Y[k3] || null }
    ];
  }

  /* ---------- 音律 ---------- */
  var TONE_MARKS = {
    'ā': ['a', 1], 'á': ['a', 2], 'ǎ': ['a', 3], 'à': ['a', 4],
    'ē': ['e', 1], 'é': ['e', 2], 'ě': ['e', 3], 'è': ['e', 4],
    'ī': ['i', 1], 'í': ['i', 2], 'ǐ': ['i', 3], 'ì': ['i', 4],
    'ō': ['o', 1], 'ó': ['o', 2], 'ǒ': ['o', 3], 'ò': ['o', 4],
    'ū': ['u', 1], 'ú': ['u', 2], 'ǔ': ['u', 3], 'ù': ['u', 4],
    'ǖ': ['ü', 1], 'ǘ': ['ü', 2], 'ǚ': ['ü', 3], 'ǜ': ['ü', 4], 'ü': ['ü', 0], 'ń': ['n', 2], 'ň': ['n', 3], 'ǹ': ['n', 4]
  };
  var TONE_NAMES = ['轻声', '阴平', '阳平', '上声', '去声'];
  function toneOf(py) {
    if (!py) return 0;
    for (var i = 0; i < py.length; i++) {
      var c = py[i];
      if (c === 'ü') continue;
      if (TONE_MARKS[c] && TONE_MARKS[c][1]) return TONE_MARKS[c][1];
      if ('āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ'.indexOf(c) >= 0) return TONE_MARKS[c][1];
    }
    return 0;
  }
  function plainPy(py) {
    var s = '';
    for (var i = 0; i < py.length; i++) {
      var c = py[i];
      s += TONE_MARKS[c] ? TONE_MARKS[c][0] : c;
    }
    return s;
  }
  function initialOf(py) {
    var p = plainPy(py || '');
    var m = p.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/);
    return m ? m[1] : '';
  }
  function phonetics(infos) {
    var tones = infos.map(function (i) { return toneOf(i.py); });
    var names = tones.map(function (t) { return TONE_NAMES[t]; });
    var ini = infos.map(function (i) { return initialOf(i.py); });
    var notes = [], level = 1; // 0宜 1平 2参半 3忌
    var pattern = tones.join('-');
    if (tones.indexOf(0) >= 0 || tones.length < 2) {
      notes.push('读音平顺自然，音律无碍。'); level = 1;
    } else if (infos.length === 2) {
      if (tones[0] === tones[1]) { notes.push('两字声调相同（' + names[0] + '叠' + names[1] + '），读来平板，起名时可换一字错开声调。'); level = 2; }
      else if (Math.abs(tones[0] - tones[1]) === 1) { notes.push('两字声调相邻（' + names[0] + '→' + names[1] + '），抑扬有致，朗朗上口。'); level = 0; }
      else { notes.push('声调一升一降（' + names[0] + '→' + names[1] + '），起伏分明，音律合宜。'); level = 0; }
    } else {
      var distinct = {}; tones.forEach(function (t) { if (t) distinct[t] = 1; });
      var n = Object.keys(distinct).length;
      var firstEqLast = tones[0] === tones[tones.length - 1];
      var allSame = n === 1;
      if (allSame) { notes.push('三字声调全同（' + names.join('·') + '），读来平板少起伏。'); level = 2; }
      else if (n >= 2 && !firstEqLast) { notes.push('三字声调错落（' + names.join('·') + '），抑扬相间，音律为佳。'); level = 0; }
      else { notes.push('三字声调首尾相同（' + names.join('·') + '），起伏略显重复，仍属平和。'); level = 1; }
    }
    // 声母避重（相邻）
    for (var i = 1; i < ini.length; i++) {
      if (ini[i] && ini[i - 1] && ini[i] === ini[i - 1] && ['w', 'y'].indexOf(ini[i]) < 0) {
        notes.push('相邻两字声母同为「' + ini[i] + '」，连读稍显拗口。');
        if (level === 0) level = 1;
        break;
      }
    }
    // 韵母全同
    var yun = infos.map(function (i) { return plainPy(i.py).replace(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])/, ''); });
    if (yun.length >= 2 && yun.every(function (y) { return y === yun[0]; })) {
      notes.push('各字韵母相同（' + yun[0] + '），念来有叠韵之感，可留意。');
      if (level === 0) level = 1;
    }
    return {
      tones: tones, toneNames: names, initials: ini, pattern: pattern,
      level: ['宜', '平', '参半', '忌'][level],
      score: [100, 78, 58, 35][level], notes: notes
    };
  }

  /* ---------- 生肖宜忌 ---------- */
  var ZHI_OF_ANIMAL = { 鼠: '子', 牛: '丑', 虎: '寅', 兔: '卯', 龙: '辰', 蛇: '巳', 马: '午', 羊: '未', 猴: '申', 鸡: '酉', 狗: '戌', 猪: '亥' };
  function zodiacJudge(animal, info) {
    var z0 = ZHI_OF_ANIMAL[animal];
    if (!z0) return null;
    var roots = (info.roots || '') + (info.rad || '');
    var hits = [], bads = [];
    // 地支字根（冲 害 合 会）
    for (var i = 0; i < roots.length; i++) {
      var c = roots[i];
      var z = ZHI_CHARS.indexOf(c) >= 0 ? c : (ZHI_OF_ANIMAL[c] ? c : (ZHI_SX[c] ? ZHI_SX[c] : null));
      if (!z) continue;
      var pair = z0 + z;
      if (CHONG.indexOf(pair) >= 0 || CHONG.indexOf(z + z0) >= 0) bads.push('字根含「' + ZHI_SX[z] + '」（' + z + '），与生肖' + animal + '（' + z0 + '）相冲');
      else if (HAI.indexOf(pair) >= 0 || HAI.indexOf(z + z0) >= 0) bads.push('字根含「' + ZHI_SX[z] + '」（' + z + '），与生肖' + animal + '（' + z0 + '）相害');
      else if (z !== z0 && XING.indexOf(pair) >= 0 || XING.indexOf(z + z0) >= 0) bads.push('字根含「' + ZHI_SX[z] + '」（' + z + '），与生肖' + animal + '（' + z0 + '）相刑');
      else if (HE6.indexOf(pair) >= 0 || HE6.indexOf(z + z0) >= 0) hits.push('字根含「' + ZHI_SX[z] + '」（' + z + '），与生肖' + animal + '六合');
      else if (z !== z0 && SANHE.some(function (g) { return g.indexOf(z0) >= 0 && g.indexOf(z) >= 0; })) hits.push('字根含「' + ZHI_SX[z] + '」（' + z + '），与生肖' + animal + '三合');
    }
    // 喜用字根
    var habit = HABITS[animal] || '';
    for (var j = 0; j < roots.length; j++) {
      var r = roots[j];
      if (habit.indexOf(r) >= 0) {
        var rr = (r === '氵' || r === '水') ? '水' : (r === '艹' || r === '木' || r === '禾' || r === '林') ? '木' : r;
        hits.push('字含「' + r + '」字根，合生肖' + animal + '习性');
      }
    }
    // 去重
    hits = hits.filter(function (v, i, a) { return a.indexOf(v) === i; });
    bads = bads.filter(function (v, i, a) { return a.indexOf(v) === i; });
    var level, score;
    if (bads.length && !hits.length) { level = '忌'; score = 32; }
    else if (bads.length && hits.length) { level = '参半'; score = 58; }
    else if (hits.length) { level = '宜'; score = 100; }
    else { level = '平'; score = 72; }
    return { animal: animal, zhi: z0, level: level, score: score, hits: hits, bads: bads };
  }

  /* ---------- 八字（节气 + 日主强弱 + 喜用） ---------- */
  var JIE_YEARS = [], JIE_T = [], JIE_READY = false;
  function jieInit() {
    if (JIE_READY) return;
    var raw = W.BAZI_JIE_RAW || '';
    raw.split(';').forEach(function (it) {
      var p = it.split(':');
      if (p.length === 2) {
        JIE_YEARS.push(+p[0]);
        JIE_T.push(p[1].split(',').map(Number));
      }
    });
    JIE_READY = true;
  }
  function prevJie(t) {
    jieInit();
    var best = null;
    for (var yi = 0; yi < JIE_YEARS.length; yi++) {
      var arr = JIE_T[yi], y = JIE_YEARS[yi];
      for (var k = 0; k < 24; k += 2) {
        if (arr[k] <= t && (best === null || arr[k] > best.t)) best = { t: arr[k], y: y, idx: k };
      }
    }
    return best;
  }
  function dayIndex(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    var jdn = d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
    var idx = (jdn - 2415021 + 10) % 60;
    return idx < 0 ? idx + 60 : idx;
  }
  function tenGod(dg, og) {
    var dw = GAN_WX[dg], ow = GAN_WX[og];
    var same = (dg % 2) === (og % 2);
    if (dw === ow) return same ? '比肩' : '劫财';
    if (SHENG[dw] === ow) return same ? '食神' : '伤官';
    if (KE[dw] === ow) return same ? '偏财' : '正财';
    if (KE[ow] === dw) return same ? '七杀' : '正官';
    return same ? '偏印' : '正印';
  }
  function baziCompute(y, m, d, hh, mi) {
    jieInit();
    var wall = Date.UTC(y, m - 1, d, hh, mi, 0) / 1000;
    var pj = prevJie(wall);
    if (!pj) return null;
    var yearGZ = (pj.idx >= 2) ? pj.y : pj.y - 1;
    var yearIdx = ((yearGZ - 1984) % 60 + 60) % 60;
    var monthOrder;
    switch (pj.idx) {
      case 2: monthOrder = 1; break; case 4: monthOrder = 2; break; case 6: monthOrder = 3; break;
      case 8: monthOrder = 4; break; case 10: monthOrder = 5; break; case 12: monthOrder = 6; break;
      case 14: monthOrder = 7; break; case 16: monthOrder = 8; break; case 18: monthOrder = 9; break;
      case 20: monthOrder = 10; break; case 22: monthOrder = 11; break; default: monthOrder = 12;
    }
    var monthZhi = (monthOrder + 1) % 12;
    var yearGan = yearIdx % 10;
    var tigerGan = [2, 4, 6, 8, 0][yearGan % 5];
    var monthGan = (tigerGan + monthOrder - 1) % 10;
    var monthIdx = 0;
    for (var i = 0; i < 60; i++) if (i % 10 === monthGan && i % 12 === monthZhi) { monthIdx = i; break; }
    var dy = y, dm = m, dd = d;
    if (hh >= 23) { var dt = new Date(Date.UTC(y, m - 1, d)); dt.setUTCDate(dt.getUTCDate() + 1); dy = dt.getUTCFullYear(); dm = dt.getUTCMonth() + 1; dd = dt.getUTCDate(); }
    var dayIdx = dayIndex(dy, dm, dd);
    var zhiShi = Math.floor(((hh + 1) % 24) / 2);
    var ratGan = [0, 2, 4, 6, 8][dayIdx % 5];
    var hourGan = (ratGan + zhiShi) % 10;
    var hourIdx = 0;
    for (var j = 0; j < 60; j++) if (j % 10 === hourGan && j % 12 === zhiShi) { hourIdx = j; break; }
    return baziFromIdxs([yearIdx, monthIdx, dayIdx, hourIdx]);
  }

  function baziFromIdxs(idxs) {
    var yearIdx = idxs[0], monthIdx = idxs[1], dayIdx = idxs[2], hourIdx = idxs[3];
    var monthZhi = monthIdx % 12;
    var labels = ['年', '月', '日', '时'];
    var dg = dayIdx % 10, dwx = GAN_WX[dg];
    var pillars = idxs.map(function (ix, k) {
      var g = ix % 10, z = ix % 12;
      return {
        label: labels[k], gz: GAN[g] + ZHI[z], gan: GAN[g], zhi: ZHI[z],
        ganWx: WX_NAME[GAN_WX[g]], zhiWx: WX_NAME[ZHI_WX[z]],
        god: k === 2 ? '日主' : tenGod(dg, g),
        cang: CANG[z].map(function (cg) { return { gan: cg, wx: WX_NAME[GAN.indexOf(cg)], god: tenGod(dg, GAN.indexOf(cg)) }; })
      };
    });
    /* 日主强弱（简化量化） */
    var score = 0;
    var monthMainGod = tenGod(dg, GAN.indexOf(CANG[monthZhi][0]));
    var grp = function (god) { return (god === '比肩' || god === '劫财') ? '比劫' : (god === '正印' || god === '偏印') ? '印' : (god === '食神' || god === '伤官') ? '食伤' : (god === '正财' || god === '偏财') ? '财' : '官杀'; };
    var GW0 = { 比劫: 45, 印: 40, 食伤: -22, 财: -30, 官杀: -36 };
    score += GW0[grp(monthMainGod)];
    // 月支藏干余气（与日主同五行者扶身）
    for (var k = 1; k < CANG[monthZhi].length; k++) if (GAN_WX[GAN.indexOf(CANG[monthZhi][k])] === dwx) score += 8;
    // 通根
    var rootCount = 0;
    for (var q = 0; q < 4; q++) {
      if (q === 1) continue;
      var zb = idxs[q] % 12;
      if (CANG[zb].some(function (cg) { return GAN_WX[GAN.indexOf(cg)] === dwx; })) { score += rootCount === 0 ? 12 : 5; rootCount++; }
    }
    // 天干（除日干）
    var GW = { 比劫: 9, 印: 8, 食伤: -6, 财: -8, 官杀: -10 };
    for (var q2 = 0; q2 < 4; q2++) {
      if (q2 === 2) continue;
      score += GW[grp(tenGod(dg, idxs[q2] % 10))];
    }
    // 其他地支本气（除月支）
    var ZW = { 比劫: 11, 印: 10, 食伤: -6, 财: -8, 官杀: -11 };
    for (var q3 = 0; q3 < 4; q3++) {
      if (q3 === 1) continue;
      score += ZW[grp(tenGod(dg, GAN.indexOf(CANG[idxs[q3] % 12][0])))];
    }
    var level = score >= 8 ? '偏旺' : score <= -8 ? '偏弱' : '中和';
    var wxD = WX_NAME[dwx];
    var xi, ji, xiText;
    if (level === '偏旺') {
      xi = [KE[wxD], WX_NAME[KE_A.indexOf(dwx)], SHENG[wxD]];
      ji = [wxD, WX_NAME[SHENG_A.indexOf(dwx)]];
      xiText = '日主' + wxD + '偏旺，宜以财（' + KE[wxD] + '）、官杀（' + WX_NAME[KE_A.indexOf(dwx)] + '）、食伤（' + SHENG[wxD] + '）泄耗为用。';
    } else if (level === '偏弱') {
      xi = [WX_NAME[SHENG_A.indexOf(dwx)], wxD];
      ji = [KE[wxD], WX_NAME[KE_A.indexOf(dwx)], SHENG[wxD]];
      xiText = '日主' + wxD + '偏弱，宜以印（' + WX_NAME[SHENG_A.indexOf(dwx)] + '）、比劫（' + wxD + '）生扶为用。';
    } else {
      var mwx = GAN_WX[GAN.indexOf(CANG[monthZhi][0])];
      xi = [WX_NAME[mwx], WX_NAME[SHENG[mwx]]];
      ji = [WX_NAME[KE[mwx]]];
      xiText = '日主' + wxD + '中和，以月令' + WX_NAME[mwx] + '为调候之要，顺势调衡即可。';
    }
    xi = xi.filter(function (v, i2, a2) { return a2.indexOf(v) === i2; });
    return {
      pillars: pillars, dayGan: GAN[dg], dayMaster: wxD, score: score, level: level,
      xi: xi, ji: ji, xiText: xiText,
      zodiac: ANIMALS[(idxs[0] % 12)] , zodiacZhi: ZHI[idxs[0] % 12],
      yearGZ: GAN[idxs[0] % 10] + ZHI[idxs[0] % 12]
    };
  }


  function parseGZ(gz) {
    if (!gz || gz.length !== 2) return -1;
    var g = GAN.indexOf(gz.charAt(0)), z = ZHI.indexOf(gz.charAt(1));
    if (g < 0 || z < 0) return -1;
    for (var i = 0; i < 60; i++) if (i % 10 === g && i % 12 === z) return i;
    return -1;
  }
  function gzName(ix) { return GAN[ix % 10] + ZHI[ix % 12]; }
  function validateGZPillars(b) {
    var keys = [['yearGZ', '年柱'], ['monthGZ', '月柱'], ['dayGZ', '日柱'], ['hourGZ', '时柱']];
    var idxs = [];
    for (var i = 0; i < keys.length; i++) {
      var v = b[keys[i][0]];
      if (!v) return { error: '请选择完整四柱干支（年柱、月柱、日柱、时柱）。' };
      var ix = parseGZ(v);
      if (ix < 0) return { error: keys[i][1] + '「' + v + '」不是六十甲子，请重新选择。' };
      idxs.push(ix);
    }
    var yg = idxs[0] % 10, mg = idxs[1] % 10, mz = idxs[1] % 12;
    var mOrder = (mz - 2 + 12) % 12;
    var tiger = [2, 4, 6, 8, 0][yg % 5];
    var expectMG = (tiger + mOrder) % 10;
    if (mg !== expectMG) {
      var mgIx = 0, mzW = (mOrder + 2) % 12;
      for (var j = 0; j < 60; j++) if (j % 10 === expectMG && j % 12 === mzW) { mgIx = j; break; }
      return { error: '四柱不成立：' + gzName(idxs[0]) + '年见' + ZHI[mzW] + '月，月干应为「' + GAN[expectMG] + '」（即' + gzName(mgIx) + '月），请核对月柱。' };
    }
    var dg = idxs[2] % 10, hg = idxs[3] % 10, hz = idxs[3] % 12;
    var rat = [0, 2, 4, 6, 8][dg % 5];
    var expectHG = (rat + hz) % 10;
    if (hg !== expectHG) {
      var hgIx = 0;
      for (var k = 0; k < 60; k++) if (k % 10 === expectHG && k % 12 === hz) { hgIx = k; break; }
      return { error: '四柱不成立：' + gzName(idxs[2]) + '日见' + ZHI[hz] + '时，时干应为「' + GAN[expectHG] + '」（即' + gzName(hgIx) + '时），请核对时柱。' };
    }
    return { idxs: idxs };
  }
  function lunarToSolar(y, m, d, leap) {
    var LC = W.Lunar && (W.Lunar.Lunar || W.Lunar);
    if (!LC) return { error: '农历转换组件未加载，请刷新页面重试。' };
    y = +y; m = +m; d = +d;
    if (!(y >= 1900 && y <= 2100)) return { error: '农历年份需在 1900–2100 之间。' };
    if (!(m >= 1 && m <= 12)) return { error: '农历月份需在 1–12 之间。' };
    if (!(d >= 1 && d <= 30)) return { error: '农历日期需在 1–30 之间。' };
    try {
      var lm = LC.fromYmd(y, leap ? -m : m, d);
      var sol = lm.getSolar();
      return {
        y: sol.getYear(), m: sol.getMonth(), d: sol.getDay(),
        text: '农历' + lm.getYear() + '年' + lm.getMonthInChinese() + '月' + lm.getDayInChinese()
      };
    } catch (e) {
      var msg = e && e.message ? String(e.message) : '';
      var CNM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
      if (/wrong lunar year/i.test(msg)) return { error: '农历' + y + '年没有闰' + (CNM[m - 1] || m) + '月；如记错闰月，请取消勾选「闰月」。' };
      if (/days in lunar year/i.test(msg)) {
        var dm = msg.match(/only (\d+) days/i);
        return { error: '农历' + y + '年' + (leap ? '闰' : '') + (CNM[m - 1] || m) + '月只有' + (dm ? dm[1] : '29') + '天，没有' + d + '日。' };
      }
      return { error: '农历日期不存在，请检查年月日。' };
    }
  }
  function baziFromBirth(b) {
    if (!b) return null;
    var mode = b.mode || 'solar';
    if (mode === 'gz') {
      var v = validateGZPillars(b);
      if (v.error) throw new Error(v.error);
      var r = baziFromIdxs(v.idxs);
      if (r) r.inputMode = 'gz';
      return r;
    }
    if (mode === 'lunar') {
      var ls = lunarToSolar(b.y, b.m, b.d, !!b.leap);
      if (ls.error) throw new Error(ls.error);
      var hh = (b.hh != null && b.hh !== '') ? +b.hh : 12;
      var mi = (b.mi != null && b.mi !== '') ? +b.mi : 0;
      var bzL = baziCompute(ls.y, ls.m, ls.d, hh, mi);
      if (bzL) {
        bzL.inputMode = 'lunar';
        bzL.lunarText = ls.text + '（合公历 ' + ls.y + '年' + ls.m + '月' + ls.d + '日）';
      }
      return bzL;
    }
    if (b.y && b.m && b.d) {
      var hs = (b.hh != null && b.hh !== '') ? +b.hh : 12;
      var ms = (b.mi != null && b.mi !== '') ? +b.mi : 0;
      return baziCompute(+b.y, +b.m, +b.d, hs, ms);
    }
    return null;
  }

  /* ---------- 姓名卦象 ---------- */
  var TRI_BY_NUM = { 1: '乾', 2: '兑', 3: '离', 4: '震', 5: '巽', 6: '坎', 7: '艮', 8: '坤' };
  var TRI_BITS = { 乾: 7, 兑: 3, 离: 5, 震: 1, 巽: 6, 坎: 2, 艮: 4, 坤: 0 }; // bit0=初爻
  var NUM_BY_BITS = { 7: 1, 3: 2, 5: 3, 1: 4, 6: 5, 2: 6, 4: 7, 0: 8 };
  function nameGua(surSum, givSum) {
    var G = W.NAME_DATA_GUA || {};
    var upN = surSum % 8; if (upN === 0) upN = 8;
    var loN = givSum % 8; if (loN === 0) loN = 8;
    var total = surSum + givSum;
    var dong = total % 6; if (dong === 0) dong = 6;
    var up = TRI_BY_NUM[upN], lo = TRI_BY_NUM[loN];
    var ben = G[up + '|' + lo];
    // 变卦：翻动爻
    var bits = TRI_BITS[lo] | (TRI_BITS[up] << 3);
    var b2 = bits ^ (1 << (dong - 1));
    var lo2 = NUM_BY_BITS[b2 & 7], up2 = NUM_BY_BITS[(b2 >> 3) & 7];
    var bian = G[TRI_BY_NUM[up2] + '|' + TRI_BY_NUM[lo2]];
    return {
      upNum: upN, loNum: loN, upName: up, loName: lo, dong: dong,
      benName: ben ? ben[0] : '', benText: ben ? ben[1] : '', benLevel: ben ? ben[2] : '平',
      bianName: bian ? bian[0] : '', bianText: bian ? bian[1] : '', bianLevel: bian ? bian[2] : '平',
      score: LV_GUA[ben ? ben[2] : '平'] || 68,
      formula: '上卦 = 姓笔画 ' + surSum + ' ÷ 8 余 ' + (surSum % 8) + '（' + up + '）；下卦 = 名笔画 ' + givSum + ' ÷ 8 余 ' + (givSum % 8) + '（' + lo + '）；动爻 = 总笔画 ' + total + ' ÷ 6 余 ' + (total % 6) + '（第' + dong + '爻）'
    };
  }

  /* ---------- 综合解析 ---------- */
  function analyze(opts) {
    var sur = (opts.surname || '').trim(), giv = (opts.given || '').trim();
    var full = sur + giv;
    if (!sur || !giv) return { error: '请分别填写姓氏与名字。' };
    if (full.length > 4) return { error: '姓名最长四字（复姓双名）。' };
    if (full.length < 2) return { error: '姓名至少两字。' };
    var infos = full.split('').map(charInfo);
    var missing = infos.filter(function (i) { return i.missing; });
    if (missing.length) return { error: '字库中未收录：' + missing.map(function (i) { return i.ch; }).join('、') + '，请检查是否输入了生僻字或繁体异体。' };
    var wg = wuge(sur, giv, infos);
    var wx = { tian: shuliWx(wg.tian), ren: shuliWx(wg.ren), di: shuliWx(wg.di), wai: shuliWx(wg.wai), zong: shuliWx(wg.zong) };
    var ge = {
      tian: { name: '天格', role: '祖运 · 先天', n: wg.tian, wx: wx.tian, e: shuliEntry(wg.tian), weight: 0, note: '天格为先天祖运，单姓为姓笔画加一，复姓为两字之和，不计入吉凶评分。' },
      ren: { name: '人格', role: '主运 · 核心', n: wg.ren, wx: wx.ren, e: shuliEntry(wg.ren), weight: 40, note: '人格又称主运，为姓名之核心，主人一生的性格、才能与中年前运势。' },
      di: { name: '地格', role: '前运 · 根基', n: wg.di, wx: wx.di, e: shuliEntry(wg.di), weight: 20, note: '地格又称前运，主少年至中年前期的根基、家庭与助手缘分。' },
      wai: { name: '外格', role: '副运 · 外缘', n: wg.wai, wx: wx.wai, e: shuliEntry(wg.wai), weight: 15, note: '外格又称副运，主外在人缘、社交与外部助力。' },
      zong: { name: '总格', role: '后运 · 总括', n: wg.zong, wx: wx.zong, e: shuliEntry(wg.zong), weight: 25, note: '总格又称后运，主中年以后至晚年的总运势。' }
    };
    var shuliScore = Math.round((LV_SCORE[ge.ren.e.level] * 40 + LV_SCORE[ge.zong.e.level] * 25 + LV_SCORE[ge.di.e.level] * 20 + LV_SCORE[ge.wai.e.level] * 15) / 100);
    var sc = sancaiOf(wg), sancaiScore = LV_SANCAI[sc.level] || 60;
    var sy = sanYun(wg);
    var ph = phonetics(infos);
    var gua = nameGua(infos.slice(0, sur.length).reduce(function (a, b) { return a + b.kx; }, 0), infos.slice(sur.length).reduce(function (a, b) { return a + b.kx; }, 0));

    /* 八字 */
    var bz = null;
    if (opts.birth) {
      try { bz = baziFromBirth(opts.birth); } catch (e) { return { error: (e && e.message) ? e.message : '生辰无法换算，请检查日期。' }; }
      if (!bz) return { error: '生辰信息不完整，无法推算四柱。' };
    }
    /* 生肖 */
    var animal = opts.zodiac && opts.zodiac !== 'auto' ? opts.zodiac : (bz ? bz.zodiac : '');
    if (animal === 'auto') animal = bz ? bz.zodiac : '';
    var zjChars = infos.slice(sur.length).map(function (i) { return { ch: i.ch, j: animal ? zodiacJudge(animal, i) : null }; });
    var zj = animal ? (function () {
      var arr = zjChars.map(function (x) { return x.j; }).filter(Boolean);
      if (!arr.length) return null;
      var sc0 = Math.round(arr.reduce(function (a, b) { return a + b.score; }, 0) / arr.length);
      var lv0 = sc0 >= 92 ? '宜' : sc0 >= 62 ? '平' : '忌';
      return {
        animal: animal, zhi: ZHI_OF_ANIMAL[animal], chars: zjChars, score: sc0, avg: sc0, level: lv0,
        levelScore: sc0,
        text: lv0 === '宜' ? '名字用字与生肖' + animal + '相合，得其所喜。' : lv0 === '平' ? '名字用字与生肖' + animal + '无冲无合，平稳无碍。' : '名字用字与生肖' + animal + '有冲害之嫌，可作参考。'
      };
    })() : null;

    /* 字义五行 & 八字喜用匹配 */
    var givInfos = infos.slice(sur.length);
    var ziyiScore = 78, ziyiNote = '';
    var baziScore = null;
    if (bz) {
      var n = givInfos.length, good = 0, bad = 0;
      givInfos.forEach(function (i) {
        if (bz.xi.indexOf(i.wx) >= 0) good++;
        if (bz.ji.indexOf(i.wx) >= 0) bad++;
      });
      baziScore = Math.max(10, Math.min(100, Math.round(55 + 45 * (good / n) - 22 * (bad / n))));
      if (good > 0 && bad === 0) ziyiNote = '名用字五行含喜用（' + bz.xi.join('、') + '），与八字喜用相合。';
      else if (good > 0) ziyiNote = '名用字中有喜用之字，亦见忌神之字，喜忌参半。';
      else if (bad > 0) ziyiNote = '名用字五行偏于忌神（' + bz.ji.join('、') + '），对八字补益不足。';
      else ziyiNote = '名用字五行不犯忌神，亦未直接补喜用，属平稳。';
      ziyiScore = baziScore;
    } else {
      ziyiNote = '未填生辰：仅列出名用字的字义与五行属性，补益之判待合参八字后再定。';
    }

    /* 综合五维 */
    var dims = [
      { key: 'shuli', name: '五格数理', score: Math.round(shuliScore * 0.72 + sancaiScore * 0.28), note: '数理 ' + shuliScore + ' · 三才 ' + sancaiScore },
      { key: 'yinlv', name: '音律声韵', score: ph.score, note: ph.level },
      { key: 'ziyi', name: '字义五行', score: bz ? ziyiScore : null, note: bz ? '配喜用 ' + bz.xi.join('、') : '未合八字' },
      { key: 'sx', name: '生肖属相', score: zj ? zj.score : null, note: zj ? '生肖' + zj.animal + ' · ' + zj.level : '未选生肖' },
      { key: 'gua', name: '姓名卦象', score: gua.score, note: gua.benName + ' · ' + gua.benLevel }
    ];
    var wts = { shuli: 0.32, yinlv: 0.16, ziyi: 0.18, sx: 0.16, gua: 0.10, bazi: 0.08 };
    var total = 0, wsum = 0;
    dims.forEach(function (d) {
      var w = wts[d.key];
      if (d.key === 'ziyi' && bz) w = wts.ziyi + wts.bazi;
      if (d.score == null) return;
      total += d.score * w; wsum += w;
    });
    if (bz && baziScore != null) { total += baziScore * 0; } // 已并入字义权重
    // 未填八字时：把 ziyi 权重按现存维度分摊，避免虚分
    var finalScore = wsum > 0 ? Math.round(total / wsum) : 0;
    var grade = finalScore >= 90 ? '上上' : finalScore >= 82 ? '上吉' : finalScore >= 72 ? '中吉' : finalScore >= 62 ? '平吉' : finalScore >= 50 ? '平平' : '欠佳';

    /* 断语 */
    var verdicts = [];
    verdicts.push('五格数理：人格 ' + wg.ren + ' 数（' + ge.ren.e.level + '·' + ge.ren.e.poem + '），总格 ' + wg.zong + ' 数（' + ge.zong.e.level + '·' + ge.zong.e.poem + '），地格 ' + wg.di + ' 数（' + ge.di.e.level + '·' + ge.di.e.poem + '），外格 ' + wg.wai + ' 数（' + ge.wai.e.level + '·' + ge.wai.e.poem + '）。' + (ge.ren.e.level === '大凶' || ge.ren.e.level === '凶' ? '人格为姓名主运，见凶数，宜从读音、字义与后运吉格相扶，或考虑更名。' : ge.ren.e.level === '大吉' ? '人格得大吉数，主运根基厚实，为本名最有力之处。' : '人格数理中平有吉，主运平稳。'));
    verdicts.push('三才配置：天格' + wx.tian + '、人格' + wx.ren + '、地格' + wx.di + '，成「' + sc.combo + '」之局，为' + sc.level + '。' + (sc.text || '').split('；')[0].replace(/。$/,'') + '。');
    verdicts.push('音律：' + ph.notes[0]);
    if (givInfos.length) {
      var tradLine = givInfos.map(function (i) { return i.ch + '（' + i.wx + (i.trad && i.trad !== i.ch ? '，繁体' + i.trad : '') + '）'; }).join('、');
      verdicts.push('字义五行：名用字 ' + tradLine + '。' + ziyiNote);
    }
    if (zj) verdicts.push('生肖属相（' + zj.animal + '）：' + (zj.chars.map(function (x) { return x.ch + '—' + x.j.level; }).join('，')) + '。' + zj.text);
    if (bz) verdicts.push('八字合参：年柱' + bz.pillars[0].gz + '、月柱' + bz.pillars[1].gz + '、日柱' + bz.pillars[2].gz + '、时柱' + bz.pillars[3].gz + '，日主' + bz.dayGan + bz.dayMaster + bz.level + '。' + bz.xiText);
    verdicts.push('姓名卦象：得「' + gua.benName + '」，' + gua.benText + '动爻在第' + gua.dong + '爻，变为「' + gua.bianName + '」，' + gua.bianText);

    var advice = [];
    if (ge.ren.e.level === '凶' || ge.ren.e.level === '大凶' || ge.di.e.level === '凶' || ge.di.e.level === '大凶' || ge.zong.e.level === '凶' || ge.zong.e.level === '大凶') {
      advice.push('数理有凶格：若为成年改名，优先调换名中一字，使人格或总格落在吉数；若为既定常用名，则以其字义、音律及行事德行补之。');
    }
    if (sc.level === '凶' || sc.level === '大凶') advice.push('三才配置偏凶：起名时优先选使「天·人·地」形成相生之局的笔画组合，三才为姓名的骨架。');
    if (ph.level === '参半' || ph.level === '忌') advice.push('音律稍逊：留意声调错落与声母避重，名字以顺口、响亮、少歧义为上。');
    if (zj && zj.level === '忌') advice.push('生肖用字有冲：若尚未定名，可换用与生肖' + zj.animal + '相合之字根；若已定名，作参考即可，不必过虑。');
    if (bz && baziScore != null && baziScore < 60) advice.push('八字喜用：名用字对喜用（' + bz.xi.join('、') + '）补益偏弱，可考虑通过别的用字或后天调理补足。');
    if (!advice.length) advice.push('各项指标未见明显短板，可按此名使用；名字是助力，后天行事与德行才是根本。');

    return {
      surname: sur, given: giv, full: full, gender: opts.gender || 'm',
      infos: infos, wuge: wg, wx: wx, ge: ge, shuliScore: shuliScore,
      sancai: sc, sancaiScore: sancaiScore, sanyun: sy, phonetics: ph,
      gua: gua, bazi: bz, zodiac: zj, zodiacInfo: animal,
      ziyi: { score: baziScore != null ? baziScore : null, note: ziyiNote },
      dims: dims, total: finalScore, grade: grade,
      verdicts: verdicts, advice: advice
    };
  }

  /* ---------- 起名选字 ---------- */
  function candidatePool(gender) {
    var P = W.NAME_DATA_POOL || {}, C = W.NAME_DATA_CHARS || {};
    var keys = {};
    Object.keys(P).forEach(function (ch) {
      var t = P[ch];
      if (gender === 'f' && t === 'm') return;
      if (gender === 'm' && t === 'f') return;
      if (C[ch]) keys[ch] = 1;
    });
    return Object.keys(keys);
  }
  function suggest(opts) {
    var sur = (opts.surname || '').trim();
    var len = opts.len === 1 ? 1 : 2;
    if (!sur) return { error: '请先填写姓氏。' };
    var sinfos = sur.split('').map(charInfo);
    if (sinfos.some(function (i) { return i.missing; })) return { error: '姓氏中有字未收录。' };
    var bz = null;
    if (opts.birth) {
      try { bz = baziFromBirth(opts.birth); } catch (e) { return { error: (e && e.message) ? e.message : '生辰无法换算，请检查日期。' }; }
      if (!bz) return { error: '生辰信息不完整，无法推算四柱。' };
    }
    var xiSet = opts.wx && opts.wx.length ? opts.wx.slice() : (bz ? bz.xi.slice() : []);
    var animal = opts.zodiac && opts.zodiac !== 'auto' ? opts.zodiac : (bz ? bz.zodiac : '');
    if (animal === 'auto') animal = bz ? bz.zodiac : '';
    var pool = candidatePool(opts.gender || 'm').filter(function (ch) { return sur.indexOf(ch) < 0; });
    // 预计算每个候选字
    var cache = {};
    pool.forEach(function (ch) {
      var inf = charInfo(ch);
      var zj = animal ? zodiacJudge(animal, inf) : null;
      cache[ch] = { ch: ch, kx: inf.kx, py: inf.py, wx: inf.wx, root: inf.roots, tone: toneOf(inf.py), ini: initialOf(inf.py), zj: zj };
    });
    function scoreName(givArr) {
      var infos = sinfos.concat(givArr.map(charInfo));
      var wg = wuge(sur, givArr.join(''), infos);
      var renE = shuliEntry(wg.ren), zongE = shuliEntry(wg.zong), diE = shuliEntry(wg.di), waiE = shuliEntry(wg.wai);
      if (renE.level === '凶' || renE.level === '大凶') return null;
      if (zongE.level === '大凶') return null;
      var sh = (LV_SCORE[renE.level] * 40 + LV_SCORE[zongE.level] * 25 + LV_SCORE[diE.level] * 20 + LV_SCORE[waiE.level] * 15) / 100;
      var sc = sancaiOf(wg);
      if (sc.level === '大凶') return null;
      var ph = phonetics(infos);
      var givInfos = infos.slice(sur.length);
      // 喜用、生肖
      var wxHit = 0, wxBad = 0;
      if (xiSet.length) givInfos.forEach(function (i) { if (xiSet.indexOf(i.wx) >= 0) wxHit++; });
      if (bz) givInfos.forEach(function (i) { if (bz.ji.indexOf(i.wx) >= 0) wxBad++; });
      var zjScores = givInfos.map(function (i, k) { var j = animal ? zodiacJudge(animal, i) : null; return j ? j.score : 74; });
      var zjAvg = zjScores.reduce(function (a, b) { return a + b; }, 0) / zjScores.length;
      var gua = nameGua(sinfos.reduce(function (a, b) { return a + b.kx; }, 0), givInfos.reduce(function (a, b) { return a + b.kx; }, 0));
      var s = 0, ws = 0;
      s += sh * 0.30; ws += 0.30;
      s += (LV_SANCAI[sc.level] || 60) * 0.18; ws += 0.18;
      s += ph.score * 0.16; ws += 0.16;
      s += zjAvg * 0.14; ws += 0.14;
      s += gua.score * 0.08; ws += 0.08;
      if (xiSet.length) {
        var xShi = (wxHit / givInfos.length) * 100 - wxBad * 20;
        s += Math.max(20, Math.min(100, 50 + xShi * 0.5)) * 0.14; ws += 0.14;
      }
      // 喜用过滤：若有明确喜用且完全不合，降权
      if (xiSet.length && wxHit === 0) { s -= 4; }
      if (xiSet.length && wxBad > 0) { s -= 4; }
      var score = Math.round(s / ws);
      return { score: score, wg: wg, shuli: Math.round(sh), sancai: sc, ph: ph, gua: gua, zjAvg: Math.round(zjAvg), renE: renE, zongE: zongE };
    }
    var results = [];
    var ordOf = {}; pool.forEach(function (ch, i) { ordOf[ch] = i; });
    if (len === 1) {
      pool.slice(0, 110).forEach(function (a) {
        var r = scoreName([a]);
        if (r) results.push({ given: a, name: sur + a, ord: ordOf[a], ...r });
      });
    } else {
      // 按五行/笔画预分桶，避免 N^2 过大：保持 pool 全量，但限制每字组合（先按基础分排序取前 90 个字两两组合）
      var base = pool.map(function (ch) {
        var c = cache[ch];
        var b = 0;
        if (xiSet.length) { if (xiSet.indexOf(c.wx) >= 0) b += 40; if (bz && bz.ji.indexOf(c.wx) >= 0) b -= 15; }
        if (animal) {
          b += c.zj.score * 0.3;
          var inf = charInfo(ch);
          // 同名用字避免相邻两字根完全重复
        }
        if (c.tone >= 1 && c.tone <= 4) b += 2;
        return { ch: ch, b: b };
      }).sort(function (x, y) { return y.b - x.b; });
      var top = base.slice(0, 110).map(function (x) { return x.ch; });
      for (var i = 0; i < top.length; i++) {
        for (var j = 0; j < top.length; j++) {
          if (i === j) continue;
          var a = top[i], b = top[j];
          if (a === b) continue;
          var r2 = scoreName([a, b]);
          if (r2) results.push({ given: a + b, name: sur + a + b, ord: (ordOf[a] || 0) + (ordOf[b] || 0), ...r2 });
        }
      }
    }
    results.sort(function (x, y) { return (y.score - x.score) || (x.ord - y.ord); });
    // 去重同名
    var out = [], seen = {}, headCount = {};
    for (var k = 0; k < results.length && out.length < 24; k++) {
      var it = results[k];
      if (seen[it.name]) continue;
      var hc = it.given.charAt(0);
      if (len === 2 && (headCount[hc] || 0) >= 2) continue;
      seen[it.name] = 1; headCount[hc] = (headCount[hc] || 0) + 1;
      out.push(it);
    }
    return {
      list: out, xi: xiSet, animal: animal, hasBazi: !!bz,
      meta: { poolUsed: len === 1 ? pool.length : Math.min(pool.length, 110), total: results.length }
    };
  }

  var API = {
    charInfo: charInfo, wuge: wuge, shuliEntry: shuliEntry, shuliWx: shuliWx,
    sancaiOf: sancaiOf, sanYun: sanYun, phonetics: phonetics,
    zodiacJudge: zodiacJudge, baziCompute: baziCompute, baziFromBirth: baziFromBirth, lunarToSolar: lunarToSolar, parseGZ: parseGZ, gzName: gzName, nameGua: nameGua,
    analyze: analyze, suggest: suggest, ANIMALS: ANIMALS, ZHI_SX: ZHI_SX
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  root.NameEngine = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);