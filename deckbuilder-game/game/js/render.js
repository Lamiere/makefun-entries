(function(){'use strict';window.MT=window.MT||{};
function esc(s){return MT.esc?MT.esc(s):String(s==null?'':s);}
function call(name){var a=[].slice.call(arguments,1);if(typeof MT[name]==='function'){if(MT.audio)MT.audio.play('click');return MT[name].apply(null,a);}if(MT.ui)MT.ui.toast('Menyiapkan…');}
function cardOf(id){if(typeof MT.cardById==='function'){var c=MT.cardById(id);if(c)return c;}var arr=MT.cards||[];for(var i=0;i<arr.length;i++)if(arr[i].id===id)return arr[i];return null;}
function counts(){return ((MT.cards&&MT.cards.length)||60)+' kartu · '+((MT.enemies&&MT.enemies.length)||15)+' musuh · 3 act';}
function bg(lit){
 return '<svg class="bg-svg" viewBox="0 0 1280 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
 +'<rect width="1280" height="900" fill="#0d2b2e"/><circle cx="1080" cy="120" r="52" fill="#f6ead2" opacity=".9"/><circle cx="1058" cy="108" r="48" fill="#0d2b2e" opacity=".25"/>'
 +(lit?'<polygon points="235,150 1150,60 1150,300" fill="#f2b33d" opacity=".20"/><polygon points="235,150 40,40 40,330" fill="#f2b33d" opacity=".12"/>':'<polygon points="235,150 900,90 900,260" fill="#f2b33d" opacity=".10"/>')
 +'<g><rect x="190" y="150" width="90" height="430" fill="#e8dcc0"/><rect x="190" y="230" width="90" height="52" fill="#b84a32"/><rect x="190" y="340" width="90" height="52" fill="#b84a32"/><rect x="190" y="450" width="90" height="52" fill="#b84a32"/>'
 +'<rect x="178" y="112" width="114" height="44" rx="8" fill="#123a3a"/><circle cx="235" cy="134" r="'+(lit?30:20)+'" fill="#f2b33d"/><polygon points="168,112 302,112 235,58" fill="#b84a32"/>'
 +'<rect x="222" y="505" width="26" height="75" rx="12" fill="#123a3a"/></g>'
 +'<path d="M0 610 Q180 560 360 610 T720 610 T1080 610 T1440 610 V900 H0 Z" fill="#123a3a"/>'
 +'<path d="M0 680 Q200 635 400 680 T800 680 T1200 680 T1600 680 V900 H0 Z" fill="#0a2325"/>'
 +'<g fill="none" stroke="#9db8b2" stroke-width="5" opacity=".55"><path d="M60 710 q45-24 90 0"/><path d="M430 760 q45-24 90 0"/><path d="M820 715 q45-24 90 0"/><path d="M1080 790 q45-24 90 0"/></g>'
 +'<g class="fogband" fill="#cfe0da" opacity=".16"><ellipse cx="300" cy="560" rx="340" ry="42"/><ellipse cx="900" cy="500" rx="420" ry="50"/><ellipse cx="650" cy="640" rx="520" ry="44"/></g>'
 +'<g fill="#f6ead2"><circle cx="520" cy="90" r="3"/><circle cx="700" cy="150" r="2.5"/><circle cx="880" cy="70" r="3"/><circle cx="420" cy="190" r="2.5"/><circle cx="1180" cy="250" r="2.5"/></g></svg>';
}
function intentHTML(it,prefix){
 if(!it)return '';
 var icon='⚔',cls='';
 if(it.type==='defend'||it.type==='block'){icon='🛡';cls=' def';}
 else if(it.type==='buff'){icon='⬆';cls=' buff';}
 else if(it.type==='debuff'||it.type==='special'||it.type==='summon'){icon='☠';cls=' special';}
 else if(it.type==='attack'){icon='⚔';}
 var val=(it.value!=null&&it.value!=='')?' '+it.value:'';
 return '<div class="intent'+cls+'">'+icon+val+' · '+esc(it.label||it.type||'Niat')+'</div>';
}
function badges(o){
 var b='';
 if(o.block)b+='<span class="badge">🛡 Blok '+o.block+'</span>';
 if(o.strength)b+='<span class="badge">💪 Kuat +'+o.strength+'</span>';
 if(o.weak)b+='<span class="badge">🌀 Lemah '+o.weak+'</span>';
 if(o.vuln)b+='<span class="badge">🎯 Rentan '+o.vuln+'</span>';
 return b?'<div class="badges">'+b+'</div>':'';
}
function titleScreen(st){
 return '<div class="screen" style="height:100vh">'+bg(true)+'<div class="title-wrap"><div>'
 +'<div class="countline">☀ '+counts()+'</div><h1 class="big">Mercusuar<br>Terakhir</h1>'
 +'<p class="subtitle">Kau penjaga lampu terakhir. Kabut menelan dermaga, tangga, dan ruang lampu — jaga <b style="color:#f2b33d">Cahaya</b> tetap menyala, atau pantai hilang selamanya.</p>'
 +'<button class="btn" data-act="new">▶ Mulai Menjaga Lampu</button>'
 +'<p style="margin-top:14px;font-size:15px">Roguelike deckbuilder · 3 act: Dermaga → Tangga Kabut → Ruang Lampu</p></div>'
 +'<div class="panel how"><h2 style="color:#f2b33d;margin-bottom:8px">Cara Main</h2><ul>'
 +'<li><b>☀ Cahaya vs 🌫 Kabut:</b> Cahaya mengungkap niat musuh berikutnya; Kabut menguatkan musuh.</li>'
 +'<li><b>🌊 Arus:</b> mainkan suit berurutan — 🔥 Api, ☀ Cahaya, 🌩 Badai, ◆ Kaca — untuk rantai bonus.</li>'
 +'<li><b>Kartu:</b> klik kartu diri/semua untuk langsung main; kartu musuh: klik kartu, lalu klik musuh.</li>'
 +'<li><b>Energi 3/giliran</b>, tangan 5 kartu. Tekan <b>E</b> atau tombol Akhiri Giliran.</li>'
 +'<li>Pilih jalan bercabang di peta, kumpulkan relik, kalahkan boss tiap act.</li></ul>'
 +'<div class="countline" style="margin-top:14px">'+counts()+' · relik · toko · api unggun</div></div></div></div>';
}
function mapScreen(st){
 var nodes=(st.map&&st.map.nodes)||[],maxRow=1,maxCol=1,i;
 nodes.forEach(function(n){maxRow=Math.max(maxRow,n.row||0);maxCol=Math.max(maxCol,n.col||0);});
 function X(n){return maxCol?14+(n.col/maxCol)*72:50;}
 function Y(n){return 89-((n.row||0)/maxRow)*68;}
 var byId={};nodes.forEach(function(n){byId[n.id]=n;});
 var lines='';
 nodes.forEach(function(n){(n.links||[]).forEach(function(id){var m=byId[id];if(m)lines+='<line x1="'+X(n)+'" y1="'+Y(n)+'" x2="'+X(m)+'" y2="'+Y(m)+'" stroke="'+(n.done?'#f2b33d':'#5b7d7a')+'" stroke-width="0.7" stroke-dasharray="1.6 1.2"/>';});});
 var icons={combat:'⚔',elite:'★',event:'?',shop:'🪙',rest:'🔥',boss:'☠',treasure:'✦'};
 var html=nodes.map(function(n){
  var cls='map-node'+(n.available?' available':'')+(n.done?' done':'')+(n.current?' current':'')+(n.type==='boss'?' boss':'');
  return '<button type="button" class="'+cls+'" style="left:'+X(n)+'%;top:'+Y(n)+'%" data-node="'+esc(n.id)+'" '+(n.available?'':'disabled')+' title="'+esc(n.type)+'">'+(icons[n.type]||'•')+'</button>';
 }).join('');
 var acts=(MT.config&&MT.config.acts)||[],act=acts[(st.act||1)-1]||{};
 return '<div class="screen">'+bg(false)+'<div class="map-wrap"><div class="map-board">'
 +'<svg style="position:absolute;inset:0;width:100%;height:100%;z-index:1" viewBox="0 0 100 100" preserveAspectRatio="none">'+lines+'</svg>'+html
 +'<div style="position:absolute;left:18px;top:14px;z-index:4;background:rgba(8,30,32,.88);border-radius:12px;padding:8px 14px;pointer-events:none"><h1 style="font-size:34px;color:#fff3d6">Act '+(st.act||1)+' — '+esc(act.name||'')+'</h1><p>'+esc(act.sub||'Pilih jalanmu menembus kabut.')+'</p></div></div>'
 +'<aside class="panel legend"><h2 style="color:#f2b33d">Peta Pantai</h2>'
 +'<div>⚔ <b>Pertarungan</b></div><div>★ <b>Elite</b> — relik</div><div>? <b>Peristiwa</b></div><div>🪙 <b>Toko</b></div><div>🔥 <b>Api Unggun</b> — istirahat</div><div>☠ <b>Boss</b> — puncak act</div>'
 +'<p style="line-height:1.45;margin-top:10px">Node berdenyut bisa dipilih. Jalan bercabang — semua bermuara ke boss di puncak.</p>'
 +(st.message?'<p class="msg">'+esc(st.message)+'</p>':'')
 +'<div class="countline" style="font-size:14px">'+counts()+'</div></aside></div></div>';
}
function combatScreen(st){
 var p=st.player||{},sel=st.selectedCard;
 var enemies=(st.enemies||[]).map(function(e,idx){
  var pct=e.maxHp?Math.max(0,e.hp/e.maxHp*100):0;
  var targetable=(sel!=null&&sel!==undefined&&e.hp>0);
  return '<article class="enemy'+(e.boss?' boss':'')+(e.elite?' elite':'')+(targetable?' targetable':'')+(e.hp<=0?' dead':'')+'" data-enemy="'+idx+'">'
   +'<div style="font-weight:900;color:#b84a32">'+(e.boss?'☠ BOSS':(e.elite?'★ ELITE':'Musuh'))+'</div>'
   +'<div class="icon">'+esc(e.icon||'🌫')+'</div><h3>'+esc(e.name||'Penghuni Kabut')+'</h3>'
   +intentHTML(e.intent)
   +(e.revealed&&e.nextIntent?'<div class="next-intent">Berikutnya: '+esc(e.nextIntent.label||e.nextIntent.type)+' '+(e.nextIntent.value!=null?e.nextIntent.value:'')+'</div>'
     :(!e.revealed&&e.hp>0?'<div><button type="button" class="reveal-btn" data-reveal="'+idx+'" '+((st.light||0)>=1?'':'disabled')+'>☀ Ungkap · 1 Cahaya</button></div>':''))
   +'<div class="bar ehp"><i style="width:'+pct+'%"></i></div><div class="hpnum">❤ '+e.hp+'/'+e.maxHp+(e.block?' · 🛡 '+e.block:'')+'</div>'
   +badges(e)+'</article>';
 }).join('');
 var hand=(st.hand||[]).map(function(id,i){
  var c=cardOf(id);if(!c)return '';
  return MT.cardHTML(c,{index:i,selected:sel===i,unaffordable:(c.cost>(st.energy||0))});
 }).join('');
 var log=(st.log||[]).slice(-7).map(function(l){return '<div>'+esc(l)+'</div>';}).join('');
 var hpPct=p.maxHp?Math.max(0,p.hp/p.maxHp*100):0;
 return '<div class="screen with-meters'+((st.chain||0)>=1?' has-chain':'')+'">'+bg((st.light||0)>=5)
 +((st.chain||0)>=1?'<div class="chain-banner">🌊 ARUS ×'+st.chain+(st.lastSuit?' · '+esc(st.lastSuit):'')+'</div>':'')
 +'<div class="combat-grid"><aside class="player-panel"><div class="keeper">🧥</div><h2>Penjaga Lampu</h2>'
 +'<div class="big-hp">❤ '+p.hp+'/'+p.maxHp+'</div><div class="bar hp" style="width:100%"><i style="width:'+hpPct+'%"></i></div>'
 +'<div class="statline"><span>🛡 Blok</span><b>'+(p.block||0)+'</b></div>'
 +'<div class="statline"><span>💪 Kekuatan</span><b>'+(p.strength||0)+'</b></div>'
 +'<div class="statline"><span>🌀 Lemah</span><b>'+(p.weak||0)+'</b></div>'
 +'<div class="statline"><span>🎯 Rentan</span><b>'+(p.vuln||0)+'</b></div>'
 +'<div class="statline"><span>☀ Cahaya</span><b>'+(st.light||0)+'/'+((MT.config&&MT.config.maxLight)||10)+'</b></div>'
 +'<div class="statline"><span>🌫 Kabut</span><b>'+(st.fog||0)+'</b></div>'
 +(st.message?'<p class="msg" style="margin-top:10px">'+esc(st.message)+'</p>':'<p style="margin-top:10px;font-size:14px;line-height:1.4">Klik kartu, lalu target. Ungkap niat musuh dengan Cahaya.</p>')
 +'</aside><section class="enemies">'+enemies+'</section>'
 +'<aside class="log-panel"><h3>📜 Catatan Penjaga</h3><div class="log">'+(log||'<div>Kabut bergerak…</div>')+'</div><div class="log-counts">'+counts()+'<br>Energi '+(st.energy||0)+'/'+(st.maxEnergy||3)+' · Tangan '+(st.hand?st.hand.length:0)+' kartu</div></aside></div>'
 +'<div class="hand-zone"><div class="pile"><div class="n">'+(st.deck?st.deck.length:0)+'</div>🂠 Dek<br><span style="font-size:13px">Buang '+(st.discard?st.discard.length:0)+' · Lenyap '+(st.exhaustPile?st.exhaustPile.length:0)+'</span></div>'
 +'<div class="hand">'+hand+'</div>'
 +'<div><div class="pile" style="margin-bottom:10px"><div class="n">'+(st.discard?st.discard.length:0)+'</div>🗑 Buang</div>'
 +'<button type="button" class="btn danger endturn" data-act="end">Akhiri Giliran (E) ⏭</button></div></div>'
 +'</div>';
}
function rewardScreen(st){
 var r=st.reward||{},cards=(r.cards||[]).map(function(id,i){var c=cardOf(id);return c?'<div class="shop-card-wrap">'+MT.cardHTML(c,{button:false})+'<button class="btn" data-reward="'+i+'">Ambil Kartu</button></div>':'';}).join('');
 var relic=r.relicId&&MT.relicOf?MT.relicOf(r.relicId):null;
 return '<div class="screen">'+bg(true)+'<div class="center-screen"><h1>🏆 Kabut Mundur!</h1>'
 +'<p>Hadiah: <b style="color:#f2b33d">🪙 '+(r.gold||0)+' emas</b>'+(relic?' · Relik <b>'+esc(relic.icon||'✦')+' '+esc(relic.name)+'</b> — '+esc(relic.text||''):'')+'</p>'
 +'<p>Pilih 1 kartu untuk dekmu:</p><div class="choices">'+cards+'</div>'
 +'<button class="btn secondary" data-act="skip-reward">Lewati Kartu → Peta</button></div></div>';
}
function shopScreen(st){
 var s=st.shop||{};
 var cards=(s.cards||[]).map(function(it,i){var c=cardOf(it.id);if(!c)return '';
  return '<div class="shop-card-wrap">'+MT.cardHTML(c,{button:false,unaffordable:it.sold})+'<button class="btn" data-shop-card="'+i+'" '+(it.sold||(st.gold||0)<it.price?'disabled':'')+'>'+(it.sold?'Terjual':'🪙 '+it.price+' — Beli')+'</button></div>';}).join('');
 var rel=s.relic,ro=rel&&MT.relicOf?MT.relicOf(rel.id):null;
 return '<div class="screen">'+bg(false)+'<div class="center-screen"><h1>🪙 Toko Dermaga</h1>'
 +'<p>Emasmu: <b style="color:#f2b33d">🪙 '+(st.gold||0)+'</b> · Dek '+(st.deck?st.deck.length:0)+' kartu</p>'
 +'<div class="choices">'+cards
 +(ro?'<div class="choice"><h3>'+esc(ro.icon||'✦')+' '+esc(ro.name)+'</h3><p>'+esc(ro.text||'')+'</p><div class="price">🪙 '+rel.price+'</div><button class="btn" data-act="shop-relic" '+(rel.sold||(st.gold||0)<rel.price?'disabled':'')+' style="margin-top:10px">'+(rel.sold?'Terjual':'Beli Relik')+'</button></div>':'')
 +'</div><button class="btn secondary" data-act="leave-shop">Pergi → Peta</button></div></div>';
}
function restScreen(st){
 var p=st.player||{};
 return '<div class="screen">'+bg(true)+'<div class="center-screen"><div style="font-size:84px">🔥</div><h1>Api Unggun Penjaga</h1>'
 +'<p>❤ '+p.hp+'/'+p.maxHp+' · Kabut menunggu di luar lingkaran cahaya.</p><div class="choices">'
 +'<button class="choice" data-rest="heal"><h3>🛌 Istirahat</h3>Sembuhkan luka dan lanjut menjaga lampu.</button>'
 +'<button class="choice" data-rest="upgrade"><h3>🔨 Asah Kartu</h3>Tingkatkan satu kartu di dekmu.</button>'
 +'<button class="choice" data-rest="leave"><h3>🚶 Lanjut</h3>Tinggalkan api, kembali ke peta.</button>'
 +'</div></div></div>';
}
function eventScreen(st){
 var ev=st.event||{title:'Suara dari Kabut',text:'Sesuatu bergerak di dermaga…',choices:[]};
 var choices=(ev.choices||[]).map(function(c,i){return '<button class="choice" data-event="'+i+'"><h3>'+esc(c.label)+'</h3>'+esc(c.desc||'')+'</button>';}).join('');
 return '<div class="screen">'+bg(false)+'<div class="center-screen"><div style="font-size:72px">?</div><h1>'+esc(ev.title)+'</h1><p>'+esc(ev.text)+'</p>'
 +'<div class="choices">'+choices+'</div></div></div>';
}
function endScreen(st,won){
 var s=st.stats||{};
 return '<div class="screen">'+bg(won)+'<div class="center-screen"><div class="end-card">'
 +'<div style="font-size:84px;line-height:1;color:#f2b33d">'+(won?'☀':'🌫')+'</div>'
 +'<h1>'+(won?'Lampu Menyala Lagi!':'Kabut Menelan Pantai')+'</h1>'
 +'<p>'+(won?'Fajar datang. Kapal-kapal menemukan jalan pulang, dan penjaga terakhir akhirnya bisa beristirahat.':'Lampu padam… tapi penjaga berikutnya akan menyalakannya lagi. Coba run baru!')+'</p>'
 +'<div class="stats"><div class="statbox"><b>'+(s.kills||0)+'</b>Musuh dikalahkan</div>'
 +'<div class="statbox"><b>'+(s.cardsPlayed||0)+'</b>Kartu dimainkan</div>'
 +'<div class="statbox"><b>'+(s.turns||0)+'</b>Giliran</div>'
 +'<div class="statbox"><b>'+(s.damageDealt||0)+'</b>Total kerusakan</div>'
 +'<div class="statbox"><b>'+(st.act||1)+'/3</b>Act dicapai</div></div>'
 +'<button class="btn" data-act="restart">↻ Main Lagi — Jaga Lampu</button>'
 +'<div class="countline">'+counts()+'</div></div></div></div>';
}
function bind(st){
 var app=document.getElementById('app');if(!app)return;
 app.querySelectorAll('[data-act]').forEach(function(el){el.addEventListener('click',function(){
  var a=el.getAttribute('data-act');
  if(a==='new')call('newRun');else if(a==='end')call('endTurn');
  else if(a==='skip-reward')call('chooseReward',-1);
  else if(a==='shop-relic')call('shopBuyRelic');
  else if(a==='leave-shop')call('leaveShop');
  else if(a==='restart')call('restart');
 });});
 app.querySelectorAll('[data-node]').forEach(function(el){el.addEventListener('click',function(){var v=el.getAttribute('data-node');call('chooseNode',/^-?\d+$/.test(v)?parseInt(v,10):v);});});
 app.querySelectorAll('[data-hand]').forEach(function(el){el.addEventListener('click',function(){
  var i=parseInt(el.getAttribute('data-hand'),10),c=cardOf((st.hand||[])[i]);if(!c)return;
  if(c.target==='enemy')call('selectCard',i);else call('playCard',i);
 });});
 app.querySelectorAll('[data-enemy]').forEach(function(el){el.addEventListener('click',function(){
  if(st.selectedCard!=null)call('playCard',st.selectedCard,parseInt(el.getAttribute('data-enemy'),10));
 });});
 app.querySelectorAll('[data-reveal]').forEach(function(el){el.addEventListener('click',function(ev){ev.stopPropagation();call('revealIntent',parseInt(el.getAttribute('data-reveal'),10));});});
 app.querySelectorAll('[data-reward]').forEach(function(el){el.addEventListener('click',function(){call('chooseReward',parseInt(el.getAttribute('data-reward'),10));});});
 app.querySelectorAll('[data-shop-card]').forEach(function(el){el.addEventListener('click',function(){call('shopBuyCard',parseInt(el.getAttribute('data-shop-card'),10));});});
 app.querySelectorAll('[data-rest]').forEach(function(el){el.addEventListener('click',function(){call('rest',el.getAttribute('data-rest'));});});
 app.querySelectorAll('[data-event]').forEach(function(el){el.addEventListener('click',function(){call('eventChoice',parseInt(el.getAttribute('data-event'),10));});});
}
MT.render=function(){
 var app=document.getElementById('app');if(!app)return;
 var st=MT.state||{screen:'title'};
 var body='';
 if(st.screen==='map')body=mapScreen(st);
 else if(st.screen==='combat')body=combatScreen(st);
 else if(st.screen==='reward')body=rewardScreen(st);
 else if(st.screen==='shop')body=shopScreen(st);
 else if(st.screen==='rest')body=restScreen(st);
 else if(st.screen==='event')body=eventScreen(st);
 else if(st.screen==='victory')body=endScreen(st,true);
 else if(st.screen==='defeat')body=endScreen(st,false);
 else body=titleScreen(st);
 var chrome='';
 if(st.screen!=='title'&&MT.ui)chrome=MT.ui.topBar(st)+(st.screen==='combat'?MT.ui.meters(st):'');
 app.innerHTML=chrome+body;
 bind(st);
};
})();
