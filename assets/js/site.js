/* Nistern v2 — site motion. GSAP + ScrollTrigger + Lenis. Everything degrades to a static page. */
(function(){
  var root=document.documentElement;
  var calm=root.classList.contains('calm');
  var hasGsap=typeof gsap!=='undefined'&&typeof ScrollTrigger!=='undefined';
  var mq=function(q){return matchMedia(q).matches};
  var R=root.getAttribute('data-root')||'';
  var $=function(s,c){return (c||document).querySelector(s)};
  var $$=function(s,c){return [].slice.call((c||document).querySelectorAll(s))};
  if(hasGsap)gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  var lenis=null;
  if(!calm&&typeof Lenis!=='undefined'){
    lenis=new Lenis({lerp:.1});
    if(hasGsap){lenis.on('scroll',ScrollTrigger.update);gsap.ticker.add(function(t){lenis.raf(t*1000)});gsap.ticker.lagSmoothing(0)}
    else{(function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(0)}
  }
  function go(el){var sv=innerWidth<=1000&&el.closest('.sty-c')&&$('.sty-v');if(sv){scrollTo({top:el.getBoundingClientRect().top+scrollY-sv.offsetHeight-60,behavior:calm?'auto':'smooth'});return}if(lenis)lenis.scrollTo(el,{offset:-10});else el.scrollIntoView({behavior:calm?'auto':'smooth'})}
  $$('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href');if(id.length<2)return;var el=$(id);if(!el)return;
      e.preventDefault();closeMenu();go(el);
    });
  });

  /* ---------- nav: solid after the hero, hides on scroll down ---------- */
  var nav=$('#nav'),lastY=0,turn=0,dir=0;
  function onScroll(){
    var y=scrollY;
    nav.classList.toggle('solid',y>40);
    var d=y>lastY?1:-1;if(d!==dir){dir=d;turn=y}
    if(root.classList.contains('open')||y<200||nav.contains(document.activeElement))nav.classList.remove('hide');
    else if(dir===1&&y-turn>60)nav.classList.add('hide');
    else if(dir===-1&&turn-y>10)nav.classList.remove('hide');
    lastY=y;
  }
  addEventListener('scroll',onScroll,{passive:true});onScroll();

  /* ---------- mobile menu ---------- */
  var burger=$('#burger');
  function closeMenu(){if(!root.classList.contains('open'))return;root.classList.remove('open');burger.setAttribute('aria-expanded','false');burger.setAttribute('aria-label','Open menu');lenis&&lenis.start()}
  burger&&burger.addEventListener('click',function(){
    var open=!root.classList.contains('open');
    root.classList.toggle('open',open);burger.setAttribute('aria-expanded',String(open));
    burger.setAttribute('aria-label',open?'Close menu':'Open menu');
    if(lenis){open?lenis.stop():lenis.start()}
  });
  addEventListener('keydown',function(e){if(e.key==='Escape'){closeMenu();closeFilm()}});

  /* ---------- reveal (safety timeout so nothing stays hidden) ---------- */
  var rvs=$$('.rv');
  if(calm||!('IntersectionObserver' in window)){rvs.forEach(function(e){e.classList.add('shown')})}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(!en.isIntersecting)return;var el=en.target;var sib=[].slice.call(el.parentNode.children).filter(function(c){return c.classList.contains('rv')});el.style.transitionDelay=Math.min(sib.indexOf(el),6)*80+'ms';el.classList.add('shown');io.unobserve(el)})},{rootMargin:'0px 0px -8% 0px'});
    rvs.forEach(function(e){io.observe(e)});
    setTimeout(function(){rvs.forEach(function(e){if(e.getBoundingClientRect().top<innerHeight)e.classList.add('shown')})},2500);
  }

  /* ---------- headings: lines rise out of their masks ---------- */
  if(hasGsap&&!calm){
    gsap.from('.hero h1 .ln > span',{yPercent:110,duration:1.15,ease:'power4.out',stagger:.09,delay:.15});
    $$('h2 .ln > span').forEach(function(s){
      var h=s.closest('h2');
      gsap.from(s,{yPercent:110,duration:1.1,ease:'power4.out',delay:[].indexOf.call(h.querySelectorAll('.ln'),s.parentNode)*.09,scrollTrigger:{trigger:h,start:'top 88%',once:true}});
    });
  }

  /* ---------- scroll scenes: step deck, team dial, client photos (sticky, no GSAP pin) ---------- */
  (function(){
    var flow=$('#flow'),team=$('#team'),vcs=$$('.vc'),q=0;
    var wide=matchMedia('(min-width:1000px) and (min-height:540px)');
    /* dwell: hold each item still, then move to the next one */
    function dwell(x,hold){var i=Math.floor(x),f=(x-i-hold)/(1-hold);f=Math.max(0,Math.min(1,f));return i+f*f*(3-2*f)}
    function prog(el){var r=el.getBoundingClientRect();return Math.max(0,Math.min(1,-r.top/Math.max(1,r.height-innerHeight)))}
    function near(el){var r=el.getBoundingClientRect();return r.top<innerHeight*1.2&&r.bottom>-innerHeight*.2}
    function mark(els,p){var k=Math.round(p);els.forEach(function(e,i){e.classList.toggle('on',i===k);e.classList.toggle('past',i<k)})}
    var fs=flow?$$('.fs',flow):[],dk=fs.map(function(f){return $('.dk',f)}),bars=flow?$$('.flow-p i',flow):[];
    dk.forEach(function(d,i){d.style.zIndex=dk.length-i});
    function drawFlow(){
      var n=fs.length,raw=prog(flow)*n,p=Math.min(n-1,dwell(Math.min(raw,n-.001),.58));
      dk.forEach(function(d,i){var k=i-p;
        d.style.transform=k>=0?'translateY('+(k*1.05).toFixed(3)+'rem) scale('+(1-k*.05).toFixed(4)+')':'translateY('+(k*128).toFixed(2)+'%) rotate('+(k*7).toFixed(2)+'deg)';
        d.style.setProperty('--shade',k>0?Math.min(.62,k*.3).toFixed(3):0);
        d.style.visibility=k<=-1?'hidden':'visible'});
      bars.forEach(function(b,i){b.style.setProperty('--f',Math.max(0,Math.min(1,raw-i)).toFixed(3))});
      mark(fs,p);
    }
    var STEP=12,rows=team?$$('.dr',team):[],names=rows.map(function(r){return $('h3',r)}),ring=team&&$('.dial-r',team),inner=team&&$('.dial-i',team),arc=team&&$('.arc',team);
    function drawTeam(){
      var n=rows.length,p=Math.min(n-1,dwell(Math.min(prog(team)*n,n-.001),.5));
      names.forEach(function(h,i){var d=i-p,a=Math.abs(d);h.style.setProperty('--t',(d*STEP).toFixed(2)+'deg');h.style.setProperty('--o',Math.max(0,a<1?1-a*.66:.34-(a-1)*.09).toFixed(3))});
      ring.setAttribute('transform','rotate('+(-p*STEP).toFixed(2)+')');inner.setAttribute('transform','rotate('+(p*STEP*.6).toFixed(2)+')');
      arc.setAttribute('stroke-dasharray',(p*STEP).toFixed(2)+' 360');arc.setAttribute('transform','rotate('+(-p*STEP).toFixed(2)+')');
      mark(rows,p);
    }
    names.forEach(function(h,i){h.addEventListener('click',function(){if(!team.classList.contains('live'))return;
      var y=scrollY+team.getBoundingClientRect().top+(team.offsetHeight-innerHeight)*(i+.3)/names.length;lenis?lenis.scrollTo(y):scrollTo({top:y,behavior:'smooth'})})});
    function draw(){q=0;
      if(flow&&flow.classList.contains('live')&&near(flow))drawFlow();
      if(team&&team.classList.contains('live')&&near(team))drawTeam();
      if(!calm&&wide.matches)vcs.forEach(function(v){var r=v.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)return;v.style.setProperty('--y',Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/innerHeight)).toFixed(3))});
    }
    function kick(){if(!q)q=requestAnimationFrame(draw)}
    function mode(){
      var on=!calm&&wide.matches;
      [flow,team].forEach(function(e){e&&e.classList.toggle('live',on)});
      if(!on){dk.forEach(function(d){d.style.transform=d.style.visibility='';d.style.removeProperty('--shade')});fs.forEach(function(f){f.classList.add('on')})}
      else{flow&&drawFlow();team&&drawTeam()}
      kick();if(hasGsap)ScrollTrigger.refresh();
    }
    mode();wide.addEventListener('change',mode);addEventListener('scroll',kick,{passive:true});addEventListener('resize',kick);
    if(!('IntersectionObserver' in window)){vcs.forEach(function(v){v.classList.add('seen')});return}
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('seen');io.unobserve(e.target)}})},{rootMargin:'0px 0px -18% 0px'});
    vcs.forEach(function(v){io.observe(v)});
  })();

  /* ---------- proof numbers count up once ---------- */
  if(!calm&&'IntersectionObserver' in window)(function(){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);
      var el=e.target,m=el.textContent.match(/^(\d+)(.*)$/),t0=performance.now(),D=1600;if(!m)return;
      (function f(t){var k=Math.max(0,Math.min(1,(t-t0)/D));el.textContent=Math.round(+m[1]*(1-Math.pow(1-k,3)))+m[2];if(k<1)requestAnimationFrame(f)})(t0)})},{threshold:.5});
    $$('.guar .bignum,.guar .ring b').forEach(function(b){b.style.fontVariantNumeric='tabular-nums';io.observe(b)});
  })();

  /* hero particles + site-wide dot field live in fx.js */
  /* ---------- service page mockup: scale the 560x348 UI to fit its plate ---------- */
  (function(){
    var vs=$$('.s-vis,.card .vis');if(!vs.length)return;
    function fit(){var z=parseFloat(getComputedStyle(root).fontSize)/16;vs.forEach(function(v){var ui=$('.ui',v);if(!ui)return;var k=Math.min(1.1*z,(v.clientWidth-48*z)/560,(v.clientHeight-48*z)/348);ui.style.setProperty('--s',k.toFixed(3))})}
    fit();addEventListener('resize',fit);
  })();

  /* ---------- inline film: plays muted when in view, one tap = sound on from the start ---------- */
  (function(){
    var v=$('#filmVid'),snd=$('#filmSnd'),prog=$('#filmProg');
    if(!v)return;
    var userPaused=false;
    function setSnd(on){snd.setAttribute('aria-pressed',on?'true':'false')}
    function check(){
      var r=v.getBoundingClientRect(),vis=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(r.top,0))/Math.max(1,r.height);
      if(vis>=.4){if(v.paused&&!userPaused){var p=v.play();p&&p.catch(function(){})}}
      else if(!v.paused&&vis<.15)v.pause();
    }
    if(!calm){addEventListener('scroll',check,{passive:true});addEventListener('resize',check);lenis&&lenis.on('scroll',check);setTimeout(check,300)}
    else{v.controls=true}
    snd.addEventListener('click',function(){
      if(v.muted){v.muted=false;v.currentTime=0;userPaused=false;v.play();setSnd(true)}
      else{v.muted=true;setSnd(false)}
    });
    v.addEventListener('click',function(){if(v.paused){userPaused=false;v.play()}else{userPaused=true;v.pause()}});
    /* services page: the film stays, the services scroll. The service in view puts on its own film. */
    (function(){
      var list=$('#sty');if(!list)return;var ch=$$('.sty-c',list),tk=$$('#styT a'),at=0,wait,q=0;
      function put(i){
        var c=ch[i],on=!v.paused,muted=v.muted;
        v.poster=c.dataset.film+'-poster.jpg';v.src=c.dataset.film+'.mp4';v.muted=muted;v.setAttribute('aria-label',c.dataset.label);prog.style.width='0';
        if(on||(!calm&&!userPaused)){var p=v.play();p&&p.catch(function(){})}
      }
      function look(){
        q=0;var small=innerWidth<=1000,line=innerHeight*(small?.62:.5),best=0;
        ch.forEach(function(c,i){if(c.getBoundingClientRect().top<=line)best=i});
        if(best===at)return;at=best;
        ch.forEach(function(c,i){c.classList.toggle('on',i===at)});tk.forEach(function(t,i){t.classList.toggle('on',i===at)});
        clearTimeout(wait);wait=setTimeout(function(){put(at)},220);
      }
      function ask(){if(!q){q=1;requestAnimationFrame(look)}}
      addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);ask();
    })();
    v.addEventListener('timeupdate',function(){if(prog&&v.duration)prog.style.width=(100*v.currentTime/v.duration).toFixed(2)+'%'});
  })();

  /* ---------- manifesto: words light up with scroll ---------- */
  (function(){
    var m=$('#mani');if(!m)return;
    [].slice.call(m.childNodes).forEach(function(n){
      if(n.nodeType===3){var f=document.createDocumentFragment();n.textContent.split(/(\s+)/).forEach(function(w){if(!w)return;if(/^\s+$/.test(w))f.appendChild(document.createTextNode(w));else{var s=document.createElement('span');s.className='w';s.textContent=w;f.appendChild(s)}});n.replaceWith(f)}
      else if(n.nodeType===1){n.classList.add('w')}
    });
    var ws=$$('.w',m);
    if(calm||!hasGsap){ws.forEach(function(w){w.classList.add('on')});return}
    ScrollTrigger.create({trigger:'.mani',start:'top top',end:'bottom bottom',scrub:true,onUpdate:function(s){var k=Math.round(s.progress*1.15*ws.length);ws.forEach(function(w,i){w.classList.toggle('on',i<k)})}});
  })();

  /* ---------- projects: eye follows the cursor + glass lens ---------- */
  (function(){
    var iris=$('#iris');
    if(iris&&!mq('(hover:none)')){
      addEventListener('mousemove',function(e){var r=iris.parentNode.getBoundingClientRect();var dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),a=Math.atan2(dy,dx),d=Math.min(12,Math.hypot(dx,dy)/30);iris.style.transform='translate('+Math.cos(a)*d+'px,'+Math.sin(a)*d+'px)'},{passive:true});
    }
    var lens=$('#lens'),list=$('#plist');if(!lens||!list||mq('(hover:none)'))return;
    var rows=$$('.prow',list);
    rows.forEach(function(r){var im=new Image();im.src=r.dataset.img;im.alt='';lens.appendChild(im)});
    var imgs=[].slice.call(lens.children),tx=0,ty=0,cx=0,cy=0,raf=null;
    function loop(){cx+=(tx-cx)*.14;cy+=(ty-cy)*.14;lens.style.left=cx+'px';lens.style.top=cy+'px';raf=requestAnimationFrame(loop)}
    rows.forEach(function(r,i){r.addEventListener('mouseenter',function(e){imgs.forEach(function(m,j){m.classList.toggle('on',j===i)});lens.classList.add('on');if(!raf){cx=tx=e.clientX;cy=ty=e.clientY;loop()}})});
    list.addEventListener('mousemove',function(e){tx=e.clientX;ty=e.clientY});
    list.addEventListener('mouseleave',function(){lens.classList.remove('on');cancelAnimationFrame(raf);raf=null});
  })();

  /* ---------- service brief: tiles + "Add to my brief" buttons ---------- */
  var picked=[];
  function renderBrief(){
    $$('.tile').forEach(function(t){var on=picked.indexOf(t.dataset.svc)>-1;t.classList.toggle('sel',on);t.setAttribute('aria-pressed',String(on))});
    $$('[data-add]').forEach(function(b){var on=picked.indexOf(b.dataset.add)>-1;b.lastChild.textContent=on?' Added to my brief':' Add to my brief'});
    if(!$('#picked'))return;
    $('#picked').textContent=picked.length?'In your brief: '+picked.join(', ')+'.':'Nothing picked yet. Not sure? We’ll recommend on the call.';
    $('#svcField').value=picked.join(', ');
  }
  function toggle(name){var i=picked.indexOf(name);if(i>-1)picked.splice(i,1);else picked.push(name);renderBrief()}
  var alias={'Ecommerce & CRO':'Ecommerce','Creative Services':'Creative'};
  $$('.tile').forEach(function(t){
    t.addEventListener('click',function(){toggle(t.dataset.svc)});
    t.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle(t.dataset.svc)}});
  });
  $$('[data-add]').forEach(function(b){b.addEventListener('click',function(){var n=alias[b.dataset.add]||b.dataset.add;if(picked.indexOf(n)<0)toggle(n);go($('#contact'))})});
  /* a service page links here with ?svc=Name: pre-pick it */
  (function(){var q=new URLSearchParams(location.search).get('svc');var t=q&&$('.tile[data-svc="'+q.replace(/"/g,'')+'"]');if(!t)return;toggle(q);var tl=$('#tiles');tl.scrollLeft=Math.max(0,t.offsetLeft-tl.offsetLeft-20)})();
  (function(){var tl=$('#tiles');if(!tl)return;function by(d){var t=$('.tile',tl);tl.scrollBy({left:d*((t?t.offsetWidth:300)+20)*2,behavior:'smooth'})}
    $('#tPrev').addEventListener('click',function(){by(-1)});$('#tNext').addEventListener('click',function(){by(1)})})();

  /* ---------- booking calendar (front-end only until the booking tool is wired) ---------- */
  (function(){
    var days=$('#days'),slots=$('#slots'),dayLbl=$('#slotDay'),confirm=$('#confirm'),sum=$('#calSum');if(!days)return;
    var prev=$('#calPrev'),next=$('#calNext'),AHEAD=3,TIMES=['09:30','11:00','14:00','16:30'];
    var now=new Date(),cur,chosen=null,time=null;
    function free(d){var w=d.getDay();return d>now&&w!==0&&w!==6}
    function label(d){return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}
    function draw(){
      var y=cur.getFullYear(),m=cur.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,len=new Date(y,m+1,0).getDate();
      $('#calMonth').textContent=cur.toLocaleString('en-US',{month:'long',year:'numeric'});
      $$(':scope > :not(.dn)',days).forEach(function(x){x.remove()});
      for(var i=0;i<first;i++)days.appendChild(document.createElement('span'));
      for(var d=1;d<=len;d++)(function(dt){
        var b=document.createElement('button'),ok=free(dt),on=!!chosen&&+chosen===+dt;b.type='button';b.textContent=dt.getDate();
        b.className=(ok?'ok':'')+(on?' on':'');b.disabled=!ok;
        if(ok)b.setAttribute('aria-pressed',on);
        b.setAttribute('aria-label',dt.toDateString()+(ok?'':' (unavailable)'));
        b.addEventListener('click',function(){$$('button.on',days).forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});b.classList.add('on');b.setAttribute('aria-pressed','true');pick(dt)});
        days.appendChild(b);
      })(new Date(y,m,d));
      var off=(y-now.getFullYear())*12+m-now.getMonth();prev.disabled=off<=0;next.disabled=off>=AHEAD;
    }
    function say(){
      sum.textContent='';confirm.disabled=!time;
      if(!time){sum.textContent='Times shown in your time zone.';return}
      var b=document.createElement('b');b.textContent=label(chosen)+' at '+time;sum.appendChild(b);sum.appendChild(document.createTextNode('30 minutes, in your time zone.'));
    }
    function pick(d){
      chosen=d;time=null;dayLbl.textContent=label(d);
      $$('button',slots).forEach(function(x){x.remove()});
      TIMES.forEach(function(s,i){var b=document.createElement('button');b.type='button';b.textContent=s;b.style.setProperty('--i',i);b.setAttribute('aria-pressed','false');
        b.addEventListener('click',function(){$$('button',slots).forEach(function(x){x.classList.remove('on');x.setAttribute('aria-pressed','false')});b.classList.add('on');b.setAttribute('aria-pressed','true');time=s;say()});slots.appendChild(b)});
      say();
    }
    function move(n){cur=new Date(cur.getFullYear(),cur.getMonth()+n,1);draw()}
    prev.addEventListener('click',function(){move(-1)});next.addEventListener('click',function(){move(1)});
    /* open on the next free day, so its times are there straight away */
    var f0=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);while(!free(f0))f0.setDate(f0.getDate()+1);
    cur=new Date(f0.getFullYear(),f0.getMonth(),1);pick(f0);draw();
    confirm.addEventListener('click',function(){if(!chosen||!time)return;
      var f=$('#leadForm'),msg=$('textarea',f),tz='';try{tz=' ('+Intl.DateTimeFormat().resolvedOptions().timeZone+' time)'}catch(x){}
      var line='Requested call: '+chosen.toDateString()+' at '+time+tz+'.';
      if(msg)msg.value=/Requested call: [^.]*\./.test(msg.value)?msg.value.replace(/Requested call: [^.]*\./,line):(msg.value?msg.value+'\n':'')+line;
      sum.lastChild.textContent='Now fill in your details and send. We reply to confirm the time.';
      $('input',f).focus({preventScroll:true});if(innerWidth<=1000)go(f);
    });
  })();

  /* ---------- lead form ----------
     FORM_URL = where the form is delivered (a webhook that accepts a POST and allows this site's origin).
     Empty: the form opens the visitor's own email app instead. It only says "Thanks" after the server said yes. */
  var FORM_URL='';
  (function(){
    var f=$('#leadForm');if(!f)return;
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var bad=$$('[required]',f).filter(function(i){return !i.value.trim()||(i.type==='email'&&!/^\S+@\S+\.\S+$/.test(i.value))});
      $$('[required]',f).forEach(function(i){i.style.borderColor=bad.indexOf(i)>-1?'rgba(255,120,120,.7)':''});
      if(bad.length){bad[0].focus();return}
      var msg=$('.ok-msg',f),btn=$('button[type="submit"]',f),to=f.dataset.to;
      var data=$$('[name]',f).filter(function(i){return i.name!=='website2'&&i.value.trim()}).map(function(i){return [i.name,i.value.trim()]});
      var text=data.map(function(d){return (d[0].charAt(0).toUpperCase()+d[0].slice(1)).replace('_',' ')+': '+d[1]}).join('\n');
      var mail='mailto:'+to+'?subject='+encodeURIComponent('Website brief: '+$('[name="company"]',f).value.trim())+'&body='+encodeURIComponent(text);
      function show(t,err){msg.textContent=t+' ';if(err!==undefined){var a=document.createElement('a');a.href=mail;a.textContent=to;msg.appendChild(a)}msg.classList.toggle('err',!!err);f.classList.add('sent')}
      if($('[name="website2"]',f).value)return;
      if(!FORM_URL){location.href=mail;show('Your email should be open now with your brief written. Press send there. We only get it once you send it. Nothing opened? Write to',false);return}
      if(btn.disabled)return;btn.disabled=true;f.classList.remove('sent');
      var stop=window.AbortController?new AbortController():null,timer=setTimeout(function(){if(stop)stop.abort()},15000);
      fetch(FORM_URL,{method:'POST',body:new URLSearchParams(data),signal:stop?stop.signal:undefined})
        .then(function(r){if(!r.ok)throw 0;f.reset();show('Thanks! We got your brief and we’ll reply within 24 hours.')})
        .catch(function(){show('That didn’t send. Your answers are still here. Try again, or email us at',true)})
        .then(function(){clearTimeout(timer);btn.disabled=false});
    });
  })();

  /* ---------- free trial: the form writes an email, so photos can be attached and nothing gets lost ---------- */
  (function(){
    var f=$('#trialForm');if(!f)return;
    $$('[data-pick]').forEach(function(a){a.addEventListener('click',function(){$('#trialPick').value=a.dataset.pick})});
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var bad=$$('[required]',f).filter(function(i){return !i.value.trim()||(i.type==='email'&&!/^\S+@\S+\.\S+$/.test(i.value))});
      $$('[required]',f).forEach(function(i){var b=bad.indexOf(i)>-1;i.style.borderColor=b?'rgba(255,120,120,.7)':'';i.setAttribute('aria-invalid',String(b))});
      if(bad.length){bad[0].focus();return}
      var t=$$('[name]',f).filter(function(i){return i.value.trim()}).map(function(i){return i.name+': '+i.value.trim()}).join('\n');
      location.href='mailto:'+f.dataset.to+'?subject='+encodeURIComponent('Free trial: '+$('#trialPick').value)+'&body='+encodeURIComponent(t+'\n\nMy files are attached or linked above.');
      f.classList.add('sent');
    });
  })();

  /* ---------- footer wordmark glow follows the cursor ---------- */
  (function(){
    var fm=$('#fmark');if(!fm||mq('(hover:none)'))return;var w=$('.word',fm);
    fm.addEventListener('mousemove',function(e){var r=w.getBoundingClientRect();w.style.setProperty('--mx',(e.clientX-r.left)+'px');w.style.setProperty('--my',(e.clientY-r.top)+'px')});
  })();

  if(!hasGsap)return;

  /* ---------- method rings fill when seen ---------- */
  $$('.ring').forEach(function(r){
    var c=$('.rp',r),v=+r.dataset.v,L=182.2;
    if(calm){c.style.strokeDashoffset=L*(1-v/100);return}
    ScrollTrigger.create({trigger:r,start:'top 90%',once:true,onEnter:function(){gsap.to(c,{strokeDashoffset:L*(1-v/100),duration:1.6,ease:'power3.out'})}});
  });

  /* ---------- services: pinned horizontal scroll on desktop ---------- */
  ScrollTrigger.matchMedia({
    '(min-width:901px)':function(){
      if(calm)return;
      var track=$('#svcTrack'),pin=$('#svcPin');if(!track)return;
      var cards=[].slice.call(track.children),tabs=$$('#steps button'),bars=$$('#steps .bar i');
      function dist(){return Math.max(0,track.scrollWidth-innerWidth)}
      var tw=gsap.to(track,{x:function(){return -dist()},ease:'none',scrollTrigger:{trigger:pin,start:'top top',end:function(){return '+='+dist()},pin:true,scrub:.6,invalidateOnRefresh:true,anticipatePin:1,
        onUpdate:function(s){var p=s.progress*(cards.length-1);bars.forEach(function(b,j){b.style.transform='scaleX('+Math.max(0,Math.min(1,p-j+1))+')'});var i=Math.round(p);tabs.forEach(function(b,j){b.classList.toggle('on',j===i)});cards.forEach(function(c,j){c.classList.toggle('on',j===i)})}}});
      track.classList.add('live');cards[0].classList.add('on');
      tabs.forEach(function(b,i){b.onclick=function(){var st=tw.scrollTrigger;var y=st.start+(st.end-st.start)*(i/(cards.length-1));lenis?lenis.scrollTo(y):scrollTo({top:y,behavior:'smooth'})}});
      return function(){bars.forEach(function(b){b.style.transform=''});track.classList.remove('live')};
    }
  });

  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){ScrollTrigger.refresh()});
  addEventListener('load',function(){ScrollTrigger.refresh()});
})();

