/* 初期データ */
const initial={
level:1,xp:0,hp:100,maxHp:100,baseAtk:8,baseDef:2,gold:30,kills:0,starFragments:0,gachaTickets:0,gachaHistory:[],secureGachaIds:[],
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
function createGearInstanceId(){
    return 'gear-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,11);
}
function ensureGearInstanceId(gear){
    if(!gear)return '';
    if(!gear.instanceId)gear.instanceId=createGearInstanceId();
    return gear.instanceId;
}
function createState(){
const old=load();if(!old)return structuredClone(initial);
const data={...structuredClone(initial),...old};
data.mats={...initial.mats,...(old.mats||{})};data.consumables={...initial.consumables,...(old.consumables||{})};data.equipmentLevels={...(old.equipmentLevels||{})};data.equipmentEnhancementStats={...(old.equipmentEnhancementStats||{})};data.starFragments=Math.max(0,Number(old.starFragments)||0);data.gachaTickets=Math.max(0,Number(old.gachaTickets)||0);data.gachaHistory=Array.isArray(old.gachaHistory)?old.gachaHistory.slice(0,30):[];data.secureGachaIds=Array.isArray(old.secureGachaIds)?old.secureGachaIds:[];data.permanentAtkBonus=Math.max(0,Number(old.permanentAtkBonus)||0);data.poisonTurns=Math.max(0,Number(old.poisonTurns)||0);
data.activeEnemy=old.activeEnemy&&typeof old.activeEnemy==='object'?{...old.activeEnemy,name:old.activeEnemy.name==='フォレストウルフ'?'ワイルドウルフ':old.activeEnemy.name}:null;data.currentArea=old.currentArea==='mine'?'mine':'grassland';data.combatStarted=!!old.combatStarted;data.rainbowArmorGuardUsed=!!old.rainbowArmorGuardUsed;
if(old.consumables?.healingPotion===undefined&&old.potions!==undefined)data.consumables.healingPotion=old.potions;
delete data.potions;
data.gear=Array.isArray(old.gear)&&old.gear.length?old.gear.map(g=>({...g,slot:inferSlot(g)})):structuredClone(initial.gear);
// 旧データは装備名ごとに強化値を共有していたため、読み込み時に各個体へ引き継いで以後は個別管理する。
const legacyLevels={...(old.equipmentLevels||{})};
const legacyStats={...(old.equipmentEnhancementStats||{})};
const usedGearIds=new Set();
data.gear.forEach(gear=>{
    gear.enhanceMaterial=gear.name==='木の剣'?'木の棒':getGearMaterial(gear);
    let id=ensureGearInstanceId(gear);
    // 以前の管理者付与で同じ個体IDが複製されていた場合も、別個体として分離する。
    if(usedGearIds.has(id)){gear.instanceId=createGearInstanceId();id=gear.instanceId;}
    usedGearIds.add(id);
    if(data.equipmentLevels[id]===undefined && legacyLevels[gear.name]!==undefined)data.equipmentLevels[id]=Number(legacyLevels[gear.name])||0;
    if(data.equipmentEnhancementStats[id]===undefined && legacyStats[gear.name]!==undefined)data.equipmentEnhancementStats[id]={...legacyStats[gear.name]};
});
const oldWeapon=Number.isInteger(old.weapon)?old.weapon:0;const oldEquipment=old.equipment||{};
data.equipment={weapon:Number.isInteger(oldEquipment.weapon)?oldEquipment.weapon:oldWeapon,subweapon:Number.isInteger(oldEquipment.subweapon)?oldEquipment.subweapon:null,armor:Number.isInteger(oldEquipment.armor)?oldEquipment.armor:null};
for(const slot of Object.keys(slotNames)){const index=data.equipment[slot];if(index!==null&&(!data.gear[index]||data.gear[index].slot!==slot)){data.equipment[slot]=data.gear.findIndex(g=>g.slot===slot);if(data.equipment[slot]<0)data.equipment[slot]=null;}}
if(data.equipment.weapon===null){data.gear.push({...initial.gear[0],instanceId:createGearInstanceId()});data.equipment.weapon=data.gear.length-1;}
data.level=Math.max(1,Number(data.level)||1);data.xp=Math.max(0,Number(data.xp)||0);data.maxHp=Math.max(1,Number(data.maxHp)||100);data.hp=Math.max(0,Math.min(Number(data.hp)||0,data.maxHp));data.gold=Math.max(0,Number(data.gold)||0);data.kills=Math.max(0,Number(data.kills)||0);
return data;
}
let state=createState();
const consumableData={healingPotion:{name:'回復薬',emoji:'🧪',desc:'HPを35回復する',effect:'heal',value:35},gentleJelly:{name:'優しい味のゼリー',emoji:'🍮',desc:'使用時、50%の確率で攻撃力が永続的に+1。外れても消費される。',effect:'permanentAtk',value:1}};
const enemies=[
{name:'スライム',emoji:'🟢',desc:'ぷるぷるした小さな魔物',area:'grassland',hp:24,atk:5,xp:12,gold:5,drop:'スライムゼリー',chance:1,herbChance:.3},
{name:'ゴブリン',emoji:'👺',desc:'小ずるい森の魔物',area:'grassland',hp:38,atk:8,xp:19,gold:9,drop:'ゴブリンの牙',chance:.8,herbChance:.3},
{name:'ワイルドウルフ',emoji:'🐺',desc:'素早い森の狩人',area:'grassland',hp:48,atk:10,xp:25,gold:12,drop:'魔獣の毛皮',chance:.8,herbChance:.3},
{name:'トレント',emoji:'🌳',desc:'森に根を張る木の魔物',area:'grassland',hp:58,atk:9,xp:28,gold:14,drop:'木の棒',chance:.9,herbChance:.3},
{name:'スピアー',emoji:'🐝',desc:'毒針を持つ危険な魔物',area:'grassland',hp:42,atk:11,xp:27,gold:13,drop:'小さな針',chance:.9,herbChance:.3},
{name:'石ゴーレム',emoji:'🪨',desc:'鉱脈の浅い場所を守る石の巨人',area:'mine',hp:120,atk:16,xp:50,gold:30,drop:'石',chance:.9,herbChance:.3},
{name:'鉄ゴーレム',emoji:'⚙️',desc:'硬い鉄の体を持つゴーレム',area:'mine',hp:190,atk:23,xp:75,gold:45,drop:'鉄鉱石',chance:.85,herbChance:.3},
{name:'金ゴーレム',emoji:'🟡',desc:'黄金に輝く希少なゴーレム',area:'mine',hp:280,atk:31,xp:110,gold:80,drop:'金鉱石',chance:.8,herbChance:.3},
{name:'ダイヤゴーレム',emoji:'💎',desc:'ダイヤモンドの結晶で覆われた強敵',area:'mine',hp:420,atk:42,xp:170,gold:130,drop:'ダイヤモンド',chance:.75,herbChance:.3},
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
const consumableRecipes=[{id:'healingPotion',name:'回復薬',emoji:'🧪',desc:'HPを35回復する消耗品',cost:{'薬草':3},amount:1},{id:'gentleJelly',name:'優しい味のゼリー',emoji:'🍮',desc:'使用時50%で攻撃力が永続的に+1（外れても消費）',cost:{'スライムゼリー':10},amount:1}];
const enhancementCosts=[{gold:100,material:2},{gold:200,material:3},{gold:300,material:4},{gold:500,material:5},{gold:800,material:6},{gold:1000,material:7},{gold:1500,material:8},{gold:2000,material:9},{gold:3000,material:10},{gold:5000,material:15}];
const enhancementRates=[100,100,100,90,80,75,65,50,40,30];

function getEnhancementLevel(gear){
    if(!gear)return 0;
    state.equipmentLevels??={};
    const id=ensureGearInstanceId(gear);
    // 古いセーブの名前キーからの移行保険
    return Number(state.equipmentLevels[id])||0;
}

/* 強化によって増えた攻撃力・防御力 */
function getEnhancementBonus(gear){
    if(!gear)return {atk:0,def:0};

    state.equipmentEnhancementStats??={};

    const id=ensureGearInstanceId(gear);
    const level=getEnhancementLevel(gear);
    let stats=state.equipmentEnhancementStats[id];

    // 古いセーブデータの強化分を引き継ぐ
    if(!stats){
        const slot=gear.slot||inferSlot(gear);

        stats={
            atk:slot==='weapon'||slot==='subweapon'?level*2:0,
            def:slot==='armor'?level*2:0
        };

        state.equipmentEnhancementStats[id]=stats;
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
        state.equipmentLevels[ensureGearInstanceId(gear)]=level+1;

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

        state.equipmentEnhancementStats[ensureGearInstanceId(gear)]=stats;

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
    if(gear.name==='クリスマス・ツリー')return '🎄 イルミネーションがキラキラ✨️：攻撃時15%で敵を3ターン行動不能にする。';
    if(gear.name==='サンタクローズコスチューム')return '🛷 いくよ！トナカイ！：敵の攻撃を受ける時15%で回避する。';
    if(gear.name==='プレゼントボックス')return '🎁 サプライズ!!!：攻撃時20%で発動。50%で最大HPの20%回復、50%で1〜400G獲得。';
    return '';
}
function rollDrop(chance){return Math.random()<Math.min(1,chance*dropRateMultiplier());}
function addGearDrop(gear){state.gear.push({...gear,instanceId:createGearInstanceId(),enhanceMaterial:getGearMaterial(gear)});logDrop(gear.name,1);}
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
    const subweapon=equippedGear('subweapon');
    if(!enemy||enemy.currentHp<=0)return;

    if(weapon&&weapon.name==='虹霓剣'&&Math.random()<0.10){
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

    if(weapon&&weapon.name==='クリスマス・ツリー'&&Math.random()<0.15){
        enemy.stunTurns=(enemy.stunTurns||0)+3;
        log('🎄「イルミネーションがキラキラ✨️」発動！ 敵を3ターン行動不能にした！','skill');
    }

    if(subweapon&&subweapon.name==='プレゼントボックス'&&Math.random()<0.20){
        if(Math.random()<0.50){
            const heal=Math.min(Math.max(1,Math.floor(state.maxHp*0.20)),state.maxHp-state.hp);
            if(heal>0){state.hp+=heal;log('🎁「サプライズ!!!」発動！ HPが'+heal+'回復した！','skill');}
            else log('🎁「サプライズ!!!」発動！ HPは満タンだった！','skill');
        }else{
            const coins=Math.floor(Math.random()*400)+1;
            state.gold+=coins;
            log('🎁「サプライズ!!!」発動！ '+coins+' Gを獲得した！','skill');
        }
    }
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
    if((enemy.stunTurns||0)>0){enemy.stunTurns--;log('✨ '+enemy.name+'は光に包まれて動けない！ 残り'+enemy.stunTurns+'ターン','skill');return;}
    const armor=equippedGear('armor');
    if(armor&&armor.name==='サンタクローズコスチューム'&&Math.random()<0.15){log('🛷「いくよ！トナカイ！」発動！ そりに乗って敵の攻撃を回避した！','skill');return;}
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
consumeMaterials(recipe.cost);state.gear.push({name:recipe.name,rarity:recipe.rarity,slot:recipe.slot,atk:recipe.atk,def:recipe.def,enhanceMaterial:recipe.enhanceMaterial,desc:recipe.desc,instanceId:createGearInstanceId()});log(recipe.name+'を製作した！');save();render();alert(recipe.name+'を製作しました！');
}
function equip(index){
const gear=state.gear[index];if(!gear)return;const slot=gear.slot||inferSlot(gear);if(!slotNames[slot])return;state.equipment[slot]=index;save();render();log(gear.name+'を'+slotNames[slot]+'に装備した！');if(gear.name==='虹玉')log('🌈 虹玉の効果発動！ アイテムドロップ率が1.5倍になった！');
}
function getDismantleYield(gear){
    const rarityYield={Common:1,Uncommon:3,Rare:8,Epic:20,Legendary:40,Mythic:80};
    return rarityYield[gear.rarity]||1;
}
async function dismantleGear(index){
    const gear=state.gear[index]; if(!gear)return;
    const slot=gear.slot||inferSlot(gear);
    if(state.equipment[slot]===index){alert('装備中のアイテムは分解できません。先に別の装備へ変更してください。');return;}
    const amount=getDismantleYield(gear);
    if(!gear.secureId){
      try{
        await refreshSecureGacha(false,true);
      }catch(error){alert('装備のサーバー同期に失敗しました。時間をおいて再度お試しください。');return;}
    }
    const secure=!!gear.secureId;
    if(!secure){alert('この装備はサーバー側で確認できません。旧装備の移行が完了していない可能性があります。');return;}
    if(!confirm(`${gear.name}を分解しますか？\n星のカケラ × ${amount}個を獲得します。\nこの操作は取り消せません。`))return;
    try{const result=await window.rpgSecureApi({action:'dismantle',inventoryId:gear.secureId,fragments:amount});applySecureWallet(result.wallet);state.secureGachaIds=state.secureGachaIds.filter(id=>id!==gear.secureId);}
    catch(error){alert(error.message||'サーバーで分解を確認できませんでした。');return;}
    const removedId=ensureGearInstanceId(gear);
    state.gear.splice(index,1);
    delete state.equipmentLevels?.[removedId];
    delete state.equipmentEnhancementStats?.[removedId];
    for(const key of Object.keys(state.equipment)){if(state.equipment[key]===index)state.equipment[key]=null;else if(Number.isInteger(state.equipment[key])&&state.equipment[key]>index)state.equipment[key]--;}
    log('♻️ '+gear.name+'を分解！'+(secure?' 星のカケラ × '+amount+'個を獲得した。':' 星のカケラの獲得対象外です。'));
    save();render();
}
function getDismantleCandidates(){
    return state.gear.map((gear,index)=>({gear,index}))
        .filter(({gear,index})=>state.equipment[gear.slot||inferSlot(gear)]!==index);
}
async function dismantleGearBatch(rarity='all'){
    try{await refreshSecureGacha(false,true);}catch(error){alert('装備のサーバー同期に失敗しました。');return;}
    const candidates=getDismantleCandidates().filter(({gear})=>rarity==='all'||(gear.rarity||'Common')===rarity);
    if(!candidates.length){alert('分解できる対象装備がありません。');return;}
    const fragments=candidates.reduce((sum,{gear})=>sum+(gear.secureId?getDismantleYield(gear):0),0);
    const legacyCount=candidates.filter(({gear})=>!gear.secureId).length;
    const label=rarity==='all'?'すべて':rarity;
    let message=`${label}の装備 ${candidates.length}個を一括分解しますか？\n`;
    message+=`獲得予定：星のカケラ × ${fragments}個`;
    if(legacyCount){alert(`サーバー未同期の装備が${legacyCount}個あります。旧装備の移行が完了してから、もう一度お試しください。`);return;}
    message+='\nこの操作は取り消せません。';
    if(!confirm(message))return;

    let completed=0,earned=0;
    for(const entry of candidates){
        // 配列の位置ではなく個体IDで再検索し、削除後のindexずれを防ぐ。
        const id=ensureGearInstanceId(entry.gear);
        const index=state.gear.findIndex(item=>item.instanceId===id);
        if(index<0)continue;
        const gear=state.gear[index];
        if(gear.secureId){
            try{
                const amount=getDismantleYield(gear);
                const result=await window.rpgSecureApi({action:'dismantle',inventoryId:gear.secureId,fragments:amount});
                applySecureWallet(result.wallet);
                state.secureGachaIds=state.secureGachaIds.filter(itemId=>itemId!==gear.secureId);
                earned+=amount;
            }catch(error){
                save();render();
                alert(`${completed}個を分解しました。\nサーバー確認に失敗したため、残りは分解していません。\n${error.message||'通信エラー'}`);
                return;
            }
        }
        state.gear.splice(index,1);
        delete state.equipmentLevels?.[id];
        delete state.equipmentEnhancementStats?.[id];
        for(const key of Object.keys(state.equipment)){
            if(state.equipment[key]===index)state.equipment[key]=null;
            else if(Number.isInteger(state.equipment[key])&&state.equipment[key]>index)state.equipment[key]--;
        }
        completed++;
    }
    log(`♻️ 一括分解：${completed}個の装備を分解！ 星のカケラ × ${earned}個を獲得。`);
    save();render();
    alert(`${completed}個の装備を分解しました。\n星のカケラを${earned}個獲得しました。`);
}
function renderDismantle(){
    const area=document.getElementById('dismantleList');if(!area)return;
    const list=getDismantleCandidates();
    const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythic'];
    const counts=Object.fromEntries(rarities.map(rarity=>[rarity,list.filter(({gear})=>(gear.rarity||'Common')===rarity).length]));
    const totalFragments=list.reduce((sum,{gear})=>sum+(gear.secureId?getDismantleYield(gear):0),0);
    let html=`<div class="dismantle-bulk-panel"><div class="itemname">一括分解</div><div class="muted">装備中のアイテムは対象外です。分解前に確認画面が表示されます。</div><div class="dismantle-bulk-buttons">`;
    html+=rarities.map(rarity=>`<button class="secondary" onclick="dismantleGearBatch('${rarity}')" ${counts[rarity]===0?'disabled':''}>${rarity}だけ (${counts[rarity]})</button>`).join('');
    html+=`<button class="secondary" onclick="dismantleGearBatch('all')" ${list.length===0?'disabled':''}>すべて一括分解 (${list.length})</button></div><div class="muted">分解可能：${list.length}個 ／ 星のカケラ獲得対象の合計：${totalFragments}個分</div></div>`;
    if(!list.length){area.innerHTML=html+'<div class="empty">分解できる装備がありません。装備中のアイテムは表示されません。</div>';return;}
    html+=list.map(({gear,index})=>{
        const amount=getDismantleYield(gear);
        const reward=gear.secureId?`✨ 星のカケラ × ${amount}個`:'サーバー同期待ち';
        return `<div class="item dismantle-item"><div><div class="itemname">${gear.name} <span class="rarity ${gear.rarity||'Common'}">${gear.rarity||'Common'}</span></div><div class="muted">分解報酬：${reward}</div></div><button class="secondary dismantle-button" onclick="dismantleGear(${index})">分解</button></div>`;
    }).join('');
    area.innerHTML=html;
}

function setCraftFilter(filter){if(!slotNames[filter])return;craftFilter=filter;document.querySelectorAll('.craft-category-button').forEach(button=>button.classList.toggle('active',button.dataset.craftFilter===filter));renderCraftRecipes();}
function renderCraftRecipes(){
const area=document.getElementById('recipeList');if(!area)return;const filtered=recipes.map((recipe,index)=>({recipe,index})).filter(({recipe})=>recipe.slot===craftFilter);
if(filtered.length===0){area.innerHTML='<div class="empty">このカテゴリに製作できる装備はありません。</div>';return;}
area.innerHTML=filtered.map(({recipe,index})=>{const enough=hasMaterials(recipe.cost);return `<div class="item"><div><div class="itemname">${recipe.name} <span class="rarity ${recipe.rarity}">${recipe.rarity}</span></div><div class="muted">${slotNames[recipe.slot]} · ${recipe.desc}</div><div class="muted">ATK +${recipe.atk} / DEF +${recipe.def}</div><div class="recipe-cost">${formatRecipeCost(recipe.cost)}</div></div><button onclick="craft(${index})" ${!enough?'disabled':''}>製作</button></div>`;}).join('');
}

/* 月替わり期間限定ガチャ */
const gachaRarityRates=[['Mythic',0.5],['Legendary',2],['Epic',7.5],['Rare',15],['Uncommon',30],['Common',45]];
const gachaGuaranteedRates=[['Mythic',0.5],['Legendary',2],['Epic',17.5],['Rare',80]];
const pickupGear={
 christmasTree:{name:'クリスマス・ツリー',rarity:'Mythic',slot:'weapon',atk:90,def:0,enhanceMaterial:'ダイヤモンド',desc:'「イルミネーションがキラキラ✨️」：攻撃時15%で敵を3ターン行動不能にする。',emoji:'🎄'},
 santaCostume:{name:'サンタクローズコスチューム',rarity:'Legendary',slot:'armor',atk:0,def:75,enhanceMaterial:'ダイヤモンド',desc:'「いくよ！トナカイ！」：敵の攻撃を受ける時15%でそりに乗って回避する。',emoji:'🎅'},
 presentBox:{name:'プレゼントボックス',rarity:'Legendary',slot:'subweapon',atk:35,def:25,enhanceMaterial:'ダイヤモンド',desc:'「サプライズ!!!」：攻撃時20%で発動。50%で最大HPの20%回復、50%で1〜400G獲得。',emoji:'🎁'}
};
let gachaBusy=false;
function getGachaMonth(){const now=new Date();return {year:now.getFullYear(),month:now.getMonth()+1,first:new Date(now.getFullYear(),now.getMonth(),1),last:new Date(now.getFullYear(),now.getMonth()+1,0)};}
function getGachaPeriodText(){const d=getGachaMonth();return `${d.year}年${d.month}月1日〜${d.month}月${d.last.getDate()}日`}
function chooseRarity(guaranteed=false){const rates=guaranteed?gachaGuaranteedRates:gachaRarityRates;let roll=Math.random()*100;for(const [rarity,rate] of rates){roll-=rate;if(roll<0)return rarity;}return guaranteed?'Rare':'Common';}
function pickFrom(list){return list[Math.floor(Math.random()*list.length)];}
function makeGachaReward(rarity){
 if(rarity==='Mythic')return {...pickupGear.christmasTree};
 if(rarity==='Legendary')return {...pickFrom([pickupGear.santaCostume,pickupGear.presentBox])};
 const gearPool=recipes.filter(r=>r.rarity===rarity);
 const materialPool={Common:['木の棒','小さな針','石','スライムゼリー','薬草'],Uncommon:['ゴブリンの牙','魔獣の毛皮','鉄鉱石','薬草'],Rare:['金鉱石','魔獣の毛皮','鉄鉱石','薬草'],Epic:['ダイヤモンド','金鉱石','薬草']}[rarity]||['薬草'];
 const options=[];
 gearPool.forEach(g=>options.push({kind:'gear',value:g,weight:45}));
 materialPool.forEach(m=>options.push({kind:'material',value:m,weight:35}));
 options.push({kind:'consumable',value:rarity==='Common'?'healingPotion':'gentleJelly',weight:20});
 const total=options.reduce((a,b)=>a+b.weight,0);let r=Math.random()*total;
 for(const option of options){r-=option.weight;if(r<0){
  if(option.kind==='gear')return {name:option.value.name,rarity:option.value.rarity,slot:option.value.slot,atk:option.value.atk,def:option.value.def,enhanceMaterial:option.value.enhanceMaterial,desc:option.value.desc,emoji:'⚔️'};
  if(option.kind==='material')return {kind:'material',name:option.value,rarity,emoji:'🪨',amount:rarity==='Epic'?5:rarity==='Rare'?4:rarity==='Uncommon'?3:2};
  return {kind:'consumable',id:option.value,name:consumableData[option.value].name,rarity,emoji:consumableData[option.value].emoji,amount:rarity==='Epic'?3:rarity==='Rare'?2:1};
 }}
 return {kind:'material',name:'薬草',rarity,emoji:'🌿',amount:1};
}
function addGachaReward(reward){
 if(!reward)return;
 if(reward.kind==='material'){
  const amount=Math.max(1,Number(reward.amount)||1);
  state.mats[reward.name]=(state.mats[reward.name]||0)+amount;return;
 }
 if(reward.kind==='consumable'){
  const id=reward.id||Object.entries(consumableData).find(([key,item])=>item.name===reward.name)?.[0];
  if(!id||!consumableData[id])return;
  state.consumables[id]=(state.consumables[id]||0)+Math.max(1,Number(reward.amount)||1);return;
 }
 const gear={...reward,enhanceMaterial:reward.enhanceMaterial||getGearMaterial(reward)};
 gear.instanceId=createGearInstanceId();
 state.gear.push(gear);
}
function getGachaRewardKind(reward){
 if(reward?.kind==='material'||reward?.kind==='consumable'||reward?.kind==='gear')return reward.kind;
 if(reward?.id && consumableData[reward.id])return 'consumable';
 if(Object.values(consumableData).some(item=>item.name===reward?.name))return 'consumable';
 const knownGear=[...recipes,...Object.values(pickupGear)];
 if(reward?.slot||knownGear.some(item=>item.name===reward?.name)||['Mythic','Legendary'].includes(reward?.rarity))return 'gear';
 return 'material';
}
function addMissingGachaRewards(results,before){
 const importedGear=new Map(),importedMats={},importedConsumables={};
 for(const gear of state.gear){const key=(gear.name||'')+'|'+(gear.rarity||'');importedGear.set(key,(importedGear.get(key)||0)+1);}
 for(const [name,count] of Object.entries(state.mats||{}))importedMats[name]=Math.max(0,(count||0)-(before.mats[name]||0));
 for(const [id,count] of Object.entries(state.consumables||{}))importedConsumables[id]=Math.max(0,(count||0)-(before.consumables[id]||0));
 const oldGear=before.gear;
 for(const [key,count] of oldGear)importedGear.set(key,Math.max(0,(importedGear.get(key)||0)-count));
 for(const resultRaw of results){
  const result=resultRaw?.item&&typeof resultRaw.item==='object'?resultRaw.item:resultRaw;
  const kind=getGachaRewardKind(result);
  if(kind==='gear'){
   const key=(result.name||'')+'|'+(result.rarity||'');
   const remaining=importedGear.get(key)||0;
   if(remaining>0)importedGear.set(key,remaining-1);
   else {
    const base=[...recipes,...Object.values(pickupGear)].find(item=>item.name===result.name)||{};
    addGachaReward({...base,...result,kind:'gear'});
   }
  }else if(kind==='material'){
   const name=result.name;
   const amount=Math.max(1,Number(result.amount)||1);
   const covered=importedMats[name]||0;
   if(covered>=amount)importedMats[name]=covered-amount;
   else {const missing=amount-covered;importedMats[name]=0;addGachaReward({...result,kind:'material',amount:missing});}
  }else{
   const id=result.id||Object.entries(consumableData).find(([key,item])=>item.name===result.name)?.[0];
   const amount=Math.max(1,Number(result.amount)||1);
   const covered=importedConsumables[id]||0;
   if(covered>=amount)importedConsumables[id]=covered-amount;
   else {const missing=amount-covered;importedConsumables[id]=0;addGachaReward({...result,id,kind:'consumable',amount:missing});}
  }
 }
}
async function pullGacha(count){
 if(gachaBusy)return;
 if(![1,10].includes(count))return;
 const cost=count===10?3000:300;
 if(state.starFragments<cost){alert('星のカケラが足りません。装備分解で集めることができます。');return;}
 if(!confirm(count===10?'星のカケラ3,000個を使って10回召喚しますか？（10回目はレア以上確定）':'星のカケラ300個を使って1回召喚しますか？'))return;
 gachaBusy=true;
 try{
   const data=await window.rpgSecureApi({action:'draw',count});
   applySecureWallet(data.wallet);
   const results=(data.results||[]).map(result=>result?.item&&typeof result.item==='object'?{...result.item}:result);
   const before={
    gear:new Map(),
    mats:{...(state.mats||{})},
    consumables:{...(state.consumables||{})}
   };
   for(const gear of state.gear){const key=(gear.name||'')+'|'+(gear.rarity||'');before.gear.set(key,(before.gear.get(key)||0)+1);}
   const month=getGachaMonth();
   results.forEach(result=>state.gachaHistory.unshift({date:new Date().toISOString(),month:`${month.year}-${String(month.month).padStart(2,'0')}`,name:result.name||'獲得アイテム',rarity:result.rarity||'Common',emoji:result.emoji||'🎁'}));
   state.gachaHistory=state.gachaHistory.slice(0,30);
   await refreshSecureGacha(false);
   // サーバーの所持品一覧に未反映の結果もバッグへ補完する（反映済み分は重複追加しない）。
   addMissingGachaRewards(results,before);
   save();render();showGachaReveal(results);
 }catch(error){gachaBusy=false;alert(error.message||'召喚に失敗しました。');}
 finally{ /* 演出を閉じるまでは showGachaReveal がロックを保持 */ }
}
async function exchangeGachaItem(key){
 const item=pickupGear[key];if(!item)return;
 const cost=key==='christmasTree'?200:60;
 if(state.gachaTickets<cost){alert(`交換チケットが足りません。必要：${cost}枚／所持：${state.gachaTickets}枚`);return;}
 if(!confirm(`${item.name}と交換しますか？\n交換チケットを${cost}枚使用します。`))return;
 try{const data=await window.rpgSecureApi({action:'exchange',key});applySecureWallet(data.wallet);await refreshSecureGacha(false,true);log('🎟️ 交換所で'+item.name+'を獲得した！');save();render();alert(item.name+'を獲得しました！バッグで確認できます。');}
 catch(error){alert(error.message||'交換できませんでした。');}
}
function applySecureWallet(wallet){if(!wallet)return;state.starFragments=Math.max(0,Number(wallet.star_fragments)||0);state.gachaTickets=Math.max(0,Number(wallet.exchange_tickets)||0);}
function sameGearDefinition(a,b){
 return !!a&&!!b&&(a.name||'')===(b.name||'')&&(a.rarity||'Common')===(b.rarity||'Common')&&(a.slot||inferSlot(a))===(b.slot||inferSlot(b));
}
async function refreshSecureGacha(alsoRender=true,throwOnError=false){
 if(typeof window.rpgSecureApi!=='function')return false;
 try{
  // 旧セーブ装備の移行はサーバーが player_saves.save_data を直接読み取って行う。
  await window.rpgSecureApi({action:'migrate_legacy'});
  const data=await window.rpgSecureApi({action:'wallet'});
  applySecureWallet(data.wallet);
  const rows=(data.inventory||[]).slice().reverse();
  const serverIds=new Set();
  for(const row of rows){
   if(!row?.id||!row.item)continue;
   serverIds.add(row.id);
   const reward={...row.item,secureId:row.id};
   const kind=getGachaRewardKind(reward);
   if(kind==='gear'){
    // IDだけ保存済みでも、バッグに実物がなければ必ず復元する。
    let existing=state.gear.find(item=>item.secureId===row.id);
    if(!existing){
     // 移行対象の旧装備とサーバー行を照合し、既存個体にIDを付与して二重追加を防ぐ。
     existing=state.gear.find(item=>!item.secureId&&sameGearDefinition(item,reward));
     if(existing){existing.secureId=row.id;}
     else addGachaReward(reward);
    }
   }else{
    const known=new Set(state.secureGachaIds||[]);
    if(!known.has(row.id))addGachaReward(reward);
   }
  }
  // DBに残っているIDだけを保持。古いローカルIDのせいで復元が止まる問題を解消。
  state.secureGachaIds=[...serverIds];
  if(alsoRender){save();render();}
  return true;
 }catch(error){
  console.warn('ガチャ残高の同期に失敗:',error);
  if(throwOnError)throw error;
  return false;
 }
}
async function checkDeveloperAccess(){
 const button=document.getElementById('developerMenuButton');if(!button||typeof window.rpgSecureApi!=='function')return;
 try{const result=await window.rpgSecureApi({action:'admin_check'});button.hidden=!result.isAdmin;window.rpgIsAdmin=!!result.isAdmin;}
 catch(_){button.hidden=true;window.rpgIsAdmin=false;}
}
function getDeveloperItemCatalog(){
 const items=[];
 const gearByName=new Map();
 [...recipes,...Object.values(pickupGear),...(state.gear||[])].forEach(gear=>{
  if(!gear||!gear.name)return;
  if(!gearByName.has(gear.name))gearByName.set(gear.name,{kind:'gear',key:'gear:'+gear.name,name:gear.name,rarity:gear.rarity||'Common',value:gear});
 });
 items.push(...gearByName.values());
 Object.keys(state.mats||{}).forEach(name=>items.push({kind:'material',key:'material:'+name,name,rarity:'素材',value:name}));
 Object.entries(consumableData).forEach(([id,item])=>items.push({kind:'consumable',key:'consumable:'+id,name:item.name,rarity:'消耗品',value:id}));
 return items;
}
function renderDeveloperItemOptions(){
 const select=document.getElementById('devItemSelect');
 if(!select)return;
 const category=document.getElementById('devItemCategory')?.value||'all';
 const query=(document.getElementById('devItemSearch')?.value||'').trim().toLowerCase();
 const previous=select.value;
 const items=getDeveloperItemCatalog().filter(item=>(category==='all'||item.kind===category)&&(item.name+' '+item.rarity).toLowerCase().includes(query));
 select.innerHTML=items.length?items.map(item=>`<option value="${escapeHTML(item.key)}">${escapeHTML(item.name)} · ${escapeHTML(item.rarity)}</option>`).join(''):'<option value="">該当するアイテムがありません</option>';
 if(items.some(item=>item.key===previous))select.value=previous;
}
async function runDeveloperGrant(){
 if(!window.rpgIsAdmin){alert('管理者権限がありません。');return;}
 const type=document.getElementById('devGrantType').value;const amount=Number(document.getElementById('devGrantAmount').value);const status=document.getElementById('devGrantStatus');
 if(!Number.isSafeInteger(amount)||amount<1||amount>1000000){status.textContent='1〜1,000,000の整数を入力してください。';return;}
 try{
  if(type==='starFragments'||type==='tickets'){
   const data=await window.rpgSecureApi({action:'admin_grant',starFragments:type==='starFragments'?amount:0,tickets:type==='tickets'?amount:0});applySecureWallet(data.wallet);
  }else if(type==='gold')state.gold+=amount;
  else if(type==='xp'){state.xp+=amount;while(state.xp>=state.level*30){state.xp-=state.level*30;state.level++;state.maxHp+=10;state.hp=state.maxHp;}}
  else if(type==='level'){state.level=Math.min(999,state.level+amount);state.maxHp+=10*amount;state.hp=state.maxHp;}
  else if(type==='healingPotion'||type==='gentleJelly')state.consumables[type]=(state.consumables[type]||0)+amount;
  else if(type==='material'){const material=document.getElementById('devMaterial').value;state.mats[material]=(state.mats[material]||0)+amount;}
  else if(type==='namedItem'){
   const selectedKey=document.getElementById('devItemSelect')?.value;
   const item=getDeveloperItemCatalog().find(entry=>entry.key===selectedKey);
   if(!item)throw new Error('付与するアイテムを選択してください。');
   if(item.kind==='material')state.mats[item.value]=(state.mats[item.value]||0)+amount;
   else if(item.kind==='consumable')state.consumables[item.value]=(state.consumables[item.value]||0)+amount;
   else if(item.kind==='gear'){
    if(amount>100)throw new Error('装備の一括付与は100個までです。');
    for(let i=0;i<amount;i++){
     const gear={...item.value,enhanceMaterial:item.value.enhanceMaterial||getGearMaterial(item.value)};
     gear.instanceId=createGearInstanceId();
     state.gear.push(gear);
    }
   }
  }
  else if(type.startsWith('gear')){
   const rarity=type.slice(4);const pool=rarity==='Mythic'?[pickupGear.christmasTree]:rarity==='Legendary'?[pickupGear.santaCostume,pickupGear.presentBox]:recipes.filter(r=>r.rarity===rarity);
   if(!pool.length)throw new Error('このレアリティの装備がありません。');
   for(let i=0;i<Math.min(amount,100);i++){const g=pool[i%pool.length];state.gear.push({...g,instanceId:createGearInstanceId(),enhanceMaterial:g.enhanceMaterial||'ダイヤモンド'});}
  }
  save();render();status.textContent='付与しました。';
 }catch(error){status.textContent=error.message||'付与できませんでした。';}
}

function showGachaReveal(results){
 const overlay=document.getElementById('gachaRevealOverlay'),status=document.getElementById('gachaRevealStatus'),area=document.getElementById('gachaRevealResults'),close=document.getElementById('gachaRevealClose');
 if(!overlay||!area)return;
 gachaBusy=true;overlay.hidden=false;status.textContent='星の光が集まっている……';area.innerHTML='';close.hidden=true;
 setTimeout(()=>{
  status.textContent='✨ 召喚結果 ✨';
  area.innerHTML=results.map((item,i)=>`<div class="gacha-result-card rarity-${String(item.rarity).toLowerCase()}"><span>${item.emoji||'🎁'}</span><div><b>${escapeHTML(item.name)}</b><small>${item.rarity}${item.amount?` · ×${item.amount}`:''}</small></div></div>`).join('');
  close.hidden=false;
 },1250);
}
function closeGachaReveal(){const overlay=document.getElementById('gachaRevealOverlay');if(overlay)overlay.hidden=true;gachaBusy=false;}
function renderGacha(){
 const month=getGachaMonth();const period=document.getElementById('gachaPeriod');if(period)period.textContent=getGachaPeriodText()+' 開催';
 const banner=document.getElementById('gachaBannerMonth');if(banner)banner.textContent=`${month.month}月限定ピックアップ`;
 const fragments=document.getElementById('starFragmentCount');if(fragments)fragments.textContent=(state.starFragments||0).toLocaleString('ja-JP')+'個';
 const tickets=document.getElementById('gachaTicketCount');if(tickets)tickets.textContent=(state.gachaTickets||0).toLocaleString('ja-JP')+'枚';
 const history=document.getElementById('gachaHistory');if(history){const entries=state.gachaHistory||[];history.innerHTML=entries.length?entries.slice(0,12).map(item=>`<div class="gacha-history-row"><span>${item.emoji||'🎁'}</span><b>${escapeHTML(item.name)}</b><small class="${String(item.rarity).toLowerCase()}-text">${item.rarity}</small></div>`).join(''):'<div class="empty">まだ召喚履歴はありません。</div>';}
}

function render(){
document.getElementById('lv').textContent=state.level;document.getElementById('gold').textContent=state.gold+' G';document.getElementById('kills').textContent=state.kills;
document.getElementById('hpText').textContent=state.hp+' / '+state.maxHp;document.getElementById('hpBar').style.width=Math.min(100,state.hp/state.maxHp*100)+'%';
document.getElementById('xpText').textContent=state.xp+' / '+state.level*30;document.getElementById('xpBar').style.width=Math.min(100,state.xp/(state.level*30)*100)+'%';
document.getElementById('atk').textContent=totalAtk();document.getElementById('def').textContent=totalDef();document.getElementById('crit').textContent='5%';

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
document.getElementById('battleLv').textContent=state.level;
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
renderDismantle();
renderGacha();
renderPlayerProfile();
renderLog();
}
let currentRanking='level';
let chatRefreshTimer=null;
function openSettings(){
    const overlay=document.getElementById('settingsOverlay');if(!overlay)return;
    overlay.hidden=false;showSettingsPage('profile');renderPlayerProfile();
}
function closeSettings(){const overlay=document.getElementById('settingsOverlay');if(overlay)overlay.hidden=true;}
function showSettingsPage(page){
    ['profile','ranking','game','account','developer'].forEach(key=>{
        const panel=document.getElementById('settings'+key.charAt(0).toUpperCase()+key.slice(1));
        if(panel)panel.hidden=key!==page;
    });
    document.querySelectorAll('.settings-menu-button').forEach(button=>button.classList.toggle('active',button.dataset.settingsPage===page));
    if(page==='profile')renderPlayerProfile();
    if(page==='ranking')loadRanking(currentRanking);
    if(page==='developer'&&!window.rpgIsAdmin)showSettingsPage('profile');
}
function renderPlayerProfile(){
    const name=window.rpgPlayerName||localStorage.getItem('ffrpg_username')||'プレイヤー';
    const set=(id,value)=>{const el=document.getElementById(id);if(el)el.textContent=value;};
    set('profilePlayerName',name);set('profileLevel',state.level);set('profileKills',state.kills);set('profileGold',state.gold+' G');set('profileEquipment',equippedSummary());
}
async function loadRanking(type='level'){
    currentRanking=type;
    document.querySelectorAll('[data-ranking]').forEach(button=>button.classList.toggle('active',button.dataset.ranking===type));
    const area=document.getElementById('rankingList');if(!area)return;
    const client=window.rpgSupabase;
    if(!client){area.innerHTML='<div class="empty">ランキングに接続できません。</div>';return;}
    area.innerHTML='<div class="empty">ランキングを読み込んでいます...</div>';
    const column=type==='kills'?'kills':'level';
    const {data,error}=await client.from('player_rankings').select('username,level,kills').order(column,{ascending:false}).limit(50);
    if(error){area.innerHTML='<div class="empty">ランキングを取得できません。Supabaseの設定SQLを実行してください。</div>';return;}
    if(!data||!data.length){area.innerHTML='<div class="empty">まだランキングデータがありません。</div>';return;}
    area.innerHTML=data.map((row,index)=>`<div class="ranking-row"><div class="ranking-rank">${index+1}位</div><div class="ranking-player">${escapeHTML(row.username||'プレイヤー')}</div><div class="ranking-value">${type==='kills'?'討伐 '+Number(row.kills||0):'Lv.'+Number(row.level||1)}</div></div>`).join('');
}
async function reportGlobalChatMessage(messageId){
    if(!confirm('この投稿を運営に通報しますか？'))return;
    const client=window.rpgSupabase;if(!client)return;
    const {data:{session}}=await client.auth.getSession();
    if(!session){alert('ログインしてください。');return;}
    const {error}=await client.from('global_chat_reports').insert({message_id:messageId,reporter_id:session.user.id});
    if(error){alert(error.code==='23505'?'この投稿はすでに通報済みです。':'通報できませんでした。');return;}
    alert('通報を受け付けました。確認できるよう運営に記録しました。');
}
function escapeHTML(value){return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function initGlobalChat(){
    const form=document.getElementById('globalChatForm');if(!form||form.dataset.ready==='1')return;form.dataset.ready='1';
    const input=document.getElementById('globalChatInput');
    form.addEventListener('submit',async event=>{
        event.preventDefault();
        const message=input.value.trim();const status=document.getElementById('globalChatStatus');
        if(!message)return;
        if(message.length>300){status.textContent='メッセージは300文字以内にしてください。';return;}
        const client=window.rpgSupabase;
        if(!client){status.textContent='チャットに接続できません。';return;}
        const {data:{session}}=await client.auth.getSession();
        if(!session){status.textContent='ログインしてください。';return;}
        status.textContent='送信中...';
        const {error}=await client.from('global_chat_messages').insert({user_id:session.user.id,message});
        if(error){status.textContent='投稿できませんでした。少し待ってから再度お試しください。';return;}
        input.value='';status.textContent='投稿しました。';await loadGlobalChat();
    });
    loadGlobalChat();
    if(chatRefreshTimer)clearInterval(chatRefreshTimer);
    chatRefreshTimer=setInterval(loadGlobalChat,10000);
}
async function loadGlobalChat(){
    const area=document.getElementById('globalChatMessages');if(!area)return;
    const client=window.rpgSupabase;if(!client){area.innerHTML='<div class="empty">チャットに接続できません。</div>';return;}
    const {data,error}=await client.from('global_chat_messages').select('id,message,created_at,username').order('created_at',{ascending:false}).limit(50);
    if(error){area.innerHTML='<div class="empty">チャットの準備がまだ完了していません。設定SQLを実行してください。</div>';return;}
    if(!data||!data.length){area.innerHTML='<div class="empty">まだ投稿はありません。最初のメッセージを送ってみましょう！</div>';return;}
    const wasNearBottom=area.scrollHeight-area.scrollTop-area.clientHeight<45;
    area.replaceChildren();
    data.reverse().forEach(row=>{
        const message=document.createElement('div');message.className='chat-message';
        const head=document.createElement('div');head.className='chat-message-head';
        const name=document.createElement('span');name.className='chat-message-name';name.textContent=row.username||'プレイヤー';
        const time=document.createElement('time');time.className='chat-message-time';const date=new Date(row.created_at);time.textContent=date.toLocaleString('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
        const body=document.createElement('div');body.className='chat-message-body';body.textContent=row.message;
        const report=document.createElement('button');report.type='button';report.className='chat-report-button';report.textContent='通報';report.addEventListener('click',()=>reportGlobalChatMessage(row.id));
        head.append(name,time);message.append(head,body,report);area.appendChild(message);
    });
    if(wasNearBottom)area.scrollTop=area.scrollHeight;
}
document.getElementById('settingsOverlay')?.addEventListener('click',event=>{if(event.target.id==='settingsOverlay')closeSettings();});
document.getElementById('settingsLogoutButton')?.addEventListener('click',async()=>{
    if(!confirm('ログアウトしますか？最新のセーブを保存してからログアウトします。'))return;
    const client=window.rpgSupabase;if(!client)return;
    await client.auth.signOut();location.reload();
});
window.addEventListener('keydown',event=>{if(event.key==='Escape')closeSettings();});
window.addEventListener('rpg-account-ready',initGlobalChat);
if(window.rpgSupabase)initGlobalChat();

if(enemy){turnLocked=false;render();log(enemy.name+'が目の前にいる。戦闘を再開しよう！');}
else{currentArea=state.currentArea||'grassland';newEnemy();}
log('草原の風が吹いている……冒険を始めよう！');
render();
save();
refreshSecureGacha(true);
checkDeveloperAccess();
function updateDeveloperGrantFields(){
 const type=document.getElementById('devGrantType')?.value;
 const materialWrap=document.getElementById('devMaterialWrap');
 const namedWrap=document.getElementById('devNamedItemWrap');
 if(materialWrap)materialWrap.hidden=type!=='material';
 if(namedWrap)namedWrap.hidden=type!=='namedItem';
 if(type==='namedItem')renderDeveloperItemOptions();
}
document.getElementById('devGrantType')?.addEventListener('change',updateDeveloperGrantFields);
document.getElementById('devItemSearch')?.addEventListener('input',renderDeveloperItemOptions);
document.getElementById('devItemCategory')?.addEventListener('change',renderDeveloperItemOptions);
updateDeveloperGrantFields();
