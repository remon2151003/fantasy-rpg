/* 初期データ */
const initial={
level:1,xp:0,hp:100,maxHp:100,baseAtk:8,baseDef:2,gold:30,kills:0,
consumables:{healingPotion:2},
mats:{'スライムゼリー':0,'ゴブリンの牙':0,'魔獣の毛皮':0,'木の棒':0,'小さな針':0,'石':0,'鉄鉱石':0,'金鉱石':0,'ダイヤモンド':0,'薬草':0},
gear:[{name:'木の剣',rarity:'Common',slot:'weapon',atk:2,def:0,desc:'冒険者の初期装備',enhanceMaterial:'木の棒'}],
equipment:{weapon:0,subweapon:null,armor:null},equipmentLevels:{},rainbowArmorGuardUsed:false,permanentAtkBonus:0,poisonTurns:0
};
const slotNames={weapon:'武器',subweapon:'サブ武器',armor:'防具'};
function load(){try{return JSON.parse(localStorage.getItem('ffrpg_save'));}catch(e){console.warn('セーブデータを読み込めませんでした',e);return null;}}
function save(){
  try{
    state.activeEnemy=enemy?{...enemy}:null;
    state.currentArea=currentArea;
    state.combatStarted=combatStarted;

    // 端末内に保存
    localStorage.setItem('ffrpg_save',JSON.stringify(state));

    // Supabaseにも保存
    if(typeof window.cloudSave === 'function'){
      window.cloudSave(state);
    }

  }catch(e){
    console.warn('セーブに失敗しました',e);
  }
}
function inferSlot(gear){
if(gear.slot&&slotNames[gear.slot])return gear.slot;
const name=gear.name||'';
if(name.includes('胸当て')||name.includes('鎧')||name.includes('防具')||name.includes('アーマー'))return 'armor';
if(name.includes('盾')||name.includes('短剣')||name.includes('矢')||name.includes('魔導書')||name.includes('サブ')||name.includes('虹玉'))return 'subweapon';
return 'weapon';
}
function getGearMaterial(gear){
if(gear.enhanceMaterial)return gear.enhanceMaterial;
const name=gear.name||'';
if(name.includes('ダイヤ')||name.includes('虹霓')||name.includes('レインボー')||name.includes('虹玉'))return 'ダイヤモンド';
if(name.includes('金'))return '金鉱石';
if(name.includes('鉄'))return '鉄鉱石';
if(name.includes('石'))return '石';
if(name.includes('胸当て'))return '魔獣の毛皮';
return '石';
}
function createState(){
const old=load();if(!old)return structuredClone(initial);
const data={...structuredClone(initial),...old};
data.mats={...initial.mats,...(old.mats||{})};data.consumables={...initial.consumables,...(old.consumables||{})};data.equipmentLevels={...(old.equipmentLevels||{})};data.permanentAtkBonus=Math.max(0,Number(old.permanentAtkBonus)||0);data.poisonTurns=Math.max(0,Number(old.poisonTurns)||0);
data.activeEnemy=old.activeEnemy&&typeof old.activeEnemy==='object'?{...old.activeEnemy,name:old.activeEnemy.name==='フォレストウルフ'?'ワイルドウルフ':old.activeEnemy.name}:null;data.currentArea=old.currentArea==='mine'?'mine':'grassland';data.combatStarted=!!old.combatStarted;data.rainbowArmorGuardUsed=!!old.rainbowArmorGuardUsed;
if(old.consumables?.healingPotion===undefined&&old.potions!==undefined)data.consumables.healingPotion=old.potions;
delete data.potions;
data.gear=Array.isArray(old.gear)&&old.gear.length?old.gear.map(g=>({...g,slot:inferSlot(g)})):structuredClone(initial.gear);
data.gear.forEach(gear=>{gear.enhanceMaterial=gear.name==='木の剣'?'木の棒':getGearMaterial(gear);});
const oldWeapon=Number.isInteger(old.weapon)?old.weapon:0;const oldEquipment=old.equipment||{};
data.equipment={weapon:Number.isInteger(oldEquipment.weapon)?oldEquipment.weapon:oldWeapon,subweapon:Number.isInteger(oldEquipment.subweapon)?oldEquipment.subweapon:null,armor:Number.isInteger(oldEquipment.armor)?oldEquipment.armor:null};
for(const slot of Object.keys(slotNames)){const index=data.equipment[slot];if(index!==null&&(!data.gear[index]||data.gear[index].slot!==slot)){data.equipment[slot]=data.gear.findIndex(g=>g.slot===slot);if(data.equipment[slot]<0)data.equipment[slot]=null;}}
if(data.equipment.weapon===null){data.gear.push({...initial.gear[0]});data.equipment.weapon=data.gear.length-1;}
data.level=Math.max(1,Number(data.level)||1);data.xp=Math.max(0,Number(data.xp)||0);data.maxHp=Math.max(1,Number(data.maxHp)||100);data.hp=Math.max(0,Math.min(Number(data.hp)||0,data.maxHp));data.gold=Math.max(0,Number(data.gold)||0);data.kills=Math.max(0,Number(data.kills)||0);
return data;
}
let state=createState();
const consumableData={healingPotion:{name:'回復薬',emoji:'🧪',desc:'HPを35回復する',effect:'heal',value:35},gentleJelly:{name:'優しい味のゼリー',emoji:'🍮',desc:'使用時、50%の確率で攻撃力が永続的に+1。外れても消費される。',effect:'permanentAtk',value:1}};
const enemies=[
{name:'スライム',emoji:'🟢',desc:'ぷるぷるした小さな魔物',area:'grassland',hp:24,atk:5,xp:12,gold:5,drop:'スライムゼリー',chance:3,herbChance:.3},
{name:'ゴブリン',emoji:'👺',desc:'小ずるい森の魔物',area:'grassland',hp:38,atk:8,xp:19,gold:9,drop:'ゴブリンの牙',chance:.3,herbChance:.3},
{name:'ワイルドウルフ',emoji:'🐺',desc:'素早い森の狩人',area:'grassland',hp:68,atk:10,xp:28,gold:13,drop:'魔獣の毛皮',chance:.3,herbChance:.3},
{name:'トレント',emoji:'🌳',desc:'森に根を張る木の魔物',area:'grassland',hp:49,atk:9,xp:24,gold:11,drop:'木の棒',chance:.3,herbChance:.3},
{name:'スピアー',emoji:'🐝',desc:'毒針を持つ危険な魔物',area:'grassland',hp:71,atk:11,xp:34,gold:18,drop:'小さな針',chance:.3,herbChance:.3},
{name:'石ゴーレム',emoji:'🪨',desc:'鉱脈の浅い場所を守る石の巨人',area:'mine',hp:120,atk:16,xp:50,gold:30,drop:'石',chance:.3,herbChance:.3},
{name:'鉄ゴーレム',emoji:'⚙️',desc:'硬い鉄の体を持つゴーレム',area:'mine',hp:190,atk:23,xp:75,gold:45,drop:'鉄鉱石',chance:.3,herbChance:.3},
{name:'金ゴーレム',emoji:'🟡',desc:'黄金に輝く希少なゴーレム',area:'mine',hp:280,atk:31,xp:110,gold:80,drop:'金鉱石',chance:.3,herbChance:.3},
{name:'ダイヤゴーレム',emoji:'💎',desc:'ダイヤモンドの結晶で覆われた強敵',area:'mine',hp:420,atk:42,xp:170,gold:130,drop:'ダイヤモンド',chance:.3,herbChance:.3},
{name:'レインボーゴーレム',emoji:'🌈',desc:'七色に輝く伝説のゴーレム。非常に珍しい存在',area:'mine',hp:700,atk:55,xp:350,gold:500,rainbow:true,herbChance:.5}
];
const mapAreas={grassland:{name:'はじまりの草原',title:'🌿 はじまりの草原',description:'スライムやゴブリン、ワイルドウルフ、トレント、スピアーを討伐しよう。'},mine:{name:'古代の鉱脈',title:'⛏️ 古代の鉱脈',description:'石・鉄・金・ダイヤのゴーレムが鉱脈を守っている。'}};
let enemy=state.activeEnemy&&state.activeEnemy.currentHp>0?{...state.activeEnemy}:null,turnLocked=false,currentArea=state.currentArea||'grassland',combatStarted=!!state.combatStarted,battleConsumablesOpen=false,logs=[{type:'normal',text:'草原の風が吹いている……冒険を始めよう！'}],cooldownTimer=null,cooldownInterval=null,cooldownEndsAt=0,inventoryFilter='all',craftFilter='weapon';
const recipes=[
{name:'木の剣',slot:'weapon',rarity:'Common',atk:3,def:0,enhanceMaterial:'木の棒',cost:{'木の棒':3},desc:'木の棒を削って作った剣'},
{name:'木の短剣',slot:'subweapon',rarity:'Common',atk:2,def:0,enhanceMaterial:'木の棒',cost:{'木の棒':2},desc:'木の棒から作った軽い短剣'},
{name:'とげこんぼう',slot:'weapon',rarity:'Uncommon',atk:9,def:0,enhanceMaterial:'木の棒',cost:{'木の棒':3,'小さな針':4},desc:'鋭い針を埋め込んだ棍棒。攻撃時15%で敵を1ターン毒にする。',skill:{type:'poison',chance:.15,turns:1}},
{name:'石の剣',slot:'weapon',rarity:'Common',atk:5,def:0,enhanceMaterial:'石',cost:{'石':5,'木の棒':3},desc:'石を削って作った剣'},
{name:'石の短剣',slot:'subweapon',rarity:'Common',atk:3,def:0,enhanceMaterial:'石',cost:{'石':4,'木の棒':2},desc:'石製の軽い短剣'},
{name:'石の盾',slot:'subweapon',rarity:'Common',atk:0,def:4,enhanceMaterial:'石',cost:{'石':6},desc:'石を加工して作った盾'},
{name:'鉄の剣',slot:'weapon',rarity:'Uncommon',atk:10,def:0,enhanceMaterial:'鉄鉱石',cost:{'鉄鉱石':5,'石':3,'木の棒':3},desc:'扱いやすい鉄製の剣'},
{name:'鉄の短剣',slot:'subweapon',rarity:'Uncommon',atk:6,def:0,enhanceMaterial:'鉄鉱石',cost:{'鉄鉱石':4,'木の棒':2},desc:'鉄製の軽量な短剣'},
{name:'鉄の盾',slot:'subweapon',rarity:'Uncommon',atk:0,def:8,enhanceMaterial:'鉄鉱石',cost:{'鉄鉱石':6,'石':2},desc:'頑丈な鉄製の盾'},
{name:'金の剣',slot:'weapon',rarity:'Rare',atk:17,def:0,enhanceMaterial:'金鉱石',cost:{'金鉱石':5,'鉄鉱石':3,'木の棒':3},desc:'黄金で作られた高級な剣'},
{name:'金の短剣',slot:'subweapon',rarity:'Rare',atk:10,def:0,enhanceMaterial:'金鉱石',cost:{'金鉱石':4,'木の棒':2},desc:'黄金で作られた短剣'},
{name:'金の盾',slot:'subweapon',rarity:'Rare',atk:0,def:14,enhanceMaterial:'金鉱石',cost:{'金鉱石':6,'鉄鉱石':2},desc:'黄金で作られた美しい盾'},
{name:'ダイヤの剣',slot:'weapon',rarity:'Epic',atk:28,def:0,enhanceMaterial:'ダイヤモンド',cost:{'ダイヤモンド':5,'金鉱石':3,'木の棒':3},desc:'ダイヤモンドの輝きを宿した剣'},
{name:'ダイヤの短剣',slot:'subweapon',rarity:'Epic',atk:17,def:0,enhanceMaterial:'ダイヤモンド',cost:{'ダイヤモンド':4,'木の棒':2},desc:'鋭いダイヤモンド製の短剣'},
{name:'ダイヤの盾',slot:'subweapon',rarity:'Epic',atk:0,def:22,enhanceMaterial:'ダイヤモンド',cost:{'ダイヤモンド':6,'金鉱石':2},desc:'強固なダイヤモンドの盾'},
{name:'獣皮の胸当て',slot:'armor',rarity:'Rare',atk:0,def:6,enhanceMaterial:'魔獣の毛皮',cost:{'魔獣の毛皮':3,'ゴブリンの牙':2},desc:'森の獣皮をなめした防具'}
];
const consumableRecipes=[{id:'healingPotion',name:'回復薬',emoji:'🧪',desc:'HPを35回復する消耗品',cost:{'薬草':3},amount:1},{id:'gentleJelly',name:'優しい味のゼリー',emoji:'🍮',desc:'使用時50%で攻撃力が永続的に+1（外れても消費）',cost:{'スライムゼリー':6},amount:1}];
const enhancementCosts=[{gold:100,material:2},{gold:200,material:3},{gold:300,material:4},{gold:500,material:5},{gold:800,material:6},{gold:1000,material:7},{gold:1500,material:8},{gold:2000,material:9},{gold:3000,material:10},{gold:5000,material:15}];
const enhancementRates=[100,100,100,90,80,75,65,50,40,30];

