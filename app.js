
// --- 1. CONFIGURACIÓN DE SUPABASE ---
const supabaseUrl = 'https://hjovripbyaqdyarmmjsf.supabase.co';
const supabaseKey = 'sb_publishable_7WHUfGyx1ReR5FQmQi4CDg_Y3ID6wqx';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

// --- 2. VARIABLES Y CATEGORÍAS ---
let FOOD_DB = [];
let numMeals = 4;
let mealData = [];
let expandedMeals = {}; // Controla acordeón de Comidas
let expandedCats = {};  // Controla acordeón de Categorías

// Nota: VEGETABLES ha sido eliminado de aquí, se usará un campo de texto libre
const SECTION_CATS = { 
    protein: 'PROTEINS', carbs: 'CARBS', fat: 'FATS', 
    fruits: 'FRUITS', dairy: 'DAIRY', 
    sauces: 'SAUCES', ready_meals: 'READY MEALS' 
};

const EXTRA_CATS = { desserts: 'DESSERTS', snacks: 'SNACKS' };
const ALL_CATS = { ...SECTION_CATS, ...EXTRA_CATS };

const SECTION_COLORS = { 
    protein: '#1A5276', carbs: '#1E6B3A', fat: '#6C3483', 
    fruits: '#D35400', dairy: '#2980B9', 
    sauces: '#E67E22', ready_meals: '#C0392B', desserts: '#8E44AD', snacks: '#F39C12'
};

const SECTION_LABELS = { 
    protein: 'Protein options', carbs: 'Carbs options', fat: 'Fat options', 
    fruits: 'Fruits & Berries', dairy: 'Dairy options', 
    sauces: 'Sauces & Condiments', ready_meals: 'Ready Meals / Quick Prep',
    desserts: 'Desserts & Sweets', snacks: 'Snacks options'
};

const MEAL_COLORS = ['#1A5276', '#1E6B3A', '#B7950B', '#A93226', '#6C3483', '#2C3E50', '#8E44AD'];
const MEAL_LIGHTS = ['#EAF4FB', '#EAF7ED', '#FEFCE8', '#FDF2F1', '#F5EEF8', '#EBEDEF', '#F4ECF7'];

function getMealConfig(n) {
    let config = { names: [], cols: [], dist: [] };
    if (n === 3) {
        config.names = ['Breakfast', 'Lunch', 'Dinner'];
        config.cols = ['breakfast', 'lunch', 'dinner'];
        config.dist = [0.30, 0.40, 0.30]; 
    } else if (n === 4) {
        config.names = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
        config.cols = ['breakfast', 'lunch', 'snack', 'dinner'];
        config.dist = [0.25, 0.35, 0.15, 0.25];
    } else {
        config.names = ['Breakfast', 'Lunch', 'Snack 1', 'Snack 2', 'Dinner'];
        config.cols = ['breakfast', 'lunch', 'snack', 'snack', 'dinner'];
        config.dist = [0.20, 0.30, 0.15, 0.10, 0.25];
    }
    
    config.names.push('💪 PRE-WORKOUT (Extra Table)', '🍮 DESSERTS & EXTRAS (Extra Table)');
    config.cols.push('pre_workout', 'dessert');
    config.dist.push(0, 0); 
    
    return config;
}

// --- 3. BASE DE DATOS ---
async function loadFoodData() {
    try {
        const { data, error } = await supabaseClient.from('foods').select('*');
        if (error) throw error;
        FOOD_DB = data;
        initMealData();
        renderMeals();
    } catch (error) {
        document.getElementById('meals-container').innerHTML = `<div class="alert alert-danger">Error connecting database.</div>`;
    }
}

