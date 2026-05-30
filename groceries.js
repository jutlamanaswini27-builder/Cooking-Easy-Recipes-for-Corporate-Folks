/* Grocery list — derived from the meal plan + sensible base pantry.
   Categorised: Produce, Dals & grains, Dairy & eggs, Proteins, Spices/Pantry, Misc.
*/

const PANTRY_BASE = {
  'Spices & Pantry': [
    { item: 'Turmeric powder', weekly: 'have', monthly: '100g' },
    { item: 'Red chilli powder', weekly: 'have', monthly: '100g' },
    { item: 'Coriander powder', weekly: 'have', monthly: '100g' },
    { item: 'Garam masala', weekly: 'have', monthly: '50g' },
    { item: 'Cumin (jeera) seeds', weekly: 'have', monthly: '100g' },
    { item: 'Mustard seeds', weekly: 'have', monthly: '100g' },
    { item: 'Hing (asafoetida)', weekly: 'have', monthly: '25g' },
    { item: 'Salt (sendha + regular)', weekly: 'have', monthly: '500g' },
    { item: 'Black pepper', weekly: 'have', monthly: '50g' },
    { item: 'Tea / Coffee', weekly: 'have', monthly: 'as needed' },
    { item: 'Ghee', weekly: '100g', monthly: '500g' },
    { item: 'Cold-pressed oil (mustard/groundnut)', weekly: '100g', monthly: '1 L' },
    { item: 'Tikka / Tandoori masala', weekly: 'have', monthly: '100g' },
    { item: 'Sambar masala', weekly: 'have', monthly: '100g' },
    { item: 'Tamarind paste', weekly: 'have', monthly: '100g' },
    { item: 'Lemon', weekly: '6 pcs', monthly: '24 pcs' },
    { item: 'Green chilli', weekly: '100g', monthly: '400g' },
    { item: 'Ginger', weekly: '100g', monthly: '400g' },
    { item: 'Garlic', weekly: '100g', monthly: '400g' },
    { item: 'Curry leaves', weekly: '1 bunch', monthly: '4 bunches' },
    { item: 'Coriander leaves', weekly: '2 bunches', monthly: '8 bunches' },
    { item: 'Mint leaves', weekly: '1 bunch', monthly: '4 bunches' }
  ]
};

