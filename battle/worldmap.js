/* Bolt Site 原创世界地图底图（SVG）
 * 自绘简化大陆轮廓 + 经纬网 + 海洋纹样。无外部素材。
 */
(function (g) {
  'use strict';

  const LAND = '#1d3a5f';
  const LAND_EDGE = '#3b6ea5';
  const SEA = '#0d1528';
  const GRID = 'rgba(91,157,255,.08)';

  // 简化大陆轮廓（viewBox 1000x500，x 向东、y 向南）
  const CONTINENTS = [
    // 北美
    { d: 'M95 95 L180 70 L250 85 L270 120 L245 165 L215 185 L190 215 L165 210 L150 175 L120 150 L100 120 Z', name: '北美' },
    // 南美
    { d: 'M235 240 L285 250 L300 300 L280 360 L255 400 L235 380 L228 320 L225 275 Z', name: '南美' },
    // 欧洲
    { d: 'M440 85 L500 75 L540 95 L545 130 L520 150 L480 155 L450 140 L438 115 Z', name: '欧洲' },
    // 非洲
    { d: 'M450 180 L520 175 L560 205 L570 265 L545 330 L510 350 L480 320 L465 260 L448 220 Z', name: '非洲' },
    // 亚洲
    { d: 'M560 80 L680 65 L790 85 L830 130 L810 190 L760 215 L690 220 L620 205 L580 170 L555 125 Z', name: '亚洲' },
    // 大洋洲
    { d: 'M770 300 L840 295 L865 335 L845 375 L790 380 L765 345 Z', name: '大洋洲' },
    // 南极
    { d: 'M120 455 L400 440 L700 445 L900 460 L900 490 L120 490 Z', name: '南极' },
  ];

  // 岛屿点缀
  const ISLANDS = [
    { cx: 300, cy: 150, r: 9 }, { cx: 345, cy: 205, r: 7 }, { cx: 420, cy: 130, r: 8 },
    { cx: 575, cy: 235, r: 10 }, { cx: 715, cy: 250, r: 9 }, { cx: 880, cy: 245, r: 11 },
    { cx: 610, cy: 345, r: 9 }, { cx: 130, cy: 235, r: 8 }, { cx: 890, cy: 395, r: 8 },
  ];

  function mapSvg(opts = {}) {
    const { showLabels = true } = opts;
    let grid = '';
    for (let x = 0; x <= 1000; x += 50)
      grid += `<line x1="${x}" y1="0" x2="${x}" y2="500" stroke="${GRID}" stroke-width="1"/>`;
    for (let y = 0; y <= 500; y += 50)
      grid += `<line x1="0" y1="${y}" x2="1000" y2="${y}" stroke="${GRID}" stroke-width="1"/>`;

    // 赤道与回归线
    const special = `
      <line x1="0" y1="250" x2="1000" y2="250" stroke="rgba(255,212,71,.22)" stroke-width="1.5" stroke-dasharray="6 6"/>
      <line x1="0" y1="175" x2="1000" y2="175" stroke="rgba(91,157,255,.16)" stroke-width="1" stroke-dasharray="3 7"/>
      <line x1="0" y1="325" x2="1000" y2="325" stroke="rgba(91,157,255,.16)" stroke-width="1" stroke-dasharray="3 7"/>`;

    const land = CONTINENTS.map(
      (c) => `<path d="${c.d}" fill="${LAND}" stroke="${LAND_EDGE}" stroke-width="2" stroke-linejoin="round"/>`
    ).join('');

    const isl = ISLANDS.map(
      (i) => `<ellipse cx="${i.cx}" cy="${i.cy}" rx="${i.r}" ry="${i.r * 0.7}" fill="${LAND}" stroke="${LAND_EDGE}" stroke-width="1.5"/>`
    ).join('');

    const labels = showLabels
      ? CONTINENTS.map((c) => {
          const m = c.d.match(/M([\d.]+) ([\d.]+)/);
          const x = Number(m[1]) + 45, y = Number(m[2]) + 55;
          return `<text x="${x}" y="${y}" fill="rgba(230,236,248,.35)" font-size="15" font-weight="600"
                    text-anchor="middle" font-family="Microsoft YaHei, sans-serif">${c.name}</text>`;
        }).join('')
      : '';

    return `<svg viewBox="0 0 1000 500" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="1000" height="500" fill="${SEA}"/>
      ${grid}${special}${land}${isl}${labels}
    </svg>`;
  }

  g.BOLT_MAP = { mapSvg };
  if (typeof module !== 'undefined') module.exports = g.BOLT_MAP;
})(typeof window !== 'undefined' ? window : globalThis);