async function addNewFood() {
    const unitEl = document.getElementById('newUnit');
    const foodData = {
        supermarket: document.getElementById('newSupermarket').value,
        category: document.getElementById('newCategory').value,
        name: document.getElementById('newName').value.toUpperCase().trim(),
        unit: unitEl ? unitEl.value : 'g',
        kcal: parseFloat(document.getElementById('newKcal').value) || 0,
        protein: parseFloat(document.getElementById('newProt').value) || 0,
        carbs: parseFloat(document.getElementById('newCarbs').value) || 0,
        fat: parseFloat(document.getElementById('newFat').value) || 0,
        breakfast: document.getElementById('chkBreakfast').checked ? 'x' : null,
        lunch: document.getElementById('chkLunch').checked ? 'x' : null,
        snack: document.getElementById('chkSnack').checked ? 'x' : null,
        dinner: document.getElementById('chkDinner').checked ? 'x' : null,
        pre_workout: document.getElementById('chkPreWorkout').checked ? 'x' : null,
        dessert: document.getElementById('chkDessert').checked ? 'x' : null
    };

    if (!foodData.name) return alert("Please enter a food name!");

    try {
        const { data, error } = await supabaseClient.from('foods').insert([foodData]).select();
        if (error) throw error;
        FOOD_DB.push(data[0]);
        alert("Food successfully added!");
        
        ['newName','newKcal','newProt','newCarbs','newFat'].forEach(id => document.getElementById(id).value = '');
        ['chkBreakfast','chkLunch','chkSnack','chkDinner','chkPreWorkout','chkDessert'].forEach(id => document.getElementById(id).checked = false);
        new bootstrap.Collapse(document.getElementById('addFoodForm'), { toggle: false }).hide();
    } catch (error) {
        alert("Error saving food.");
    }
}

// --- 4. CALCULADORA MATEMÁTICA ---
function suggestKcal() {
    const gender = document.getElementById('calcGender').value;
    const age = parseFloat(document.getElementById('calcAge').value);
    const weight = parseFloat(document.getElementById('calcWeight').value);
    const height = parseFloat(document.getElementById('calcHeight').value);
    const activity = parseFloat(document.getElementById('calcActivity').value);

    if (age && weight && height) {
        let bmr = (10 * weight) + (6.25 * height) - (5 * age);
        bmr += (gender === 'M') ? 5 : -161;
        const tdee = Math.round(bmr * activity);
        document.getElementById('calcTDEE').value = tdee + " kcal";
    } else {
        document.getElementById('calcTDEE').value = "--- kcal";
    }
}

function applyMacros() {
    const weight = parseFloat(document.getElementById('calcWeight').value);
    let targetKcal = parseFloat(document.getElementById('calcTargetKcal').value);

    if (!weight) return alert("Please enter Client Weight (kg) to calculate macros.");
    
    if (!targetKcal) {
        const tdeeStr = document.getElementById('calcTDEE').value;
        targetKcal = parseInt(tdeeStr);
        if (!targetKcal) return alert("Please enter Coach Target Kcal or fill the physical details for auto-TDEE.");
        document.getElementById('calcTargetKcal').value = targetKcal;
    }

    const protMult = parseFloat(document.getElementById('calcProtMult').value);
    const fatMult = parseFloat(document.getElementById('calcFatMult').value);

    const tProt = Math.round(weight * protMult);
    const tFat = Math.round(weight * fatMult);
    
    let remainingKcal = targetKcal - (tProt * 4) - (tFat * 9);
    
    if (remainingKcal < 0) {
        alert("⚠️ WARNING: Protein and Fat calories exceed the Total Target Kcal! Carbs will be set to 0.");
        remainingKcal = 0;
    }
    
    const tCarbs = Math.round(remainingKcal / 4);

    document.getElementById('tKcal').value = targetKcal;
    document.getElementById('tProt').value = tProt;
    document.getElementById('tFat').value = tFat;
    document.getElementById('tCarbs').value = tCarbs;

    const mConfig = getMealConfig(numMeals);
    for(let i=0; i < mConfig.names.length; i++) {
        mealData[i].kcalTarget = Math.round(targetKcal * mConfig.dist[i]);
        mealData[i].protTarget = Math.round(tProt * mConfig.dist[i]);
        mealData[i].carbsTarget = Math.round(tCarbs * mConfig.dist[i]);
        mealData[i].fatTarget = Math.round(tFat * mConfig.dist[i]);
        expandedMeals[i] = true; // Abrir todo al calcular
    }
    
    renderMeals();
}