// Aggregate produce/protein/dal needs based on recipes in the plan
function buildGrocery(planResult, dietPref) {
  const recipes = planResult.usedRecipes;
  const cats = {
    'Produce (veg & fruit)': [],
    'Dals, grains & flours': [],
    'Dairy & eggs': [],
    'Proteins (chicken / fish / paneer / tofu)': [],
    'Spices & Pantry': PANTRY_BASE['Spices & Pantry'].slice()
  };

  // Heuristics: tag-driven shopping list per "1 week for 1 person".
  // This is approximate but practical — corporate folks don't need gram-perfect lists.
  const need = {
    onions: 0, tomatoes: 0, potato: 0, carrot: 0, beans: 0, peas: 0, cucumber: 0, capsicum: 0,
    spinach: 0, methi: 0, pumpkin: 0, beetroot: 0, drumstick: 0, banana: 0, apple: 0, mango: 0,
    sprouts: 0, kala_chana: 0, rajma: 0, paneer: 0, tofu: 0, eggs: 0, chicken: 0, fish: 0,
    soya_chunks: 0, milk_L: 0, curd_kg: 0,
    moong: 0, toor: 0, urad: 0, chana_dal: 0, masoor: 0, sattu: 0,
    rice: 0, brown_rice: 0, oats: 0, ragi: 0, wheat: 0, quinoa: 0, rajgira: 0, idli_batter: 0, makhana: 0,
    pb: 0, almonds: 0, coconut: 0, pumpkin_seeds: 0
  };

  // tally by recipe id
  recipes.forEach(r => {
    switch (r.id) {
      case 'moong-chilla': need.moong += 250; break;
      case 'paneer-bhurji': need.paneer += 200; need.onions += 150; need.tomatoes += 150; need.wheat += 250; break;
      case 'egg-bhurji': need.eggs += 6; need.onions += 100; need.capsicum += 100; need.tomatoes += 100; break;
      case 'tandoori-chicken-bake': need.chicken += 500; need.curd_kg += 0.2; break;
      case 'sprouts-chaat': need.sprouts += 200; need.onions += 50; need.tomatoes += 50; need.cucumber += 100; break;
      case 'ragi-dosa': need.ragi += 250; need.rice += 100; need.coconut += 100; break;
      case 'oats-upma': need.oats += 200; need.carrot += 100; need.beans += 100; need.peas += 100; break;
      case 'curd-rice': need.rice += 150; need.curd_kg += 0.5; need.milk_L += 0.2; break;
      case 'rajma-chawal': need.rajma += 300; need.brown_rice += 300; need.onions += 250; need.tomatoes += 350; break;
      case 'grilled-fish': need.fish += 500; need.curd_kg += 0.1; break;
      case 'palak-paneer': need.spinach += 400; need.paneer += 250; need.tomatoes += 100; need.onions += 100; break;
      case 'chicken-keema': need.chicken += 500; need.peas += 200; need.onions += 250; need.tomatoes += 250; break;
      case 'methi-thepla': need.methi += 250; need.wheat += 300; need.curd_kg += 0.1; break;
      case 'soya-curry': need.soya_chunks += 200; need.onions += 250; need.tomatoes += 250; break;
      case 'veg-khichdi': need.rice += 150; need.moong += 150; need.carrot += 100; need.peas += 100; break;
      case 'masala-omelette': need.eggs += 4; need.onions += 50; need.wheat += 100; break;
      case 'paneer-tikka-salad': need.paneer += 200; need.cucumber += 200; need.tomatoes += 100; need.kala_chana += 150; break;
      case 'panchmel-dal': need.toor += 100; need.chana_dal += 100; need.moong += 100; need.urad += 100; need.masoor += 100; break;
      case 'idli-sambar': need.idli_batter += 600; need.toor += 150; need.carrot += 100; need.drumstick += 100; break;
      case 'brown-rice-biryani': need.brown_rice += 400; need.chicken += 500; need.curd_kg += 0.3; need.onions += 300; break;
      case 'sambar-rice': need.rice += 150; need.toor += 150; need.carrot += 100; need.beans += 100; break;
      case 'protein-smoothie': need.milk_L += 1; need.banana += 4; need.pb += 100; need.sattu += 200; break;
      case 'roasted-makhana': need.makhana += 200; break;
      case 'cucumber-raita-bowl': need.curd_kg += 0.4; need.cucumber += 150; break;
      case 'kala-chana-salad': need.kala_chana += 250; need.onions += 100; need.tomatoes += 100; break;
      case 'chicken-soup': need.chicken += 400; need.carrot += 100; need.beans += 100; break;
      case 'methi-thepla-thecha': need.quinoa += 300; need.carrot += 100; need.peas += 100; break;
      case 'amaranth-porridge': need.rajgira += 200; need.milk_L += 1; need.banana += 4; need.almonds += 100; break;
      case 'tofu-bhurji': need.tofu += 400; need.onions += 150; need.tomatoes += 100; break;
      case 'masala-buttermilk': need.curd_kg += 0.3; break;
      case 'baked-fish-tikka': need.fish += 500; need.curd_kg += 0.1; break;
      case 'overnight-oats': need.oats += 200; need.milk_L += 1; need.curd_kg += 0.2; need.mango += 200; need.almonds += 100; break;
      case 'pumpkin-soup': need.pumpkin += 500; need.pumpkin_seeds += 50; break;
      case 'chicken-stew': need.chicken += 500; need.potato += 200; need.carrot += 100; need.coconut += 200; break;
      case 'beetroot-cutlet': need.beetroot += 400; need.oats += 100; need.paneer += 100; break;
      case 'dal-tadka': need.toor += 200; need.moong += 100; need.tomatoes += 100; break;
      case 'sattu-paratha': need.wheat += 250; need.sattu += 200; need.onions += 100; break;
      case 'avial': need.drumstick += 150; need.carrot += 150; need.beans += 100; need.coconut += 150; need.curd_kg += 0.2; break;
      case 'apple-peanut-snack': need.apple += 4; need.pb += 100; break;
      case 'kadhi-chawal': need.curd_kg += 0.5; need.rice += 150; break;
    }
  });

  // Compose categories with grams/qty
  const g = n => n > 0 ? (n >= 1000 ? (n/1000).toFixed(1)+' kg' : n + ' g') : null;
  const L = n => n > 0 ? n.toFixed(1) + ' L' : null;
  const pcs = n => n > 0 ? n + ' pcs' : null;

  function pushIf(cat, item, qty) { if (qty) cats[cat].push({ item, qty }); }

  // Produce
  pushIf('Produce (veg & fruit)', 'Onion', g(need.onions));
  pushIf('Produce (veg & fruit)', 'Tomato', g(need.tomatoes));
  pushIf('Produce (veg & fruit)', 'Potato', g(need.potato));
  pushIf('Produce (veg & fruit)', 'Carrot', g(need.carrot));
  pushIf('Produce (veg & fruit)', 'French beans', g(need.beans));
  pushIf('Produce (veg & fruit)', 'Green peas (fresh or frozen)', g(need.peas));
  pushIf('Produce (veg & fruit)', 'Cucumber', g(need.cucumber));
  pushIf('Produce (veg & fruit)', 'Capsicum', g(need.capsicum));
  pushIf('Produce (veg & fruit)', 'Spinach (palak)', g(need.spinach));
  pushIf('Produce (veg & fruit)', 'Methi (fenugreek leaves)', g(need.methi));
  pushIf('Produce (veg & fruit)', 'Pumpkin', g(need.pumpkin));
  pushIf('Produce (veg & fruit)', 'Beetroot', g(need.beetroot));
  pushIf('Produce (veg & fruit)', 'Drumstick', g(need.drumstick));
  pushIf('Produce (veg & fruit)', 'Banana', pcs(need.banana));
  pushIf('Produce (veg & fruit)', 'Apple', pcs(need.apple));
  pushIf('Produce (veg & fruit)', 'Mango (in season)', g(need.mango));
  pushIf('Produce (veg & fruit)', 'Mixed sprouts', g(need.sprouts));

  // Dals & grains
  pushIf('Dals, grains & flours', 'Yellow moong dal', g(need.moong));
  pushIf('Dals, grains & flours', 'Toor (arhar) dal', g(need.toor));
  pushIf('Dals, grains & flours', 'Urad dal', g(need.urad));
  pushIf('Dals, grains & flours', 'Chana dal', g(need.chana_dal));
  pushIf('Dals, grains & flours', 'Masoor dal', g(need.masoor));
  pushIf('Dals, grains & flours', 'Rajma', g(need.rajma));
  pushIf('Dals, grains & flours', 'Kala chana', g(need.kala_chana));
  pushIf('Dals, grains & flours', 'Sattu (roasted chana flour)', g(need.sattu));
  pushIf('Dals, grains & flours', 'Rice', g(need.rice));
  pushIf('Dals, grains & flours', 'Brown basmati rice', g(need.brown_rice));
  pushIf('Dals, grains & flours', 'Rolled oats', g(need.oats));
  pushIf('Dals, grains & flours', 'Ragi flour', g(need.ragi));
  pushIf('Dals, grains & flours', 'Whole-wheat atta', g(need.wheat));
  pushIf('Dals, grains & flours', 'Quinoa', g(need.quinoa));
  pushIf('Dals, grains & flours', 'Rajgira (amaranth)', g(need.rajgira));
  pushIf('Dals, grains & flours', 'Idli batter (store-bought weekday hack)', g(need.idli_batter));
  pushIf('Dals, grains & flours', 'Makhana (foxnuts)', g(need.makhana));

  // Dairy & eggs
  pushIf('Dairy & eggs', 'Milk', L(need.milk_L));
  pushIf('Dairy & eggs', 'Curd (dahi)', need.curd_kg > 0 ? need.curd_kg.toFixed(1) + ' kg' : null);
  if (dietPref === 'nonveg') pushIf('Dairy & eggs', 'Eggs', pcs(need.eggs));

  // Proteins
  if (dietPref === 'nonveg') {
    pushIf('Proteins (chicken / fish / paneer / tofu)', 'Chicken (breast / leg / mince)', g(need.chicken));
    pushIf('Proteins (chicken / fish / paneer / tofu)', 'Fish fillets (surmai / basa / rohu)', g(need.fish));
  }
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Paneer', g(need.paneer));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Tofu (firm)', g(need.tofu));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Soya chunks', g(need.soya_chunks));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Natural peanut butter (no sugar)', g(need.pb));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Almonds', g(need.almonds));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Pumpkin seeds', g(need.pumpkin_seeds));
  pushIf('Proteins (chicken / fish / paneer / tofu)', 'Fresh coconut / grated', g(need.coconut));

  // Drop empty cats
  Object.keys(cats).forEach(k => { if (!cats[k].length) delete cats[k]; });

  // Monthly = weekly × 4 (rough), but pantry stays the same
  const monthly = {};
  Object.entries(cats).forEach(([k, items]) => {
    if (k === 'Spices & Pantry') { monthly[k] = items.map(i => ({ item: i.item, qty: i.monthly || i.qty })); return; }
    monthly[k] = items.map(i => ({ item: i.item, qty: multiplyQty(i.qty, 4) }));
  });
  const weekly = {};
  Object.entries(cats).forEach(([k, items]) => {
    if (k === 'Spices & Pantry') { weekly[k] = items.map(i => ({ item: i.item, qty: i.weekly || 'have' })); return; }
    weekly[k] = items.map(i => ({ item: i.item, qty: i.qty }));
  });

  return { weekly, monthly };
}

function multiplyQty(qty, factor) {
  if (!qty) return qty;
  const num = parseFloat(qty);
  if (isNaN(num)) return qty;
  const unit = qty.replace(/^[\d.]+\s*/, '');
  const newNum = +(num * factor).toFixed(1);
  // Convert g to kg if >= 1000g
  if (unit === 'g' && newNum >= 1000) return (newNum/1000).toFixed(1) + ' kg';
  return newNum + ' ' + unit;
}

window.buildGrocery = buildGrocery;
