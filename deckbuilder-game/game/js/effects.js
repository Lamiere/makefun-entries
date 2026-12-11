(function(){'use strict';window.MT=window.MT||{};
function layer(){var el=document.getElementById('fx');if(!el){el=document.createElement('div');el.id='fx';document.body.appendChild(el);}return el;}
MT.effects={
 burst:function(x,y,text,color){
  try{
   var fx=layer();
   if(text!==undefined&&text!==null&&text!==''){
    var n=document.createElement('div');n.className='fx-num';n.textContent=String(text);
    n.style.left=(x||window.innerWidth/2)+'px';n.style.top=(y||window.innerHeight/2)+'px';
    n.style.color=color||'#f2b33d';n.style.fontSize='34px';fx.appendChild(n);
    setTimeout(function(){if(n.parentNode)n.parentNode.removeChild(n);},1050);
   }
   for(var i=0;i<14;i++){
    var d=document.createElement('div');d.className='fx-dot';
    d.style.left=((x||window.innerWidth/2)+(Math.random()*90-45))+'px';
    d.style.top=((y||window.innerHeight/2)+(Math.random()*30-15))+'px';
    d.style.background=color||'#f2b33d';d.style.opacity='0.9';fx.appendChild(d);
    (function(el){setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},850);})(d);
   }
  }catch(e){}
 },
 center:function(text,color){MT.effects.burst(window.innerWidth/2,window.innerHeight*0.42,text,color);},
 shake:function(){try{var a=document.getElementById('app');if(!a)return;a.style.transform='translateX(5px)';setTimeout(function(){a.style.transform='translateX(-5px)';},60);setTimeout(function(){a.style.transform='';},130);}catch(e){}}
};
})();