function updateMealKcal(mi, value) {
    const newKcal = parseFloat(value) || 0;
    mealData[mi].kcalTarget = newKcal;
    
    const globalKcal = parseFloat(document.getElementById('tKcal').value);
    const globalProt = parseFloat(document.getElementById('tProt').value);
    const globalCarbs = parseFloat(document.getElementById('tCarbs').value);
    const globalFat = parseFloat(document.getElementById('tFat').value);
    
    if (globalKcal && globalProt && globalCarbs && globalFat) {
        const ratio = newKcal / globalKcal;
        mealData[mi].protTarget = Math.round(globalProt * ratio);
        mealData[mi].carbsTarget = Math.round(globalCarbs * ratio);
        mealData[mi].fatTarget = Math.round(globalFat * ratio);
    }
    renderMeals();
}

// --- 5. LÓGICA DE DATOS ---
function getSupermarket() { return document.getElementById('supermarket').value; }
function getDB() { return FOOD_DB.filter(f => f.supermarket === getSupermarket()); }
function findFood(name) { return name ? (getDB().find(f => f.name.trim() === name.trim()) || null) : null; }

function calcMacros(food, qty) {
    if (!food || !qty) return { kcal: 0, protein: 0, fat: 0, carbs: 0 };
    const q = parseFloat(qty) || 0;
    const multiplier = (food.unit && food.unit.toLowerCase().trim() === 'unit') ? q : (q / 100);
    return {
        kcal: Math.round((food.kcal * multiplier) * 10) / 10,
        protein: Math.round((food.protein * multiplier) * 10) / 10,
        fat: Math.round((food.fat * multiplier) * 10) / 10,
        carbs: Math.round((food.carbs * multiplier) * 10) / 10
    };
}

function initMealData() {
    mealData = Array.from({ length: 7 }, () => {
        let md = { kcalTarget: '', protTarget: '', carbsTarget: '', fatTarget: '', vegText: '' }; // vegText añadido para verduras
        Object.keys(ALL_CATS).forEach(k => { md[k] = Array(3).fill(null).map(() => ({ food: '', qty: '' })); });
        return md;
    });
    
    for(let i=0; i<7; i++) {
        expandedMeals[i] = true;
        expandedCats[i] = {};
        // Por defecto, solo abrir Proteins, Carbs y Fats
        Object.keys(ALL_CATS).forEach(k => {
            expandedCats[i][k] = ['protein', 'carbs', 'fat'].includes(k);
        });
    }
}

function setMeals(n) { 
    if(confirm("Changing the number of meals will reset the current food selections. Continue?")) {
        numMeals = parseInt(n); 
        initMealData();
        const targetKcal = parseFloat(document.getElementById('tKcal').value);
        if(targetKcal) applyMacros(); else renderMeals();
    } else {
        document.getElementById('numMeals').value = numMeals;
    }
}

function toggleMeal(mi) { expandedMeals[mi] = !expandedMeals[mi]; renderMeals(); }
function toggleCat(mi, cat) { expandedCats[mi][cat] = !expandedCats[mi][cat]; renderMeals(); }

function isFoodAllowed(f, dbCol, cat) {
    let isAllowed = f[dbCol] && f[dbCol].toString().trim().toLowerCase() === 'x';
    if (['SAUCES', 'FRUITS', 'DESSERTS', 'SNACKS'].includes(cat)) isAllowed = true;
    if (dbCol === 'pre_workout' || dbCol === 'dessert') isAllowed = true; 
    return isAllowed;
}

function handleFoodInput(input) {
    const mi = parseInt(input.dataset.mi), section = input.dataset.section, oi = parseInt(input.dataset.oi);
    const val = input.value.trim().toUpperCase();
    const acEl = document.getElementById(`ac-${mi}-${section}-${oi}`);
    
    mealData[mi][section][oi].food = input.value;
    if (val.length < 2) { acEl.style.display = 'none'; return; }
    
    const cat = ALL_CATS[section];
    const dbCol = getMealConfig(numMeals).cols[mi];
    
    const matches = getDB().filter(f => {
        const isCat = f.category && f.category.trim().toUpperCase() === cat;
        const isName = f.name && f.name.trim().toUpperCase().includes(val);
        return isCat && isName && isFoodAllowed(f, dbCol, cat);
    }).slice(0, 8);
    
    if (!matches.length) { acEl.style.display = 'none'; return; }
    acEl.innerHTML = matches.map(f => `<div class="ac-item" onmousedown="selectFood('${f.name.replace(/'/g, "\\'")}',${mi},'${section}',${oi})">${f.name}</div>`).join('');
    acEl.style.display = 'block';
}

