/* 浩然姓名学 · 界面逻辑 */
(function () {
  'use strict';
  var E = window.NameEngine;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- 页签 ---------- */
  $$('.tab').forEach(function (t) {
    t.addEventListener('click', function () {
      $$('.tab').forEach(function (x) { x.classList.toggle('on', x === t); });
      $$('.panel').forEach(function (p) { p.classList.toggle('on', p.id === 'panel-' + t.dataset.tab); });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  /* ---------- 生肖下拉 ---------- */
  function fillZodiac(sel) {
    var h = '<option value="auto">自动（按生辰识别）</option>';
    E.ANIMALS.forEach(function (a) { h += '<option value="' + a + '">' + a + '</option>'; });
    sel.innerHTML = h;
  }
  fillZodiac($('#a-zodiac')); fillZodiac($('#n-zodiac'));

  /* ---------- 分段按钮 ---------- */
  function seg(id, onChange) {
    var box = $('#' + id);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', box).forEach(function (x) { x.classList.toggle('on', x === b); });
      if (onChange) onChange(b.dataset.v);
    });
  }
  function segVal(id) { var b = $('#' + id + ' button.on'); return b ? b.dataset.v : ''; }
  seg('a-gender'); seg('n-gender'); seg('n-len');

  /* ---------- 生辰开关 ---------- */
  function bindBirth(checkId, rowId) {
    var c = $('#' + checkId), r = $('#' + rowId);
    c.addEventListener('change', function () { r.classList.toggle('on', c.checked); });
  }
  bindBirth('a-birth-on', 'a-birth-row'); bindBirth('n-birth-on', 'n-birth-row');

  /* ---------- 历法切换（公历 / 农历 / 干支） ---------- */
  var GAN_S = '甲乙丙丁戊己庚辛壬癸', ZHI_S = '子丑寅卯辰巳午未申酉戌亥';
  function fillGZSelects(p) {
    ['ygz', 'mgz', 'dgz', 'hgz'].forEach(function (k) {
      var sel = $('#' + p + '-' + k); if (!sel) return;
      var h = '<option value="">请选择</option>';
      for (var i = 0; i < 60; i++) {
        var gz = GAN_S.charAt(i % 10) + ZHI_S.charAt(i % 12);
        h += '<option value="' + gz + '">' + gz + '</option>';
      }
      sel.innerHTML = h;
    });
  }
  fillGZSelects('a'); fillGZSelects('n');

  var BIRTH_TIPS = {
    solar: '按公历填写，节气时刻已内置；23 点后按次日子时计。八字只用于取「喜用五行」合参姓名。',
    lunar: '按农历填写（闰月请勾选「闰月」），自动换算公历后排四柱；23 点后按次日子时计。',
    gz: '直接选四柱干支（年、月、日、时柱各为六十甲子）；月干按五虎遁、时干按五鼠遁校验。'
  };
  function setBirthMode(p, mode) {
    if (mode !== 'lunar' && mode !== 'gz') mode = 'solar';
    var row = $('#' + p + '-birth-row'); if (!row) return;
    row.dataset.mode = mode;
    $$('#' + p + '-mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === mode); });
    $$('.bf-num', row).forEach(function (el) { el.classList.toggle('bf-hide', mode === 'gz'); });
    var gzWrap = $('#' + p + '-gz-wrap'); if (gzWrap) gzWrap.classList.toggle('on', mode === 'gz');
    var leapBox = $('#' + p + '-leap-box'); if (leapBox) leapBox.classList.toggle('bf-hide', mode !== 'lunar');
    var yLabel = $('#' + p + '-y').closest('.field').querySelector('label');
    if (yLabel) yLabel.textContent = mode === 'lunar' ? '农历年' : '公历年';
    var tip = $('#' + p + '-birth-tip');
    if (tip) tip.textContent = BIRTH_TIPS[mode];
    row.querySelectorAll('.field').forEach(function (f) { f.classList.remove('miss'); });
  }
  seg('a-mode', function (v) { setBirthMode('a', v); });
  seg('n-mode', function (v) { setBirthMode('n', v); });
  setBirthMode('a', 'solar'); setBirthMode('n', 'solar');

  function markMiss(bad) {
    bad.forEach(function (b) { var el = $('#' + b.id); if (el) el.closest('.field').classList.add('miss'); });
  }
  function readBirth(p, on) {
    if (!on) return null;
    var row = $('#' + p + '-birth-row');
    row.querySelectorAll('.field').forEach(function (f) { f.classList.remove('miss'); });
    var mode = segVal(p + '-mode') || 'solar';
    if (mode === 'gz') {
      var ks = [['ygz', '年柱'], ['mgz', '月柱'], ['dgz', '日柱'], ['hgz', '时柱']];
      var missingGz = [], gz = {};
      ks.forEach(function (it) {
        var el = $('#' + p + '-' + it[0]); gz[it[0]] = el.value;
        if (!el.value) { el.closest('.field').classList.add('miss'); missingGz.push({ id: p + '-' + it[0], label: it[1] }); }
      });
      if (missingGz.length) return { _missing: missingGz };
      return { mode: 'gz', yearGZ: gz.ygz, monthGZ: gz.mgz, dayGZ: gz.dgz, hourGZ: gz.hgz };
    }
    var missing = [];
    [['y', mode === 'lunar' ? '农历年' : '公历年'], ['m', '月'], ['d', '日']].forEach(function (it) {
      var el = $('#' + p + '-' + it[0]);
      if (!el || el.value.trim() === '') {
        if (el) el.closest('.field').classList.add('miss');
        missing.push({ id: p + '-' + it[0], label: it[1] });
      }
    });
    if (missing.length) return { _missing: missing };
    var y = +$('#' + p + '-y').value, m = +$('#' + p + '-m').value, d = +$('#' + p + '-d').value;
    var hhRaw = $('#' + p + '-hh').value, miRaw = $('#' + p + '-mi').value;
    var hh = hhRaw === '' ? 12 : +hhRaw, mi = miRaw === '' ? 0 : +miRaw;
    var bad = [];
    if (mode === 'lunar') {
      if (!(y >= 1900 && y <= 2100)) bad.push({ id: p + '-y', label: '农历年（1900–2100）' });
      if (!(m >= 1 && m <= 12)) bad.push({ id: p + '-m', label: '月（1–12）' });
      if (!(d >= 1 && d <= 30)) bad.push({ id: p + '-d', label: '日（1–30）' });
      if (hh < 0 || hh > 23 || isNaN(hh)) bad.push({ id: p + '-hh', label: '时（0–23）' });
      if (mi < 0 || mi > 59 || isNaN(mi)) bad.push({ id: p + '-mi', label: '分（0–59）' });
      if (bad.length) { markMiss(bad); return { _missing: bad }; }
      var leap = $('#' + p + '-leap').checked;
      var ls = E.lunarToSolar(y, m, d, leap);
      if (ls.error) return { _missing: [{ id: p + '-' + (leap ? 'm' : 'd'), label: '农历日期' }], _error: ls.error };
      return { mode: 'lunar', y: y, m: m, d: d, leap: leap, hh: hh, mi: mi };
    }
    if (!(y >= 1900 && y <= 2100)) bad.push({ id: p + '-y', label: '公历年（1900–2100）' });
    if (!(m >= 1 && m <= 12)) bad.push({ id: p + '-m', label: '月（1–12）' });
    if (!(d >= 1 && d <= 31)) bad.push({ id: p + '-d', label: '日（1–31）' });
    if (hh < 0 || hh > 23 || isNaN(hh)) bad.push({ id: p + '-hh', label: '时（0–23）' });
    if (mi < 0 || mi > 59 || isNaN(mi)) bad.push({ id: p + '-mi', label: '分（0–59）' });
    if (!bad.length) {
      var dt = new Date(Date.UTC(y, m - 1, d));
      if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== m || dt.getUTCDate() !== d) bad.push({ id: p + '-d', label: '日（该月无此日）' });
    }
    if (bad.length) { markMiss(bad); return { _missing: bad }; }
    return { mode: 'solar', y: y, m: m, d: d, hh: hh, mi: mi };
  }
  function showBirthError(box, p, birth) {
    var miss = (birth && birth._missing) || [];
    var first = miss.length ? $('#' + miss[0].id) : $('#' + p + '-y');
    if (birth && birth._error) {
      box.innerHTML = '<div class="err">' + esc(birth._error) + '</div>';
    } else {
      var labels = miss.map(function (x) { return x.label; });
      if (!labels.length) labels = ['公历年', '月', '日'];
      box.innerHTML = '<div class="err">生辰还没填完整：请填写「' + esc(labels.join('、')) + '」，时、分可留空（默认 12:00）。</div>';
    }
    if (first) {
      first.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(function () { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }, 250);
    }
  }
  function copyBirth(from, to) {
    setBirthMode(to, segVal(from + '-mode') || 'solar');
    ['y', 'm', 'd', 'hh', 'mi'].forEach(function (k) { $('#' + to + '-' + k).value = $('#' + from + '-' + k).value; });
    $('#' + to + '-leap').checked = $('#' + from + '-leap').checked;
    ['ygz', 'mgz', 'dgz', 'hgz'].forEach(function (k) { $('#' + to + '-' + k).value = $('#' + from + '-' + k).value; });
  }

  /* ---------- 五行按钮 ---------- */
  var selWx = [];
  $('#n-wx').addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    var v = b.dataset.v, i = selWx.indexOf(v);
    if (i >= 0) { selWx.splice(i, 1); b.classList.remove('on'); }
    else { selWx.push(v); b.classList.add('on'); }
  });

  /* ---------- 雷达图 ---------- */
  function radar(dims) {
    var cx = 130, cy = 128, R = 86, n = dims.length;
    var ang = function (i) { return -Math.PI / 2 + i * 2 * Math.PI / n; };
    var pt = function (i, r) { return [cx + Math.cos(ang(i)) * r, cy + Math.sin(ang(i)) * r]; };
    var svg = '<svg viewBox="0 0 260 256" xmlns="http://www.w3.org/2000/svg" aria-label="五维评分雷达图">';
    [0.25, 0.5, 0.75, 1].forEach(function (k) {
      var p = []; for (var i = 0; i < n; i++) { var q = pt(i, R * k); p.push(q[0].toFixed(1) + ',' + q[1].toFixed(1)); }
      svg += '<polygon points="' + p.join(' ') + '" fill="none" stroke="#e9e1da" stroke-width="1"/>';
    });
    for (var i = 0; i < n; i++) {
      var q = pt(i, R);
      svg += '<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" stroke="#e9e1da" stroke-width="1"/>';
    }
    var poly = [], dots = '';
    dims.forEach(function (d, i) {
      var v = d.score == null ? 0 : Math.max(6, d.score) / 100;
      var q = pt(i, R * v);
      poly.push(q[0].toFixed(1) + ',' + q[1].toFixed(1));
      dots += '<circle cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (d.score == null ? 2.5 : 3.2) + '" fill="' + (d.score == null ? '#fff' : '#9c3232') + '" stroke="#9c3232" stroke-width="1.3"/>';
    });
    svg += '<polygon points="' + poly.join(' ') + '" fill="rgba(156,50,50,0.10)" stroke="#9c3232" stroke-width="1.6" stroke-linejoin="round"/>' + dots;
    dims.forEach(function (d, i) {
      var q = pt(i, R + 22), anchor = Math.abs(q[0] - cx) < 6 ? 'middle' : (q[0] > cx ? 'start' : 'end');
      var dx = q[0] > cx + 2 ? 3 : (q[0] < cx - 2 ? -3 : 0);
      svg += '<text x="' + (q[0] + dx).toFixed(1) + '" y="' + (q[1] - 2).toFixed(1) + '" text-anchor="' + anchor + '" font-size="11.5" fill="#4b4641" font-family="PingFang SC,Microsoft YaHei,sans-serif">' + esc(d.name) + '</text>';
      svg += '<text x="' + (q[0] + dx).toFixed(1) + '" y="' + (q[1] + 13).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12" font-weight="700" fill="' + (d.score == null ? '#a39a91' : '#9c3232') + '" font-family="Georgia,serif">' + (d.score == null ? '—' : d.score) + '</text>';
    });
    svg += '</svg>';
    return svg;
  }

  /* ---------- 解析结果渲染 ---------- */
  function badge(lv) { return '<span class="lv lv-' + esc(lv) + '">' + esc(lv) + '</span>'; }

  function renderAnalyze(r) {
    var h = '';
    /* 头部 */
    var pys = r.infos.map(function (i) { return i.py; });
    var kxAll = r.infos.map(function (i) { return i.ch + i.kx + '画'; }).join(' · ');
    h += '<div class="card" style="padding:0">';
    h += '<div class="hero"><div><div class="name serif">' + esc(r.full) + '</div>';
    h += '<div class="py">' + esc(pys.join(' ')) + '</div>';
    h += '<div class="tags"><span class="tag">' + (r.gender === 'f' ? '坤造 · 女' : '乾造 · 男') + '</span><span class="tag">康熙笔画 ' + esc(kxAll) + '</span><span class="tag">五行配置 ' + r.wx.tian + '·' + r.wx.ren + '·' + r.wx.di + '</span>' + (r.zodiacInfo ? '<span class="tag">生肖 ' + esc(r.zodiacInfo) + '</span>' : '') + '</div></div>';
    h += '<div class="seal"><div class="num">' + r.total + '</div><div class="u">综合评分</div><div class="g">' + esc(r.grade) + '</div></div></div>';

    /* 五格 */
    h += '<div style="padding:22px 24px 24px">';
    h += '<div class="wuge">';
    var order = ['tian', 'ren', 'di', 'wai', 'zong'];
    var roles = { tian: '祖运 · 先天', ren: '主运 · 核心', di: '前运 · 根基', wai: '副运 · 外缘', zong: '后运 · 总括' };
    order.forEach(function (k) {
      var g = r.ge[k];
      h += '<div class="ge ' + k + '"><div class="role">' + roles[k] + '</div><div class="gz">' + g.name + '</div><div class="n">' + g.n + '</div><div class="wx">' + g.wx + '</div><div>' + badge(g.e.level) + '</div><div class="w">' + (g.weight ? '权重 ' + g.weight + '%' : '不计分') + '</div></div>';
    });
    h += '</div>';
    h += '<div class="sancai-strip"><span style="font-size:12px;color:var(--muted);letter-spacing:.16em">三才</span><span class="combo">' + esc(r.sancai.combo.split('').join(' ')) + '</span>' + badge(r.sancai.level) + '<span class="txt">' + esc(r.sancai.text) + '</span></div>';
    h += '</div></div>';

    /* 评分 */
    h += '<div class="sec-h"><h2>五维合参</h2><span>数理 · 音律 · 字义 · 生肖 · 卦象</span></div>';
    h += '<div class="score-grid"><div class="radar-box">' + radar(r.dims) + '</div><div class="dims">';
    r.dims.forEach(function (d) {
      var cls = d.score == null ? 'bad' : (d.score >= 80 ? '' : d.score >= 60 ? 'warn' : 'bad');
      h += '<div class="dim"><div class="k">' + esc(d.name) + '</div><div class="bar"><i class="' + cls + '" style="width:' + (d.score == null ? 0 : d.score) + '%"></i></div><div class="v">' + (d.score == null ? '—' : d.score) + '</div></div>';
      h += '<div style="grid-column:1/-1;margin-top:-8px;font-size:11.5px;color:var(--muted);letter-spacing:.04em;padding-left:0">' + esc(d.note) + '</div>';
    });
    h += '<div class="dim-note">综合评分按权重折合：五格数理 32%（含三才 28%）、字义五行 18%（填生辰时并入八字喜用）、音律 16%、生肖 16%、卦象 10%；未参项不计入分母，不拉高也不压低总分。</div>';
    h += '</div></div>';

    /* 五格详解 */
    h += '<div class="sec-h"><h2>五格数理详解</h2><span>熊崎式 · 康熙笔画</span></div><div class="card">';
    order.forEach(function (k) {
      var g = r.ge[k];
      h += '<div class="item"><div class="item-h"><span class="t">' + g.name + '</span><span class="num">' + g.n + ' 数</span><span class="poem">「' + esc(g.e.poem) + '」</span>' + badge(g.e.level) + '<span class="poem">' + g.wx + '</span></div>';
      h += '<p>' + esc(g.e.text) + '</p>';
      if (g.e.keywords) h += '<div class="kws">' + String(g.e.keywords).split(/\s+/).filter(Boolean).map(function (w) { return '<span class="kw">' + esc(w) + '</span>'; }).join('') + '</div>';
      h += '<div class="small">' + esc(g.note) + '</div></div>';
    });
    h += '</div>';

    /* 三才三运 */
    h += '<div class="sec-h"><h2>三才配置与三运</h2><span>天 · 人 · 地</span></div><div class="card">';
    h += '<div class="sancai-strip" style="border:0;border-bottom:1px solid var(--line2);padding:0 0 14px;background:none"><span class="combo">' + esc(r.sancai.combo.split('').join(' ')) + '</span>' + badge(r.sancai.level) + '<span class="txt">天格「' + r.wx.tian + '」→ 人格「' + r.wx.ren + '」→ 地格「' + r.wx.di + '」。</span></div>';
    h += '<p style="font-size:14px;color:var(--ink2);line-height:1.85;margin-top:14px;text-align:justify">' + esc(r.sancai.text) + '</p>';
    h += '<div class="yun">';
    r.sanyun.forEach(function (y) {
      h += '<div class="y"><div class="yn">' + y.name + (y.e ? badge(y.e.level) : '') + '</div><div class="yr">' + y.src + ' · ' + y.rel + '</div><div class="yt">' + esc(y.e ? y.e.text : '暂无数据') + '</div></div>';
    });
    h += '</div></div>';

    /* 音律 */
    h += '<div class="sec-h"><h2>音律声韵</h2><span>' + esc(r.phonetics.pattern) + ' · ' + esc(r.phonetics.level) + '</span></div><div class="card">';
    h += '<div class="tone-line">';
    r.infos.forEach(function (i, idx) {
      var tn = r.phonetics.toneNames[idx] || '';
      h += '<div class="tone-chip"><b>' + esc(i.ch) + '</b><span>' + esc(i.py) + ' · ' + esc(tn) + '</span></div>';
    });
    h += '</div>';
    r.phonetics.notes.forEach(function (n) { h += '<div class="phon-note">' + esc(n) + '</div>'; });
    h += '</div>';

    /* 字义五行 */
    h += '<div class="sec-h"><h2>字义与五行</h2><span>字形 · 字音 · 字义</span></div><div class="card"><div class="chars">';
    r.infos.forEach(function (i) {
      h += '<div class="ch all"><div class="big">' + esc(i.ch) + '</div><div class="meta">';
      h += '<div><b>' + esc(i.py) + '</b></div><div>康熙笔画 <b>' + i.kx + '</b> · 五行 <b>' + esc(i.wx || '—') + '</b></div>';
      h += '<div>部首 <b>' + esc(i.rad || '—') + '</b>' + (i.trad && i.trad !== i.ch ? ' · 繁体 <b>' + esc(i.trad) + '</b>' : '') + '</div>';
      h += '<div>结构 <b>' + esc(i.struct || '—') + '</b>' + (i.roots ? ' · 字根 <b>' + esc(i.roots) + '</b>' : '') + '</div>';
      h += '</div>';
      if (i.def) h += '<div class="def">' + esc(i.def) + '</div>';
      h += '</div>';
    });
    h += '</div><p style="font-size:13.5px;color:var(--ink2);line-height:1.85;margin-top:14px">' + esc(r.ziyi.note) + '</p></div>';

    /* 生肖与八字 */
    h += '<div class="sec-h"><h2>生肖与八字合参</h2><span>' + (r.bazi ? '生辰已参' : '未填生辰') + '</span></div><div class="card">';
    if (r.zodiac) {
      h += '<div style="font-size:13.5px;color:var(--ink2)">生肖 <b style="color:var(--red)">' + esc(r.zodiac.animal) + '</b>（' + esc(r.zodiac.zhi) + '）· 名用字合参 ' + badge(r.zodiac.level) + '</div>';
      h += '<div class="zj-row">';
      r.zodiac.chars.forEach(function (x) {
        if (!x.j) return;
        h += '<div class="zj-card"><div class="zc"><b>' + esc(x.ch) + '</b>' + badge(x.j.level) + '</div>';
        x.j.hits.forEach(function (t) { h += '<div class="hits">· ' + esc(t) + '</div>'; });
        x.j.bads.forEach(function (t) { h += '<div class="hits bad">· ' + esc(t) + '</div>'; });
        if (!x.j.hits.length && !x.j.bads.length) h += '<div class="hits" style="color:var(--muted)">字根与生肖' + esc(r.zodiac.animal) + '无明显冲合。</div>';
        h += '</div>';
      });
      h += '</div>';
    } else {
      h += '<div style="font-size:13.5px;color:var(--muted)">未选择生肖，也未填生辰；生肖宜忌未参。</div>';
    }
    if (r.bazi) {
      var bz = r.bazi;
      if (bz.lunarText) h += '<div style="margin-top:18px;font-size:12.5px;color:var(--muted);letter-spacing:.03em">生辰录入：' + esc(bz.lunarText) + '，四柱按节气推排。</div>';
      else if (bz.inputMode === 'gz') h += '<div style="margin-top:18px;font-size:12.5px;color:var(--muted);letter-spacing:.03em">生辰录入：直接录入四柱干支（已校验五虎遁、五鼠遁）。</div>';
      h += '<div style="margin-top:' + (bz.lunarText || bz.inputMode === 'gz' ? '8' : '20') + 'px;font-size:13.5px;color:var(--ink2)">四柱 · 日主 <b>' + bz.dayGan + bz.dayMaster + '</b>（' + bz.level + '）</div>';
      h += '<div class="pillars">';
      bz.pillars.forEach(function (p) {
        h += '<div class="pil"><div class="pl">' + p.label + '柱 · ' + esc(p.god) + '</div><div class="pg"><span class="gan">' + p.gan + '</span>' + p.zhi + '</div><div class="pw">' + p.ganWx + ' · ' + p.zhiWx + '</div><div class="pd">藏干 ' + p.cang.map(function (c) { return c.gan + '（' + c.god + '）'; }).join(' ') + '</div></div>';
      });
      h += '</div>';
      h += '<div class="xi-line"><span>喜用</span>' + bz.xi.map(function (w) { return '<span class="xi-tag">' + w + '</span>'; }).join('') + '<span style="margin-left:8px">忌</span>' + bz.ji.map(function (w) { return '<span class="ji-tag">' + w + '</span>'; }).join('') + '</div>';
      h += '<p style="font-size:13.5px;color:var(--ink2);line-height:1.85;margin-top:10px">' + esc(bz.xiText) + '</p>';
    } else {
      h += '<div style="margin-top:16px;font-size:13px;color:var(--muted);padding-top:14px;border-top:1px dashed var(--line)">未勾选「合参生辰八字」：不推四柱与喜用神，仅按生肖与字义五行作参考。勾选并填写生辰（公历 / 农历 / 干支均可）后重新起盘即可合参。</div>';
    }
    h += '</div>';

    /* 卦象 */
    h += '<div class="sec-h"><h2>姓名卦象</h2><span>梅花易数 · 上卦姓 / 下卦名</span></div><div class="card">';
    h += '<div class="gua-wrap" style="border:0"><div class="gua" style="padding:0 18px 0 0"><div class="gl">本卦 ' + badge(r.gua.benLevel) + '</div><div class="gn">' + esc(r.gua.benName) + '</div><div class="gt">' + esc(r.gua.benText) + '</div></div>';
    h += '<div class="gua" style="padding:0 0 0 18px"><div class="gl">变卦 ' + badge(r.gua.bianLevel) + ' · 动爻第 ' + r.gua.dong + ' 爻</div><div class="gn">' + esc(r.gua.bianName) + '</div><div class="gt">' + esc(r.gua.bianText) + '</div></div></div>';
    h += '<div class="gua-formula">' + esc(r.gua.formula) + '。动爻取总笔画除以六之余数，余零作六。</div></div>';

    /* 断语 */
    h += '<div class="sec-h"><h2>综合断语</h2><span>逐项归总</span></div><div class="card"><div class="verdict">';
    r.verdicts.forEach(function (v) { h += '<div class="vd"><div>' + esc(v) + '</div></div>'; });
    h += '</div></div>';
    h += '<div class="sec-h"><h2>建议</h2><span>取舍参考</span></div><div class="card"><ul class="advice">';
    r.advice.forEach(function (a) { h += '<li>' + esc(a) + '</li>'; });
    h += '</ul></div>';

    return h;
  }

  /* ---------- 解析事件 ---------- */
  function runAnalyze() {
    var box = $('#a-result');
    var sur = $('#a-sur').value.trim(), giv = $('#a-giv').value.trim();
    var on = $('#a-birth-on').checked;
    var birth = readBirth('a', on);
    if (on && !birth) { showBirthError(box, 'a', null); return; }
    if (on && (birth._missing || birth._error)) { showBirthError(box, 'a', birth); return; }
    var r = E.analyze({
      surname: sur, given: giv, gender: segVal('a-gender'),
      zodiac: $('#a-zodiac').value, birth: birth
    });
    if (r.error) { box.innerHTML = '<div class="err">' + esc(r.error) + '</div>'; return; }
    box.innerHTML = renderAnalyze(r);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#a-go').addEventListener('click', runAnalyze);
  ['a-sur', 'a-giv'].forEach(function (id) {
    $('#' + id).addEventListener('keydown', function (e) { if (e.key === 'Enter') runAnalyze(); });
  });
  $('#a-demo').addEventListener('click', function () {
    $('#a-sur').value = '赵'; $('#a-giv').value = '飞龙';
    $('#a-birth-on').checked = true; $('#a-birth-row').classList.add('on');
    setBirthMode('a', 'solar');
    $('#a-y').value = 1994; $('#a-m').value = 2; $('#a-d').value = 20; $('#a-hh').value = 10; $('#a-mi').value = 0;
    $('#a-zodiac').value = 'auto';
    runAnalyze();
  });

  /* ---------- 起名 ---------- */
  function runSuggest() {
    var box = $('#n-result');
    var sur = $('#n-sur').value.trim();
    var on = $('#n-birth-on').checked;
    var birth = readBirth('n', on);
    if (!sur) { box.innerHTML = '<div class="err">请先填写姓氏。</div>'; return; }
    if (on && !birth) { showBirthError(box, 'n', null); return; }
    if (on && (birth._missing || birth._error)) { showBirthError(box, 'n', birth); return; }
    box.innerHTML = '<div class="card"><div class="loading">正在推演候选 …</div></div>';
    setTimeout(function () {
      var r = E.suggest({
        surname: sur, gender: segVal('n-gender'), len: +segVal('n-len'),
        zodiac: $('#n-zodiac').value, birth: birth, wx: selWx.slice()
      });
      if (r.error) { box.innerHTML = '<div class="err">' + esc(r.error) + '</div>'; return; }
      var xi = r.xi && r.xi.length ? r.xi.join('、') : '不限';
      var h = '<div class="sec-h"><h2>候选名字</h2><span>喜用五行：' + esc(xi) + (r.animal ? ' · 生肖 ' + esc(r.animal) : '') + ' · 共推 ' + r.meta.total + ' 组，择优 ' + r.list.length + ' 组</span></div>';
      if (!r.list.length) { h += '<div class="card"><div class="empty">当前条件下没有合宜组合，可放宽五行或改选单名再试。</div></div>'; box.innerHTML = h; return; }
      h += '<div class="name-grid">';
      r.list.forEach(function (c, idx) {
        var w = c.wg;
        var why = '人格 ' + w.ren + '（' + c.renE.level + '）· 总格 ' + w.zong + '（' + c.zongE.level + '）· 三才 ' + c.sancai.combo + '（' + c.sancai.level + '）· 音律' + c.ph.level;
        h += '<div class="nm" data-sur="' + esc(sur) + '" data-giv="' + esc(c.given) + '">';
        h += '<div class="top-line"><div class="nname">' + esc(c.name) + '</div><div class="nscore">' + c.score + '<small>分</small></div></div>';
        h += '<div class="nmeta"><span>人格 ' + w.ren + '</span><span>总格 ' + w.zong + '</span><span>三才 ' + esc(c.sancai.combo) + '</span><span>音律 ' + esc(c.ph.level) + '</span><span>卦 ' + esc(c.gua.benName) + '</span></div>';
        h += '<div class="nwhy">' + esc(why) + '</div><div class="go">详批 →</div></div>';
      });
      h += '</div>';
      box.innerHTML = h;
      $$('.nm', box).forEach(function (el) {
        el.addEventListener('click', function () {
          $('#a-sur').value = el.dataset.sur; $('#a-giv').value = el.dataset.giv;
          $('#a-zodiac').value = 'auto';
          if ($('#n-birth-on').checked) {
            $('#a-birth-on').checked = true; $('#a-birth-row').classList.add('on');
            copyBirth('n', 'a');
          }
          $$('.tab').forEach(function (x) { x.classList.toggle('on', x.dataset.tab === 'analyze'); });
          $$('.panel').forEach(function (p) { p.classList.toggle('on', p.id === 'panel-analyze'); });
          runAnalyze();
        });
      });
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  }
  $('#n-go').addEventListener('click', runSuggest);
  $('#n-sur').addEventListener('keydown', function (e) { if (e.key === 'Enter') runSuggest(); });
  /* ---------- URL 参数直达（便于分享/本地验收） ---------- */
  (function () {
    var q = {}; (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    if (!q.sur) return;
    function applyBirthQuery(p, q) {
      var mode = (q.mode === 'lunar' || q.mode === 'gz') ? q.mode : 'solar';
      if (!(q.y || q.ygz || q.mgz || q.dgz || q.hgz || q.mode)) return;
      $('#' + p + '-birth-on').checked = true; $('#' + p + '-birth-row').classList.add('on');
      setBirthMode(p, mode);
      if (mode === 'gz') {
        ['ygz', 'mgz', 'dgz', 'hgz'].forEach(function (k) { if (q[k]) $('#' + p + '-' + k).value = q[k]; });
      } else {
        ['y', 'm', 'd', 'hh', 'mi'].forEach(function (k) { if (q[k] != null) $('#' + p + '-' + k).value = q[k]; });
        if (q.leap === '1' || q.leap === 'true') $('#' + p + '-leap').checked = true;
      }
    }
    if (q.tab === 'naming') {
      $('#n-sur').value = q.sur;
      if (q.gender) { $$('#n-gender button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === q.gender); }); }
      if (q.len) { $$('#n-len button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === q.len); }); }
      applyBirthQuery('n', q);
      $$('.tab').forEach(function (x) { x.classList.toggle('on', x.dataset.tab === 'naming'); });
      $$('.panel').forEach(function (p) { p.classList.toggle('on', p.id === 'panel-naming'); });
      runSuggest(); return;
    }
    $('#a-sur').value = q.sur; $('#a-giv').value = q.giv || '';
    if (q.gender) { $$('#a-gender button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === q.gender); }); }
    if (q.zodiac) $('#a-zodiac').value = q.zodiac;
    applyBirthQuery('a', q);
    runAnalyze();
  })();
})();
