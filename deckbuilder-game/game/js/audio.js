(function(){'use strict';window.MT=window.MT||{};var ctx=null;
function ac(){try{if(!ctx){var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();}if(ctx.state==='suspended')ctx.resume();return ctx;}catch(e){return null;}}
function tone(freq,dur,type,vol,slide){var c=ac();if(!c)return;try{var o=c.createOscillator(),g=c.createGain(),t=c.currentTime;o.type=type||'sine';o.frequency.setValueAtTime(freq,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,slide),t+dur);g.gain.setValueAtTime(vol||.12,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+dur+.02);}catch(e){}}
function noise(dur,vol){var c=ac();if(!c)return;try{var len=Math.floor(c.sampleRate*dur),buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);for(var i=0;i<len;i++)d[i]=(Math.random()*2-1)*(1-i/len);var s=c.createBufferSource(),g=c.createGain(),f=c.createBiquadFilter();s.buffer=buf;f.type='lowpass';f.frequency.value=900;g.gain.value=vol||.15;s.connect(f);f.connect(g);g.connect(c.destination);s.start();}catch(e){}}
var sounds={
 click:function(){tone(660,.07,'triangle',.08);},
 play:function(){tone(440,.12,'triangle',.11,660);},
 hit:function(){noise(.16,.2);tone(140,.16,'square',.08,70);},
 block:function(){tone(220,.14,'triangle',.12,180);},
 light:function(){tone(880,.22,'sine',.1,1320);setTimeout(function(){tone(1320,.2,'sine',.07);},70);},
 hurt:function(){tone(200,.25,'sawtooth',.1,90);},
 chain:function(){tone(523,.1,'triangle',.1);setTimeout(function(){tone(784,.12,'triangle',.1);},80);setTimeout(function(){tone(1046,.16,'triangle',.1);},160);},
 coin:function(){tone(988,.09,'square',.06);setTimeout(function(){tone(1319,.16,'square',.06);},80);},
 win:function(){[523,659,784,1046].forEach(function(f,i){setTimeout(function(){tone(f,.28,'triangle',.11);},i*130);});}
};
MT.audio={play:function(name){try{if(sounds[name])sounds[name]();else sounds.click();}catch(e){}}};
document.addEventListener('pointerdown',function(){ac();},{once:true});
})();