function suggestEquivalents(foodName, qty, section, mi, oi) {
    const sourceFood = findFood(foodName);
    if (!sourceFood || !qty) return;
    
    const q = parseFloat(qty);
    const multiplier = (sourceFood.unit && sourceFood.unit.toLowerCase() === 'unit') ? q : (q / 100);
    const targetKcal = sourceFood.kcal * multiplier;
    
    const cat = ALL_CATS[section];
    const dbCol = getMealConfig(numMeals).cols[mi];
    
    const candidates = getDB().filter(f => {
        const isCat = f.category && f.category.trim().toUpperCase() === cat;
        return isCat && f.name !== foodName && f.kcal > 0 && isFoodAllowed(f, dbCol, cat);
    });
    
    const ranked = candidates.map(f => {
        const fIsUnit = f.unit && f.unit.toLowerCase() === 'unit';
        let sq = fIsUnit ? Math.round(targetKcal / f.kcal) : Math.round((targetKcal / f.kcal) * 100);
        if (sq === 0 && fIsUnit) sq = 1;
        const fMultiplier = fIsUnit ? sq : (sq / 100);
        return { food: f, qty: sq, diff: Math.abs((f.kcal * fMultiplier) - targetKcal) };
    }).sort((a, b) => a.diff - b.diff).slice(0, 3);
    
    let filled = 0;
    for (let i = 0; i < 3; i++) {
        if (i === oi) continue;
        if (filled < ranked.length) {
            mealData[mi][section][i] = { food: ranked[filled].food.name, qty: ranked[filled].qty };
            filled++;
        }
    }
    renderMeals();
}

function selectFood(name, mi, section, oi) { mealData[mi][section][oi].food = name; renderMeals(); }
function hideAC(input) { setTimeout(() => { const ac = document.getElementById(`ac-${input.dataset.mi}-${input.dataset.section}-${input.dataset.oi}`); if (ac) ac.style.display = 'none'; }, 200); }