/* team: the line down the six specialties fills as you scroll; each dot lights when reached */
(function(){var l=document.getElementById('disc');if(!l)return;var rows=[].slice.call(l.children),q=0;
  function u(){q=0;var r=l.getBoundingClientRect(),mid=innerHeight*.62;l.style.setProperty('--p',Math.max(0,Math.min(1,(mid-r.top-48)/(r.height-106))).toFixed(3));
    rows.forEach(function(e){e.classList.toggle('lit',e.getBoundingClientRect().top+48<mid)})}
  function k(){if(!q){q=1;requestAnimationFrame(u)}}
  addEventListener('scroll',k,{passive:true});addEventListener('resize',k);u()})();

/* case pages: progress bar for the scrollable desktop mockup */
(function(){var w=document.querySelector('.cs-win');if(!w)return;var s=w.querySelector('.cs-scroll'),b=w.querySelector('.cs-prog b');
  s.addEventListener('scroll',function(){var m=s.scrollHeight-s.clientHeight;b.style.width=(m>0?s.scrollTop/m*100:0)+'%'},{passive:true})})();

/* AI ad examples: play while in view, pause when out; calm visitors get controls instead */
(function(){var v=[].slice.call(document.querySelectorAll('.adv video'));if(!v.length)return;
  if(document.documentElement.classList.contains('calm')||!('IntersectionObserver' in window)){v.forEach(function(x){x.controls=true});return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){var p=e.target.play();if(p)p.catch(function(){e.target.controls=true})}else e.target.pause()})},{threshold:.35});
  v.forEach(function(x){io.observe(x)})})();