function getEnhancementLevel(gear){
    if(!gear)return 0;
    state.equipmentLevels??={};
    return Number(state.equipmentLevels[gear.name])||0;
}

/* 強化によって増えた攻撃力・防御力 */
function getEnhancementBonus(gear){
    if(!gear)return {atk:0,def:0};

    state.equipmentEnhancementStats??={};

    const name=gear.name;
    const level=getEnhancementLevel(gear);
    let stats=state.equipmentEnhancementStats[name];

    // 古いセーブデータの強化分を引き継ぐ
    if(!stats){
        const slot=gear.slot||inferSlot(gear);

        stats={
            atk:slot==='weapon'||slot==='subweapon'?level*2:0,
            def:slot==='armor'?level*2:0
        };

        state.equipmentEnhancementStats[name]=stats;
    }

    return {
        atk:Number(stats.atk)||0,
        def:Number(stats.def)||0
    };
}
/* 装備強化 */
function enhanceGear(gear){
    if(!gear){
        log('強化する装備を選択してください！');
        return;
    }

    const level=getEnhancementLevel(gear);

    if(level>=10){
        log('この装備は最大まで強化されています！');
        return;
    }

    const cost=enhancementCosts[level];
    const rate=enhancementRates[level];
    const material=getGearMaterial(gear);

    if(state.gold<cost.gold){
        log('ゴールドが足りません！');
        return;
    }

    if((state.mats[material]||0)<cost.material){
        log(material+'が足りません！');
        return;
    }

    state.gold-=cost.gold;
    state.mats[material]-=cost.material;

    const success=Math.random()*100<rate;

    if(success){
        // 強化レベルを上げる
        state.equipmentLevels[gear.name]=level+1;

        // 強化ボーナスを取得
        const bonus=Math.floor(Math.random()*3)+1;

        state.equipmentEnhancementStats??={};

        const stats=getEnhancementBonus(gear);
        const slot=gear.slot||inferSlot(gear);

        if(slot==='weapon'||slot==='subweapon'){
            stats.atk+=bonus;

            log(
                '✨ '+gear.name+'の強化に成功！ '+
                '攻撃力が+'+bonus+'上昇した！'
            );
        }else if(slot==='armor'){
            stats.def+=bonus;

            log(
                '✨ '+gear.name+'の強化に成功！ '+
                '防御力が+'+bonus+'上昇した！'
            );
        }

        state.equipmentEnhancementStats[gear.name]=stats;

    }else{
        log(
            '💥 '+gear.name+
            'の強化に失敗……素材とゴールドを失った。'
        );
    }

    save();
    render();
}