// --- 6. RENDERIZADO VISUAL ---
function renderMeals() {
    const container = document.getElementById('meals-container');
    const mConfig = getMealConfig(numMeals);
    const totalMealsToRender = mConfig.names.length;
    let html = '';
    
    for (let mi = 0; mi < totalMealsToRender; mi++) {
        const mc = MEAL_COLORS[mi], ml = MEAL_LIGHTS[mi], md = mealData[mi];
        const isExtraTable = (mi >= numMeals);
        const isExpandedMeal = expandedMeals[mi];
        
        let catsToRender = SECTION_CATS;
        if (mConfig.cols[mi] === 'dessert') catsToRender = { desserts: 'DESSERTS', snacks: 'SNACKS', ...SECTION_CATS };
        if (mConfig.cols[mi] === 'pre_workout') catsToRender = { snacks: 'SNACKS', ...SECTION_CATS };
        
        html += `<div class="meal-block ${isExtraTable ? 'border border-dark border-2 mt-5' : ''}" id="meal-block-${mi}">
            
            <div class="meal-header" style="background:${mc}" onclick="toggleMeal(${mi})">
                <h5 class="mb-0 fw-bold">
                    <span class="print-hide" style="font-size:0.8em; margin-right:8px; opacity:0.8;">${isExpandedMeal ? '▼' : '▶'}</span>
                    ${mConfig.names[mi]}
                </h5>
                ${!isExtraTable ? `
                <div class="d-flex align-items-center gap-2" onclick="event.stopPropagation()">
                    <label class="small text-white-50 fw-bold text-uppercase mb-0 print-hide">Meal Kcal Target</label>
                    <input type="number" class="form-control form-control-sm text-center border-0 fw-bold" style="width:70px; background:rgba(255,255,255,0.2); color:white;" value="${md.kcalTarget}" onchange="updateMealKcal(${mi}, this.value)">
                </div>` : ''}
            </div>
            
            <div style="display: ${isExpandedMeal ? 'block' : 'none'};" class="meal-body-wrap">`;
            
        let mealSumKcal = 0, mealSumProt = 0, mealSumCarbs = 0, mealSumFat = 0;

        Object.keys(catsToRender).forEach(section => {
            const sc = SECTION_COLORS[section];
            const isCatExpanded = expandedCats[mi][section];
            
            html += `<div id="meal-section-${mi}-${section}">
                <div class="bg-light p-1 border-bottom border-top d-flex justify-content-between align-items-center cat-header" onclick="toggleCat(${mi}, '${section}')">
                    <span class="section-badge shadow-sm" style="background:${sc}">${SECTION_LABELS[section]}</span>
                    <span class="text-muted small pe-2 print-hide">${isCatExpanded ? '▼' : '▶'}</span>
                </div>
                <div class="table-responsive" style="display: ${isCatExpanded ? 'block' : 'none'};">
                    <table class="table table-borderless table-sm mb-0 align-middle">
                        <thead style="background: #fafafa; border-bottom: 1px solid #eee;">
                            <tr class="text-center table-custom">
                                <th style="width: 5%">Opt</th>
                                <th style="width: 35%" class="text-start">Food Selection</th>
                                <th style="width: 10%">Qty</th>
                                <th style="width: 10%; color:var(--brand-orange)">Kcal</th>
                                <th style="width: 10%; color:var(--brand-blue)">Prot</th>
                                <th style="width: 10%; color:var(--brand-green)">Carbs</th>
                                <th style="width: 10%; color:var(--brand-purple)">Fat</th>
                                <th style="width: 10%" class="print-hide">Tools</th>
                            </tr>
                        </thead>
                        <tbody>`;
            
            let optAMacros = (md[section][0] && md[section][0].food && md[section][0].qty) ? calcMacros(findFood(md[section][0].food), md[section][0].qty) : null;
                    
            md[section].forEach((opt, oi) => {
                const food = findFood(opt.food), macros = food ? calcMacros(food, opt.qty) : null;
                const bg = oi % 2 === 0 ? 'bg-white' : 'bg-light';
                const qtyPlaceholder = food && food.unit && food.unit.toLowerCase() === 'unit' ? 'uds' : 'g';
                let isKcalWarning = (oi > 0 && macros && optAMacros && Math.abs(macros.kcal - optAMacros.kcal) > 50);
                const kcalColor = isKcalWarning ? '#ff9800' : 'var(--brand-orange)';
                
                html += `<tr class="${bg} text-center" style="font-size: 0.85rem;" id="meal-row-${mi}-${section}-${oi}">
                    <td><span class="opt-label-circle shadow-sm" style="background:${sc}">${String.fromCharCode(65 + oi)}</span></td>
                    <td class="text-start">
                        <div class="food-wrap">
                            <input class="form-control form-control-sm fw-bold" placeholder="Search ${SECTION_LABELS[section]}..." value="${opt.food.replace(/"/g, '&quot;')}" data-mi="${mi}" data-section="${section}" data-oi="${oi}" oninput="handleFoodInput(this)" onblur="hideAC(this)">
                            <div class="autocomplete" id="ac-${mi}-${section}-${oi}" style="display:none"></div>
                        </div>
                    </td>
                    <td><input class="form-control form-control-sm text-center fw-bold" type="number" placeholder="${qtyPlaceholder}" value="${opt.qty}" onchange="mealData[${mi}]['${section}'][${oi}].qty=this.value;renderMeals()"></td>
                    <td class="fw-bold" style="color:${macros ? kcalColor : '#ccc'};">${macros ? macros.kcal + (isKcalWarning ? ' ⚠️' : '') : '—'}</td>
                    <td class="fw-bold" style="color:${macros ? 'var(--brand-blue)' : '#ccc'}">${macros ? macros.protein : '—'}</td>
                    <td class="fw-bold" style="color:${macros ? 'var(--brand-green)' : '#ccc'}">${macros ? macros.carbs : '—'}</td>
                    <td class="fw-bold" style="color:${macros ? 'var(--brand-purple)' : '#ccc'}">${macros ? macros.fat : '—'}</td>
                    <td class="print-hide">${oi === 0 && opt.food && opt.qty ? `<button class="btn-autofill" onclick="suggestEquivalents('${opt.food.replace(/'/g, "\\'")}', '${opt.qty}', '${section}', ${mi}, ${oi})">Auto-fill</button>` : ''}</td>
                </tr>`;
            });
            
            const filled = md[section].filter(o => findFood(o.food) && o.qty);
            
            if(filled.length > 0) {
                const aK = filled.map(o => calcMacros(findFood(o.food), o.qty).kcal).reduce((a,b)=>a+b,0)/filled.length;
                const aP = filled.map(o => calcMacros(findFood(o.food), o.qty).protein).reduce((a,b)=>a+b,0)/filled.length;
                const aC = filled.map(o => calcMacros(findFood(o.food), o.qty).carbs).reduce((a,b)=>a+b,0)/filled.length;
                const aF = filled.map(o => calcMacros(findFood(o.food), o.qty).fat).reduce((a,b)=>a+b,0)/filled.length;
                
                mealSumKcal += aK; mealSumProt += aP; mealSumCarbs += aC; mealSumFat += aF;

                html += `<tr style="background:${ml}; font-size: 0.8rem;" class="text-center border-top">
                        <td></td><td class="text-end text-muted fst-italic pe-3">Avg per option &rarr;</td><td></td>
                        <td class="fw-bold" style="color:var(--brand-orange)">${aK.toFixed(1)}</td>
                        <td class="fw-bold" style="color:var(--brand-blue)">${aP.toFixed(1)}</td>
                        <td class="fw-bold" style="color:var(--brand-green)">${aC.toFixed(1)}</td>
                        <td class="fw-bold" style="color:var(--brand-purple)">${aF.toFixed(1)}</td>
                        <td class="print-hide"></td>
                    </tr>`;
            }
            html += `</tbody></table></div></div>`;
        });

        // CAJA DE TEXTO LIBRE PARA VERDURAS (Solo en comidas principales)
        if (!isExtraTable) {
            html += `
            <div class="p-2 border-top bg-white d-flex align-items-center gap-2" id="veg-block-${mi}">
                <label class="small fw-bold mb-0" style="color:#27AE60; white-space:nowrap;">🥦 Veggies Portion:</label>
                <input type="text" class="form-control form-control-sm border-0" style="background:#f9f9f9;" placeholder="e.g. 150g Mixed veggies, big side salad..." value="${md.vegText || ''}" onchange="mealData[${mi}].vegText=this.value">
            </div>`;
        }

        // BARRA DE PROGRESO DE LA COMIDA (Oculta en el PDF)
        if (!isExtraTable && md.kcalTarget) {
            const remK = md.kcalTarget ? Math.round(md.kcalTarget - mealSumKcal) : null;
            const remP = md.protTarget ? +(md.protTarget - mealSumProt).toFixed(1) : null;
            const remC = md.carbsTarget ? +(md.carbsTarget - mealSumCarbs).toFixed(1) : null;
            const remF = md.fatTarget ? +(md.fatTarget - mealSumFat).toFixed(1) : null;

            const cC = val => val === null ? 'text-muted' : (val > 0 ? 'text-danger fw-bold' : 'text-success fw-bold');
            const fD = (val, unit = '') => val === null ? '—' : (val > 0 ? '+' : '') + val + unit;

            html += `
            <div class="p-3 border-top d-flex justify-content-between align-items-center print-hide" style="background-color: #f8f9fa; font-size: 0.9rem;">
                <div>
                    <strong>Meal Total:</strong> 
                    <span class="ms-2 fw-bold" style="color:var(--brand-orange)">${Math.round(mealSumKcal)} kcal</span>
                    <span class="ms-2" style="color:var(--brand-blue)">${mealSumProt.toFixed(1)}g P</span>
                    <span class="ms-2" style="color:var(--brand-green)">${mealSumCarbs.toFixed(1)}g C</span>
                    <span class="ms-2" style="color:var(--brand-purple)">${mealSumFat.toFixed(1)}g F</span>
                </div>
                <div class="text-end px-3 py-1 rounded" style="background-color: #fff; border: 1px dashed #ccc;">
                    <strong>Remaining:</strong> 
                    <span class="ms-2 ${cC(remK)}">${fD(remK, ' kcal')}</span>
                    <span class="ms-2 ${cC(remP)}">${fD(remP, 'g')} P</span>
                    <span class="ms-2 ${cC(remC)}">${fD(remC, 'g')} C</span>
                    <span class="ms-2 ${cC(remF)}">${fD(remF, 'g')} F</span>
                </div>
            </div>`;
        }
        html += `</div></div>`; // Cierra wrap y block
    }
    container.innerHTML = html;
    updateSummary();
}

function updateSummary() {
    let rows = '', totalK = 0, totalP = 0, totalC = 0, totalF = 0, count = 0;
    const mConfig = getMealConfig(numMeals);
    
    for (let mi = 0; mi < mConfig.names.length; mi++) {
        const md = mealData[mi];
        let catsToRender = SECTION_CATS;
        if (mConfig.cols[mi] === 'dessert') catsToRender = { desserts: 'DESSERTS', snacks: 'SNACKS', ...SECTION_CATS };
        if (mConfig.cols[mi] === 'pre_workout') catsToRender = { snacks: 'SNACKS', ...SECTION_CATS };

        const allOpts = Object.keys(catsToRender).flatMap(s => md[s]);
        const filled = allOpts.filter(o => findFood(o.food) && o.qty);
        if (!filled.length) continue;
        
        const sumAvg = (metric) => Object.keys(catsToRender).reduce((total, sec) => {
            const secFilled = md[sec].filter(o => findFood(o.food) && o.qty);
            if(!secFilled.length) return total;
            return total + (secFilled.reduce((s, o) => s + calcMacros(findFood(o.food), o.qty)[metric], 0) / secFilled.length);
        }, 0);

        const aK = sumAvg('kcal'), aP = sumAvg('protein'), aC = sumAvg('carbs'), aF = sumAvg('fat');
        totalK += aK; totalP += aP; totalC += aC; totalF += aF; count++;
        
        rows += `<tr>
            <td class="fw-bold" style="color:${MEAL_COLORS[mi] || '#000'}">${mConfig.names[mi]}</td>
            <td class="fw-bold" style="color:var(--brand-orange)">${Math.round(aK)}</td>
            <td style="color:var(--brand-blue)">${aP.toFixed(1)}g</td>
            <td style="color:var(--brand-green)">${aC.toFixed(1)}g</td>
            <td style="color:var(--brand-purple)">${aF.toFixed(1)}g</td>
        </tr>`;
    }
    
    if (!count) { document.getElementById('daily-summary').innerHTML = ''; return; }
    
    document.getElementById('daily-summary').innerHTML = `<div class="summary-card">
        <h5 class="fw-bold mb-3">Daily Summary</h5>
        <div class="table-responsive">
            <table class="table table-sm text-center align-middle mb-0">
                <thead><tr class="table-custom"><th class="text-start">Meal</th><th style="color:var(--brand-orange)">Kcal</th><th style="color:var(--brand-blue)">Protein</th><th style="color:var(--brand-green)">Carbs</th><th style="color:var(--brand-purple)">Fat</th></tr></thead>
                <tbody style="font-size: 0.9rem;">
                    ${rows}
                    <tr class="table-light border-top">
                        <td class="fw-bold text-start">Current Plan Total</td>
                        <td class="fw-bold fs-6" style="color:var(--brand-orange)">${Math.round(totalK)}</td>
                        <td class="fw-bold fs-6">${totalP.toFixed(1)}g</td>
                        <td class="fw-bold fs-6">${totalC.toFixed(1)}g</td>
                        <td class="fw-bold fs-6">${totalF.toFixed(1)}g</td>
                    </tr>
                </tbody>
            </table>
        </div>
    </div>`;
}

// --- 7. EXPORTACIÓN A PDF (INTELIGENTE) ---
function exportPDF() {
    // 1. Rellenar cabecera PDF con los datos del formulario
    document.getElementById('pdfName').innerText = document.getElementById('cName').value || '-';
    const goalEl = document.getElementById('cGoal');
    document.getElementById('pdfGoal').innerText = goalEl.options[goalEl.selectedIndex].text;
    const actEl = document.getElementById('calcActivity');
    document.getElementById('pdfActivity').innerText = actEl.options[actEl.selectedIndex].text;
    
    const w = document.getElementById('calcWeight').value;
    const h = document.getElementById('calcHeight').value;
    const a = document.getElementById('calcAge').value;
    const g = document.getElementById('calcGender').value;
    document.getElementById('pdfStats').innerText = `${w ? w+'kg' : '-'} / ${h ? h+'cm' : '-'} / ${a ? a+'yo' : '-'} (${g})`;
    
    document.getElementById('pdfKcal').innerText = document.getElementById('tKcal').value || '0';
    document.getElementById('pdfProt').innerText = document.getElementById('tProt').value || '0';
    document.getElementById('pdfCarbs').innerText = document.getElementById('tCarbs').value || '0';
    document.getElementById('pdfFat').innerText = document.getElementById('tFat').value || '0';

    // 2. Desplegar temporalmente todo para imprimir
    const originalExpandedMeals = { ...expandedMeals };
    const originalExpandedCats = JSON.parse(JSON.stringify(expandedCats)); 
    const mConfig = getMealConfig(numMeals);
    
    for(let i=0; i < mConfig.names.length; i++) {
        expandedMeals[i] = true;
        Object.keys(ALL_CATS).forEach(k => expandedCats[i][k] = true);
    }
    renderMeals(); 
    
    // 3. Ocultar lo que esté vacío
    setTimeout(() => {
        for(let mi = 0; mi < mConfig.names.length; mi++) {
            const md = mealData[mi];
            let catsToRender = SECTION_CATS;
            if (mConfig.cols[mi] === 'dessert') catsToRender = { desserts: 'DESSERTS', snacks: 'SNACKS', ...SECTION_CATS };
            if (mConfig.cols[mi] === 'pre_workout') catsToRender = { snacks: 'SNACKS', ...SECTION_CATS };
            
            let mealHasData = false;

            // Ocultar categorías o filas vacías
            Object.keys(catsToRender).forEach(section => {
                const sectionData = md[section];
                const filledRows = sectionData.filter(o => findFood(o.food) && o.qty);
                const sectionEl = document.getElementById(`meal-section-${mi}-${section}`);
                
                if (filledRows.length === 0) {
                    if(sectionEl) sectionEl.classList.add('d-print-none');
                } else {
                    mealHasData = true;
                    sectionData.forEach((opt, oi) => {
                        const rowEl = document.getElementById(`meal-row-${mi}-${section}-${oi}`);
                        if(rowEl && (!findFood(opt.food) || !opt.qty)) rowEl.classList.add('d-print-none');
                    });
                }
            });
            
            // Ocultar caja de Verduras si está vacía
            const vegBlockEl = document.getElementById(`veg-block-${mi}`);
            if (vegBlockEl) {
                if (!md.vegText || md.vegText.trim() === '') vegBlockEl.classList.add('d-print-none');
                else mealHasData = true;
            }

            // Ocultar comida entera si no tiene nada
            const mealBlockEl = document.getElementById(`meal-block-${mi}`);
            if (!mealHasData && mealBlockEl) mealBlockEl.classList.add('d-print-none');
        }
        
        // 4. Imprimir
        window.print();
        
        // 5. Restaurar acordeones
        setTimeout(() => {
            document.querySelectorAll('.d-print-none').forEach(el => el.classList.remove('d-print-none'));
            expandedMeals = originalExpandedMeals;
            expandedCats = originalExpandedCats;
            renderMeals();
        }, 500);
        
    }, 100);
}

loadFoodData();