// 日本 33 個滑雪場資料（同步自 ski-butler，僅限日本地區）
const JP_RESORTS = [
  // 北海道 (15)
  { id: 'niseko', group: '北海道', name: '二世古 Niseko United', base: '俱知安', lat: 42.862, lon: 140.687, baseLat: 42.901, baseLon: 140.758 },
  { id: 'furano', group: '北海道', name: '富良野 Furano', base: '富良野', lat: 43.332, lon: 142.357, baseLat: 43.342, baseLon: 142.383 },
  { id: 'rusutsu', group: '北海道', name: '留壽都 Rusutsu', base: '留壽都', lat: 42.752, lon: 140.903, baseLat: 42.750, baseLon: 140.897 },
  { id: 'kiroro', group: '北海道', name: '喜樂樂 Kiroro', base: '赤井川・小樽', lat: 43.069, lon: 140.985, baseLat: 43.190, baseLon: 140.994 },
  { id: 'moiwa', group: '北海道', name: '二世古 Moiwa', base: '昆布溫泉・俱知安', lat: 42.852, lon: 140.631, baseLat: 42.845, baseLon: 140.650 },
  { id: 'tomamu', group: '北海道', name: '星野 Tomamu', base: '占冠', lat: 43.063, lon: 142.628, baseLat: 43.059, baseLon: 142.625 },
  { id: 'teine', group: '北海道', name: '札幌手稻 Teine', base: '札幌', lat: 43.079, lon: 141.192, baseLat: 43.120, baseLon: 141.243 },
  { id: 'kokusai', group: '北海道', name: '札幌國際 Kokusai', base: '定山溪', lat: 43.072, lon: 141.071, baseLat: 42.967, baseLon: 141.163 },
  { id: 'bankei', group: '北海道', name: '札幌盤溪 Bankei', base: '札幌', lat: 43.0286, lon: 141.2785, baseLat: 43.062, baseLon: 141.354 },
  { id: 'asarigawa', group: '北海道', name: '朝里川溫泉 Asarigawa', base: '小樽', lat: 43.138, lon: 141.026, baseLat: 43.1442, baseLon: 141.0364 },
  { id: 'tenguyama', group: '北海道', name: '小樽天狗山 Tenguyama', base: '小樽', lat: 43.180, lon: 140.974, baseLat: 43.190, baseLon: 140.994 },
  { id: 'kamui', group: '北海道', name: '神居 Kamui', base: '旭川', lat: 43.703, lon: 142.205, baseLat: 43.770, baseLon: 142.365 },
  { id: 'asahidake', group: '北海道', name: '旭岳 Asahidake', base: '東川・旭川', lat: 43.658, lon: 142.812, baseLat: 43.6531, baseLon: 142.7989 },
  { id: 'kurodake', group: '北海道', name: '黑岳 Kurodake', base: '層雲峽', lat: 43.7063, lon: 142.933, baseLat: 43.724, baseLon: 142.947 },
  { id: 'sahoro', group: '北海道', name: '佐幌 Sahoro', base: '新得', lat: 43.168, lon: 142.790, baseLat: 43.157, baseLon: 142.801 },

  // 白馬谷 (9)
  { id: 'happo', group: '白馬谷（長野）', name: '八方尾根 Happo-One', base: '白馬村', lat: 36.6975, lon: 137.8158, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'goryu', group: '白馬谷（長野）', name: '五龍 Goryu', base: '白馬村', lat: 36.6635, lon: 137.826, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'hakuba47', group: '白馬谷（長野）', name: 'Hakuba47', base: '白馬村', lat: 36.675, lon: 137.8215, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'iwatake', group: '白馬谷（長野）', name: '岩岳 Iwatake', base: '白馬村', lat: 36.726, lon: 137.844, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'tsugaike', group: '白馬谷（長野）', name: '栂池高原 Tsugaike', base: '小谷村・白馬', lat: 36.7575, lon: 137.8505, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'norikura', group: '白馬谷（長野）', name: '乗鞍溫泉 Norikura', base: '小谷村・白馬', lat: 36.7685, lon: 137.873, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'cortina', group: '白馬谷（長野）', name: '白馬 Cortina', base: '小谷村・白馬', lat: 36.7805, lon: 137.880, baseLat: 36.698, baseLon: 137.8615 },
  { id: 'jigatake', group: '白馬谷（長野）', name: '爺岳 Jigatake', base: '大町', lat: 36.5605, lon: 137.798, baseLat: 36.503, baseLon: 137.857 },
  { id: 'kashimayari', group: '白馬谷（長野）', name: '鹿島槍 Kashimayari', base: '大町', lat: 36.5973, lon: 137.825, baseLat: 36.503, baseLon: 137.857 },

  // 長野・新潟・群馬 (6)
  { id: 'shiga', group: '長野・新潟・群馬', name: '志賀高原（中央・燒額・奧志賀）', base: '山之內', lat: 36.7436, lon: 138.5105, baseLat: 36.737, baseLon: 138.414 },
  { id: 'yokoteyama', group: '長野・新潟・群馬', name: '志賀高原（橫手山・渋峠）', base: '山之內', lat: 36.6765, lon: 138.511, baseLat: 36.737, baseLon: 138.414 },
  { id: 'madarao', group: '長野・新潟・群馬', name: '斑尾高原 Madarao', base: '飯山', lat: 36.8484, lon: 138.277, baseLat: 36.853, baseLon: 138.303 },
  { id: 'arai', group: '長野・新潟・群馬', name: '樂天新井 Lotte Arai', base: '妙高', lat: 36.9884, lon: 138.1602, baseLat: 37.081, baseLon: 138.248 },
  { id: 'suginohara', group: '長野・新潟・群馬', name: '妙高杉之原 Suginohara', base: '妙高高原', lat: 36.8642, lon: 138.135, baseLat: 36.872, baseLon: 138.199 },
  { id: 'mtt', group: '長野・新潟・群馬', name: '天神平 Mt.T', base: '水上', lat: 36.835, lon: 138.949, baseLat: 36.817, baseLon: 138.969 },

  // 東北 (3)
  { id: 'zao', group: '東北', name: '藏王溫泉 Zao', base: '山形', lat: 38.160, lon: 140.406, baseLat: 38.168, baseLon: 140.397 },
  { id: 'appi', group: '東北', name: '安比高原 APPI', base: '八幡平', lat: 39.9845, lon: 140.9639, baseLat: 40.004, baseLon: 140.970 },
  { id: 'nekoma', group: '東北', name: '貓魔 Nekoma', base: '裏磐梯', lat: 37.604, lon: 140.036, baseLat: 37.651, baseLon: 140.088 }
];
