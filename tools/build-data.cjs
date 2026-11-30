// Build deterministic sample data for the PoojaSetu prototype and workbook.
// All prices are illustrative sample values, not live mandi rates.
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, '..', 'app', 'data');
fs.mkdirSync(outDir, { recursive: true });

// id, name, Kannada, category, unit, mandi (wholesale), our price, retail benchmark, wastage %
const items = [
  // Samagri
  ['kun-100', 'Kumkum', 'ಕುಂಕುಮ', 'samagri', '100 g', 35, 45, 60, 2],
  ['hal-100', 'Turmeric powder', 'ಅರಿಶಿನ ಪುಡಿ', 'samagri', '100 g', 25, 35, 45, 2],
  ['san-50', 'Sandal powder', 'ಶ್ರೀಗಂಧ ಪುಡಿ', 'samagri', '50 g', 60, 80, 115, 2],
  ['aga-20', 'Agarbatti', 'ಅಗರ್ಬತ್ತಿ', 'samagri', '20 sticks', 22, 30, 45, 1],
  ['cam-50', 'Camphor', 'ಕರ್ಪೂರ', 'samagri', '50 g', 60, 80, 115, 2],
  ['wic-50', 'Cotton wicks', 'ಹತ್ತಿ ಬತ್ತಿ', 'samagri', '50 pcs', 18, 25, 40, 1],
  ['vib-50', 'Vibhuti', 'ವಿಭೂತಿ', 'samagri', '50 g', 25, 35, 50, 2],
  ['sin-25', 'Sindoor', 'ಸಿಂಧೂರ', 'samagri', '25 g', 30, 40, 60, 2],
  ['kun-250', 'Kumkum (family pack)', 'ಕುಂಕುಮ (ಫ್ಯಾಮಿಲಿ ಪ್ಯಾಕ್)', 'samagri', '250 g', 80, 100, 140, 2],
  ['hal-250', 'Turmeric powder (family pack)', 'ಅರಿಶಿನ ಪುಡಿ (ಫ್ಯಾಮಿಲಿ ಪ್ಯಾಕ್)', 'samagri', '250 g', 55, 70, 95, 2],
  ['dho-20', 'Dhoop sticks', 'ಧೂಪ ಕಡ್ಡಿ', 'samagri', '20 sticks', 30, 40, 60, 1],
  ['kar-100', 'Karpoora oil', 'ಕರ್ಪೂರ ಎಣ್ಣೆ', 'samagri', '100 ml', 60, 85, 120, 1],
  // Homam
  ['hom-1kg', 'Homam samagri mix', 'ಹೋಮ ಸಾಮಗ್ರಿ', 'homam', '1 kg', 110, 145, 200, 3],
  ['sam-5kg', 'Samidha firewood', 'ಸಮಿಧೆ ಕಟ್ಟಿಗೆ', 'homam', '5 kg', 150, 195, 270, 4],
  ['das-100', 'Dasangam', 'ದಶಾಂಗ', 'homam', '100 g', 60, 80, 120, 2],
  ['ghe-250', 'Cow ghee', 'ಹಸುವಿನ ತುಪ್ಪ', 'homam', '250 ml', 140, 175, 230, 1],
  ['ghe-500', 'Cow ghee', 'ಹಸುವಿನ ತುಪ್ಪ', 'homam', '500 ml', 270, 340, 450, 1],
  ['ghe-1l', 'Cow ghee', 'ಹಸುವಿನ ತುಪ್ಪ', 'homam', '1 litre', 500, 600, 780, 1],
  ['nav-250', 'Navadhanya', 'ನವಧಾನ್ಯ', 'homam', '250 g', 45, 60, 90, 2],
  ['ric-1kg', 'Raw rice', 'ಅಕ್ಕಿ', 'homam', '1 kg', 55, 70, 90, 1],
  ['ses-250', 'Sesame seeds', 'ಎಳ್ಳು', 'homam', '250 g', 40, 55, 75, 2],
  ['bar-250', 'Barley', 'ಬಾರ್ಲಿ', 'homam', '250 g', 30, 40, 55, 2],
  ['pur-1', 'Purnahuti packet', 'ಪೂರ್ಣಾಹುತಿ ಪ್ಯಾಕೆಟ್', 'homam', '1 pack', 25, 35, 55, 1],
  ['sru-1', 'Sruk sruva set (brass)', 'ಸ್ರುಕ್ ಸ್ರುವ (ಹಿತ್ತಾಳೆ)', 'homam', '1 set', 300, 380, 600, 0],
  // Fresh
  ['coc-1', 'Coconut', 'ತೆಂಗಿನಕಾಯಿ', 'fresh', '1 pc', 28, 35, 45, 5],
  ['bet-50', 'Betel leaves', 'ವೀಳ್ಯದೆಲೆ', 'fresh', '50 leaves', 25, 35, 50, 12],
  ['are-100', 'Areca nut', 'ಅಡಿಕೆ', 'fresh', '100 g', 40, 55, 75, 3],
  ['ban-12', 'Banana', 'ಬಾಳೆಹಣ್ಣು', 'fresh', '12 pcs', 45, 60, 80, 7],
  ['mar-500', 'Marigold flowers', 'ಚೆಂಡು ಹೂವು', 'fresh', '500 g', 40, 55, 85, 15],
  ['jas-250', 'Jasmine flowers', 'ಮಲ್ಲಿಗೆ ಹೂವು', 'fresh', '250 g', 70, 100, 150, 18],
  ['ros-250', 'Rose flowers', 'ಗುಲಾಬಿ ಹೂವು', 'fresh', '250 g', 50, 70, 110, 15],
  ['lot-2', 'Lotus flowers', 'ಕಮಲ ಹೂವು', 'fresh', '2 pcs', 60, 85, 140, 12],
  ['mgo-b', 'Mango leaves bunch', 'ಮಾವಿನ ಎಲೆ', 'fresh', '1 bunch', 20, 30, 50, 8],
  ['tul-b', 'Tulsi bunch', 'ತುಳಸಿ', 'fresh', '1 bunch', 15, 25, 40, 10],
  ['pla-10', 'Plantain leaves', 'ಬಾಳೆ ಎಲೆ', 'fresh', '10 leaves', 30, 45, 70, 10],
  ['gua-1kg', 'Guava', 'ಸೀಬೆಹಣ್ಣು', 'fresh', '1 kg', 50, 65, 90, 6],
  ['sug-cane2', 'Sugarcane', 'ಕಬ್ಬು', 'fresh', '2 pcs', 40, 55, 80, 5],
  ['ten-2', 'Tender coconut', 'ಎಳನೀರು', 'fresh', '2 pcs', 50, 70, 100, 4],
  // Brass
  ['kal-1', 'Brass kalash', 'ಹಿತ್ತಾಳೆ ಕಲಶ', 'brass', '1 pc', 380, 480, 750, 0],
  ['kal-s', 'Brass kalash (small)', 'ಹಿತ್ತಾಳೆ ಕಲಶ (ಚಿಕ್ಕದು)', 'brass', '1 pc', 250, 320, 500, 0],
  ['lam-1', 'Brass lamp', 'ಹಿತ್ತಾಳೆ ದೀಪ', 'brass', '1 pc', 190, 250, 400, 0],
  ['tha-1', 'Steel pooja thali', 'ಸ್ಟೀಲ್ ತಟ್ಟೆ', 'brass', '1 pc', 70, 95, 150, 0],
  ['bow-1', 'Brass bowl', 'ಹಿತ್ತಾಳೆ ಬಟ್ಟಲು', 'brass', '1 pc', 220, 290, 450, 0],
  ['bel-1', 'Brass bell', 'ಹಿತ್ತಾಳೆ ಗಂಟೆ', 'brass', '1 pc', 160, 210, 330, 0],
  ['ara-1', 'Arati plate', 'ಹಾರತಿ ತಟ್ಟೆ', 'brass', '1 pc', 230, 300, 470, 0],
  ['pls-1', 'Brass plate set', 'ಹಿತ್ತಾಳೆ ತಟ್ಟೆ ಸೆಟ್', 'brass', '1 set', 180, 230, 360, 0],
  // Cloth
  ['dho-1', 'White dhoti', 'ಬಿಳಿ ಪಂಚೆ', 'cloth', '1 pc', 200, 260, 400, 0],
  ['blo-1', 'Blouse piece', 'ಬ್ಲೌಸ್ ಪೀಸ್', 'cloth', '1 pc', 60, 85, 130, 0],
  ['tow-1', 'Towel', 'ಟವೆಲ್', 'cloth', '1 pc', 90, 120, 180, 0],
  ['kan-1', 'Kanduva', 'ಕಂದುವ', 'cloth', '1 pc', 150, 190, 300, 0],
  ['ang-1', 'Angavastram', 'ಅಂಗವಸ್ತ್ರ', 'cloth', '1 pc', 220, 280, 420, 0],
  // Food
  ['jag-500', 'Jaggery', 'ಬೆಲ್ಲ', 'food', '500 g', 35, 45, 65, 2],
  ['hon-250', 'Honey', 'ಜೇನುತುಪ್ಪ', 'food', '250 g', 90, 120, 180, 1],
  ['dry-250', 'Dry fruits mix', 'ಒಣ ಹಣ್ಣು', 'food', '250 g', 150, 190, 280, 2],
  ['sug-500', 'Sugar', 'ಸಕ್ಕರೆ', 'food', '500 g', 24, 30, 42, 1],
  ['dat-250', 'Dry dates', 'ಒಣ ಖರ್ಜೂರ', 'food', '250 g', 70, 90, 130, 2],
  ['rag-500', 'Ragi flour', 'ರಾಗಿ ಹಿಟ್ಟು', 'food', '500 g', 30, 40, 55, 1],
  ['salt-500', 'Rock salt', 'ಕಲ್ಲುಪ್ಪು', 'food', '500 g', 15, 22, 35, 1],
  // Puja essentials
  ['mat-10', 'Matchbox (pack of 10)', 'ಬೆಂಕಿಪೊಟ್ಟಣ (10)', 'puja-essentials', '10 pcs', 10, 15, 25, 0],
  ['thr-1', 'Thread reel', 'ದಾರದ ರೀಲ್', 'puja-essentials', '1 pc', 10, 15, 25, 0],
  ['tur-100', 'Turmeric roots', 'ಅರಿಶಿನ ಗಡ್ಡೆ', 'puja-essentials', '100 g', 40, 55, 80, 3],
  ['cot-200', 'Cotton roll', 'ಹತ್ತಿ ರೋಲ್', 'puja-essentials', '200 g', 60, 80, 120, 2],
  ['gew-20', 'Ghee wicks', 'ತುಪ್ಪ ಬತ್ತಿ', 'puja-essentials', '20 pcs', 40, 55, 85, 1],
  // Temple bulk
  ['ann-25', 'Annadanam rice', 'ಅನ್ನದಾನ ಅಕ್ಕಿ', 'temple-bulk', '25 kg', 1200, 1350, 1500, 1],
  ['dal-10', 'Toor dal', 'ತೊಗರಿ ಬೇಳೆ', 'temple-bulk', '10 kg', 850, 950, 1100, 1],
  ['oil-15', 'Cooking oil', 'ಅಡುಗೆ ಎಣ್ಣೆ', 'temple-bulk', '15 litres', 1800, 2000, 2300, 1],
  ['inc-100', 'Agarbatti bulk', 'ಅಗರ್ಬತ್ತಿ ಬಲ್ಕ್', 'temple-bulk', '100 packs', 1400, 1700, 2200, 1],
  ['ghe-5l', 'Ghee bulk', 'ತುಪ್ಪ ಬಲ್ಕ್', 'temple-bulk', '5 litres', 2600, 3000, 3600, 1],
  ['cam-b', 'Camphor bulk', 'ಕರ್ಪೂರ ಬಲ್ಕ್', 'temple-bulk', '500 g', 600, 750, 950, 2],
  ['jag-10', 'Jaggery bulk', 'ಬೆಲ್ಲ ಬಲ್ಕ್', 'temple-bulk', '10 kg', 600, 700, 850, 2],
  ['ban-100', 'Banana bulk', 'ಬಾಳೆಹಣ್ಣು ಬಲ್ಕ್', 'temple-bulk', '100 pcs', 350, 450, 600, 7],
];

