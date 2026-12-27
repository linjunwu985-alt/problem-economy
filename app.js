/* =========================================================
   The Problem Economy — interactions
   Vanilla JS, no dependencies, progressive enhancement.
   ========================================================= */

(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- reveal on scroll ---------------- */

  const revealEls = $$('.reveal');

  if (!('IntersectionObserver' in window) || reduceMotion) {
    revealEls.forEach((el) => el.classList.add('in'));
  } else {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ---------------- progress bar + scroll spy ---------------- */

  const progressBar = $('#progressBar');
  let ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      const ratio = max > 0 ? (doc.scrollTop || document.body.scrollTop) / max : 0;
      if (progressBar) progressBar.style.width = (ratio * 100).toFixed(2) + '%';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav-links a');
  const sections = $$('main section[id]');

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((a) => {
            a.classList.toggle('active', a.getAttribute('href') === '#' + entry.target.id);
          });
        });
      },
      { rootMargin: '-42% 0px -52% 0px', threshold: 0 }
    );
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------------- mobile menu ---------------- */

  const navToggle = $('#navToggle');
  const navMenu = $('#navMenu');

  function closeMenu() {
    if (!navMenu) return;
    navMenu.classList.remove('open');
    if (navToggle) navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const open = navMenu.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navMenu.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* ---------------- helpers ---------------- */

  const trim = (s) => s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');

  function compactNum(n) {
    if (n >= 1e8) return trim((n / 1e8).toFixed(2)) + ' 亿';
    if (n >= 1e4) return trim((n / 1e4).toFixed(n >= 1e6 ? 0 : 1)) + ' 万';
    return Math.round(n).toLocaleString('zh-CN');
  }

  function money(n) {
    return '¥' + compactNum(n);
  }

  function logMap(pct, min, max) {
    return min * Math.pow(max / min, pct / 100);
  }

  /* ---------------- value calculator ---------------- */

  const painEl = $('#pain');
  const peopleEl = $('#people');
  const trustEl = $('#trust');
  const leverageEl = $('#leverage');
  const costEl = $('#cost');

  const painOut = $('#painOut');
  const peopleOut = $('#peopleOut');
  const trustOut = $('#trustOut');
  const leverageOut = $('#leverageOut');
  const costOut = $('#costOut');
  const resultNumber = $('#resultNumber');
  const resultScale = $('#resultScale');
  const bottleneckText = $('#bottleneckText');

  const bottleneckAdvice = {
    pain: '先证明这个痛足够大：找到最近真的为它花过钱的人。',
    people: '先确认人群规模与聚集地：他们在哪个社区、搜什么词。',
    trust: '先解决「凭什么信你」：案例、试用、退款承诺。',
    leverage: '先设计可复用交付：模板、工具、自动化，别卖纯人力时间。'
  };

  function setFill(input) {
    if (!input) return;
    const min = Number(input.min);
    const max = Number(input.max);
    const pct = ((Number(input.value) - min) / (max - min)) * 100;
    input.style.setProperty('--p', pct.toFixed(2));
  }

  function updateCalc() {
    if (!painEl || !peopleEl || !trustEl || !leverageEl || !costEl) return;

    const pain = logMap(Number(painEl.value), 10, 5000);
    const people = logMap(Number(peopleEl.value), 100, 10000000);
    const trust = Number(trustEl.value);
    const leverage = logMap(Number(leverageEl.value), 1, 10000);
    const cost = Number(costEl.value);

    const gross = pain * people * (trust / 100) * leverage;
    const net = Math.max(0, gross - cost);

    [painEl, peopleEl, trustEl, leverageEl, costEl].forEach(setFill);

    if (painOut) painOut.textContent = money(pain);
    if (peopleOut) peopleOut.textContent = compactNum(people) + ' 人';
    if (trustOut) trustOut.textContent = trust + '%';
    if (leverageOut) leverageOut.textContent = Math.round(leverage).toLocaleString('zh-CN') + '×';
    if (costOut) costOut.textContent = money(cost);

    if (resultNumber) resultNumber.textContent = money(net);

    let scale;
    if (net >= 1e8) scale = '平台级机会 · 已扣除成本 ' + money(cost);
    else if (net >= 1e7) scale = '公司级生意 · 已扣除成本 ' + money(cost);
    else if (net >= 1e6) scale = '小团队生意 · 已扣除成本 ' + money(cost);
    else if (net >= 1e5) scale = '个人好生意 · 已扣除成本 ' + money(cost);
    else if (net >= 1e4) scale = '副业级收入 · 已扣除成本 ' + money(cost);
    else if (net > 0) scale = '还不足以成为一门生意';
    else scale = '成本吞掉了全部毛利';
    if (resultScale) resultScale.textContent = scale;

    const dims = [
      { key: 'pain', name: '问题价值', pct: Number(painEl.value) / 100 },
      { key: 'people', name: '市场', pct: Number(peopleEl.value) / 100 },
      { key: 'trust', name: '信任', pct: trust / 100 },
      { key: 'leverage', name: '杠杆', pct: Number(leverageEl.value) / 100 }
    ];
    const weakest = dims.reduce((a, b) => (b.pct < a.pct ? b : a), dims[0]);

    if (bottleneckText) {
      bottleneckText.textContent =
        '最弱一环：' + weakest.name + '（' + Math.round(weakest.pct * 100) + '%）—— ' +
        bottleneckAdvice[weakest.key];
    }
  }

  [painEl, peopleEl, trustEl, leverageEl, costEl].forEach((el) => {
    if (el) el.addEventListener('input', updateCalc);
  });
  updateCalc();

  /* ---------------- ten-point checkup ---------------- */

  const scoreInputs = $$('.score-range');
  const scoreValue = $('#scoreValue');
  const scoreRing = $('#scoreRing');
  const scoreVerdict = $('#scoreVerdict');
  const weakList = $('#weakList');
  const resetScore = $('#resetScore');

  function updateScore() {
    if (!scoreInputs.length) return;

    let sum = 0;
    const items = [];

    scoreInputs.forEach((input) => {
      const v = Number(input.value);
      sum += v;
      input.style.setProperty('--p', (((v - 1) / 9) * 100).toFixed(2));
      const out = document.getElementById(input.id + 'Out');
      if (out) out.textContent = String(v);
      items.push({ name: input.dataset.name || input.id, value: v });
    });

    if (scoreValue) scoreValue.textContent = String(sum);
    if (scoreRing) scoreRing.style.setProperty('--p', sum);

    let verdict;
    if (sum >= 80) verdict = '金矿信号强 — 立即做付费验证';
    else if (sum >= 60) verdict = '有潜力 — 先补最弱的两项';
    else if (sum >= 40) verdict = '需要重新定义问题';
    else verdict = '大概率伪需求 — 先别投入';
    if (scoreVerdict) scoreVerdict.textContent = verdict;

    items.sort((a, b) => a.value - b.value);
    if (weakList) {
      weakList.innerHTML = items
        .slice(0, 3)
        .map(
          (i) =>
            '<div class="weak-item"><span>' +
            i.name +
            '</span><b>' +
            i.value +
            ' 分</b></div>'
        )
        .join('');
    }
  }

  scoreInputs.forEach((input) => input.addEventListener('input', updateScore));
  if (resetScore) {
    resetScore.addEventListener('click', () => {
      scoreInputs.forEach((input) => {
        input.value = '5';
      });
      updateScore();
    });
  }
  updateScore();

  /* ---------------- tier tabs ---------------- */

  const tiers = [
    {
      tier: 'TIER 01',
      title: '30–80w · 效率放大器',
      salary: '工资 = 确定性劳动的售价',
      question: '已被定义好的问题（任务清单）',
      logic: '单位时间售价',
      action: '把 80 分的事做到又快又稳；把控验收与落地风险',
      ai: '执行放大器：写初稿、调试、整理、生成基线方案',
      mistake: '把 AI 出的初稿直接当终稿，不校验、不设边界',
      key: '多问一层「为什么」：这个任务解决的上游问题是什么？'
    },
    {
      tier: 'TIER 02',
      title: '100–300w · 结果承包者',
      salary: '高薪 = 为结果负责的承包价',
      question: '没人定义清楚的问题（模糊抱怨）',
      logic: '承包一个子系统，为结果负责',
      action: '把混乱需求翻译成清晰问题定义 + 验收标准；设计实验找最优解',
      ai: '自动化实验台：批量跑方案、对比、交叉校验',
      mistake: '只会接任务，不问这个任务的上游问题',
      key: '敢立验收标准，并对结果负责。'
    },
    {
      tier: 'TIER 03',
      title: '500w–千万 · 路线下注者',
      salary: '期权 = 判断力的对价',
      question: '选择与评价的问题（往哪走、怎么算赢）',
      logic: '判断力的稀缺性溢价',
      action: '定义什么值得做、设计评估标尺、推演失败路径',
      ai: '红队对手 + 假设生成器',
      mistake: '用战术勤奋掩盖路线懒惰',
      key: '用可承受的损失，换真实下注的经验。'
    },
    {
      tier: 'TIER 04',
      title: '上亿 · 风险承担者',
      salary: '股权兑现 = 风险承担的回报',
      question: '资源配置的问题（钱、人、算力往哪压）',
      logic: '承担不确定性的风险溢价',
      action: '下注、仓位管理、机会成本权衡',
      ai: '决策沙盘：多情景推演、反方论点',
      mistake: '把运气误判为能力，重仓一次归零',
      key: '建立决策日志，校准自己的判断概率。'
    }
  ];

  const tierPanel = $('#tierPanel');
  const tierButtons = $$('.segmented [data-tier]');

  function renderTier(index) {
    if (!tierPanel || !tiers[index]) return;
    const t = tiers[index];
    tierPanel.innerHTML =
      '<div class="tier-head">' +
        '<div><span class="mono">' + t.tier + '</span><h3>' + t.title + '</h3></div>' +
        '<p class="tier-salary">' + t.salary + '</p>' +
      '</div>' +
      '<dl class="tier-rows">' +
        '<div><dt>眼中的问题</dt><dd>' + t.question + '</dd></div>' +
        '<div><dt>赚钱逻辑</dt><dd>' + t.logic + '</dd></div>' +
        '<div><dt>核心动作</dt><dd>' + t.action + '</dd></div>' +
        '<div><dt>AI 的角色</dt><dd>' + t.ai + '</dd></div>' +
        '<div><dt>典型误区</dt><dd>' + t.mistake + '</dd></div>' +
        '<div class="tier-key"><dt>跃迁钥匙</dt><dd>' + t.key + '</dd></div>' +
      '</dl>';
  }

  function selectTier(index, focus) {
    tierButtons.forEach((btn, i) => {
      btn.setAttribute('aria-selected', String(i === index));
      btn.tabIndex = i === index ? 0 : -1;
    });
    if (tierPanel) tierPanel.setAttribute('aria-labelledby', 'tab' + index);
    if (focus) tierButtons[index].focus();

    if (reduceMotion) {
      renderTier(index);
      return;
    }
    if (tierPanel) tierPanel.classList.add('swap');
    window.setTimeout(() => {
      renderTier(index);
      if (tierPanel) tierPanel.classList.remove('swap');
    }, 160);
  }

  if (tierButtons.length) {
    tierButtons.forEach((btn, i) => {
      btn.tabIndex = i === 0 ? 0 : -1;
      btn.addEventListener('click', () => selectTier(i));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const next = e.key === 'ArrowRight'
          ? (i + 1) % tierButtons.length
          : (i - 1 + tierButtons.length) % tierButtons.length;
        selectTier(next, true);
      });
    });
    renderTier(0);
  }

  /* ---------------- problem statement tool ---------------- */

  const pWho = $('#pWho');
  const pWhen = $('#pWhen');
  const pGoal = $('#pGoal');
  const pBlock = $('#pBlock');
  const pOut = $('#pOut');
  const copyP = $('#copyP');

  function problemText() {
    const who = pWho && pWho.value.trim() ? pWho.value.trim() : '（谁）';
    const when = pWhen && pWhen.value.trim() ? pWhen.value.trim() : '（什么场景）';
    const goal = pGoal && pGoal.value.trim() ? pGoal.value.trim() : '（想达成什么）';
    const block = pBlock && pBlock.value.trim() ? pBlock.value.trim() : '（什么障碍）';
    return who + '，在' + when + '，想「' + goal + '」，但被「' + block + '」挡住。';
  }

  function updateProblem() {
    if (pOut) pOut.textContent = problemText();
  }

  [pWho, pWhen, pGoal, pBlock].forEach((el) => {
    if (el) el.addEventListener('input', updateProblem);
  });
  updateProblem();

  if (copyP) {
    copyP.addEventListener('click', async () => {
      const text = problemText();
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (err) {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
      }
      const original = copyP.textContent;
      copyP.textContent = ok ? '已复制' : '复制失败';
      window.setTimeout(() => { copyP.textContent = original; }, 1600);
    });
  }

  /* ---------------- library ---------------- */

  const libTabs = $$('[data-tab]');
  const libSearch = $('#libSearch');
  const libChips = $('#libChips');
  const libCount = $('#libCount');

  let activeTab = 'repos';
  let activeFilter = 'all';
  let query = '';

  function applyLib() {
    const panel = document.getElementById('panel-' + activeTab);
    if (!panel) return;
    const cards = $$('.res-card', panel);
    let visible = 0;

    cards.forEach((card) => {
      const catOk = activeFilter === 'all' || card.dataset.cat === activeFilter;
      const hay = ((card.dataset.search || '') + ' ' + card.textContent).toLowerCase();
      const queryOk = !query || hay.indexOf(query) !== -1;
      const show = catOk && queryOk;
      card.style.display = show ? '' : 'none';
      if (show) visible += 1;
    });

    let empty = panel.querySelector('.lib-empty');
    if (visible === 0) {
      if (!empty) {
        empty = document.createElement('p');
        empty.className = 'lib-empty';
        empty.textContent = '没有匹配的资源，换个关键词或主题试试。';
        panel.appendChild(empty);
      }
      empty.hidden = false;
    } else if (empty) {
      empty.hidden = true;
    }

    if (libCount) {
      libCount.textContent =
        visible === cards.length
          ? '共 ' + cards.length + ' 个资源'
          : '显示 ' + visible + ' / ' + cards.length + ' 个资源';
    }
  }

  function selectLibTab(tab, focus) {
    activeTab = tab;
    activeFilter = 'all';
    if (libChips) {
      $$('.chip', libChips).forEach((c) => {
        c.classList.toggle('active', c.dataset.filter === 'all');
      });
    }
    libTabs.forEach((btn) => {
      const on = btn.dataset.tab === tab;
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
      if (on && focus) btn.focus();
    });
    $$('.lib-panel').forEach((p) => {
      p.hidden = p.id !== 'panel-' + tab;
    });
    applyLib();
  }

  if (libTabs.length) {
    libTabs.forEach((btn) => {
      btn.tabIndex = btn.dataset.tab === 'repos' ? 0 : -1;
      btn.addEventListener('click', () => selectLibTab(btn.dataset.tab));
      btn.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault();
        const i = libTabs.indexOf(btn);
        const next = e.key === 'ArrowRight'
          ? (i + 1) % libTabs.length
          : (i - 1 + libTabs.length) % libTabs.length;
        selectLibTab(libTabs[next].dataset.tab, true);
      });
    });
  }

  if (libChips) {
    $$('.chip', libChips).forEach((chip) => {
      chip.addEventListener('click', () => {
        activeFilter = chip.dataset.filter || 'all';
        $$('.chip', libChips).forEach((c) => c.classList.toggle('active', c === chip));
        applyLib();
      });
    });
  }

  if (libSearch) {
    libSearch.addEventListener('input', () => {
      query = libSearch.value.trim().toLowerCase();
      applyLib();
    });
  }

  applyLib();

  /* ---------------- misc ---------------- */

  // Prevent iOS from zooming when focusing small inputs.
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)) {
    $$('input[type="text"], input[type="search"]').forEach((el) => {
      el.style.fontSize = '16px';
    });
  }
})();
