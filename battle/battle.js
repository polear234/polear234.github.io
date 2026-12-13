/* Bolt Site · Bug 猎手对战
 * 流程：世界地图选区 → 选精灵 → [选难度 → 答题攒能量 → 选技能 → Boss 反击] 回合循环 → 结算
 */
(function () {
  'use strict';
  const $app = document.getElementById('app');
  const MAX_ENERGY = 10;

  /* ============ 数据 ============ */
  const REGIONS = [
    { id: 'binary-land', name: '二进制王国', x: 18, y: 38, icon: '💡', boss: 'overflow-worm', hint: '数据与编码' },
    { id: 'algo-peak', name: '算法高峰', x: 42, y: 26, icon: '📊', boss: 'bubble-ghost', hint: '算法与程序' },
    { id: 'net-sea', name: '网络之海', x: 68, y: 44, icon: '🌐', boss: 'packet-shark', hint: '信息系统与网络' },
    { id: 'cryptic-cave', name: '密文洞穴', x: 84, y: 62, icon: '🔑', boss: 'cipher-slime', hint: '信息安全' },
  ];

  const BOSSES = {
    'overflow-worm': { name: '溢出虫', icon: '🐛', hp: 80, atk: [8, 14], desc: '8 位装不下的数，它全吞。' },
    'bubble-ghost': { name: '冒泡泡幽灵', icon: '👻', hp: 100, atk: [10, 16], desc: '比较次数多到冒泡。' },
    'packet-shark': { name: '丢包鲨', icon: '🦈', hp: 120, atk: [12, 18], desc: '专吃没加校验的分组。' },
    'cipher-slime': { name: '密文史莱姆', icon: '🟣', hp: 140, atk: [14, 20], desc: '把明文搅成一团。' },
  };

  const BOTS = [
    { id: 'volt', name: '伏特喵', icon: '🐱', element: '电', hp: 100, skills: [
      { name: '电击', power: 14, cost: 1 }, { name: '十万伏特', power: 24, cost: 2 }, { name: '雷暴', power: 40, cost: 4 }] },
    { id: 'byte', name: '字节鼠', icon: '🐭', element: '数据', hp: 110, skills: [
      { name: '位翻转', power: 12, cost: 1 }, { name: '溢出打击', power: 22, cost: 2 }, { name: '哈希冲击', power: 38, cost: 4 }] },
    { id: 'loop', name: '循环兔', icon: '🐰', element: '算法', hp: 95, skills: [
      { name: '迭代', power: 15, cost: 1 }, { name: '递归', power: 25, cost: 2 }, { name: '死循环', power: 44, cost: 4 }] },
    { id: 'pixel', name: '像素鸟', icon: '🐦', element: '多媒体', hp: 90, skills: [
      { name: '抖动', power: 13, cost: 1 }, { name: '马赛克', power: 23, cost: 2 }, { name: '色深爆裂', power: 42, cost: 4 }] },
    { id: 'shield', name: '防火墙龟', icon: '🐢', element: '安全', hp: 130, skills: [
      { name: '端口拦截', power: 11, cost: 1 }, { name: '包过滤', power: 20, cost: 2 }, { name: '全量丢弃', power: 36, cost: 4 }] },
    { id: 'spark', name: '火花狐', icon: '🦊', element: 'AI', hp: 105, skills: [
      { name: '向量点积', power: 14, cost: 1 }, { name: '梯度下降', power: 24, cost: 2 }, { name: '注意力集中', power: 46, cost: 4 }] },
  ];

  // 题库：d = 难度 1/2/3，答对 +d 能量
  const QUESTIONS = [
    // ---------- 难度 1 ----------
    { d: 1, ch: '必修1·1.1', q: '计算机中信息存储和处理的基本单位是', o: ['比特（bit）', '字节（Byte）', '字（Word）', 'KB'], a: 0, e: '比特是二进制位，是信息的最小单位；1 字节 = 8 比特。' },
    { d: 1, ch: '必修1·1.1', q: '1 字节等于多少位？', o: ['4 位', '8 位', '16 位', '32 位'], a: 1, e: '1 Byte = 8 bit。' },
    { d: 1, ch: '必修1·1.1', q: '二进制数 1010 对应的十进制数是', o: ['8', '10', '12', '14'], a: 1, e: '1×8 + 0×4 + 1×2 + 0×1 = 10。' },
    { d: 1, ch: '必修1·1.1', q: '十进制数 13 对应的二进制是', o: ['1011', '1101', '1110', '1001'], a: 1, e: '13 = 8 + 4 + 1 = 1101。' },
    { d: 1, ch: '必修1·1.1', q: '十六进制数 1F 对应的十进制是', o: ['15', '31', '32', '63'], a: 1, e: '1×16 + 15 = 31。' },
    { d: 1, ch: '必修1·1.1', q: '8 个二进制位全部为 1，对应的十进制是', o: ['127', '128', '255', '256'], a: 2, e: '2^8 − 1 = 255。' },
    { d: 1, ch: '必修1·1.1', q: '十进制 25 转为二进制，结果是', o: ['10011', '11001', '11010', '10101'], a: 1, e: '25 = 16 + 8 + 1 = 11001。' },
    { d: 1, ch: '必修1·1.1', q: '二进制 110 转为十进制是', o: ['4', '5', '6', '7'], a: 2, e: '1×4 + 1×2 + 0 = 6。' },
    { d: 1, ch: '必修1·1.2', q: '汉字在 GB2312 编码中通常占几个字节？', o: ['1', '2', '3', '4'], a: 1, e: 'GB2312 中每个汉字占 2 字节。' },
    { d: 1, ch: '必修1·1.2', q: "字符 A 的 ASCII 码是 65，那么字符 a 的 ASCII 码是", o: ['65', '91', '97', '122'], a: 2, e: '小写字母比对应大写字母大 32，65 + 32 = 97。' },
    { d: 1, ch: '必修1·1.2', q: '下列哪个编码能表示世界上几乎所有语言的文字？', o: ['ASCII', 'GB2312', 'Unicode', 'BCD'], a: 2, e: 'Unicode 为每种语言的每个字符分配统一编码。' },
    { d: 1, ch: '必修1·1.3', q: '图像的像素数量越多、位深越高，图像通常', o: ['越模糊', '越清晰', '文件越小', '颜色越少'], a: 1, e: '像素多→分辨率高；位深高→颜色数多。' },
    { d: 1, ch: '必修1·1.3', q: 'JPEG 图片压缩属于', o: ['无损压缩', '有损压缩', '不压缩', '加密'], a: 1, e: 'JPEG 会丢弃人眼不敏感的高频信息，是有损压缩。' },
    { d: 1, ch: '必修1·1.3', q: '声音数字化的三个步骤依次是', o: ['采样、量化、编码', '采样、压缩、播放', '录音、放大、存储', '编码、解码、传输'], a: 0, e: '模拟信号 → 采样（时间离散）→ 量化（幅度离散）→ 编码。' },
    { d: 1, ch: '必修1·1.3', q: '采样频率越高， digitized 声音的', o: ['文件越小', '质量越高', '失真越大', '速度越快'], a: 1, e: '采样率越高，单位时间采集的点越多，还原越接近原始声音。' },
    { d: 1, ch: '必修1·1.3', q: '8 位灰度图像，每个像素可表示的灰度级数是', o: ['8', '16', '128', '256'], a: 3, e: '8 位有 2^8 = 256 种灰度。' },
    { d: 1, ch: '必修1·3.1', q: '算法的有穷性是指', o: ['算法必须有限步内结束', '算法可以无限执行', '算法只能处理有限个数', '算法结果必须有限'], a: 0, e: '有穷性：算法必须在执行有限步之后结束。' },
    { d: 1, ch: '必修1·3.1', q: '下列不属于算法基本特征的是', o: ['有穷性', '确定性', '可行性', '并行性'], a: 3, e: '算法特征：有穷性、确定性、可行性、有输入、有输出。' },
    { d: 1, ch: '必修1·3.1', q: '流程图中用来表示判断的是', o: ['矩形', '菱形', '平行四边形', '圆角矩形'], a: 1, e: '菱形表示判断；矩形是处理；平行四边形是输入输出。' },
    { d: 1, ch: '必修1·3.2', q: '顺序查找一个有 n 个元素的数组，最坏情况需要比较', o: ['1 次', 'n/2 次', 'n 次', 'log₂n 次'], a: 2, e: '目标在最后或不存在时，要比较 n 次。' },
    { d: 1, ch: '必修1·3.2', q: '二分查找要求数组', o: ['元素互不相同', '已经排序', '长度是 2 的幂', '全是整数'], a: 1, e: '二分查找必须有序，每次排除一半。' },
    { d: 1, ch: '必修1·3.2', q: '对数列 5,8,2,9,1 做一趟冒泡（从前往后比较相邻），结果是', o: ['1,5,8,2,9', '5,2,8,1,9', '5,8,2,9,1', '2,5,8,1,9'], a: 1, e: '(8,2)换 → 5,2,8,9,1；(9,1)换 → 5,2,8,1,9。' },
    { d: 1, ch: '必修1·3.3', q: 'Python 中定义函数的关键字是', o: ['function', 'def', 'func', 'define'], a: 1, e: 'Python 用 def 定义函数。' },
    { d: 1, ch: '必修1·3.3', q: 'Python 表达式 7 // 2 的结果是', o: ['3.5', '3', '4', '1'], a: 1, e: '// 是整除，7 // 2 = 3。' },
    { d: 1, ch: '必修1·3.3', q: 'Python 表达式 7 % 2 的结果是', o: ['3', '1', '3.5', '0'], a: 1, e: '% 取余数，7 % 2 = 1。' },
    { d: 1, ch: '必修1·3.3', q: '下列哪个是合法的 Python 变量名？', o: ['2name', 'my-name', '_score', 'class'], a: 2, e: '不能以数字开头、不能含连字符、不能用关键字；_score 合法。' },
    { d: 1, ch: '必修1·3.3', q: 'Python 列表的索引从几开始？', o: ['0', '1', '-1', '随机'], a: 0, e: 'Python 索引从 0 开始。' },
    { d: 1, ch: '必修2·3.1', q: 'IPv4 地址由几段十进制数组成？', o: ['2', '3', '4', '8'], a: 2, e: 'IPv4 是 a.b.c.d 四段，每段 0~255。' },
    { d: 1, ch: '必修2·3.1', q: 'IP 地址 192.168.1.10 属于哪一类地址？', o: ['A 类', 'B 类', 'C 类', 'D 类'], a: 2, e: '第一段 192 在 192~223 之间，属 C 类。' },
    { d: 1, ch: '必修2·3.2', q: '把一条长消息拆成多个小单元、各自选路传输的方式叫', o: ['电路交换', '分组交换', '报文交换', '广播'], a: 1, e: '分组交换把数据切成带首部的分组，独立路由，到目的地再重组。' },
    { d: 1, ch: '必修2·3.2', q: '分组交换中，接收方依据什么把分组按顺序重新组装？', o: ['分组大小', '序号', '颜色', '发送时间'], a: 1, e: '每个分组首部带有序号，接收方据此排序重组。' },
    { d: 1, ch: '必修1·1.2', q: '凯撒密码把字母向后移 3 位，那么 A 加密后是', o: ['C', 'D', 'X', 'Z'], a: 1, e: 'A → B → C → D。' },

    // ---------- 难度 2 ----------
    { d: 2, ch: '必修1·1.1', q: '16 位无符号整数能表示的范围是', o: ['0~65535', '0~32767', '−32768~32767', '0~65536'], a: 0, e: '2^16 = 65536，无符号范围 0~65535。' },
    { d: 2, ch: '必修1·1.1', q: '十进制小数 0.6875 对应的二进制是', o: ['0.1011', '0.1101', '0.0111', '0.1010'], a: 0, e: '0.6875×2=1.375→1；0.375×2=0.75→0；0.75×2=1.5→1；0.5×2=1→1。' },
    { d: 2, ch: '必修1·1.1', q: '二进制小数 0.101 对应的十进制是', o: ['0.5', '0.625', '0.75', '0.875'], a: 1, e: '0.101 = 1/2 + 1/8 = 0.625。' },
    { d: 2, ch: '必修1·1.1', q: '8 位能表示的最大无符号整数加 1 会发生什么？', o: ['变成 256', '溢出回 0', '自动扩成 16 位', '报错停止'], a: 1, e: '255 + 1 在 8 位里最高位丢失，结果回到 0，这叫溢出。' },
    { d: 2, ch: '必修1·1.2', q: "字符 0 的 ASCII 码是 48，那么字符 5 的 ASCII 码是", o: ['52', '53', '54', '55'], a: 1, e: '数字字符连续编码，48 + 5 = 53。' },
    { d: 2, ch: '必修1·1.2', q: 'UTF-8 编码中，一个常用汉字通常占', o: ['1 字节', '2 字节', '3 字节', '4 字节'], a: 2, e: 'UTF-8 中 BMP 内的常用汉字占 3 字节。' },
    { d: 2, ch: '必修1·1.3', q: '分辨率为 800×600 的 24 位真彩色图像，未压缩时约为', o: ['480 KB', '1.37 MB', '1.44 MB', '14.4 MB'], a: 1, e: '800×600×24 ÷ 8 = 1,440,000 字节 ≈ 1.37 MB。' },
    { d: 2, ch: '必修1·1.3', q: '采样频率 44.1 kHz、量化位数 16 位、双声道，每秒音频数据量是', o: ['88.2 KB', '176.4 KB', '44.1 KB', '352.8 KB'], a: 1, e: '44100 × 16 × 2 ÷ 8 = 176,400 字节 ≈ 176.4 KB。' },
    { d: 2, ch: '必修1·1.3', q: '无损压缩的原理是', o: ['删除不重要的信息', '利用数据的统计冗余', '降低采样频率', '提高量化位数'], a: 1, e: '无损压缩利用统计冗余（如哈夫曼编码），可完全还原。' },
    { d: 2, ch: '必修1·3.1', q: '关于算法的输入，下列说法正确的是', o: ['至少 1 个', '至少 2 个', '可以没有输入，但必须有输出', '输入数必须等于输出数'], a: 2, e: '算法可以有零个或多个输入，但至少有一个输出。' },
    { d: 2, ch: '必修1·3.2', q: '在 1000 个元素的有序数组中二分查找，最多比较约', o: ['7 次', '10 次', '17 次', '1000 次'], a: 1, e: '⌈log₂1000⌉ = 10。' },
    { d: 2, ch: '必修1·3.2', q: '对数列 3,1,4,1,5 做一趟冒泡（从前往后比较相邻），结果是', o: ['1,3,1,4,5', '1,1,3,4,5', '3,1,4,1,5', '1,3,4,1,5'], a: 0, e: '(3,1)换→1,3,4,1,5；(3,4)不换；(4,1)换→1,3,1,4,5；(4,5)不换。' },
    { d: 2, ch: '必修1·3.2', q: '冒泡排序对 n 个元素，最坏情况比较次数的量级是', o: ['n', 'log n', 'n²', 'n³'], a: 2, e: 'n(n−1)/2 ≈ n²/2，是平方级。' },
    { d: 2, ch: '必修1·3.3', q: '执行 s = 0; for i in range(1, 5): s += i 之后，s 的值是', o: ['10', '15', '5', '4'], a: 0, e: 'range(1,5) 是 1,2,3,4，和为 10。' },
    { d: 2, ch: '必修1·3.3', q: '表达式 not (3 > 2 and 5 < 4) 的值是', o: ['True', 'False', '报错', 'None'], a: 0, e: '5 < 4 为 False，and 结果 False，not 后为 True。' },
    { d: 2, ch: '必修1·3.3', q: '程序段 x = 7; if x % 2 == 0: print("偶") else: print("奇") 的输出是', o: ['偶', '奇', '7', '无输出'], a: 1, e: '7 % 2 = 1，不等于 0，走 else 分支。' },
    { d: 2, ch: '必修2·3.1', q: '子网掩码 255.255.255.0 对应的前缀长度是', o: ['/8', '/16', '/24', '/32'], a: 2, e: '255.255.255.0 有 24 个 1，即 /24。' },
    { d: 2, ch: '必修2·3.1', q: '一个 /26 子网最多能容纳多少个可用主机地址？', o: ['64', '62', '30', '126'], a: 1, e: '主机位 32−26 = 6，2^6 − 2 = 62（去掉网络地址和广播地址）。' },
    { d: 2, ch: '必修2·3.1', q: 'IP 地址 192.168.1.130/26 所属子网的网络地址是', o: ['192.168.1.0', '192.168.1.64', '192.168.1.128', '192.168.1.192'], a: 2, e: '块大小 64；128 ≤ 130 < 192，网络地址是 192.168.1.128。' },
    { d: 2, ch: '必修2·3.2', q: '分组交换相比电路交换的主要优点是', o: ['延迟恒定', '线路利用率高', '不会丢包', '不需要地址'], a: 1, e: '分组交换让多条通信共享链路，利用率高，但延迟不稳定、可能丢包。' },
    { d: 2, ch: '必修1·1.2', q: '凯撒密码密文 "KHOOR" 对应的明文是', o: ['HELLO', 'WORLD', 'HELLO 或 WORLD 皆可', '无法确定'], a: 0, e: '每个字母向前移 3 位：K→H，H→E，O→L，O→L，R→O。' },
    { d: 2, ch: '必修2·3.3', q: 'HTTP 和 HTTPS 的主要区别是', o: ['速度不同', 'HTTPS 对传输内容加密', '端口都是 80', 'HTML 版本不同'], a: 1, e: 'HTTPS 在 HTTP 下加入 TLS 加密层，默认端口 443。' },

    // ---------- 难度 3 ----------
    { d: 3, ch: '必修1·1.1', q: '二进制 101101.011 对应的十进制是', o: ['45.375', '45.25', '43.375', '46.375'], a: 0, e: '整数部分 32+8+4+1 = 45；小数部分 0.25 + 0.125 = 0.375。' },
    { d: 3, ch: '必修1·1.1', q: '把十进制 −5 用 8 位补码表示，结果是', o: ['10000101', '11111011', '11111010', '11111101'], a: 1, e: '5 = 00000101，取反 11111010，加 1 得 11111011。' },
    { d: 3, ch: '必修1·1.3', q: '一幅 1024×768 的 16 位色图像，未压缩大小约为', o: ['1.5 MB', '1.2 MB', '2 MB', '3 MB'], a: 0, e: '1024×768×16 ÷ 8 = 1,572,864 字节 = 1.5 MB。' },
    { d: 3, ch: '必修1·3.2', q: '在有序数组中二分查找，第 1 次比较后剩余区间长度是', o: ['n', 'n/2', 'n−1', 'n/4'], a: 1, e: '每次比较排除一半，剩余 n/2。' },
    { d: 3, ch: '必修1·3.2', q: '在 1024 个元素的有序数组中二分查找，最多比较次数是', o: ['10', '11', '1024', '32'], a: 1, e: '2^10 = 1024，但要把区间缩到只剩 1 个元素，需要 11 次。' },
    { d: 3, ch: '必修1·3.3', q: '程序段 s=1; for i in range(1,4): s *= i; 执行后 s 的值是', o: ['6', '24', '3', '1'], a: 0, e: 's 依次乘 1、2、3，结果 6。' },
    { d: 3, ch: '必修1·3.3', q: '递归函数必须有下列哪一项，否则会无限递归？', o: ['循环语句', '递归出口（基线条件）', '全局变量', '两个参数'], a: 1, e: '递归出口让递归在有限步内结束，这是有穷性的要求。' },
    { d: 3, ch: '必修2·3.1', q: '网络 10.0.0.0/8 被划分为 /16 子网，可得到多少个子网？', o: ['16', '128', '256', '65536'], a: 2, e: '借 8 位做子网位，2^8 = 256。' },
    { d: 3, ch: '必修2·3.1', q: 'IP 地址 172.16.35.7/20 所属子网的广播地址是', o: ['172.16.15.255', '172.16.31.255', '172.16.47.255', '172.16.63.255'], a: 2, e: '块大小 16；35 落在 32~47，广播地址是 172.16.47.255。' },
    { d: 3, ch: '必修2·3.2', q: '分组交换中，若某个分组丢失，通常由哪一层负责重传？', o: ['物理层', '数据链路层', '传输层（如 TCP）', '应用层'], a: 2, e: 'TCP 在传输层通过序号和确认应答实现可靠重传。' },
    { d: 3, ch: '必修2·3.3', q: '对称加密与非对称加密相比，主要特点是', o: ['更安全但更慢', '加解密用同一密钥，速度快', '不需要密钥', '只能加密文本'], a: 1, e: '对称加密加解密用同一密钥，速度快，但密钥分发困难。' },
    { d: 3, ch: '必修2·3.3', q: '数字签名主要用于验证', o: ['数据是否被压缩', '发送者身份和数据完整性', '网络是否畅通', '密码是否正确'], a: 1, e: '数字签名用发送者私钥签名，接收者用公钥验证身份和完整性。' },
  ];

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
    return currentUser || localStorage.getItem('bolt_user') || '';
  }

  function setStatus(text, kind) {
    const el = document.querySelector('.status');
    if (!el) return;
    el.className = 'status' + (kind ? ' ' + kind : '');
    el.textContent = text;
  }

  /* ============ 竞技场（本地双人对战） ============ */
  function showArena() {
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
      <div class="face">${b.icon}</div>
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
          <div class="avatar">${b1.icon}</div>
          <h3>${h(b1.name)} <span class="side">蓝方</span></h3>
          <p class="hpnum"><span id="hp0">${S.hp[0]}</span> / ${S.max[0]}</p>
          <div class="hp-bar"><i id="hpBar0" style="width:100%"></i></div>
          <div class="energy-row" id="e0">${'<i></i>'.repeat(MAX_ENERGY)}</div>
          <p class="energy-label">能量 <span id="en0">0</span>/${MAX_ENERGY}</p>
        </div>
        <div class="fighter" id="f1">
          <div class="avatar">${b2.icon}</div>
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

  function renderPvpDifficulty() {
    S.phase = 'difficulty';
    const who = S.bots[S.turn];
    document.getElementById('phase').innerHTML = `<h3>轮到 ${h(who.name)}${S.turn === 0 ? '（蓝方）' : '（红方）'} · 选难度</h3>
      <div class="difficulty-pick">
        <button class="diff-btn" data-d="1"><b>简单</b><small>答对 +1 能量</small></button>
        <button class="diff-btn" data-d="2"><b>中等</b><small>答对 +2 能量</small></button>
        <button class="diff-btn" data-d="3"><b>困难</b><small>答对 +3 能量</small></button>
      </div>`;
    document.querySelectorAll('#phase .diff-btn').forEach((b) =>
      b.addEventListener('click', () => pvpAsk(Number(b.dataset.d)))
    );
  }

  function pvpAsk(d) {
    const pool = QUESTIONS.filter((q) => q.d === d);
    const q = pick(pool);
    S.phase = 'question';
    S.stats[S.turn].answered++;
    const who = S.bots[S.turn];
    document.getElementById('phase').innerHTML = `<h3>${h(who.name)} · 难度 ${d} · 答对 +${d} 能量</h3>
      <div class="timer-bar"><i id="qTimer" style="width:100%"></i></div>
      <p class="q-stem">${h(q.q)}</p>
      <div class="opts">
        ${q.o.map((o, i) => `<button class="opt" data-i="${i}">${String.fromCharCode(65 + i)}. ${h(o)}</button>`).join('')}
      </div>
      <p class="explain" id="qExplain"></p>`;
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
    document.getElementById('phase').innerHTML = `<h3>能量 ${e} · ${h(who.name)} 选技能</h3>
      <div class="skill-grid">
        ${who.skills.map((s, i) => `<button class="skill-btn" data-i="${i}" ${e < s.cost ? 'disabled' : ''}>
          <b>${h(s.name)}</b><small>威力 <span class="pw">${s.power}</span> · <span class="cost">${s.cost} 能量</span></small>
        </button>`).join('')}
        ${who.ult && e >= who.ult.cost ? `<button class="skill-btn" data-i="ult"><b>${h(who.ult.name)}（终结技）</b><small>威力 <span class="pw">${who.ult.power}</span> · <span class="cost">${who.ult.cost} 能量</span></small></button>` : ''}
        <button class="skill-btn" data-i="skip"><b>跳过（攒能量）</b><small>本回合不攻击，轮到对手</small></button>
      </div>`;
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
    document.getElementById('phase').innerHTML = `<h3>释放 ${h(skill.name)}</h3>`;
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
        <div class="map-grid"></div>
      <div class="region arena-entry" style="left:50%;top:78%" data-id="__arena">
        <div class="dot">⚔️</div>
        <span class="name">对战竞技场</span>
        <span class="tag">双人对战</span>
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
          <div class="face">${b.icon}</div>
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
          <div class="avatar">${S.bot.icon}</div>
          <h3>${h(S.bot.name)}</h3>
          <p class="hpnum"><span id="pHpNum">${S.pHp}</span> / ${S.pMax}</p>
          <div class="hp-bar"><i id="pHpBar" style="width:100%"></i></div>
          <div class="energy-row" id="pEnergy">${Array.from({ length: MAX_ENERGY }, () => '<i></i>').join('')}</div>
          <p class="energy-label">能量 <span id="pEnergyNum">0</span> / ${MAX_ENERGY}</p>
        </div>
        <div class="fighter" id="fBoss">
          <div class="avatar">${S.boss.icon}</div>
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
    if (S.phase === 'busy' && !punish) return;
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

  if (userName()) showMap();
  else showLogin();
})();