function renderEnhancement(){
const area=document.getElementById('enhancementArea');if(!area)return;
const slots=['weapon','subweapon','armor'];
area.innerHTML=slots.map(slot=>{
const gear=equippedGear(slot);if(!gear)return `<div class="enhance-box"><p>${slotNames[slot]}：装備なし</p></div>`;
const level=getEnhancementLevel(gear);
if(level>=10)return `<div class="enhance-box"><h3>${gear.name} +${level}</h3><p>🎉 最大強化済み！</p><p>この装備はこれ以上強化できません。</p></div>`;
const cost=enhancementCosts[level],rate=enhancementRates[level],material=getGearMaterial(gear),owned=state.mats[material]||0;
return `<div class="enhance-box"><h3>${gear.name} +${level}</h3><p>現在の強化レベル：+${level}</p><p>次の強化：+${level+1}</p><p>成功確率：<span class="enhance-rate">${rate}%</span></p><p>必要ゴールド：${cost.gold} G（所持 ${state.gold} G）</p><p>必要素材：${material} × ${cost.material}（所持 ${owned}個）</p><p>成功すると攻撃力または防御力が+1〜3上昇するよ。</p><button onclick="enhanceGearBySlot('${slot}')" ${state.gold<cost.gold||owned<cost.material?'disabled':''}>⚒️ 強化する</button></div>`;
}).join('');
}
function enhanceGearBySlot(slot){enhanceGear(equippedGear(slot));}
function equippedGear(slot){const index=state.equipment[slot];return index===null?null:state.gear[index]||null;}
function totalAtk(){
    let value=(state.baseAtk||0)+(state.permanentAtkBonus||0);

    const weapon=equippedGear('weapon');
    const subweapon=equippedGear('subweapon');

    if(weapon){
        value+=weapon.atk||0;
        value+=getEnhancementBonus(weapon).atk;
    }

    if(subweapon){
        value+=subweapon.atk||0;
        value+=getEnhancementBonus(subweapon).atk;
    }

    return value;
}
function totalDef(){
    let value=state.baseDef||0;

    const armor=equippedGear('armor');
    const subweapon=equippedGear('subweapon');

    if(armor){
        value+=armor.def||0;
        value+=getEnhancementBonus(armor).def;
    }

    if(subweapon){
        value+=subweapon.def||0;
        value+=getEnhancementBonus(subweapon).def;
    }

    return value;
}
function equippedSummary(){return Object.keys(slotNames).map(slot=>{const gear=equippedGear(slot);return slotNames[slot]+'：'+(gear?gear.name+' +'+getEnhancementLevel(gear):'なし');}).join(' / ');}
function dropRateMultiplier(){const subweapon=equippedGear('subweapon');return subweapon&&subweapon.name==='虹玉'?1.5:1;}
function getGearEffectText(gear){
    if(!gear)return '';
    if(gear.name==='虹霓剣')return '🌈 虹光：攻撃時10%で発生。攻撃力の200〜300%の追加ダメージ。発生ごとに30%で連続発動。';
    if(gear.name==='レインボーアーマー')return '🌈 七色の加護：被弾時10%で最大HPの10%回復。HPが30%以下になる攻撃を1度だけ半減。';
    if(gear.name==='虹玉')return '🌈 ドロップ率1.5倍';
    if(gear.name==='とげこんぼう')return '☠️ 毒針：攻撃時15%で敵を1ターン毒状態にする。毒は残りHPの10%を減少させる。';
    return '';
}
function rollDrop(chance){return Math.random()<Math.min(1,chance*dropRateMultiplier());}
function addGearDrop(gear){state.gear.push({...gear,enhanceMaterial:getGearMaterial(gear)});logDrop(gear.name,1);}
/* 休息の間 */
function restAtHome(){

    const restCost=10;

    // 敵が出現しただけなら休息可能。こちらが行動を開始した後は休息不可。
    if(enemy&&enemy.currentHp>0&&combatStarted){
        alert('戦闘中は休息の間を利用できません！');
        return;
    }

    if(state.hp>=state.maxHp){
        alert('HPはすでに全回復しています！');
        return;
    }

    if(state.gold<restCost){
        alert('休息するためのゴールドが足りません！');
        return;
    }

    state.gold-=restCost;

    const recovered=state.maxHp-state.hp;
    state.hp=state.maxHp;

    log(
        '🛏️ 休息の間で休んだ！ HPが'+
        recovered+'回復した！'
    );

    log('休息費用として10Gを支払った。');

    save();
    render();

    alert(
        '休息しました！\n'+
        'HPが全回復しました。\n'+
        '10Gを消費しました。'
    );
}
function showPage(id){document.querySelectorAll('.page').forEach(p=>p.classList.toggle('active',p.id===id));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.dataset.page===id));render();}
function log(message,type='normal'){logs.unshift({type,text:message});logs=logs.slice(0,20);renderLog();}
function logDrop(itemName,count=1){logs.unshift({type:'drop',name:itemName,count});logs=logs.slice(0,20);renderLog();}
function renderLog(){
const element=document.getElementById('battleLog');if(!element)return;element.innerHTML='';
logs.forEach(entry=>{const div=document.createElement('div');if(entry.type==='drop'){div.className='drop-log';const title=document.createElement('div');title.className='drop-title';title.textContent='✦ ITEM GET! ✦';const item=document.createElement('div');item.className='drop-item';item.textContent='🎁 '+entry.name+' × '+entry.count;div.appendChild(title);div.appendChild(item);}else{if(entry.type==='crit'||entry.type==='damage'||entry.type==='skill')div.className=entry.type;div.textContent=entry.text;}element.appendChild(div);});
}
function enterArea(areaId){
        // 古代の鉱脈はレベル6以上で解放
    if (areaId === 'mine' && state.level <= 5) {
        alert('古代の鉱脈は冒険者レベル6から解放されます！');
        return;
    }
    if(!mapAreas[areaId]){alert('このエリアはまだ解放されていません。');return;}
    if(turnLocked){alert('現在の戦闘が終了するまで移動できません。');return;}
    if(enemy&&enemy.currentHp>0){
        if(areaId===currentArea){
            showPage('battle');
            log(enemy.name+'との戦闘に戻った。モンスターは逃げていない！');
            return;
        }
        if(combatStarted){
            alert('戦闘を始めたモンスターを倒してから別のエリアへ移動できます。');
            return;
        }
        // まだ攻撃していない場合だけ、別エリアへの移動を許可する。
        currentArea=areaId;
        state.currentArea=currentArea;
        newEnemy();
        showPage('battle');
        log(mapAreas[areaId].name+'へ移動した！');
        return;
    }
    currentArea=areaId;
    state.currentArea=currentArea;
    newEnemy();
    showPage('battle');
    log(mapAreas[areaId].name+'に到着した！');
}
function newEnemy(){
if(cooldownTimer){clearTimeout(cooldownTimer);cooldownTimer=null;}if(cooldownInterval){clearInterval(cooldownInterval);cooldownInterval=null;}
let selectedEnemy;
if(currentArea==='mine'){const roll=Math.random()*100;if(roll<70)selectedEnemy=enemies.find(e=>e.name==='石ゴーレム');else if(roll<90)selectedEnemy=enemies.find(e=>e.name==='鉄ゴーレム');else if(roll<95)selectedEnemy=enemies.find(e=>e.name==='金ゴーレム');else if(roll<99)selectedEnemy=enemies.find(e=>e.name==='ダイヤゴーレム');else selectedEnemy=enemies.find(e=>e.name==='レインボーゴーレム');}
else{const grasslandEnemies=enemies.filter(e=>!e.name.includes('ゴーレム'));selectedEnemy=grasslandEnemies[Math.floor(Math.random()*grasslandEnemies.length)];}
if(!selectedEnemy){console.error('敵データが見つかりません！');return;}
enemy={...selectedEnemy,currentHp:selectedEnemy.hp};turnLocked=false;combatStarted=false;state.rainbowArmorGuardUsed=false;state.currentArea=currentArea;document.getElementById('battleHint').textContent='新しいモンスターが現れた！ 攻撃するまでは休息の間を利用できる。';render();save();
}
function startEnemyCooldown(resultText){
turnLocked=true;cooldownEndsAt=Date.now()+10000;log(resultText+' 次のモンスターは10秒後に現れる……');document.getElementById('battleHint').textContent='次のモンスターとの遭遇まであと10秒';render();
if(cooldownInterval)clearInterval(cooldownInterval);
cooldownInterval=setInterval(()=>{const remaining=Math.max(0,Math.ceil((cooldownEndsAt-Date.now())/1000));const hint=document.getElementById('battleHint');if(hint)hint.textContent=remaining>0?'次のモンスターまであと'+remaining+'秒':'次のモンスターが現れる！';},250);
cooldownTimer=setTimeout(()=>{if(cooldownInterval){clearInterval(cooldownInterval);cooldownInterval=null;}cooldownTimer=null;if(state.hp<=0){state.hp=state.maxHp;log('休息してHPが全回復した！');}newEnemy();save();},10000);
}
function triggerEquipmentSkills(){
    const weapon=equippedGear('weapon');
    if(!weapon||weapon.name!=='虹霓剣'||!enemy||enemy.currentHp<=0)return;

    // 最初の虹光は10%。発生後は毎回30%で連鎖し、敵を倒すまで続く。
    if(Math.random()>=0.10)return;

    let activation=0;
    do{
        if(!enemy||enemy.currentHp<=0)break;
        activation++;
        const multiplier=Math.floor(Math.random()*101)+200;
        const extra=Math.max(1,Math.floor(totalAtk()*multiplier/100));
        enemy.currentHp=Math.max(0,enemy.currentHp-extra);
        log('🌈 虹霓剣の「虹光」発動！ '+multiplier+'%の追加ダメージ！ '+extra+'ダメージ！ 敵HP '+enemy.currentHp+'/'+enemy.hp,'skill');
        if(enemy.currentHp<=0)break;
    }while(Math.random()<0.30);
}
function playerAttack(){
    if(turnLocked||!enemy||enemy.currentHp<=0||state.hp<=0)return;
    combatStarted=true;
    const attackPower=totalAtk();
    const crit=Math.random()<.05;
    const variation=.9+Math.random()*.2;
    const dmg=Math.max(1,Math.floor(attackPower*variation*(crit?1.8:1)));
    enemy.currentHp=Math.max(0,enemy.currentHp-dmg);
    log((crit?'💥 会心の一撃！！ ':'⚔️ 攻撃！ ')+enemy.name+'に'+dmg+'ダメージ！ 残りHP '+enemy.currentHp+'/'+enemy.hp,crit?'crit':'normal');
    if(enemy.currentHp>0)triggerEquipmentSkills();
    const weapon=equippedGear('weapon');
    if(enemy.currentHp>0&&weapon&&weapon.name==='とげこんぼう'&&Math.random()<0.15){enemy.poisonTurns=1;log('☠️ とげこんぼうの毒針が刺さった！ 敵は1ターン毒状態！','skill');}
    if(enemy.currentHp>0&&(enemy.poisonTurns||0)>0){const poisonDamage=Math.max(1,Math.floor(enemy.currentHp*0.1));enemy.currentHp=Math.max(0,enemy.currentHp-poisonDamage);enemy.poisonTurns--;log('☠️ 毒ダメージ！ '+enemy.name+'に'+poisonDamage+'ダメージ！','damage');}
    if(enemy.currentHp<=0){winBattle();return;}
    enemyTurn();
    render();save();
}
function enemyTurn(){
    if(turnLocked||!enemy||enemy.currentHp<=0)return;
    const armor=equippedGear('armor');
    // 敵の攻撃力にも90〜110%のランダムな揺れ幅を付けてから、防御力を差し引く。
    const enemyAttackPower=enemy.atk*(0.9+Math.random()*0.2);
    const baseDamage=Math.max(1,Math.floor(enemyAttackPower-totalDef()));
    let damage=baseDamage;

    // HPが30%以下になる攻撃を受けると、レインボーアーマーが一度だけその攻撃を半減。
    if(armor&&armor.name==='レインボーアーマー'&&!state.rainbowArmorGuardUsed&&state.hp-baseDamage<=state.maxHp*0.30){
        damage=Math.max(1,Math.ceil(baseDamage/2));
        state.rainbowArmorGuardUsed=true;
        log('🌈 レインボーアーマー「七色の守護」発動！ この攻撃のダメージを半減！','skill');
    }

    state.hp=Math.max(0,state.hp-damage);
    log('🩸 '+enemy.name+'の反撃！ '+damage+'ダメージを受けた。 HP '+state.hp+'/'+state.maxHp,'damage');
    if(enemy.name==='スピアー'&&state.hp>0&&Math.random()<0.10){state.poisonTurns=2;log('☠️ スピアーの「毒ばり」発動！ 2ターン毒状態になった！','skill');}
    if(state.poisonTurns>0&&state.hp>0){const poisonDamage=Math.max(1,Math.floor(state.hp*0.1));state.hp=Math.max(0,state.hp-poisonDamage);state.poisonTurns--;log('☠️ 毒状態！ HPの10%にあたる'+poisonDamage+'ダメージ！ 残りHP '+state.hp+'/'+state.maxHp,'damage');}

    // 七色の加護：被弾するたび10%で最大HPの10%を回復。
    if(armor&&armor.name==='レインボーアーマー'&&Math.random()<0.10){
        const heal=Math.min(Math.max(1,Math.floor(state.maxHp*0.10)),state.maxHp-state.hp);
        if(heal>0){
            state.hp+=heal;
            log('🌈 レインボーアーマー「七色の加護」発動！ HPが'+heal+'回復した！','skill');
        }
    }

    if(state.hp<=0)startEnemyCooldown('力尽きてしまった……敗北！');
}
function winBattle(){
if(!enemy)return;const defeatedEnemy=enemy;state.kills++;state.xp+=defeatedEnemy.xp;state.gold+=defeatedEnemy.gold;log(defeatedEnemy.name+'を討伐！ EXP '+defeatedEnemy.xp+' / '+defeatedEnemy.gold+'G');
let drops=[];
if(defeatedEnemy.drop&&rollDrop(defeatedEnemy.chance||0)){state.mats[defeatedEnemy.drop]=(state.mats[defeatedEnemy.drop]||0)+1;drops.push(defeatedEnemy.drop);}
if(rollDrop(defeatedEnemy.herbChance||0)){state.mats['薬草']=(state.mats['薬草']||0)+1;drops.push('薬草');}
if(defeatedEnemy.rainbow){
const rainbowDrops=[
{name:'虹霓剣',rarity:'Legendary',slot:'weapon',atk:55,def:0,enhanceMaterial:'ダイヤモンド',desc:'攻撃時10%で虹光が発生し、攻撃力の200〜300%の追加ダメージ。発生ごとに30%で連続発動する伝説の剣'},
{name:'レインボーアーマー',rarity:'Legendary',slot:'armor',atk:0,def:40,enhanceMaterial:'ダイヤモンド',desc:'被弾時10%で最大HPの10%を回復。HPが30%以下になる攻撃を一度だけ半減する伝説の鎧'},
{name:'虹玉',rarity:'Legendary',slot:'subweapon',atk:15,def:15,enhanceMaterial:'ダイヤモンド',desc:'装備すると全てのアイテムドロップ率が1.5倍になる'}
];
rainbowDrops.forEach(gear=>{if(rollDrop(0.10)){addGearDrop(gear);drops.push(gear.name);}});
}
if(drops.length===0)log('アイテムはドロップしなかった……');
else drops.forEach(name=>{if(!['虹霓剣','レインボーアーマー','虹玉'].includes(name))logDrop(name,1);});
while(state.xp>=state.level*30){state.xp-=state.level*30;state.level++;state.maxHp+=12;state.hp=state.maxHp;state.baseAtk++;log('レベルアップ！ Lv.'+state.level+'になった。HP全回復！');}
startEnemyCooldown('勝利！');save();
}
function useConsumable(id){
const item=consumableData[id];if(!item)return;const count=state.consumables[id]||0;
if(count<=0){alert('このアイテムを持っていません！');return;}if(state.hp<=0){alert('HPが0のため使用できません！');return;}
if(item.effect==='heal'){if(state.hp>=state.maxHp){alert('HPは満タンです！');return;}const heal=Math.min(item.value,state.maxHp-state.hp);state.hp+=heal;state.consumables[id]--;log(item.name+'を使用！ HPが'+heal+'回復した！');}else if(item.effect==='permanentAtk'){state.consumables[id]--;if(Math.random()<0.5){state.permanentAtkBonus=(state.permanentAtkBonus||0)+1;log('🍮 '+item.name+'を使用！ 永続攻撃力が+1上昇した！','skill');}else{log('🍮 '+item.name+'を使用したが、攻撃力は変化しなかった……');}}
const enemyIsActive=enemy&&enemy.currentHp>0&&!turnLocked;if(enemyIsActive){combatStarted=true;enemyTurn();}save();render();
}
function toggleBattleConsumables(){battleConsumablesOpen=!battleConsumablesOpen;render();}
function createConsumableList(){
const entries=Object.entries(consumableData).filter(([id])=>(state.consumables[id]||0)>0);if(entries.length===0)return '<div class="empty">使用できる消耗品がありません。</div>';
return `<div class="battle-consumable-grid">${entries.map(([id,item])=>{const count=state.consumables[id]||0,disabled=state.hp<=0||(item.effect==='heal'&&state.hp>=state.maxHp);return `<div class="battle-consumable"><div class="battle-consumable-top"><div class="item-icon">${item.emoji}</div><div class="battle-consumable-name">${item.name}</div></div><div class="muted">${item.desc}</div><div class="battle-consumable-count">所持：${count}個</div><button class="secondary" onclick="useConsumable('${id}')" ${disabled?'disabled':''}>使用する</button></div>`;}).join('')}</div>`;
}
function setInventoryFilter(filter){inventoryFilter=filter;document.querySelectorAll('.item-filter[data-filter]').forEach(button=>button.classList.toggle('active',button.dataset.filter===filter));renderInventory();}
function getInventorySearch(){return (document.getElementById('inventorySearch')?.value||'').trim().toLowerCase();}
function renderInventory(){
const area=document.getElementById('inventoryList');if(!area)return;const search=getInventorySearch();
const consumableEntries=Object.entries(consumableData).filter(([id])=>(state.consumables[id]||0)>0),materialEntries=Object.entries(state.mats).filter(([name,count])=>count>0);
const gearEntries=state.gear.map((gear,index)=>({gear,index})).sort((a,b)=>{const aEquipped=state.equipment[a.gear.slot]===a.index,bEquipped=state.equipment[b.gear.slot]===b.index;return Number(bEquipped)-Number(aEquipped);});
document.getElementById('inventoryAllCount').textContent=consumableEntries.length+materialEntries.length+gearEntries.length+'種類';
document.getElementById('inventoryConsumableCount').textContent=consumableEntries.length+'種類';document.getElementById('inventoryMaterialCount').textContent=materialEntries.length+'種類';document.getElementById('inventoryGearCount').textContent=gearEntries.length+'種類';
let html='';
if(inventoryFilter==='all'||inventoryFilter==='consumables'){
const list=consumableEntries.filter(([id,item])=>(item.name+' '+item.desc).toLowerCase().includes(search));
if(inventoryFilter==='all'||list.length){html+='<div class="inventory-section-title">🧪 消耗品</div>';html+=list.length?'<div class="inventory-grid">'+list.map(([id,item])=>`<div class="inventory-card"><div class="inventory-card-top"><div class="item-icon">${item.emoji}</div><div class="inventory-card-info"><div class="inventory-card-name">${item.name}</div><div class="inventory-card-count">所持数：${state.consumables[id]}個</div></div></div><div class="muted">${item.desc}</div><button class="secondary" onclick="useConsumable('${id}')">使用する</button></div>`).join('')+'</div>':'<div class="empty">所持している消耗品はありません。</div>';}
}
if(inventoryFilter==='all'||inventoryFilter==='materials'){
const list=materialEntries.filter(([name])=>name.toLowerCase().includes(search));
if(inventoryFilter==='all'||list.length){html+='<div class="inventory-section-title">🪨 素材</div>';html+=list.length?'<div class="inventory-grid">'+list.map(([name,count])=>`<div class="inventory-card"><div class="inventory-card-top"><div class="item-icon">📦</div><div class="inventory-card-info"><div class="inventory-card-name">${name}</div><div class="inventory-card-count">× ${count}個</div></div></div></div>`).join('')+'</div>':'<div class="empty">所持している素材はありません。</div>';}
}

/* 装備 */
if(inventoryFilter==='all'||inventoryFilter==='gear'){

    const list=gearEntries.filter(({gear})=>
        (gear.name+' '+(gear.desc||'')).toLowerCase().includes(search)
    );

    if(inventoryFilter==='all'||list.length){

        html+='<div class="inventory-section-title">⚔️ 装備</div>';

        const gearSlots=[
            {id:'weapon',name:'⚔️ 武器'},
            {id:'subweapon',name:'🛡️ サブ武器'},
            {id:'armor',name:'🥋 防具'}
        ];

        gearSlots.forEach(slotInfo=>{

            const slotItems=list.filter(({gear})=>
                (gear.slot||inferSlot(gear))===slotInfo.id
            );

            html+=`
                <div class="inventory-section-title">
                    ${slotInfo.name}
                </div>
            `;

            if(slotItems.length===0){
                html+='<div class="empty">装備はありません。</div>';
                return;
            }

            html+='<div class="inventory-grid">';

            html+=slotItems.map(({gear,index})=>{

                const slot=gear.slot||inferSlot(gear);
                const isEquipped=state.equipment[slot]===index;

                const level=getEnhancementLevel(gear);
                const bonus=getEnhancementBonus(gear);

                const baseAtk=gear.atk||0;
                const baseDef=gear.def||0;

                const finalAtk=baseAtk+bonus.atk;
                const finalDef=baseDef+bonus.def;

                return `
                <div class="inventory-card ${isEquipped?'inventory-equipped':''}">

                    <div class="inventory-card-top">
                        <div class="item-icon">⚔️</div>

                        <div class="inventory-card-info">
                            <div class="inventory-card-name">
                                ${gear.name} +${level}
                            </div>

                            <div class="rarity ${gear.rarity||'Common'}">
                                ${gear.rarity||'Common'}
                            </div>
                        </div>
                    </div>

                    <div class="muted">
                        攻撃力：${finalAtk}
                        ${bonus.atk>0?'（+'+bonus.atk+'）':''}
                    </div>

                    <div class="muted">
                        防御力：${finalDef}
                        ${bonus.def>0?'（+'+bonus.def+'）':''}
                    </div>

                    <div class="muted">
                        強化レベル：+${level}
                    </div>

                    ${getGearEffectText(gear)
                        ?'<div class="muted">'+getGearEffectText(gear)+'</div>'
                        :''}

                    ${isEquipped
                        ?'<div class="inventory-equipped-label">✓ 装備中</div>'
                        :`<button class="secondary" onclick="equip(${index})">装備する</button>`
                    }

                </div>`;
            }).join('');

            html+='</div>';
        });
    }
}
if(!html)html='<div class="empty">該当するアイテムが見つかりません。</div>';area.innerHTML=html;
}
function hasMaterials(cost){return Object.entries(cost).every(([material,count])=>(state.mats[material]||0)>=count);}
function consumeMaterials(cost){Object.entries(cost).forEach(([material,count])=>{state.mats[material]-=count;});}
function formatRecipeCost(cost){return Object.entries(cost).map(([name,needed])=>{const owned=state.mats[name]||0;return `${name}：必要 <b>${needed}個</b> ／ 所持 <b>${owned}個</b>`;}).join('<br>');}
function craftConsumable(index){
const recipe=consumableRecipes[index];if(!recipe)return;if(!hasMaterials(recipe.cost)){alert('素材が足りません：'+(Object.entries(recipe.cost).find(([m,n])=>(state.mats[m]||0)<n)?.[0]||'必要素材'));return;}
consumeMaterials(recipe.cost);state.consumables[recipe.id]=(state.consumables[recipe.id]||0)+recipe.amount;log(recipe.name+'を'+recipe.amount+'個製作した！');save();render();alert(recipe.name+'を製作しました！');
}
function craft(index){
const recipe=recipes[index];if(!recipe)return;if(!hasMaterials(recipe.cost)){const missing=Object.entries(recipe.cost).find(([material,count])=>(state.mats[material]||0)<count);alert('素材が足りません：'+missing[0]);return;}
consumeMaterials(recipe.cost);state.gear.push({name:recipe.name,rarity:recipe.rarity,slot:recipe.slot,atk:recipe.atk,def:recipe.def,enhanceMaterial:recipe.enhanceMaterial,desc:recipe.desc});log(recipe.name+'を製作した！');save();render();alert(recipe.name+'を製作しました！');
}
function equip(index){
const gear=state.gear[index];if(!gear)return;const slot=gear.slot||inferSlot(gear);if(!slotNames[slot])return;state.equipment[slot]=index;save();render();log(gear.name+'を'+slotNames[slot]+'に装備した！');if(gear.name==='虹玉')log('🌈 虹玉の効果発動！ アイテムドロップ率が1.5倍になった！');
}
function setCraftFilter(filter){if(!slotNames[filter])return;craftFilter=filter;document.querySelectorAll('.craft-category-button').forEach(button=>button.classList.toggle('active',button.dataset.craftFilter===filter));renderCraftRecipes();}
function renderCraftRecipes(){
const area=document.getElementById('recipeList');if(!area)return;const filtered=recipes.map((recipe,index)=>({recipe,index})).filter(({recipe})=>recipe.slot===craftFilter);
if(filtered.length===0){area.innerHTML='<div class="empty">このカテゴリに製作できる装備はありません。</div>';return;}
area.innerHTML=filtered.map(({recipe,index})=>{const enough=hasMaterials(recipe.cost);return `<div class="item"><div><div class="itemname">${recipe.name} <span class="rarity ${recipe.rarity}">${recipe.rarity}</span></div><div class="muted">${slotNames[recipe.slot]} · ${recipe.desc}</div><div class="muted">ATK +${recipe.atk} / DEF +${recipe.def}</div><div class="recipe-cost">${formatRecipeCost(recipe.cost)}</div></div><button onclick="craft(${index})" ${!enough?'disabled':''}>製作</button></div>`;}).join('');
}
function render(){
document.getElementById('lv').textContent=state.level;document.getElementById('gold').textContent=state.gold+' G';document.getElementById('kills').textContent=state.kills;
document.getElementById('hpText').textContent=state.hp+' / '+state.maxHp;document.getElementById('hpBar').style.width=Math.min(100,state.hp/state.maxHp*100)+'%';
document.getElementById('xpText').textContent=state.xp+' / '+state.level*30;document.getElementById('xpBar').style.width=Math.min(100,state.xp/(state.level*30)*100)+'%';
document.getElementById('atk').textContent=totalAtk();document.getElementById('def').textContent=totalDef();document.getElementById('crit').textContent='5%';
 // 登録したプレイヤー名を画面に表示
const playerName = window.playerName ||
  localStorage.getItem('ffrpg_username') ||
  '冒険者';

const homeName = document.getElementById('playerNameHome');
const statusName = document.getElementById('playerNameStatus');
const battleName = document.getElementById('playerNameBattle');

if (homeName) homeName.textContent = playerName;
if (statusName) statusName.textContent = playerName;
if (battleName) battleName.textContent = playerName;
const battleNameLabel = document.getElementById('playerNameBattleLabel');
if (battleNameLabel) battleNameLabel.textContent = playerName; 
const mainWeapon=equippedGear('weapon');document.getElementById('weaponTag').textContent=mainWeapon?.name||'なし';
const restHpText=document.getElementById('restHpText'),restButton=document.getElementById('restButton');
if(restHpText)restHpText.textContent=state.hp+' / '+state.maxHp;
if(restButton){

    const inBattle=
        enemy&&enemy.currentHp>0&&combatStarted;

    restButton.disabled=
        state.hp>=state.maxHp||
        state.gold<10||
        inBattle;

    if(inBattle){
        restButton.textContent='⚔️ 戦闘中は休息できません';
    }else if(state.hp>=state.maxHp){
        restButton.textContent='✓ HPは全回復しています';
    }else{
        restButton.textContent='🛏️ 休息する（10 G）';
    }
}
document.getElementById('battleLv').textContent=state.level;document.getElementById('battleWeapon').textContent=equippedSummary();
document.getElementById('battleHpText').textContent=state.hp+' / '+state.maxHp;document.getElementById('battleHpBar').style.width=Math.min(100,state.hp/state.maxHp*100)+'%';
document.getElementById('battleXpText').textContent=state.xp+' / '+state.level*30;document.getElementById('battleXpBar').style.width=Math.min(100,state.xp/(state.level*30)*100)+'%';
document.getElementById('battleAtk').textContent=totalAtk();document.getElementById('battleDef').textContent=totalDef();document.getElementById('battleCrit').textContent='5%';
const area=mapAreas[currentArea]||mapAreas.grassland;document.getElementById('areaTitle').textContent=area.title;document.getElementById('areaDesc').textContent=area.description;
document.getElementById('attackBtn').disabled=turnLocked||!enemy||state.hp<=0;
if(enemy){document.getElementById('enemyName').textContent=enemy.name;document.getElementById('enemyEmoji').textContent=enemy.emoji;document.getElementById('enemyDesc').textContent=enemy.desc;document.getElementById('enemyLevel').textContent='Lv.'+Math.max(1,state.level);document.getElementById('enemyHpText').textContent=Math.max(0,enemy.currentHp)+' / '+enemy.hp;document.getElementById('enemyHpBar').style.width=Math.min(100,Math.max(0,enemy.currentHp)/enemy.hp*100)+'%';}
document.getElementById('battleConsumables').innerHTML=createConsumableList();
const consumablePanel=document.getElementById('battleConsumablesPanel');if(consumablePanel)consumablePanel.hidden=!battleConsumablesOpen;
const consumableToggle=document.getElementById('consumableToggleBtn');if(consumableToggle)consumableToggle.textContent=battleConsumablesOpen?'✕ 消耗品を閉じる':'🧪 消耗品を使用';
renderInventory();
document.getElementById('consumableRecipeList').innerHTML=consumableRecipes.map((recipe,index)=>{const enough=hasMaterials(recipe.cost);return `<div class="item"><div><div class="itemname">${recipe.emoji} ${recipe.name}</div><div class="muted">${recipe.desc}</div><div class="recipe-cost">${formatRecipeCost(recipe.cost)}</div></div><button onclick="craftConsumable(${index})" ${!enough?'disabled':''}>製作</button></div>`;}).join('');
renderCraftRecipes();document.querySelectorAll('.craft-category-button').forEach(button=>button.classList.toggle('active',button.dataset.craftFilter===craftFilter));
document.getElementById('equipped').innerHTML=Object.keys(slotNames).map(slot=>{const gear=equippedGear(slot);return `<div class="equipment-slot"><div class="slot-title">${slotNames[slot]}</div><div class="itemname">${gear?gear.name+' +'+getEnhancementLevel(gear):'未装備'}</div><div class="muted">ATK +${gear?.atk||0} / DEF +${gear?.def||0}</div>${getGearEffectText(gear)?'<div class="muted">'+getGearEffectText(gear)+'</div>':''}</div>`;}).join('');
renderEnhancement();

renderLog();
}
if(enemy){turnLocked=false;render();log(enemy.name+'が目の前にいる。戦闘を再開しよう！');}
else{currentArea=state.currentArea||'grassland';newEnemy();}
log('草原の風が吹いている……冒険を始めよう！');
render();
save();
