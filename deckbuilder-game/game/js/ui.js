(function(){'use strict';window.MT=window.MT||{};
if(!MT.esc)MT.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var toastTimer=null;
function relicOf(id){var r=MT.relics;if(!r)return null;if(Array.isArray(r)){for(var i=0;i<r.length;i++)if(r[i]&&r[i].id===id)return r[i];return null;}return r[id]||null;}
MT.relicOf=relicOf;
MT.ui={
 toast:function(msg){try{var t=document.getElementById('toast');if(!t)return;t.textContent=String(msg||'');t.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.style.display='none';},2200);}catch(e){}},
 topBar:function(st){
  st=st||{};var p=st.player||{},acts=(MT.config&&MT.config.acts)||[];
  var act=acts[(st.act||1)-1]||{name:'Act '+(st.act||1)};
  var relics=(st.relics||[]).map(function(id){var r=relicOf(id);if(!r)return '<span class="relic" title="'+MT.esc(id)+'">✦</span>';return '<span class="relic" title="'+MT.esc(r.name)+' — '+MT.esc(r.text||'')+'">'+MT.esc(r.icon||'✦')+'</span>';}).join('');
  return '<header class="topbar"><span class="brand">☀ Mercusuar Terakhir</span>'
   +'<span class="pill">❤ '+(p.hp!=null?p.hp:'—')+'/'+(p.maxHp!=null?p.maxHp:'—')+'</span>'
   +'<span class="pill">🪙 '+(st.gold||0)+' emas</span>'
   +'<span class="pill">Act '+(st.act||1)+'/3 · '+MT.esc(act.name||'')+'</span>'
   +'<span class="pill">🂠 Dek '+(st.deck?st.deck.length:0)+' · Buang '+(st.discard?st.discard.length:0)+'</span>'
   +'<span class="spacer"></span><span>Relik:</span><span class="relic-row">'+(relics||'<span style="opacity:.7">belum ada</span>')+'</span></header>';
 },
 meters:function(st){
  st=st||{};var maxE=st.maxEnergy||3,en=st.energy||0,maxL=(MT.config&&MT.config.maxLight)||10;
  var orbs='';for(var i=0;i<maxE;i++)orbs+='<span class="orb'+(i<en?' on':'')+'">⚡</span>';
  var light=Math.max(0,Math.min(maxL,st.light||0)),fog=Math.max(0,st.fog||0);
  var chain=st.chain||0;
  return '<div class="meters">'
   +'<span class="meter">Energi '+en+'/'+maxE+' <span class="orbs">'+orbs+'</span></span>'
   +'<span class="meter">☀ Cahaya '+light+'/'+maxL+' <span class="bar light"><i style="width:'+(light/maxL*100)+'%"></i></span></span>'
   +'<span class="meter">🌫 Kabut '+fog+' <span class="bar fog"><i style="width:'+Math.min(100,fog*10)+'%"></i></span></span>'
   +'<span class="meter">🌊 Arus '+(st.lastSuit?MT.esc(st.lastSuit):'—')+' · Rantai ×'+chain+(st.chainBonusText?' · '+MT.esc(st.chainBonusText):'')+'</span>'
   +'<span class="meter">Giliran '+(st.turn||1)+'</span>'
   +(st.message?'<span class="msg">'+MT.esc(st.message)+'</span>':'')+'</div>';
 }
};
})();