const itemMap = {};
for (const [id, name, kn, category, unit, mandi, our, market, wastage] of items) {
  itemMap[id] = { id, name, kn, category, unit, mandi, our, market, wastage };
}

const kits = [
  {
    id: 'gruhapravesha', name: 'Gruhapravesha', kn: 'ಗೃಹಪ್ರವೇಶ', group: 'home',
    benchmark: 7999, benchmarkSource: 'ePoojaStore 31-item kit (retail)',
    desc: 'Housewarming samagri for the first entry into a new home, including kalash, navadhanya, grains, cloth, and fresh items.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'ghe-500': 1, 'hon-250': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 2, 'jas-250': 1, 'mgo-b': 1, 'kun-100': 1, 'hal-100': 1, 'san-50': 1, 'aga-20': 1, 'cam-50': 1, 'wic-50': 1, 'nav-250': 1, 'jag-500': 1, 'dat-250': 1, 'dho-1': 1, 'blo-1': 5, 'tur-100': 1, 'mat-10': 1, 'hom-1kg': 1, 'sug-500': 1, 'ric-1kg': 1, 'tul-b': 1, 'tow-1': 1 },
  },
  {
    id: 'vastu-shanti', name: 'Vastu Shanti Pooja', kn: 'ವಾಸ್ತು ಶಾಂತಿ ಪೂಜೆ', group: 'home',
    benchmark: 4199, benchmarkSource: 'Sample benchmark from comparable 18-item kits',
    desc: 'Vastu correction and shanti homam for plots and homes before or after construction.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'ghe-500': 1, 'hom-1kg': 2, 'sam-5kg': 1, 'nav-250': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'kun-100': 1, 'hal-100': 1, 'san-50': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1 },
  },
  {
    id: 'bhoomi-pooja', name: 'Bhoomi Pooja', kn: 'ಭೂಮಿ ಪೂಜೆ', group: 'home',
    benchmark: 2499, benchmarkSource: 'Sample benchmark from comparable 12-item kits',
    desc: 'Groundbreaking ritual set for starting construction, with navadhanya and soil-offering items.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'nav-250': 1, 'jag-500': 1, 'sug-500': 1, 'mat-10': 1 },
  },
  {
    id: 'office-opening', name: 'Office / Shop Opening', kn: 'ಕಚೇರಿ / ಅಂಗಡಿ ಉದ್ಘಾಟನೆ', group: 'home',
    benchmark: 3499, benchmarkSource: 'ePoojaStore new-office kit class',
    desc: 'Ayudha and Lakshmi pooja set for opening a shop, office, or workshop.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'tha-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'jas-250': 1, 'kun-250': 1, 'hal-250': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'hon-250': 1, 'dry-250': 1, 'dho-1': 1 },
  },
  {
    id: 'wedding-muhurtham', name: 'Wedding Muhurtham', kn: 'ಮದುವೆ ಮುಹೂರ್ತ', group: 'life',
    benchmark: 12999, benchmarkSource: 'Sample benchmark from premium wedding samagri sets',
    desc: 'Full muhurtham set covering kanyadaanam, mangalya dharanam, and griha pravesha follow-on items.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'bow-1': 1, 'ara-1': 1, 'dho-1': 3, 'blo-1': 10, 'kan-1': 2, 'ang-1': 2, 'tow-1': 4, 'ghe-500': 2, 'hon-250': 2, 'dry-250': 2, 'coc-1': 6, 'bet-50': 2, 'are-100': 2, 'ban-12': 3, 'mar-500': 4, 'jas-250': 2, 'ros-250': 2, 'kun-250': 1, 'hal-250': 1, 'san-50': 2, 'cam-50': 2, 'aga-20': 2, 'wic-50': 2, 'nav-250': 2, 'jag-500': 2, 'dat-250': 2, 'tur-100': 2, 'hom-1kg': 1, 'sug-500': 2, 'ric-1kg': 2, 'tul-b': 1, 'mgo-b': 2, 'mat-10': 1 },
  },
  {
    id: 'engagement', name: 'Engagement (Nischayathartham)', kn: 'ನಿಶ್ಚಯತಾರ್ಥಂ', group: 'life',
    benchmark: 4999, benchmarkSource: 'Sample benchmark from engagement samagri sets',
    desc: 'Betrothal set with tamboolam, fruits, cloth, and ring-ceremony items.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'tha-1': 1, 'coc-1': 4, 'bet-50': 1, 'are-100': 1, 'ban-12': 2, 'mar-500': 2, 'jas-250': 1, 'dry-250': 2, 'hon-250': 1, 'jag-500': 1, 'dho-1': 1, 'blo-1': 4, 'kan-1': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'dat-250': 1, 'sug-500': 1 },
  },
  {
    id: 'seemantham', name: 'Seemantham (Baby Shower)', kn: 'ಸೀಮಂತಂ', group: 'life',
    benchmark: 4499, benchmarkSource: 'Sample benchmark from seemantham sets',
    desc: 'Baby-shower ritual set with bangles, turmeric, fruits, and cloth for the mother-to-be.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 2, 'jas-250': 1, 'kun-250': 1, 'hal-250': 1, 'tur-100': 1, 'san-50': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'dry-250': 1, 'hon-250': 1, 'blo-1': 3, 'dho-1': 1, 'mgo-b': 1 },
  },
  {
    id: 'namakaranam', name: 'Namakaranam (Naming)', kn: 'ನಾಮಕರಣ', group: 'life',
    benchmark: 2999, benchmarkSource: 'ePoojaStore naming kit class (₹1,199–₹2,999)',
    desc: 'Naming ceremony set with cradle-side items, sweets, and formal samagri.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'sug-500': 1, 'hon-250': 1, 'dry-250': 1, 'dho-1': 1, 'blo-1': 2 },
  },
  {
    id: 'annaprashana', name: 'Annaprashana (First Feeding)', kn: 'ಅನ್ನಪ್ರಾಶನ', group: 'life',
    benchmark: 2499, benchmarkSource: 'Sample benchmark from first-feeding sets',
    desc: 'First-rice ceremony set with feeding bowl, grains, and blessing items.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'bow-1': 1, 'ric-1kg': 1, 'jag-500': 1, 'sug-500': 1, 'hon-250': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1 },
  },
  {
    id: 'upanayanam', name: 'Upanayanam (Thread Ceremony)', kn: 'ಉಪನಯನ', group: 'life',
    benchmark: 7799, benchmarkSource: 'ePoojaStore Upanayanam kit (retail)',
    desc: 'Sacred-thread ceremony set including dhoti, kanduva, homam, and barber-ritual items.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'ghe-500': 2, 'hom-1kg': 3, 'sam-5kg': 1, 'nav-250': 1, 'dho-1': 2, 'kan-1': 2, 'ang-1': 2, 'tow-1': 2, 'coc-1': 4, 'ban-12': 2, 'bet-50': 1, 'are-100': 1, 'mar-500': 3, 'jas-250': 1, 'kun-250': 1, 'hal-250': 1, 'san-50': 1, 'cam-50': 2, 'aga-20': 2, 'wic-50': 2, 'jag-500': 1, 'hon-250': 1, 'dry-250': 1, 'tur-100': 1, 'mat-10': 1, 'sug-500': 1, 'ric-1kg': 1 },
  },
  {
    id: 'satyanarayana', name: 'Satyanarayana Swamy Pooja', kn: 'ಸತ್ಯನಾರಾಯಣ ಸ್ವಾಮಿ ಪೂಜೆ', group: 'deity',
    benchmark: 2950, benchmarkSource: 'ePoojaStore Satyanarayana kit (retail)',
    desc: 'Vratham set with 21 betel leaves, fruits, rava sheera ingredients, and katha items.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'tha-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'jas-250': 1, 'kun-100': 1, 'hal-100': 1, 'san-50': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'sug-500': 1, 'ghe-250': 1, 'ric-1kg': 1, 'dat-250': 1, 'tul-b': 1 },
  },
  {
    id: 'ganapathi-homam', name: 'Ganapathi Homam', kn: 'ಗಣಪತಿ ಹೋಮ', group: 'deity',
    benchmark: 3299, benchmarkSource: 'ePoojaStore Ganapathi Homam kit (retail)',
    desc: 'Homam set with modaka ingredients, durva grass, homam samagri, and purnahuti.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'hom-1kg': 2, 'sam-5kg': 1, 'das-100': 1, 'ghe-500': 1, 'nav-250': 1, 'pur-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'sug-500': 1, 'ric-1kg': 1, 'mat-10': 1 },
  },
  {
    id: 'navagraha-homam', name: 'Navagraha Homam', kn: 'ನವಗ್ರಹ ಹೋಮ', group: 'deity',
    benchmark: 11999, benchmarkSource: 'ePoojaStore Navagraha Homam kit (retail)',
    desc: 'Nine-graha shanti homam with nine grains, nine cloth pieces, and a large samagri load.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'hom-1kg': 4, 'sam-5kg': 2, 'das-100': 2, 'ghe-1l': 1, 'nav-250': 3, 'pur-1': 1, 'sru-1': 1, 'coc-1': 4, 'ban-12': 2, 'bet-50': 2, 'are-100': 2, 'mar-500': 4, 'jas-250': 2, 'kun-250': 1, 'hal-250': 1, 'san-50': 2, 'cam-50': 2, 'aga-20': 2, 'wic-50': 2, 'jag-500': 2, 'sug-500': 1, 'ric-1kg': 2, 'ses-250': 1, 'bar-250': 1, 'dho-1': 2, 'blo-1': 9, 'mat-10': 1 },
  },
  {
    id: 'chandi-homam', name: 'Chandi Homam', kn: 'ಚಂಡಿ ಹೋಮ', group: 'deity',
    benchmark: 14999, benchmarkSource: 'Sample benchmark for large Chandi homam sets',
    desc: 'Large Devi homam set with extended samagri, ghee, and nine-day ritual consumables.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'hom-1kg': 6, 'sam-5kg': 3, 'das-100': 2, 'ghe-1l': 2, 'nav-250': 4, 'pur-1': 1, 'sru-1': 1, 'coc-1': 6, 'ban-12': 3, 'bet-50': 3, 'are-100': 3, 'mar-500': 6, 'jas-250': 2, 'ros-250': 2, 'kun-250': 2, 'hal-250': 2, 'san-50': 2, 'cam-50': 3, 'aga-20': 3, 'wic-50': 3, 'jag-500': 3, 'sug-500': 2, 'ric-1kg': 3, 'ses-250': 1, 'bar-250': 1, 'dho-1': 3, 'blo-1': 9, 'mat-10': 1 },
  },
  {
    id: 'rudrabhishekam', name: 'Rudrabhishekam', kn: 'ರುದ್ರಾಭಿಷೇಕ', group: 'deity',
    benchmark: 4999, benchmarkSource: 'Sample benchmark for abhishekam sets',
    desc: 'Abhishekam set with milk, curd, honey, ghee, fruits, and bilva leaves.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'bow-1': 1, 'ghe-500': 1, 'hon-250': 2, 'coc-1': 4, 'ban-12': 2, 'bet-50': 1, 'are-100': 1, 'mar-500': 2, 'jas-250': 1, 'mgo-b': 1, 'tul-b': 1, 'kun-100': 1, 'hal-100': 1, 'san-50': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'sug-500': 1, 'flo-milk': 1 },
  },
  {
    id: 'varalakshmi', name: 'Varalakshmi Vratham', kn: 'ವರಲಕ್ಷ್ಮಿ ವ್ರತ', group: 'deity',
    benchmark: 3199, benchmarkSource: 'Sample benchmark for vratham sets',
    desc: 'Vratham set with kalash, coconut, toram, flowers, and festival food items.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'mar-500': 2, 'jas-250': 1, 'ros-250': 1, 'kun-250': 1, 'hal-250': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'jag-500': 1, 'sug-500': 1, 'ghe-250': 1, 'dry-250': 1, 'dho-1': 2, 'blo-1': 2 },
  },
  {
    id: 'lakshmi-kubera', name: 'Lakshmi Kubera Pooja', kn: 'ಲಕ್ಷ್ಮಿ ಕುಬೇರ ಪೂಜೆ', group: 'deity',
    benchmark: 3499, benchmarkSource: 'Sample benchmark for wealth-pooja sets',
    desc: 'Wealth pooja set with silver coin, kumkum, lotus, and Kubera offerings.',
    lines: { 'kal-1': 1, 'lam-1': 1, 'tha-1': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'lot-2': 1, 'mar-500': 1, 'jas-250': 1, 'kun-250': 1, 'hal-250': 1, 'san-50': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'hon-250': 1, 'dry-250': 1, 'jag-500': 1, 'dho-1': 1 },
  },
  {
    id: 'brahmotsavam', name: 'Brahmotsavam Bulk Pack', kn: 'ಬ್ರಹ್ಮೋತ್ಸವ ಬಲ್ಕ್', group: 'temple',
    benchmark: 32999, benchmarkSource: 'Quote-based temple pack (sample benchmark)',
    desc: 'Multi-day temple festival consumables: bulk incense, camphor, ghee, flowers, and annadanam staples.',
    lines: { 'inc-100': 2, 'cam-b': 3, 'ghe-5l': 2, 'ann-25': 2, 'dal-10': 2, 'oil-15': 1, 'jag-10': 1, 'ban-100': 2, 'mar-500': 10, 'jas-250': 4, 'coc-1': 50, 'bet-50': 10, 'are-100': 5, 'kun-250': 5, 'hal-250': 5, 'aga-20': 10, 'wic-50': 10 },
  },
  {
    id: 'kumbhabhishekam', name: 'Kumbhabhishekam Bulk Pack', kn: 'ಕುಂಭಾಭಿಷೇಕ ಬಲ್ಕ್', group: 'temple',
    benchmark: 79999, benchmarkSource: 'Quote-based temple pack (sample benchmark)',
    desc: 'Consecration-scale pack with multiple kalash, large ghee, homam samagri, and abhishekam consumables.',
    lines: { 'kal-1': 9, 'lam-1': 9, 'ghe-5l': 4, 'hom-1kg': 20, 'sam-5kg': 10, 'das-100': 5, 'nav-250': 10, 'coc-1': 108, 'ban-100': 4, 'bet-50': 20, 'are-100': 10, 'mar-500': 20, 'jas-250': 10, 'ros-250': 10, 'kun-250': 10, 'hal-250': 10, 'san-50': 5, 'cam-b': 5, 'inc-100': 3, 'ann-25': 3, 'dal-10': 3, 'oil-15': 2, 'jag-10': 2, 'dho-1': 10, 'blo-1': 20, 'tow-1': 20, 'ang-1': 10 },
  },
  {
    id: 'mandala-pooja', name: 'Mandala Pooja Pack', kn: 'ಮಂಡಲ ಪೂಜೆ', group: 'temple',
    benchmark: 11999, benchmarkSource: 'Sample benchmark for 41-day packs',
    desc: 'Forty-one-day pooja consumables for Ayyappa and Devi mandala vrathams.',
    lines: { 'inc-100': 1, 'cam-b': 1, 'ghe-1l': 2, 'ann-25': 1, 'jag-10': 1, 'ban-100': 1, 'mar-500': 4, 'coc-1': 20, 'bet-50': 4, 'are-100': 2, 'kun-250': 3, 'hal-250': 3, 'aga-20': 4, 'wic-50': 4, 'dho-1': 4, 'ghe-500': 2 },
  },
  {
    id: 'annadanam', name: 'Annadanam Supplies', kn: 'ಅನ್ನದಾನ ಸಾಮಗ್ರಿ', group: 'temple',
    benchmark: 10999, benchmarkSource: 'Sample benchmark for 100-meal packs',
    desc: 'Community-meal staples sized for roughly 100 servings.',
    lines: { 'ann-25': 2, 'dal-10': 2, 'oil-15': 1, 'jag-10': 1, 'salt-500': 4, 'ban-100': 1, 'pla-10': 4, 'sug-500': 2, 'ghe-1l': 1 },
  },
  {
    id: 'shraddha', name: 'Shraddha / Vaikunta Samaradhane', kn: 'ಶ್ರಾದ್ಧ / ವೈಕುಂಠ ಸಮಾರಾಧನೆ', group: 'temple',
    benchmark: 4499, benchmarkSource: 'Sample benchmark for memorial ritual sets',
    desc: 'Memorial ritual set with dhoti, rice, sesame, and daana items for the officiating family.',
    lines: { 'kal-s': 1, 'lam-1': 1, 'tha-1': 1, 'dho-1': 2, 'tow-1': 2, 'kan-1': 1, 'ric-1kg': 3, 'ses-250': 2, 'nav-250': 1, 'jag-500': 1, 'sug-500': 1, 'coc-1': 2, 'ban-12': 1, 'bet-50': 1, 'are-100': 1, 'kun-100': 1, 'hal-100': 1, 'cam-50': 1, 'aga-20': 1, 'wic-50': 1, 'mat-10': 1 },
  },
];

