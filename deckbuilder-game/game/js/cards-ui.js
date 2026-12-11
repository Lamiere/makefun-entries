(function(){'use strict';window.MT=window.MT||{};
MT.esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var SUITS={'Api':{glyph:'🔥',cls:'suit-api',label:'Api'},'Cahaya':{glyph:'☀',cls:'suit-cahaya',label:'Cahaya'},'Badai':{glyph:'🌩',cls:'suit-badai',label:'Badai'},'Kaca':{glyph:'◆',cls:'suit-kaca',label:'Kaca'}};
MT.suitInfo=function(suit){return SUITS[suit]||{glyph:'◆',cls:'suit-kaca',label:String(suit||'—')};};
function rarityLabel(r){return r==='rare'?'Langka':(r==='uncommon'?'Tak Umum':'Umum');}
function targetLabel(t){return t==='enemy'?'→ Musuh':(t==='all'?'→ Semua':'→ Diri');}
MT.rarityLabel=rarityLabel;
MT.cardHTML=function(card,opts){
 opts=opts||{};if(!card)return '<div class="card"><h4>Kartu?</h4><div class="text">—</div></div>';
 var s=MT.suitInfo(card.suit);
 var cls='card '+(card.rarity||'common')+(opts.selected?' selected':'')+(opts.unaffordable?' unaffordable':'');
 var attrs='';
 if(opts.index!==undefined)attrs+=' data-hand="'+opts.index+'"';
 if(opts.attrs)attrs+=' '+opts.attrs;
 var tag=opts.button===false?'div':'button';
 return '<'+tag+' type="button" class="'+cls+'"'+attrs+' title="'+MT.esc(card.name)+' · '+MT.esc(s.label)+'">'
  +'<span class="cost">'+MT.esc(card.cost)+'</span>'
  +'<span class="suit '+s.cls+'">'+s.glyph+' '+MT.esc(s.label)+'</span>'
  +'<h4>'+MT.esc(card.name)+'</h4>'
  +'<div class="type">'+MT.esc(card.type||'Kartu')+' · '+MT.esc(s.label)+'</div>'
  +'<div class="text">'+MT.esc(card.text||'')+'</div>'
  +'<span class="rarity">'+rarityLabel(card.rarity)+'</span>'
  +'<span class="target">'+targetLabel(card.target)+'</span>'
  +'</'+tag+'>';
};
})();
