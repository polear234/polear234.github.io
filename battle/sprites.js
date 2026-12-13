/* Bolt Site 原创精灵图鉴（信息技术主题 SVG）
 * 每只精灵 3 个进化阶段。全部手绘 SVG，无外部素材。
 * 用法：sprite('chip', 0) 返回 SVG 字符串；spriteEl(...) 返回元素。
 */
(function (g) {
  'use strict';

  // ---------- 通用部件 ----------
  const EYE = (x, y, r = 7, look = 0) => `
    <circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>
    <circle cx="${x + look}" cy="${y + 1}" r="${r * 0.55}" fill="#1b2238"/>
    <circle cx="${x + look + r * 0.25}" cy="${y - r * 0.3}" r="${r * 0.2}" fill="#fff"/>`;

  const BLUSH = (x, y) =>
    `<ellipse cx="${x}" cy="${y}" rx="6" ry="3.5" fill="#ff8fa3" opacity=".55"/>`;

  const PINS = (cx, cy, n, len, dir, color = '#c9d4ee') => {
    let s = '';
    const span = 40;
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      const p = span * t;
      if (dir === 'h') {
        s += `<rect x="${cx + p - 2.5}" y="${cy - len}" width="5" height="${len}" rx="2" fill="${color}"/>`;
        s += `<rect x="${cx + p - 2.5}" y="${cy + len}" width="5" height="${len}" rx="2" fill="${color}"/>`;
      } else {
        s += `<rect x="${cx - len}" y="${cy + p - 2.5}" width="${len}" height="5" rx="2" fill="${color}"/>`;
        s += `<rect x="${cx + len}" y="${cy + p - 2.5}" width="${len}" height="5" rx="2" fill="${color}"/>`;
      }
    }
    return s;
  };

  // ---------- 精灵绘制 ----------
  const DRAW = {
    /* 芯片蟹：方形芯片身体 + 两侧引脚 + 蟹钳 */
    chip(st) {
      const [body, edge, glow] = [
        ['#2f6df6', '#1b4fd0', '#7fb0ff'],
        ['#16c6a8', '#0e9a82', '#7ff0d8'],
        ['#ff9f43', '#e67e22', '#ffd08a'],
      ][st];
      const w = 74 + st * 8, h = 62 + st * 6;
      const x = 100 - w / 2, y = 96 - h / 2;
      const claw = st === 0 ? 14 : st === 1 ? 20 : 26;
      return `
        <g>
          <ellipse cx="100" cy="168" rx="${46 + st * 4}" ry="8" fill="#000" opacity=".28"/>
          ${PINS(100, 96, 4 + st, 11, 'h', '#c9d4ee')}
          ${PINS(100, 96, 3 + st, 11, 'v', '#c9d4ee')}
          <path d="M${x - 6} ${y + h - 8} q-${claw + 14} -6 -${claw + 8} -${claw + 6}"
                stroke="${edge}" stroke-width="9" fill="none" stroke-linecap="round"/>
          <path d="M${x + w + 6} ${y + h - 8} q${claw + 14} -6 ${claw + 8} -${claw + 6}"
                stroke="${edge}" stroke-width="9" fill="none" stroke-linecap="round"/>
          <circle cx="${x - claw - 12}" cy="${y + h - claw - 20}" r="${claw}" fill="${body}" stroke="${edge}" stroke-width="3"/>
          <circle cx="${x + w + claw + 12}" cy="${y + h - claw - 20}" r="${claw}" fill="${body}" stroke="${edge}" stroke-width="3"/>
          <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${body}" stroke="${edge}" stroke-width="4"/>
          <rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" rx="7" fill="none" stroke="${glow}" stroke-width="2" opacity=".7"/>
          ${st >= 2 ? `<rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" rx="5" fill="${edge}" opacity=".55"/>` : ''}
          ${st >= 1 ? `<path d="M100 ${y - 14} l6 10 h-12 z" fill="${glow}"/>` : ''}
          ${st >= 2 ? `<circle cx="100" cy="${y - 18}" r="7" fill="${glow}"/><circle cx="100" cy="${y - 18}" r="3.5" fill="#fff"/>` : ''}
          ${EYE(84, 94, 7.5, 1)}${EYE(116, 94, 7.5, -1)}
          ${BLUSH(72, 108)}${BLUSH(128, 108)}
          <path d="M92 108 q8 7 16 0" stroke="#1b2238" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M88 124 l6 8 M100 124 l0 9 M112 124 l-6 8" stroke="${glow}" stroke-width="3" stroke-linecap="round"/>
        </g>`;
    },

    /* 路由蛛：圆润机身 + 八条腿 + 天线 */
    router(st) {
      const [body, edge, glow] = [
        ['#8b5cf6', '#6d3fd9', '#c9b6ff'],
        ['#ec4899', '#c2267a', '#ffb3d9'],
        ['#06b6d4', '#0891b2', '#a5f3fc'],
      ][st];
      const legs = 4;
      let leg = '';
      for (let i = 0; i < legs; i++) {
        const spread = 16 + i * 15;
        const lift = 20 - i * 3;
        leg += `<path d="M${100 - 28} ${100 + i * 6} q-${spread} ${-lift} -${spread + 10} ${14 + i * 6}"
                  stroke="${edge}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
        leg += `<path d="M${100 + 28} ${100 + i * 6} q${spread} ${-lift} ${spread + 10} ${14 + i * 6}"
                  stroke="${edge}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      }
      const ant = st === 0 ? 1 : 2;
      let ants = '';
      for (let i = 0; i < ant; i++) {
        const dx = ant === 1 ? 0 : (i ? 16 : -16);
        ants += `<path d="M${100 + dx} 76 q${dx * 0.4} -26 ${dx * 0.7} -34" stroke="${edge}" stroke-width="5" fill="none" stroke-linecap="round"/>
                 <circle cx="${100 + dx * 0.7}" cy="${40}" r="${st === 2 ? 7 : 5}" fill="${glow}"/>`;
      }
      return `
        <g>
          <ellipse cx="100" cy="170" rx="${48 + st * 3}" ry="8" fill="#000" opacity=".28"/>
          ${leg}
          ${ants}
          <ellipse cx="100" cy="100" rx="${40 + st * 4}" ry="${36 + st * 4}" fill="${body}" stroke="${edge}" stroke-width="4"/>
          <ellipse cx="100" cy="84" rx="${26 + st * 2}" ry="10" fill="${glow}" opacity=".35"/>
          ${st >= 1 ? `<path d="M64 92 h72" stroke="${glow}" stroke-width="2.5" opacity=".6"/>` : ''}
          ${st >= 2 ? `<g fill="${glow}"><circle cx="76" cy="92" r="3"/><circle cx="88" cy="92" r="3"/><circle cx="100" cy="92" r="3"/><circle cx="112" cy="92" r="3"/><circle cx="124" cy="92" r="3"/></g>` : ''}
          ${EYE(86, 104, 7.5, 1)}${EYE(114, 104, 7.5, -1)}
          ${BLUSH(74, 116)}${BLUSH(126, 116)}
          <path d="M93 118 q7 6 14 0" stroke="#1b2238" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>`;
    },

    /* 防火墙龟：砖墙背甲 + 盾牌纹 */
    wall(st) {
      const [body, edge, glow] = [
        ['#f97316', '#c2410c', '#fed7aa'],
        ['#eab308', '#a16207', '#fef08a'],
        ['#ef4444', '#b91c1c', '#fecaca'],
      ][st];
      const sh = 44 + st * 5;
      let bricks = '';
      for (let r = 0; r < 3; r++)
        for (let c = 0; c < 3; c++)
          bricks += `<rect x="${100 - sh + 8 + c * ((sh * 2 - 16) / 3) + (r % 2 ? 5 : 0)}" y="${78 + r * 11}"
                        width="${(sh * 2 - 16) / 3 - 3}" height="8" rx="2" fill="${glow}" opacity=".55"/>`;
      return `
        <g>
          <ellipse cx="100" cy="168" rx="${52 + st * 4}" ry="8" fill="#000" opacity=".28"/>
          <ellipse cx="72" cy="150" rx="13" ry="9" fill="${edge}"/>
          <ellipse cx="128" cy="150" rx="13" ry="9" fill="${edge}"/>
          <path d="M${100 - sh} 136 q0 -52 ${sh} -52 q${sh} 0 ${sh} 52 z" fill="${body}" stroke="${edge}" stroke-width="4"/>
          ${bricks}
          ${st >= 2 ? `<path d="M100 62 l14 6 v14 q0 14 -14 20 q-14 -6 -14 -20 v-14 z" fill="${glow}" stroke="${edge}" stroke-width="2.5"/>` : ''}
          <ellipse cx="100" cy="140" rx="${34 + st * 3}" ry="20" fill="#ffe8c9" stroke="${edge}" stroke-width="3"/>
          <ellipse cx="100" cy="116" rx="${26 + st * 2}" ry="20" fill="#ffe8c9" stroke="${edge}" stroke-width="3"/>
          ${EYE(90, 114, 6.5, 1)}${EYE(110, 114, 6.5, -1)}
          ${BLUSH(80, 124)}${BLUSH(120, 124)}
          <path d="M94 124 q6 5 12 0" stroke="#1b2238" stroke-width="2.8" fill="none" stroke-linecap="round"/>
          ${st >= 1 ? `<path d="M74 146 q26 12 52 0" stroke="${edge}" stroke-width="3" fill="none" opacity=".7"/>` : ''}
        </g>`;
    },

    /* 像素鸟：方块马赛克身体 */
    pixel(st) {
      const [body, edge, glow] = [
        ['#22c55e', '#15803d', '#bbf7d0'],
        ['#3b82f6', '#1d4ed8', '#bfdbfe'],
        ['#f43f5e', '#be123c', '#fecdd3'],
      ][st];
      const n = 3 + st; // 身体马赛克边长格数
      const cell = (56 + st * 8) / n;
      const x0 = 100 - (cell * n) / 2, y0 = 100 - (cell * n) / 2;
      let cells = '';
      const palette = [body, edge, glow, body, glow];
      for (let r = 0; r < n; r++)
        for (let c = 0; c < n; c++) {
          const shade = palette[(r * 3 + c * 2 + (r === c ? 1 : 0)) % palette.length];
          cells += `<rect x="${x0 + c * cell}" y="${y0 + r * cell}" width="${cell - 1.5}" height="${cell - 1.5}"
                        rx="${cell * 0.18}" fill="${shade}"/>`;
        }
      const wing = 20 + st * 6;
      return `
        <g>
          <ellipse cx="100" cy="168" rx="${44 + st * 4}" ry="8" fill="#000" opacity=".28"/>
          <path d="M${x0} ${y0 + 8} q-${wing + 16} 10 -${wing} ${wing + 14} q${wing - 4} 4 ${wing + 4} -8 z"
                fill="${edge}" stroke="${edge}" stroke-width="3"/>
          <path d="M${x0 + cell * n} ${y0 + 8} q${wing + 16} 10 ${wing} ${wing + 14} q-${wing - 4} 4 -${wing + 4} -8 z"
                fill="${edge}" stroke="${edge}" stroke-width="3"/>
          ${cells}
          <rect x="${x0 - 2}" y="${y0 - 2}" width="${cell * n + 4}" height="${cell * n + 4}" rx="6"
                fill="none" stroke="${edge}" stroke-width="4"/>
          ${EYE(86, 96, 7, 1)}${EYE(114, 96, 7, -1)}
          <path d="M94 108 l12 0 l-6 9 z" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
          ${st >= 2 ? `<rect x="${100 - 5}" y="${y0 - 16}" width="10" height="12" rx="2" fill="${glow}"/>` : ''}
          <path d="M96 146 l0 12 M104 146 l0 12" stroke="${edge}" stroke-width="5" stroke-linecap="round"/>
        </g>`;
    },

    /* 循环蛇：首尾相接的环形身体 */
    loop(st) {
      const [body, edge, glow] = [
        ['#14b8a6', '#0f766e', '#99f6e4'],
        ['#a855f7', '#7e22ce', '#e9d5ff'],
        ['#f59e0b', '#b45309', '#fde68a'],
      ][st];
      const r = 36 + st * 5;
      let seg = '';
      const segN = 10 + st * 2;
      for (let i = 0; i < segN; i++) {
        const a = (i / segN) * Math.PI * 2 - Math.PI / 2;
        const px = 100 + Math.cos(a) * r, py = 104 + Math.sin(a) * r;
        seg += `<circle cx="${px}" cy="${py}" r="${11 + st * 1.5}" fill="${i % 2 ? body : edge}" stroke="${edge}" stroke-width="2"/>`;
      }
      const hx = 100, hy = 104 - r;
      return `
        <g>
          <ellipse cx="100" cy="170" rx="${46 + st * 4}" ry="8" fill="#000" opacity=".28"/>
          ${seg}
          <circle cx="${hx}" cy="${hy}" r="${19 + st * 2}" fill="${body}" stroke="${edge}" stroke-width="4"/>
          <path d="M${hx - 12} ${hy - 18} q12 -14 24 0" stroke="${glow}" stroke-width="4" fill="none" stroke-linecap="round"/>
          ${EYE(hx - 7, hy - 2, 6, 1)}${EYE(hx + 7, hy - 2, 6, -1)}
          <path d="M${hx - 5} ${hy + 9} q5 4 10 0" stroke="#1b2238" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path d="M${hx} ${hy + 12} v${8 + st * 3}" stroke="${glow}" stroke-width="3" stroke-linecap="round"/>
          ${st >= 1 ? `<circle cx="100" cy="104" r="6" fill="${glow}" opacity=".9"/>` : ''}
          ${st >= 2 ? `<path d="M100 104 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0" fill="none" stroke="${glow}" stroke-width="3" opacity=".8"/>` : ''}
        </g>`;
    },

    /* 密钥狐：三角耳 + 钥匙尾巴 */
    key(st) {
      const [body, edge, glow] = [
        ['#f472b6', '#db2777', '#fbcfe8'],
        ['#8b5cf6', '#6d28d9', '#ddd6fe'],
        ['#eab308', '#a16207', '#fef9c3'],
      ][st];
      const tail = 22 + st * 8;
      return `
        <g>
          <ellipse cx="100" cy="168" rx="${44 + st * 4}" ry="8" fill="#000" opacity=".28"/>
          <path d="M${128} ${138} q${tail + 22} -4 ${tail + 10} -${tail + 16} q-6 ${tail} -${tail + 8} ${tail - 2} z"
                fill="${body}" stroke="${edge}" stroke-width="4"/>
          <circle cx="${130 + tail + 12}" cy="${138 - tail - 18}" r="${9 + st * 2}" fill="none" stroke="${glow}" stroke-width="5"/>
          <path d="M${130 + tail + 12} ${138 - tail - 8} v${10 + st * 3} M${130 + tail + 12} ${138 - tail - 2} h${8}"
                stroke="${glow}" stroke-width="5" stroke-linecap="round"/>
          <path d="M62 78 l14 -34 l16 26 z" fill="${body}" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M138 78 l-14 -34 l-16 26 z" fill="${body}" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/>
          <path d="M68 76 l9 -20 l9 15 z" fill="${glow}" opacity=".7"/>
          <path d="M132 76 l-9 -20 l-9 15 z" fill="${glow}" opacity=".7"/>
          <ellipse cx="100" cy="100" rx="${40 + st * 3}" ry="${34 + st * 3}" fill="${body}" stroke="${edge}" stroke-width="4"/>
          <path d="M100 100 q-18 6 -22 20 q22 10 44 0 q-4 -14 -22 -20 z" fill="#fff7ed"/>
          ${EYE(86, 96, 7, 1)}${EYE(114, 96, 7, -1)}
          ${BLUSH(72, 108)}${BLUSH(128, 108)}
          <ellipse cx="100" cy="106" rx="4.5" ry="3.2" fill="#1b2238"/>
          <path d="M94 114 q6 5 12 0" stroke="#1b2238" stroke-width="2.8" fill="none" stroke-linecap="round"/>
          ${st >= 2 ? `<path d="M100 62 l5 9 h-10 z" fill="${glow}"/>` : ''}
        </g>`;
    },
  };

  const NAMES = {
    chip: ['芯片蟹', '双核蟹', '多核蟹'],
    router: ['路由蛛', '交换蛛', '光线路由蛛'],
    wall: ['防火墙龟', '盾墙龟', '长城龟'],
    pixel: ['像素鸟', '位图鸟', '超清鸟'],
    loop: ['循环蛇', '递归蛇', '死循环蛇'],
    key: ['密钥狐', '公钥狐', '根证书狐'],
  };

  const STAGE_SKILLS = {
    chip: [
      [{ name: '与门冲击', power: 16, cost: 1 }, { name: '异或', power: 20, cost: 2 }, { name: '超频', power: 40, cost: 4 }],
      [{ name: '与门冲击', power: 17, cost: 1 }, { name: '异或', power: 22, cost: 2 }, { name: '超频', power: 42, cost: 4 }],
      [{ name: '与门冲击', power: 18, cost: 1 }, { name: '异或', power: 24, cost: 2 }, { name: '超频', power: 44, cost: 4 }],
    ],
    router: [
      [{ name: '转发', power: 16, cost: 1 }, { name: '广播风暴', power: 20, cost: 2 }, { name: '丢包', power: 40, cost: 4 }],
      [{ name: '转发', power: 17, cost: 1 }, { name: '广播风暴', power: 22, cost: 2 }, { name: '丢包', power: 42, cost: 4 }],
      [{ name: '转发', power: 18, cost: 1 }, { name: '广播风暴', power: 24, cost: 2 }, { name: '丢包', power: 44, cost: 4 }],
    ],
    wall: [
      [{ name: '端口拦截', power: 14, cost: 1 }, { name: '包过滤', power: 19, cost: 2 }, { name: '全量丢弃', power: 36, cost: 4 }],
      [{ name: '端口拦截', power: 15, cost: 1 }, { name: '包过滤', power: 20, cost: 2 }, { name: '全量丢弃', power: 38, cost: 4 }],
      [{ name: '端口拦截', power: 16, cost: 1 }, { name: '包过滤', power: 22, cost: 2 }, { name: '全量丢弃', power: 40, cost: 4 }],
    ],
    pixel: [
      [{ name: '抖动', power: 15, cost: 1 }, { name: '马赛克', power: 21, cost: 2 }, { name: '色深爆裂', power: 40, cost: 4 }],
      [{ name: '抖动', power: 16, cost: 1 }, { name: '马赛克', power: 22, cost: 2 }, { name: '色深爆裂', power: 42, cost: 4 }],
      [{ name: '抖动', power: 17, cost: 1 }, { name: '马赛克', power: 24, cost: 2 }, { name: '色深爆裂', power: 44, cost: 4 }],
    ],
    loop: [
      [{ name: '迭代', power: 16, cost: 1 }, { name: '递归', power: 21, cost: 2 }, { name: '死循环', power: 42, cost: 4 }],
      [{ name: '迭代', power: 17, cost: 1 }, { name: '递归', power: 23, cost: 2 }, { name: '死循环', power: 44, cost: 4 }],
      [{ name: '迭代', power: 18, cost: 1 }, { name: '递归', power: 25, cost: 2 }, { name: '死循环', power: 46, cost: 4 }],
    ],
    key: [
      [{ name: '移位', power: 16, cost: 1 }, { name: '凯撒', power: 20, cost: 2 }, { name: '暴力破解', power: 40, cost: 4 }],
      [{ name: '移位', power: 17, cost: 1 }, { name: '凯撒', power: 22, cost: 2 }, { name: '暴力破解', power: 42, cost: 4 }],
      [{ name: '移位', power: 18, cost: 1 }, { name: '凯撒', power: 24, cost: 2 }, { name: '暴力破解', power: 44, cost: 4 }],
    ],
  };

  const ELEMENT = {
    chip: '数据', router: '网络', wall: '安全', pixel: '多媒体', loop: '算法', key: '密码',
  };
  const BASE_HP = { chip: 100, router: 95, wall: 130, pixel: 90, loop: 100, key: 105 };

  function sprite(id, stage = 0) {
    const fn = DRAW[id];
    if (!fn) return '';
    const st = Math.max(0, Math.min(2, stage | 0));
    return `<svg viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${NAMES[id][st]}">${fn(st)}</svg>`;
  }

  /* ---------- Boss（原创 SVG） ---------- */
  const BOSS_DRAW = {
    worm() {
      // 溢出虫：一节节身体 + 咬合的大嘴
      let seg = '';
      for (let i = 0; i < 5; i++)
        seg += `<circle cx="${62 + i * 22}" cy="${118 - Math.sin(i * 0.9) * 10}" r="${19 - i * 1.5}"
                  fill="${i % 2 ? '#ef4444' : '#dc2626'}" stroke="#991b1b" stroke-width="3"/>`;
      return `<g>
        <ellipse cx="100" cy="168" rx="52" ry="8" fill="#000" opacity=".28"/>
        ${seg}
        <circle cx="100" cy="88" r="34" fill="#ef4444" stroke="#991b1b" stroke-width="4"/>
        <path d="M76 98 q24 22 48 0 q-24 -6 -48 0 z" fill="#450a0a"/>
        <path d="M80 99 l6 10 l6 -9 l6 10 l6 -9 l6 10 l6 -9" stroke="#fff" stroke-width="3" fill="none" stroke-linejoin="round"/>
        ${EYE(86, 78, 8, 1)}${EYE(114, 78, 8, -1)}
        <path d="M74 62 l12 8 M126 62 l-12 8" stroke="#991b1b" stroke-width="4" stroke-linecap="round"/>
        <text x="100" y="52" text-anchor="middle" fill="#fca5a5" font-size="13" font-weight="800"
              font-family="Cascadia Code, Consolas, monospace">256</text>
      </g>`;
    },
    ghost() {
      // 冒泡泡幽灵：圆润幽灵 + 气泡
      return `<g>
        <ellipse cx="100" cy="168" rx="44" ry="8" fill="#000" opacity=".28"/>
        <circle cx="56" cy="60" r="9" fill="none" stroke="#c4b5fd" stroke-width="2.5" opacity=".8"/>
        <circle cx="146" cy="48" r="7" fill="none" stroke="#c4b5fd" stroke-width="2.5" opacity=".8"/>
        <circle cx="136" cy="72" r="5" fill="none" stroke="#c4b5fd" stroke-width="2" opacity=".7"/>
        <path d="M100 44 q-42 0 -42 44 v66 q10 -12 20 0 q10 12 22 0 q10 -12 22 0 q10 12 20 0 v-66 q0 -44 -42 -44 z"
              fill="#a78bfa" stroke="#6d28d9" stroke-width="4"/>
        <ellipse cx="100" cy="70" rx="24" ry="10" fill="#ddd6fe" opacity=".5"/>
        ${EYE(86, 88, 8, 1)}${EYE(114, 88, 8, -1)}
        <path d="M92 108 q8 8 16 0" stroke="#2e1065" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M74 124 q6 8 0 14 M126 124 q-6 8 0 14" stroke="#6d28d9" stroke-width="3" fill="none" stroke-linecap="round"/>
      </g>`;
    },
    shark() {
      // 丢包鲨：鲨鱼鳍 + 背鳍 + 牙齿
      return `<g>
        <ellipse cx="100" cy="168" rx="54" ry="8" fill="#000" opacity=".28"/>
        <path d="M100 40 l16 30 h-32 z" fill="#0284c7" stroke="#075985" stroke-width="3" stroke-linejoin="round"/>
        <path d="M40 96 q10 -38 60 -38 q50 0 60 38 q-10 40 -60 40 q-50 0 -60 -40 z"
              fill="#38bdf8" stroke="#0369a1" stroke-width="4"/>
        <path d="M52 108 q48 30 96 0 q-48 20 -96 0 z" fill="#e0f2fe"/>
        <path d="M60 112 l8 10 l8 -9 l8 10 l8 -9 l8 10 l8 -9 l8 10 l8 -9 l8 10 l8 -9"
              stroke="#fff" stroke-width="3.5" fill="none" stroke-linejoin="round"/>
        ${EYE(80, 88, 7, 1)}${EYE(120, 88, 7, -1)}
        <path d="M66 72 l14 8 M134 72 l-14 8" stroke="#075985" stroke-width="4" stroke-linecap="round"/>
        <text x="100" y="62" text-anchor="middle" fill="#e0f2fe" font-size="12" font-weight="800"
              font-family="Cascadia Code, Consolas, monospace">?checksum</text>
      </g>`;
    },
    slime() {
      // 密文史莱姆：果冻团 + 乱码符号
      return `<g>
        <ellipse cx="100" cy="168" rx="56" ry="8" fill="#000" opacity=".28"/>
        <path d="M44 136 q-4 -70 56 -70 q60 0 56 70 q-4 20 -56 20 q-52 0 -56 -20 z"
              fill="#c026d3" stroke="#86198f" stroke-width="4"/>
        <ellipse cx="84" cy="84" rx="20" ry="9" fill="#f5d0fe" opacity=".45"/>
        ${EYE(84, 104, 8, 1)}${EYE(116, 104, 8, -1)}
        <path d="M90 124 q10 8 20 0" stroke="#4a044e" stroke-width="3" fill="none" stroke-linecap="round"/>
        <text x="100" y="60" text-anchor="middle" fill="#fae8ff" font-size="14" font-weight="800"
              font-family="Cascadia Code, Consolas, monospace">#@$%&amp;</text>
      </g>`;
    },
  };

  function boss(kind) {
    const fn = BOSS_DRAW[kind];
    if (!fn) return '';
    return `<svg viewBox="0 0 200 180" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${fn()}</svg>`;
  }

  function mon(id, stage = 0) {
    const st = Math.max(0, Math.min(2, stage | 0));
    return {
      id,
      stage: st,
      name: NAMES[id][st],
      element: ELEMENT[id],
      hp: BASE_HP[id] + st * 6,
      skills: STAGE_SKILLS[id][st].map((s) => ({ ...s })),
      svg: sprite(id, st),
    };
  }

  const SPRITES = { sprite, mon, boss, NAMES, ELEMENT, ids: Object.keys(DRAW) };
  g.BOLT_SPRITES = SPRITES;
  if (typeof module !== 'undefined') module.exports = SPRITES;
})(typeof window !== 'undefined' ? window : globalThis);