// add missing milk item referenced by Rudrabhishekam
items.push(['flo-milk', 'Milk (abhishekam)', 'ಹಾಲು', 'fresh', '1 litre', 50, 60, 75, 2]);
// re-index
for (const row of items) {
  const [id, name, kn, category, unit, mandi, our, market, wastage] = row;
  if (!itemMap[id]) itemMap[id] = { id, name, kn, category, unit, mandi, our, market, wastage };
}

const categoryLabels = {
  samagri: 'Samagri & Powders',
  homam: 'Homam Samagri',
  fresh: 'Flowers, Fruits & Leaves',
  brass: 'Brass & Utensils',
  cloth: 'Cloth & Gifts',
  food: 'Ghee, Honey & Food',
  'puja-essentials': 'Puja Essentials',
  'temple-bulk': 'Temple & Bulk',
};

const enrichedKits = kits.map((k) => {
  let mandiCost = 0, ourSum = 0, marketSum = 0;
  const lines = [];
  for (const [itemId, qty] of Object.entries(k.lines)) {
    const it = itemMap[itemId];
    if (!it) throw new Error('Unknown item ' + itemId + ' in ' + k.id);
    const wf = 1 + it.wastage / 100;
    const lineCost = it.mandi * wf * qty;
    mandiCost += lineCost;
    ourSum += it.our * qty;
    marketSum += it.market * qty;
    lines.push({ id: itemId, qty });
  }
  const packaging = 35;
  const assembly = Math.round((8 + lines.length * 1.5) * 3.5); // minutes * rate
  const totalCost = mandiCost + packaging + assembly;
  const price = Math.max(Math.round((ourSum * 0.95) / 10) * 10 - 1, Math.ceil(totalCost * 1.32 / 10) * 10 - 1);
  const gm = (price - totalCost) / price;
  const savings = (k.benchmark - price) / k.benchmark;
  return { ...k, lines, mandiCost: Math.round(mandiCost), packaging, assembly, totalCost: Math.round(totalCost), price, gm, savings, marketSum: Math.round(marketSum) };
});

