/* Bolt Site · Bug 猎手对战
 * 流程：世界地图选区 → 选精灵 → [选难度 → 答题攒能量 → 选技能 → Boss 反击] 回合循环 → 结算
 */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const MAX_ENERGY = 10;
  const SP = window.BOLT_SPRITES;
  const MAP = window.BOLT_MAP;

  /* ============ 数据 ============ */
  // 地区坐标对应世界地图（viewBox 1000x500）上的位置
  const REGIONS = [
    { id: 'binary-land', name: '二进制王国', x: 17, y: 26, icon: '💡', boss: 'overflow-worm', hint: '数据与编码' },
    { id: 'algo-peak', name: '算法高峰', x: 49, y: 20, icon: '📊', boss: 'bubble-ghost', hint: '算法与程序' },
    { id: 'net-sea', name: '网络之海', x: 68, y: 34, icon: '🌐', boss: 'packet-shark', hint: '信息系统与网络' },
    { id: 'cryptic-cave', name: '密文洞穴', x: 82, y: 60, icon: '🔑', boss: 'cipher-slime', hint: '信息安全' },
  ];

  const BOSSES = {
    'overflow-worm': { name: '溢出虫', kind: 'worm', hp: 80, atk: [8, 14], desc: '8 位装不下的数，它全吞。' },
    'bubble-ghost': { name: '冒泡泡幽灵', kind: 'ghost', hp: 100, atk: [10, 16], desc: '比较次数多到冒泡。' },
    'packet-shark': { name: '丢包鲨', kind: 'shark', hp: 120, atk: [12, 18], desc: '专吃没加校验的分组。' },
    'cipher-slime': { name: '密文史莱姆', kind: 'slime', hp: 140, atk: [14, 20], desc: '把明文搅成一团。' },
  };

  // 精灵由 sprites.js 生成（原创 SVG）。stage 0/1/2 = 三个进化阶段。
  const BOTS = SP.ids.map((id) => SP.mon(id, 0));

  // 题库：d = 难度 1/2/3，答对 +d 能量
  const QUESTIONS = window.BOLT_QUESTIONS;

  /* ============ 工具 ============ */
  const h = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ============ 账号：服务器本地数据库 ============ */
  // 页面可能部署在 GitHub Pages，API 基址可配置：?api=http://IP:3000 或 localStorage.setItem('bolt_api',...)
  const API = (new URLSearchParams(location.search).get('api')
    || localStorage.getItem('bolt_api')
    || (location.hostname.endsWith('github.io') ? window.prompt('输入服务器地址（如 http://IP:3000）', 'http://localhost:3000') || '' : '')
  ).replace(/\/$/, '');
  if (API) localStorage.setItem('bolt_api', API);
  let token = sessionStorage.getItem('bolt_token') || '';
  let currentUser = sessionStorage.getItem('bolt_user') || '';

  async function api(path, body) {
    const r = await fetch(API + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return r.json();
  }

  function showLogin(msg) {
    token = ''; currentUser = '';
    sessionStorage.removeItem('bolt_token');
    sessionStorage.removeItem('bolt_user');
    clearInterval(timerId);
    $app.innerHTML = `<div class="screen login-screen">
      <div class="login-card">
        <p class="en">BUG HUNTER QUIZ</p>
        <h1>账号登录</h1>
        <p class="sub">输入学号账号和密码，开始猎 Bug 之旅</p>
        <input type="text" id="liUser" inputmode="numeric" maxlength="3" placeholder="账号（201~216）" autocomplete="username">
        <input type="password" id="liPass" placeholder="密码" autocomplete="current-password">
        <p class="err" id="liErr">${msg ? h(msg) : ''}</p>
        <button class="btn primary" id="liGo">登录</button>
        <p class="hint">账号和密码由老师分配</p>
      </div>
    </div>`;
    const u = document.getElementById('liUser');
    const p = document.getElementById('liPass');
    const go = async () => {
      const name = u.value.trim();
      document.getElementById('liErr').textContent = '';
      document.getElementById('liGo').disabled = true;
      try {
        const r = await api('/api/battle/login', { username: name, password: p.value });
        if (!r.ok) {
          document.getElementById('liErr').textContent = r.error || '登录失败';
          document.getElementById('liGo').disabled = false;
          return;
        }
        token = r.token; currentUser = r.username;
        sessionStorage.setItem('bolt_token', token);
        sessionStorage.setItem('bolt_user', currentUser);
        showMap();
        // 邀请链接：登录后自动进房
        const pending = sessionStorage.getItem('bolt_pending_room');
        if (pending) {
          sessionStorage.removeItem('bolt_pending_room');
          joinByCode(pending);
        }
      } catch (e) {
        document.getElementById('liErr').textContent = '连不上服务器 ' + API + '（' + e.message + '）';
        document.getElementById('liGo').disabled = false;
      }
    };
    document.getElementById('liGo').onclick = go;
    [u, p].forEach((x) => (x.onkeydown = (e) => { if (e.key === 'Enter') go(); }));
    u.focus();
  }
  function logout() {
    showLogin();
  }

  const cleared = new Set(JSON.parse(localStorage.getItem('bolt_cleared') || '[]'));
  function markCleared(id) {
    cleared.add(id);
    localStorage.setItem('bolt_cleared', JSON.stringify([...cleared]));
    // 徽章上报服务器（region id 即徽章）
    if (token) reportResult({ region: id, answered: 0, correct: 0 });
  }

  /* ============ 数据库：服务器本地 ============ */
  // 战绩通过 /api/battle/result 上报；me() 只是内存缓存
  const DEFAULT_ME = { name: '', wins: 0, losses: 0, answered: 0, correct: 0, badges: [], stage: {} };
  const DB = { 0: { ...DEFAULT_ME } };
  const me = () => DB[userName()] || DB[0];
  async function reportResult(payload) {
    try {
      const r = await api('/api/battle/result', { token, ...payload });
      if (r.ok) DB[userName()] = r;
    } catch {}
  }

  /* ============ 精灵进化线 ============ */
  const EVOLUTION = {
    jienigui: { base: '杰尼龟', icon: '🐢', line: ['jienigui', 'kamigui', 'shuijiangui'] },
    miaowazhongzi: { base: '妙蛙种子', icon: '🌱', line: ['miaowazhongzi', 'miaowacao', 'miaowahua'] },
    xiaohuolong: { base: '小火龙', icon: '🔥', line: ['xiaohuolong', 'huokonglong', 'penhuolong'] },
  };
  const MON = {
    jienigui: { name: '杰尼龟', icon: '🐢', hp: 100, skills: [{ name: '水枪', power: 16, cost: 1 }, { name: '泡沫光线', power: 20, cost: 2 }], ult: { name: '水炮', power: 40, cost: 4 } },
    kamigui: { name: '卡咪龟', icon: '🐢', hp: 105, skills: [{ name: '水枪', power: 16, cost: 1 }, { name: '咬住', power: 20, cost: 2 }], ult: { name: '水炮', power: 40, cost: 4 } },
    shuijiangui: { name: '水箭龟', icon: '🐢', hp: 110, skills: [{ name: '水枪', power: 16, cost: 1 }, { name: '水泡', power: 20, cost: 2 }], ult: { name: '加农水炮', power: 40, cost: 4 } },
    miaowazhongzi: { name: '妙蛙种子', icon: '🌱', hp: 100, skills: [{ name: '撞击', power: 16, cost: 1 }, { name: '藤鞭', power: 20, cost: 2 }], ult: { name: '飞叶快刀', power: 40, cost: 4 } },
    miaowacao: { name: '妙蛙草', icon: '🌿', hp: 105, skills: [{ name: '藤鞭', power: 16, cost: 1 }, { name: '飞叶快刀', power: 20, cost: 2 }], ult: { name: '日光束', power: 40, cost: 4 } },
    miaowahua: { name: '妙蛙花', icon: '🌺', hp: 110, skills: [{ name: '污泥炸弹', power: 16, cost: 1 }, { name: '飞叶快刀', power: 20, cost: 2 }], ult: { name: '日光束', power: 40, cost: 4 } },
    xiaohuolong: { name: '小火龙', icon: '🔥', hp: 95, skills: [{ name: '抓', power: 16, cost: 1 }, { name: '火花', power: 20, cost: 2 }], ult: { name: '喷射火焰', power: 40, cost: 4 } },
    huokonglong: { name: '火恐龙', icon: '🐉', hp: 100, skills: [{ name: '火焰牙', power: 16, cost: 1 }, { name: '火花', power: 20, cost: 2 }], ult: { name: '喷射火焰', power: 40, cost: 4 } },
    penhuolong: { name: '喷火龙', icon: '🐲', hp: 105, skills: [{ name: '火焰牙', power: 16, cost: 1 }, { name: '空气斩', power: 20, cost: 2 }], ult: { name: '热风', power: 40, cost: 4 } },
  };
  function monOf(id, stage) {
    const line = EVOLUTION[id]?.line || [id];
    const sid = line[clamp(stage || 0, 0, line.length - 1)];
    return { ...MON[sid], id: sid, stage: clamp(stage || 0, 0, line.length - 1), line };
  }
  function addStage(monId, n = 1) {
    const m = me();
    m.stage[monId] = clamp((m.stage[monId] || 0) + n, 0, 2);
    // 进化进度暂存本地，等下次 reportResult 时一并在服务器落地（result API 已含 stage 字段透传）
    localStorage.setItem('bolt_stage', JSON.stringify(m.stage));
  }

  /* ============ 状态 ============ */
  let S = null;
  let timerId = 0;
  function userName() {
    return currentUser || sessionStorage.getItem('bolt_user') || '';
  }

  function setStatus(text, kind) {
    const el = document.querySelector('.status');
    if (!el) return;
    el.className = 'status' + (kind ? ' ' + kind : '');
    el.textContent = text;
  }

  /* ============ 竞技场入口 ============ */
  function showArena() {
    clearInterval(timerId);
    $app.innerHTML = `<div class="screen arena-setup">
      <h2>对战竞技场</h2>
      <p class="sub">选一种对战方式</p>
      <div class="mode-grid">
        <div class="mode-card" data-mode="online">
          <div class="mode-icon">🌐</div>
          <h3>在线对战</h3>
          <p>两台设备各自登录，同一个房间号实时对战</p>
          <span class="mode-go">进入 →</span>
        </div>
        <div class="mode-card" data-mode="local">
          <div class="mode-icon">🤝</div>
          <h3>同屏对战</h3>
          <p>一台设备两个人轮流答题</p>
          <span class="mode-go">进入 →</span>
        </div>
      </div>
      <div class="pick-actions">
        <button class="btn" data-act="map">← 返回地图</button>
      </div>
    </div>`;
    $app.querySelector('[data-act=map]').addEventListener('click', showMap);
    $app.querySelectorAll('.mode-card').forEach((c) =>
      c.addEventListener('click', () => (c.dataset.mode === 'online' ? showOnlineLobby() : showLocalSetup()))
    );
  }

  /* ============ 在线对战 ============ */
  let ON = null; // { code, room, pollId, lastKey }

  /** 只停轮询，不销毁 ON（enterRoom 之后还要用） */
  function stopPolling() {
    if (ON && ON.pollId) {
      clearInterval(ON.pollId);
      ON.pollId = 0;
    }
  }
  /** 停轮询并退出房间状态 */
  function stopOnline() {
    stopPolling();
    ON = null;
  }

  async function roomApi(act, body) {
    const r = await api('/api/battle/room/' + act, { token, code: ON.code, ...body });
    if (!r.ok) setStatus(r.error || '操作失败', 'bad');
    return r;
  }

  /** 按房间号加入；房间已满/已开局则观战 */
  async function joinByCode(code) {
    const r = await api('/api/battle/room/join', { token, code });
    if (!r.ok) {
      const s = await api('/api/battle/room/spectate', { token, code });
      if (!s.ok) return setStatus(r.error || '房间不存在', 'bad');
      clearInterval(roomListTimer);
      ON = { code: s.code, room: s, pollId: 0, lastKey: '' };
      return enterRoom();
    }
    clearInterval(roomListTimer);
    ON = { code: r.code, room: r, pollId: 0, lastKey: '' };
    enterRoom();
  }

  function showOnlineLobby() {
    clearInterval(timerId);
    stopOnline();
    $app.innerHTML = `<div class="screen arena-setup">
      <h2>在线对战</h2>
      <p class="sub">创建房间后把邀请链接发给对手，或输入对手给的房间号</p>
      <div class="status info" style="margin-bottom:14px"></div>
      <div class="lobby-box">
        <button class="btn primary" id="createRoom">创建房间</button>
        <div class="lobby-or">或</div>
        <div class="lobby-join">
          <input type="text" id="joinCode" inputmode="numeric" maxlength="4" placeholder="房间号">
          <button class="btn" id="joinRoom">加入</button>
        </div>
      </div>
      <div class="rooms-list" id="roomsList"></div>
      <div class="pick-actions">
        <button class="btn" data-act="back">← 返回</button>
      </div>
    </div>`;
    $app.querySelector('[data-act=back]').addEventListener('click', showArena);
    document.getElementById('createRoom').onclick = async () => {
      const r = await api('/api/battle/room/create', { token });
      if (!r.ok) return setStatus(r.error || '创建失败', 'bad');
      ON = { code: r.code, room: r, pollId: 0, lastKey: '' };
      enterRoom();
    };
    document.getElementById('joinRoom').onclick = async () => {
      const code = document.getElementById('joinCode').value.trim();
      if (!code) return;
      joinByCode(code);
    };
    loadRoomList();
    clearInterval(roomListTimer);
    roomListTimer = setInterval(loadRoomList, 3000);
  }

  let roomListTimer = 0;

  function inviteUrl(code) {
    return location.origin + location.pathname + '?room=' + code;
  }

  async function loadRoomList() {
    try {
      const r = await api('/api/battle/rooms');
      const box = document.getElementById('roomsList');
      if (!box || !r.ok) return;
      const all = (r.rooms || []).filter((m) => m.status !== 'finished');
      const waiting = all.filter((m) => m.status === 'waiting' && m.players.length === 1);
      const playing = all.filter((m) => m.status === 'playing' || m.status === 'ready');
      const stName = { waiting: '等待对手', ready: '选精灵中', playing: '对战中' };

      let html = '';
      if (waiting.length) {
        html += '<p class="rooms-title">等待加入的房间</p>' + waiting.map((m) =>
          `<div class="room-row">
            <div class="room-info"><b>${h(m.code)}</b><span>${h(m.players[0].id)} 等待对手</span></div>
            <button class="btn sm" data-join="${h(m.code)}">加入</button>
          </div>`).join('');
      }
      if (playing.length) {
        html += '<p class="rooms-title" style="margin-top:14px">正在对战的房间</p>' + playing.map((m) =>
          `<div class="room-row">
            <div class="room-info"><b>${h(m.code)}</b><span>${m.players.map((p) => h(p.id) + (p.mon ? '' : '?')).join(' vs ')} · ${stName[m.status] || m.status}${m.spectators ? ' · ' + m.spectators + ' 人观战' : ''}</span></div>
            <button class="btn sm" data-watch="${h(m.code)}">观战</button>
          </div>`).join('');
      }
      if (!html) html = '<p class="rooms-empty">现在没有房间，创建一个吧</p>';
      box.innerHTML = html;

      box.querySelectorAll('[data-join]').forEach((b) =>
        (b.onclick = () => {
          document.getElementById('joinCode').value = b.dataset.join;
          document.getElementById('joinRoom').click();
        })
      );
      box.querySelectorAll('[data-watch]').forEach((b) =>
        (b.onclick = async () => {
          const res = await api('/api/battle/room/spectate', { token, code: b.dataset.watch });
          if (!res.ok) return setStatus(res.error || '无法观战', 'bad');
          clearInterval(roomListTimer);
          ON = { code: res.code, room: res, pollId: 0, lastKey: '' };
          enterRoom();
        })
      );
    } catch {}
  }

  function enterRoom() {
    clearInterval(roomListTimer);
    stopPolling();
    ON.pollId = setInterval(pollRoom, 1200);
    renderRoom();
  }

  async function pollRoom() {
    if (!ON) return;
    let r;
    try {
      r = await api('/api/battle/room/state', { token, code: ON.code });
    } catch {
      return;
    }
    if (!r.ok) {
      stopOnline();
      return showOnlineLobby();
    }
    ON.room = r;
    const key = [r.status, r.phase, r.turn, r.round, r.question ? r.question.id : '', r.players.map((p) => p.hp + ':' + p.energy).join(',')].join('|');
    if (key !== ON.lastKey) {
      ON.lastKey = key;
      renderRoom();
    }
  }

  function renderRoom() {
    if (!ON || !ON.room) return;
    const r = ON.room;
    if (r.status === 'waiting' || r.status === 'ready') return renderRoomWait();
    if (r.status === 'finished') return renderRoomEnd();
    renderRoomFight();
  }

  function monSvg(id) {
    return SP.ids.indexOf(id) < 0 ? '' : SP.mon(id, 0).svg;
  }
  function monName(id) {
    return SP.ids.indexOf(id) < 0 ? '未选择' : SP.mon(id, 0).name;
  }

  function renderRoomWait() {
    const r = ON.room;
    const mine = r.me >= 0;
    const mePicked = mine && r.players[r.me].ready;
    const url = inviteUrl(r.code);
    $app.innerHTML = `<div class="screen arena-setup">
      <h2>房间 ${h(r.code)}</h2>
      <p class="sub">${r.spectator ? '观战中 · 等待双方开局' : r.status === 'waiting' ? '把邀请链接发给对手' : '双方选择精灵'}</p>
      <div class="status info"></div>
      ${mine ? `<div class="invite-box">
        <label>邀请链接</label>
        <div class="invite-row">
          <input type="text" id="inviteUrl" readonly value="${h(url)}">
          <button class="btn sm" id="copyInvite">复制</button>
        </div>
        <p class="invite-note">对手打开这个链接就能直接进房间</p>
      </div>` : ''}
      <div class="room-seats">
        ${r.players.map((p, i) => `<div class="seat ${i === r.me ? 'me' : ''}">
          <div class="seat-av">${p.mon ? monSvg(p.mon) : '<span class="q">?</span>'}</div>
          <b>${h(p.id)}${i === r.me ? '（你）' : ''}</b>
          <span>${p.mon ? monName(p.mon) : '未选择'}</span>
        </div>`).join('')}
        ${r.players.length < 2 ? `<div class="seat empty"><div class="seat-av"><span class="q">?</span></div><b>等待加入…</b><span>房间号 ${h(r.code)}</span></div>` : ''}
      </div>
      ${!mine ? '' : !mePicked ? `<div class="panel" style="margin-top:16px">
        <h3 style="font-size:15px;color:var(--accent);margin-bottom:12px">选择你的精灵</h3>
        <div class="bot-grid" id="pickGrid">${BOTS.map((b) => `<div class="bot-card" data-mon="${b.id}">
          <div class="face">${b.svg}</div><h3>${h(b.name)}</h3><p class="el">${h(b.element)}系</p>
          <p class="st">血量 <b>${b.hp}</b></p></div>`).join('')}</div>
      </div>` : '<p class="sub" style="margin-top:16px">已选择，等待对手…</p>'}
      <div class="pick-actions">
        <button class="btn danger" id="leaveRoom">${mine ? '退出房间' : '退出观战'}</button>
      </div>
    </div>`;
    const cp = document.getElementById('copyInvite');
    if (cp) {
      cp.onclick = async () => {
        const inp = document.getElementById('inviteUrl');
        try {
          await navigator.clipboard.writeText(inp.value);
          cp.textContent = '已复制';
        } catch {
          inp.select();
          document.execCommand('copy');
          cp.textContent = '已复制';
        }
        setTimeout(() => (cp.textContent = '复制'), 1500);
      };
    }
    document.querySelectorAll('#pickGrid .bot-card').forEach((c) =>
      (c.onclick = async () => {
        const res = await roomApi('pick', { mon: c.dataset.mon });
        if (res.ok) { ON.room = res; ON.lastKey = ''; renderRoom(); }
      })
    );
    document.getElementById('leaveRoom').onclick = async () => {
      await roomApi('leave', {});
      stopOnline();
      showOnlineLobby();
    };
  }

  function renderRoomFight() {
    const r = ON.room;
    const myTurn = !r.spectator && r.turn === r.me;
    const who = r.players[r.turn];
    $app.innerHTML = `<div class="screen arena">
      <div class="arena-head">
        <h2>房间 ${h(r.code)} · 第 ${r.round} 回合</h2>
        <span class="diff">${r.spectator ? '观战中' : '在线对战'}</span>
      </div>
      <div class="status ${myTurn ? 'good' : 'info'}">${
        r.spectator ? '观战中 · ' + h(who.id) + ' 的回合' : myTurn ? '轮到你了！' : '等待 ' + h(who.id) + ' 行动…'
      }</div>
      <div class="stage">
        ${r.players.map((p, i) => `<div class="fighter ${i === r.me ? 'mine' : ''}" id="rf${i}">
          <div class="avatar">${monSvg(p.mon)}</div>
          <h3>${h(p.id)}${i === r.me ? '（你）' : ''}<span class="side">${i === 0 ? '蓝方' : '红方'}</span></h3>
          <p class="hpnum"><span id="rhp${i}">${Math.max(0, p.hp)}</span> / ${p.max}</p>
          <div class="hp-bar ${i === 0 ? '' : 'boss'}"><i id="rhpBar${i}" style="width:${Math.max(0, (p.hp / p.max) * 100)}%"></i></div>
          <div class="energy-row" id="re${i}">${'<i></i>'.repeat(MAX_ENERGY)}</div>
          <p class="energy-label">能量 <span id="ren${i}">${p.energy}</span>/${MAX_ENERGY}</p>
        </div>`).join('')}
      </div>
      <div class="phase" id="phase"></div>
    </div>`;
    const phase = document.getElementById('phase');

    if (r.spectator) {
      phase.innerHTML = `<h3>观战中</h3>
        <p class="tips">${h(who.id)} 正在${r.phase === 'question' ? '答题' : r.phase === 'skill' ? '选技能' : '选难度'}…</p>
        ${r.question ? `<div class="spec-q"><p class="q-stem">${h(r.question.q)}</p>
          <div class="opts">${r.question.o.map((o, i) => `<div class="opt spec">${String.fromCharCode(65 + i)}. ${h(o)}</div>`).join('')}</div></div>` : ''}
        <div class="pick-actions"><button class="btn danger" id="leaveSpec">退出观战</button></div>`;
      document.getElementById('leaveSpec').onclick = async () => {
        await roomApi('leave', {});
        stopOnline();
        showOnlineLobby();
      };
      return;
    }

    if (!myTurn) {
      phase.innerHTML = `<h3>等待对手</h3><p class="tips">${h(who.id)} 正在${r.phase === 'question' ? '答题' : r.phase === 'skill' ? '选技能' : '选难度'}…</p>`;
      return;
    }
    if (r.phase === 'difficulty') {
      phase.innerHTML = `<h3>选择题目难度</h3>
        <div class="difficulty-pick">
          <button class="diff-btn" data-d="1"><b>简单</b><small>答对 +1 能量</small></button>
          <button class="diff-btn" data-d="2"><b>中等</b><small>答对 +2 能量</small></button>
          <button class="diff-btn" data-d="3"><b>困难</b><small>答对 +3 能量</small></button>
        </div>`;
      phase.querySelectorAll('.diff-btn').forEach((b) =>
        (b.onclick = async () => {
          const res = await roomApi('ask', { d: Number(b.dataset.d) });
          if (res.ok) { ON.room = res; ON.lastKey = ''; renderRoom(); }
        })
      );
    } else if (r.phase === 'question') {
      const q = r.question;
      phase.innerHTML = `<h3>难度 ${q.d} · 答对 +${q.d} 能量</h3>
        <p class="q-stem">${h(q.q)}</p>
        <div class="opts">
          ${q.o.map((o, i) => `<button class="opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${h(o)}</button>`).join('')}
        </div>
        <p class="explain" id="qExplain"></p>`;
      phase.querySelectorAll('.opt').forEach((b) =>
        (b.onclick = async () => {
          phase.querySelectorAll('.opt').forEach((x) => (x.disabled = true));
          const res = await roomApi('answer', { choice: Number(b.dataset.i) });
          if (!res.ok) return;
          const la = res.lastAnswer;
          phase.querySelectorAll('.opt').forEach((x) => {
            if (Number(x.dataset.i) === la.answer) x.classList.add('right');
            else if (x === b && !la.correct) x.classList.add('wrong');
          });
          const ex = document.getElementById('qExplain');
          if (ex) ex.innerHTML = `<b>${la.correct ? '回答正确！' : '回答错误'}</b> ${h(la.explain)}`;
          ON.room = res;
          ON.lastKey = '';
          setTimeout(renderRoom, la.correct ? 700 : 1300);
        })
      );
    } else if (r.phase === 'skill') {
      const me = r.players[r.me];
      const skills = SP.mon(me.mon, 0).skills;
      phase.innerHTML = `<h3>能量 ${me.energy} · 选择技能</h3>
        <div class="skill-grid">
          ${skills.map((s, i) => `<button class="skill-btn" data-i="${i}" ${me.energy < s.cost ? 'disabled' : ''}>
            <b>${h(s.name)}</b><small>威力 <span class="pw">${s.power}</span> · <span class="cost">${s.cost} 能量</span></small>
            ${me.energy < s.cost ? '<small style="color:#ff7b72">能量不足</small>' : ''}</button>`).join('')}
          <button class="skill-btn" data-skip="1"><b>跳过（攒能量）</b><small>本回合不攻击</small></button>
        </div>`;
      phase.querySelectorAll('.skill-btn').forEach((b) =>
        (b.onclick = async () => {
          let res;
          if (b.dataset.skip) res = await roomApi('skip', {});
          else {
            const s = skills[Number(b.dataset.i)];
            res = await roomApi('skill', { power: s.power, cost: s.cost, name: s.name });
          }
          if (!res.ok) return;
          if (res.lastSkill) {
            const tgt = 1 - res.lastSkill.by;
            const f = document.getElementById('rf' + tgt);
            if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
            floatDmg(tgt === r.me ? 'player' : 'boss', '-' + res.lastSkill.dmg);
          }
          ON.room = res;
          ON.lastKey = '';
          renderRoom();
        })
      );
    }
  }

  function renderRoomEnd() {
    const r = ON.room;
    const win = r.winner === r.me;
    const acc = (p) => (p.answered ? Math.round((p.correct / p.answered) * 100) : 0);
    stopOnline();
    $app.innerHTML = `<div class="screen arena">
      <div class="result ${win ? 'win' : 'lose'}">
        <h2>${win ? '你赢了！' : '你输了'}</h2>
        <p>${h(r.players[0].id)} ${r.players[0].correct}/${r.players[0].answered}（${acc(r.players[0])}%） · ${h(r.players[1].id)} ${r.players[1].correct}/${r.players[1].answered}（${acc(r.players[1])}%）</p>
        <div class="result-actions">
          <button class="btn" data-act="map">返回地图</button>
          <button class="btn primary" data-act="again">再来一局</button>
        </div>
      </div>
    </div>`;
    $app.querySelector('[data-act=map]').addEventListener('click', showMap);
    $app.querySelector('[data-act=again]').addEventListener('click', showOnlineLobby);
  }

  /* ============ 同屏双人 ============ */
  function showLocalSetup() {
    clearInterval(timerId);
    $app.innerHTML = `<div class="screen arena-setup">
      <h2>对战竞技场</h2>
      <p class="sub">两名玩家在同一台设备轮流答题，答对攒能量、放技能攻击对方</p>
      <div class="setup-grid">
        <div class="fighter">
          <h3>玩家 1（蓝方）</h3>
          <div class="bot-grid" id="p1Pick">${BOTS.map((b, i) => botChip(b, i, 0)).join('')}</div>
        </div>
        <div class="fighter">
          <h3>玩家 2（红方）</h3>
          <div class="bot-grid" id="p2Pick">${BOTS.map((b, i) => botChip(b, i, 1)).join('')}</div>
        </div>
      </div>
      <div class="pick-actions">
        <button class="btn" data-act="map">← 返回地图</button>
        <button class="btn primary" data-act="fight">开始对战！</button>
      </div>
    </div>`;
    const sel = [0, 0];
    $app.querySelectorAll('.bot-chip').forEach((c) =>
      c.addEventListener('click', () => {
        const p = Number(c.dataset.p), i = Number(c.dataset.i);
        sel[p] = i;
        $app.querySelectorAll(`.bot-chip[data-p="${p}"]`).forEach((x) => x.classList.toggle('sel', x === c));
      })
    );
    $app.querySelector('[data-act=map]').addEventListener('click', showMap);
    $app.querySelector('[data-act=fight]').addEventListener('click', () => startPvp(BOTS[sel[0]], BOTS[sel[1]]));
  }
  function botChip(b, i, p) {
    return `<div class="bot-card bot-chip ${i === 0 ? 'sel' : ''}" data-i="${i}" data-p="${p}">
      <div class="face">${b.svg}</div>
      <h3>${h(b.name)}</h3>
      <p class="el">${h(b.element)}系</p>
      <p class="st">血量 <b>${b.hp}</b></p>
    </div>`;
  }

  function startPvp(bot1, bot2) {
    S = {
      pvp: true,
      bots: [bot1, bot2],
      hp: [bot1.hp, bot2.hp],
      max: [bot1.hp, bot2.hp],
      energy: [0, 0],
      turn: 0,
      round: 1,
      stats: [ { answered: 0, correct: 0 }, { answered: 0, correct: 0 } ],
      phase: 'difficulty',
    };
    renderPvp();
    setStatus(`第 1 回合 · ${bot1.name}（蓝方）先手：选难度答题`, 'info');
    renderPvpDifficulty();
  }

  function renderPvp() {
    const [b1, b2] = S.bots;
    $app.innerHTML = `<div class="screen arena">
      <div class="arena-head">
        <h2>对战竞技场 · 第 ${S.round} 回合</h2>
        <span class="diff">双人对战</span>
      </div>
      <div class="status info"></div>
      <div class="stage">
        <div class="fighter" id="f0">
          <div class="avatar">${b1.svg}</div>
          <h3>${h(b1.name)} <span class="side">蓝方</span></h3>
          <p class="hpnum"><span id="hp0">${S.hp[0]}</span> / ${S.max[0]}</p>
          <div class="hp-bar"><i id="hpBar0" style="width:100%"></i></div>
          <div class="energy-row" id="e0">${'<i></i>'.repeat(MAX_ENERGY)}</div>
          <p class="energy-label">能量 <span id="en0">0</span>/${MAX_ENERGY}</p>
        </div>
        <div class="fighter" id="f1">
          <div class="avatar">${b2.svg}</div>
          <h3>${h(b2.name)} <span class="side">红方</span></h3>
          <p class="hpnum"><span id="hp1">${S.hp[1]}</span> / ${S.max[1]}</p>
          <div class="hp-bar boss"><i id="hpBar1" style="width:100%"></i></div>
          <div class="energy-row" id="e1">${'<i></i>'.repeat(MAX_ENERGY)}</div>
          <p class="energy-label">能量 <span id="en1">0</span>/${MAX_ENERGY}</p>
        </div>
      </div>
      <div class="phase" id="phase"></div>
    </div>`;
  }

  function pvpHud() {
    for (const i of [0, 1]) {
      document.getElementById('hp' + i).textContent = Math.max(0, S.hp[i]);
      document.getElementById('hpBar' + i).style.width = Math.max(0, (S.hp[i] / S.max[i]) * 100) + '%';
      document.getElementById('en' + i).textContent = S.energy[i];
      [...document.getElementById('e' + i).children].forEach((el, idx) =>
        el.classList.toggle('on', idx < S.energy[i])
      );
    }
  }

  /* 同屏双人：操作区左右分栏，蓝方在左、红方在右，只有行动方可点 */
  function pvpPanelHtml(inner) {
    const t = S.turn;
    const side = (i) => `<div class="pvp-side ${i === t ? 'active' : 'locked'}" data-side="${i}">
      <div class="pvp-side-head">${i === 0 ? '蓝方' : '红方'} · ${h(S.bots[i].name)}</div>
      ${i === t ? inner : '<p class="pvp-wait">等待对方行动…</p>'}
    </div>`;
    return `<div class="pvp-split">${side(0)}<div class="pvp-divider"></div>${side(1)}</div>`;
  }

  function renderPvpDifficulty() {
    S.phase = 'difficulty';
    document.getElementById('phase').innerHTML = pvpPanelHtml(
      `<h3>选择题目难度</h3>
      <div class="difficulty-pick col">
        <button class="diff-btn" data-d="1"><b>简单</b><small>答对 +1 能量</small></button>
        <button class="diff-btn" data-d="2"><b>中等</b><small>答对 +2 能量</small></button>
        <button class="diff-btn" data-d="3"><b>困难</b><small>答对 +3 能量</small></button>
      </div>`
    );
    document.querySelectorAll('#phase .diff-btn').forEach((b) =>
      b.addEventListener('click', () => pvpAsk(Number(b.dataset.d)))
    );
  }

  function pvpAsk(d) {
    const pool = QUESTIONS.filter((q) => q.d === d);
    const q = pick(pool);
    S.phase = 'question';
    S.stats[S.turn].answered++;
    document.getElementById('phase').innerHTML = pvpPanelHtml(
      `<h3>难度 ${d} · 答对 +${d} 能量</h3>
      <div class="timer-bar"><i id="qTimer" style="width:100%"></i></div>
      <p class="q-stem">${h(q.q)}</p>
      <div class="opts">
        ${q.o.map((o, i) => `<button class="opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${h(o)}</button>`).join('')}
      </div>
      <p class="explain" id="qExplain"></p>`
    );
    let remain = 25;
    const bar = document.getElementById('qTimer');
    clearInterval(timerId);
    timerId = setInterval(() => {
      remain--;
      if (bar) bar.style.width = (remain / 25) * 100 + '%';
      if (remain <= 0) { clearInterval(timerId); pvpResolve(false, q, true); }
    }, 1000);
    document.querySelectorAll('#phase .opt').forEach((b) =>
      b.addEventListener('click', () => {
        clearInterval(timerId);
        const ok = Number(b.dataset.i) === q.a;
        document.querySelectorAll('#phase .opt').forEach((x) => {
          x.disabled = true;
          if (Number(x.dataset.i) === q.a) x.classList.add('right');
          else if (x === b && !ok) x.classList.add('wrong');
        });
        pvpResolve(ok, q, false);
      })
    );
  }

  function pvpResolve(ok, q, timeout) {
    const me_ = S.turn;
    const explain = document.getElementById('qExplain');
    if (explain) explain.innerHTML = `<b>${timeout ? '超时' : ok ? '回答正确！' : '回答错误'}</b> ${h(q.e)}`;
    const opp = 1 - me_;
    if (ok) {
      S.stats[me_].correct++;
      S.energy[me_] = Math.min(MAX_ENERGY, S.energy[me_] + q.d);
      pvpHud();
      setStatus(`答对 +${q.d} 能量，选择技能攻击对手`, 'good');
      setTimeout(pvpSkills, 900);
    } else {
      // 答错：对手 +1 能量（参考站规则：答错则对手 +1）
      S.energy[opp] = Math.min(MAX_ENERGY, S.energy[opp] + 1);
      pvpHud();
      setStatus(`答错/超时，对手 +1 能量`, 'bad');
      setTimeout(() => { S.turn = opp; S.round++; renderPvp(); pvpHud(); renderPvpDifficulty(); }, 1200);
    }
  }

  function pvpSkills() {
    if (S.hp[0] <= 0 || S.hp[1] <= 0) return endPvp();
    S.phase = 'skill';
    const who = S.bots[S.turn];
    const e = S.energy[S.turn];
    document.getElementById('phase').innerHTML = pvpPanelHtml(
      `<h3>能量 ${e} · 选择技能</h3>
      <div class="skill-grid col">
        ${who.skills.map((s, i) => `<button class="skill-btn" data-i="${i}" ${e < s.cost ? 'disabled' : ''}>
          <b>${h(s.name)}</b><small>威力 <span class="pw">${s.power}</span> · <span class="cost">${s.cost} 能量</span></small>
        </button>`).join('')}
        ${who.ult && e >= who.ult.cost ? `<button class="skill-btn" data-i="ult"><b>${h(who.ult.name)}（终结技）</b><small>威力 <span class="pw">${who.ult.power}</span> · <span class="cost">${who.ult.cost} 能量</span></small></button>` : ''}
        <button class="skill-btn" data-i="skip"><b>跳过（攒能量）</b><small>本回合不攻击</small></button>
      </div>`
    );
    document.querySelectorAll('#phase .skill-btn').forEach((b) =>
      b.addEventListener('click', () => {
        const i = b.dataset.i;
        if (i === 'skip') { S.turn = 1 - S.turn; S.round++; renderPvp(); pvpHud(); renderPvpDifficulty(); return; }
        const skill = i === 'ult' ? who.ult : who.skills[Number(i)];
        pvpUseSkill(skill);
      })
    );
  }

  async function pvpUseSkill(skill) {
    S.phase = 'busy';
    const atk = S.turn, def = 1 - S.turn;
    S.energy[atk] -= skill.cost;
    pvpHud();
    document.getElementById('phase').innerHTML = pvpPanelHtml(`<h3>释放 ${h(skill.name)}</h3>`);
    const dmg = skill.power + randInt(-3, 3);
    S.hp[def] = Math.max(0, S.hp[def] - dmg);
    const f = document.getElementById('f' + def);
    if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
    floatDmg(def === 0 ? 'player' : 'boss', '-' + dmg);
    pvpHud();
    setStatus(`${S.bots[atk].name} 使用 ${skill.name}，对 ${S.bots[def].name} 造成 ${dmg} 伤害`, atk === 0 ? 'good' : 'bad');
    await sleep(1000);
    if (S.hp[def] <= 0) return endPvp();
    S.turn = def;
    S.round++;
    renderPvp();
    pvpHud();
    renderPvpDifficulty();
  }

  function endPvp() {
    clearInterval(timerId);
    S.phase = 'end';
    const win = S.hp[0] > 0 && S.hp[1] <= 0 ? 0 : 1;
    const acc = (i) => S.stats[i].answered ? Math.round((S.stats[i].correct / S.stats[i].answered) * 100) : 0;
    // 本地数据库记战绩
    const m = me();
    if (win === 0) m.wins++; else m.losses++;
    m.answered += S.stats[0].answered; m.correct += S.stats[0].correct;
    reportResult({ win: win === 0, answered: S.stats[0].answered, correct: S.stats[0].correct });
    $app.innerHTML = `<div class="screen arena">
      <div class="result ${win === 0 ? 'win' : 'lose'}">
        <h2>${S.bots[win].name} 获胜！</h2>
        <p>蓝方 ${S.stats[0].correct}/${S.stats[0].answered}（${acc(0)}%） · 红方 ${S.stats[1].correct}/${S.stats[1].answered}（${acc(1)}%）</p>
        <div class="result-actions">
          <button class="btn" data-act="map">返回地图</button>
          <button class="btn primary" data-act="again">再来一局</button>
        </div>
      </div>
    </div>`;
    $app.querySelector('[data-act=map]').addEventListener('click', showMap);
    $app.querySelector('[data-act=again]').addEventListener('click', showArena);
  }

  /* ============ 屏幕一：地图 ============ */
  function showMap() {
    S = null;
    if (!userName()) { showLogin(); return; }
    $app.innerHTML = `<div class="screen map-screen">
      <div class="map-head">
        <p class="sub" style="margin-bottom:6px"><span style="color:var(--accent2)">${h(userName())}</span> 同学 · 已通关 ${cleared.size} / ${REGIONS.length} · <a href="#" id="logout" style="color:var(--muted)">退出登录</a></p>
        <h1>BUG 猎手对战</h1>
        <p class="sub">选择地区，挑战盘踞在那里的 Bug</p>
      </div>
      <div class="map-stage">
        <div class="map-bg">${MAP.mapSvg({ showLabels: true })}</div>
      <div class="region arena-entry" style="left:50%;top:78%" data-id="__arena">
        <div class="dot">⚔️</div>
        <span class="name">对战竞技场</span>
        <span class="tag">在线 / 同屏对战</span>
      </div>
      ${REGIONS.map((r) => `<div class="region ${cleared.has(r.id) ? 'cleared' : ''}" data-id="${r.id}" style="left:${r.x}%;top:${r.y}%">
          <div class="dot">${r.icon}</div>
          <span class="name">${h(r.name)}</span>
          <span class="tag">${cleared.has(r.id) ? '✓ 已通关' : h(r.hint)}</span>
        </div>`).join('')}
      </div>
      <p class="map-foot">答题攒能量，能量够就能释放技能。答错不扣血，但 Boss 会立刻反击。</p>
    </div>`;
    $app.querySelectorAll('.region').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.id === '__arena') showArena();
        else showPick(el.dataset.id);
      });
    });
    document.getElementById('logout').addEventListener('click', (e) => { e.preventDefault(); logout(); });
  }

  /* ============ 屏幕二：选精灵 ============ */
  function showPick(regionId) {
    const region = REGIONS.find((r) => r.id === regionId);
    const boss = BOSSES[region.boss];
    let sel = 0;
    $app.innerHTML = `<div class="screen pick-screen">
      <h2>挑战 ${h(boss.name)}</h2>
      <p class="sub">${h(boss.desc)} 血量 ${boss.hp} · 选择你的精灵</p>
      <div class="bot-grid">
        ${BOTS.map((b, i) => `<div class="bot-card ${i === 0 ? 'sel' : ''}" data-i="${i}">
          <div class="face">${b.svg}</div>
          <h3>${h(b.name)}</h3>
          <p class="el">${h(b.element)}系</p>
          <p class="st">血量 <b>${b.hp}</b> · 技能 ${b.skills.map((s) => s.power).join('/')}</p>
        </div>`).join('')}
      </div>
      <div class="pick-actions">
        <button class="btn" data-act="back">← 返回地图</button>
        <button class="btn primary" data-act="start">出发！</button>
      </div>
    </div>`;
    const cards = $app.querySelectorAll('.bot-card');
    cards.forEach((c) =>
      c.addEventListener('click', () => {
        sel = Number(c.dataset.i);
        cards.forEach((x) => x.classList.toggle('sel', x === c));
      })
    );
    $app.querySelector('[data-act=back]').addEventListener('click', showMap);
    $app.querySelector('[data-act=start]').addEventListener('click', () => startBattle(region, BOTS[sel]));
  }

  /* ============ 屏幕三：对战 ============ */
  function startBattle(region, bot) {
    const boss = BOSSES[region.boss];
    S = {
      region, bot, boss,
      pMax: bot.hp, pHp: bot.hp,
      bMax: boss.hp, bHp: boss.hp,
      energy: 0,
      stats: { answered: 0, correct: 0 },
      phase: 'difficulty',
      turn: 1,
    };
    renderArena();
    setStatus(`挑战 ${boss.name}：先选难度，答对攒能量，能量够就能放技能。`, 'info');
    renderDifficulty();
  }

  function renderArena() {
    $app.innerHTML = `<div class="screen arena">
      <div class="arena-head">
        <h2>${h(S.region.name)} · ${h(S.boss.name)}</h2>
        <span class="diff">第 ${S.turn} 回合 · 答对 ${S.stats.correct}/${S.stats.answered}</span>
      </div>
      <div class="status info"></div>
      <div class="stage">
        <div class="fighter" id="fPlayer">
          <div class="avatar">${S.bot.svg}</div>
          <h3>${h(S.bot.name)}</h3>
          <p class="hpnum"><span id="pHpNum">${S.pHp}</span> / ${S.pMax}</p>
          <div class="hp-bar"><i id="pHpBar" style="width:100%"></i></div>
          <div class="energy-row" id="pEnergy">${Array.from({ length: MAX_ENERGY }, () => '<i></i>').join('')}</div>
          <p class="energy-label">能量 <span id="pEnergyNum">0</span> / ${MAX_ENERGY}</p>
        </div>
        <div class="fighter" id="fBoss">
          <div class="avatar">${SP.boss(S.boss.kind)}</div>
          <h3>${h(S.boss.name)}</h3>
          <p class="hpnum"><span id="bHpNum">${S.bHp}</span> / ${S.bMax}</p>
          <div class="hp-bar boss"><i id="bHpBar" style="width:100%"></i></div>
          <p class="energy-label">${h(S.boss.desc)}</p>
        </div>
      </div>
      <div class="phase" id="phase"></div>
    </div>`;
  }

  function updateHud() {
    const pPct = Math.max(0, (S.pHp / S.pMax) * 100);
    const bPct = Math.max(0, (S.bHp / S.bMax) * 100);
    const pHpBar = document.getElementById('pHpBar');
    const bHpBar = document.getElementById('bHpBar');
    if (pHpBar) pHpBar.style.width = pPct + '%';
    if (bHpBar) bHpBar.style.width = bPct + '%';
    const pHpNum = document.getElementById('pHpNum');
    const bHpNum = document.getElementById('bHpNum');
    if (pHpNum) pHpNum.textContent = Math.max(0, S.pHp);
    if (bHpNum) bHpNum.textContent = Math.max(0, S.bHp);
    const eNum = document.getElementById('pEnergyNum');
    if (eNum) eNum.textContent = S.energy;
    const eRow = document.getElementById('pEnergy');
    if (eRow) [...eRow.children].forEach((i, idx) => i.classList.toggle('on', idx < S.energy));
  }

  function floatDmg(side, text, heal) {
    const f = document.getElementById(side === 'player' ? 'fPlayer' : 'fBoss');
    if (!f) return;
    const d = document.createElement('div');
    d.className = 'dmg-float' + (heal ? ' heal' : '');
    d.textContent = text;
    d.style.left = '50%';
    d.style.top = '30px';
    d.style.transform = 'translateX(-50%)';
    f.appendChild(d);
    setTimeout(() => d.remove(), 1000);
  }

  function shake(side) {
    const f = document.getElementById(side === 'player' ? 'fPlayer' : 'fBoss');
    if (!f) return;
    f.classList.remove('shake');
    void f.offsetWidth;
    f.classList.add('shake');
  }

  /* ---- 阶段：选难度 ---- */
  function renderDifficulty() {
    S.phase = 'difficulty';
    const phase = document.getElementById('phase');
    phase.innerHTML = `<h3>第 ${S.turn} 回合 · 选择题目难度</h3>
      <div class="difficulty-pick">
        <button class="diff-btn" data-d="1"><b>简单</b><small>基础题，稳拿能量</small><span class="gain">答对 +1 能量</span></button>
        <button class="diff-btn" data-d="2"><b>中等</b><small>进阶题，有点挑战</small><span class="gain">答对 +2 能量</span></button>
        <button class="diff-btn" data-d="3"><b>困难</b><small>综合题，高风险高回报</small><span class="gain">答对 +3 能量</span></button>
      </div>`;
    phase.querySelectorAll('.diff-btn').forEach((b) =>
      b.addEventListener('click', () => askQuestion(Number(b.dataset.d)))
    );
  }

  /* ---- 阶段：答题 ---- */
  function askQuestion(d) {
    const pool = QUESTIONS.filter((q) => q.d === d);
    const q = pick(pool);
    S.phase = 'question';
    S.stats.answered++;
    const phase = document.getElementById('phase');
    phase.innerHTML = `<h3>难度 ${d} · 答对 +${d} 能量</h3>
      <div class="timer-bar"><i id="qTimer" style="width:100%"></i></div>
      <p class="q-stem">${h(q.q)}</p>
      <div class="opts">
        ${q.o.map((o, i) => `<button class="opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${h(o)}</button>`).join('')}
      </div>
      <p class="explain" id="qExplain"></p>`;
    setStatus(`题目难度 ${d} · 答对 +${d} 能量`, 'info');

    let remain = 25;
    const bar = document.getElementById('qTimer');
    clearInterval(timerId);
    timerId = setInterval(() => {
      remain--;
      if (bar) bar.style.width = (remain / 25) * 100 + '%';
      if (remain <= 0) {
        clearInterval(timerId);
        resolveQuestion(false, q, true);
      }
    }, 1000);

    phase.querySelectorAll('.opt').forEach((b) =>
      b.addEventListener('click', () => {
        clearInterval(timerId);
        const ok = Number(b.dataset.i) === q.a;
        phase.querySelectorAll('.opt').forEach((x) => {
          x.disabled = true;
          if (Number(x.dataset.i) === q.a) x.classList.add('right');
          else if (x === b && !ok) x.classList.add('wrong');
        });
        resolveQuestion(ok, q, false);
      })
    );
  }

  function resolveQuestion(ok, q, timeout) {
    const explain = document.getElementById('qExplain');
    if (explain) explain.innerHTML = `<b>${timeout ? '超时' : ok ? '回答正确！' : '回答错误'}</b> ${h(q.e)}`;
    if (ok) {
      S.stats.correct++;
      const gain = q.d;
      S.energy = Math.min(MAX_ENERGY, S.energy + gain);
      updateHud();
      setStatus(`答对了，+${gain} 能量。现在选技能。`, 'good');
      setTimeout(renderSkills, 900);
    } else {
      setStatus(timeout ? '超时，Boss 立刻反击！' : '答错了，Boss 立刻反击！', 'bad');
      setTimeout(() => bossTurn(true), 1000);
    }
  }

  /* ---- 阶段：选技能 ---- */
  function renderSkills() {
    if (S.bHp <= 0 || S.pHp <= 0) return;
    S.phase = 'skill';
    const phase = document.getElementById('phase');
    phase.innerHTML = `<h3>能量 ${S.energy} · 选择技能</h3>
      <div class="skill-grid">
        ${S.bot.skills.map((s, i) => `<button class="skill-btn" data-i="${i}" ${S.energy < s.cost ? 'disabled' : ''}>
          <b>${h(s.name)}</b>
          <small>威力 <span class="pw">${s.power}</span> · <span class="cost">消耗 ${s.cost} 能量</span></small>
          ${S.energy < s.cost ? '<small style="color:#ff7b72">能量不足</small>' : ''}
        </button>`).join('')}
      </div>
      <p class="tips" style="margin-top:10px"><b>提示：</b>能量够就能放；也可以先攒着，下一回合再放高消耗技能。</p>`;
    phase.querySelectorAll('.skill-btn').forEach((b) =>
      b.addEventListener('click', () => useSkill(S.bot.skills[Number(b.dataset.i)]))
    );
  }

  async function useSkill(skill) {
    if (S.phase !== 'skill') return;
    S.phase = 'busy';
    S.energy -= skill.cost;
    updateHud();
    document.getElementById('phase').innerHTML = `<h3>释放 ${h(skill.name)}</h3>`;
    const dmg = skill.power + randInt(-3, 3);
    S.bHp = Math.max(0, S.bHp - dmg);
    shake('boss');
    floatDmg('boss', '-' + dmg);
    updateHud();
    setStatus(`${S.bot.name} 使用 ${skill.name}，造成 ${dmg} 伤害${S.bHp <= 0 ? `，${S.boss.name} 倒下了` : ''}`, 'good');
    await sleep(800);
    if (S.bHp <= 0) return endBattle(true);
    bossTurn(false);
  }

  async function bossTurn(punish) {
    S.phase = 'busy';
    const [lo, hi] = S.boss.atk;
    let dmg = randInt(lo, hi);
    if (punish) dmg = Math.round(dmg * 0.8);
    document.getElementById('phase').innerHTML = `<h3>${h(S.boss.name)} 反击</h3>`;
    await sleep(500);
    S.pHp = Math.max(0, S.pHp - dmg);
    shake('player');
    floatDmg('player', '-' + dmg);
    updateHud();
    if (S.pHp <= 0) {
      setStatus(`${S.boss.name} 造成 ${dmg} 伤害，${S.bot.name} 倒下了……`, 'bad');
      await sleep(900);
      return endBattle(false);
    }
    setStatus(`${S.boss.name} 造成 ${dmg} 伤害。`, 'bad');
    await sleep(900);
    S.turn++;
    renderDifficulty();
  }

  /* ---- 结算 ---- */
  function endBattle(win) {
    clearInterval(timerId);
    S.phase = 'end';
    if (win) markCleared(S.region.id);
    // PvE 战绩也上报：胜记 win，答题数照报
    if (token) reportResult({ win: !!win, answered: S.stats.answered, correct: S.stats.correct, region: win ? S.region.id : undefined });
    const acc = S.stats.answered ? Math.round((S.stats.correct / S.stats.answered) * 100) : 0;
    $app.innerHTML = `<div class="screen arena">
      <div class="result ${win ? 'win' : 'lose'}">
        <h2>${win ? '挑战成功！' : '挑战失败'}</h2>
        <p>${win ? `${h(S.boss.name)} 被打败了，${h(S.region.name)} 恢复了平静。` : `${h(S.boss.name)} 还站着，再练练吧。`}</p>
        <div class="stats">
          <span>回合 <b>${S.turn}</b></span>
          <span>答题 <b>${S.stats.answered}</b></span>
          <span>答对 <b>${S.stats.correct}</b></span>
          <span>正确率 <b>${acc}%</b></span>
        </div>
        <div class="result-actions">
          <button class="btn" data-act="map">返回地图</button>
          <button class="btn primary" data-act="retry">${win ? '再打一次' : '再试一次'}</button>
        </div>
      </div>
    </div>`;
    $app.querySelector('[data-act=map]').addEventListener('click', showMap);
    $app.querySelector('[data-act=retry]').addEventListener('click', () => startBattle(S.region, S.bot));
  }

  /* ---------- 邀请链接：?room=XXXX 自动进房 ---------- */
  const inviteCode = (new URLSearchParams(location.search).get('room') || '').trim();
  function autoJoinInvite() {
    if (!inviteCode) return;
    if (!userName()) {
      sessionStorage.setItem('bolt_pending_room', inviteCode);
      return;
    }
    joinByCode(inviteCode);
  }

  if (userName()) { showMap(); autoJoinInvite(); }
  else showLogin();
})();