const itemsOut = Object.values(itemMap);
const priceHistory = {};
for (const it of itemsOut) {
  const series = [];
  let base = it.mandi;
  for (let d = 6; d >= 0; d--) {
    const wave = 1 + 0.045 * Math.sin((it.id.length * 7 + d * 5)) + (d === 0 ? 0.012 : 0);
    const mandi = Math.round(base * wave * 100) / 100;
    const our = Math.round(mandi * (it.our / it.mandi) * 100) / 100;
    series.push({ d: -d, mandi, our });
  }
  priceHistory[it.id] = series;
}

const payload = {
  meta: {
    title: 'PoojaSetu sample catalogue',
    note: 'Illustrative sample data for prototype use only. Not live mandi prices.',
    generated: '2026-11-24',
    currency: 'INR',
  },
  categories: categoryLabels,
  items: itemsOut,
  kits: enrichedKits,
};

fs.writeFileSync(path.join(outDir, 'items.json'), JSON.stringify({ meta: payload.meta, categories: categoryLabels, items: itemsOut }, null, 2));
fs.writeFileSync(path.join(outDir, 'kits.json'), JSON.stringify({ meta: payload.meta, kits: enrichedKits }, null, 2));
fs.writeFileSync(path.join(outDir, 'price-history.json'), JSON.stringify(priceHistory, null, 2));
fs.writeFileSync(path.join(outDir, 'catalogue.json'), JSON.stringify(payload, null, 2));

console.log('Items:', itemsOut.length, 'Kits:', enrichedKits.length);
for (const k of enrichedKits) {
  console.log(
    k.id.padEnd(22),
    'cost', String(k.totalCost).padStart(6),
    'price', String(k.price).padStart(6),
    'bench', String(k.benchmark).padStart(6),
    'GM', (k.gm * 100).toFixed(1) + '%',
    'save', (k.savings * 100).toFixed(1) + '%',
    'lines', k.lines.length
  );
}
const totalRev = enrichedKits.reduce((s, k) => s + k.price, 0);
console.log('Sum of 22 kit prices:', totalRev);
