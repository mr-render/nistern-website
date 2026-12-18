/* Nistern — visual effects.
   1) Site-wide dot field: a fixed grid behind every page. The pointer sends out soft lime ripples that
      brighten and push the dots. Draws only while a ripple is alive, so it costs nothing at rest.
   2) Hero (home only): the fern made of particles in WebGL2. Particles gather on load, move away from the
      pointer, burst on click and scatter upward on scroll. A glass lens shows the photo in full colour.
   Reduced motion: static grid, particles already in place, lens resting on the fern. */
(function(){
  var root=document.documentElement;
  var calm=root.classList.contains('calm');
  var fine=matchMedia('(hover:hover) and (pointer:fine)').matches;

  /* =============== 1. DOT FIELD =============== */
  (function(){
    var O={gap:24,size:1.4,alpha:.09,peak:.55,speed:520,life:1.35,width:34,push:3.2,every:70,max:7};
    var cv=document.createElement('canvas');cv.className='dots-bg';cv.setAttribute('aria-hidden','true');
    document.body.prepend(cv);
    var x=cv.getContext('2d'),W,H,dpr,cols,rows,ox,oy,raf=0,rip=[],lx=-1e4,ly=-1e4,lt=0;
    function size(){
      dpr=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;
      cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
      cols=Math.ceil(W/O.gap)+1;rows=Math.ceil(H/O.gap)+1;
      ox=(W-(cols-1)*O.gap)/2;oy=(H-(rows-1)*O.gap)/2;kick();
    }
    function kick(){if(!raf)raf=requestAnimationFrame(draw)}
    function add(px,py,amp){rip.push({x:px,y:py,t0:performance.now(),a:amp||1});if(rip.length>O.max)rip.shift();kick()}
    function draw(now){
      raf=0;now=now||performance.now();var life=O.life*1000;
      rip=rip.filter(function(r){return now-r.t0<life});
      var rs=rip.map(function(r){var k=(now-r.t0)/life;return{x:r.x,y:r.y,rad:k*O.life*O.speed,amp:(1-k)*(1-k)*r.a}});
      x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,W,H);
      var g=O.gap,s=O.size,hs=s/2,w=O.width,w2=w*2.4;
      for(var j=0;j<rows;j++){var py=oy+j*g;for(var i=0;i<cols;i++){var px=ox+i*g,e=0,dx=0,dy=0;
        for(var n=0;n<rs.length;n++){var r=rs[n],qx=px-r.x,qy=py-r.y,L=Math.sqrt(qx*qx+qy*qy),f=L-r.rad;
          if(f>-w2&&f<w2){var t=Math.exp(-f*f/(w*w))*r.amp;e+=t;if(L>.5){dx+=qx/L*t;dy+=qy/L*t}}}
        if(e>.02){x.fillStyle='rgba('+Math.round(243-39*Math.min(1,e))+',255,'+Math.round(238-238*Math.min(1,e))+','+Math.min(1,O.alpha+e*O.peak)+')';}
        else x.fillStyle='rgba(243,241,238,'+O.alpha+')';
        x.fillRect(px+dx*O.push-hs,py+dy*O.push-hs,s,s);
      }}
      if(rip.length)raf=requestAnimationFrame(draw);
    }
    size();addEventListener('resize',size);
    if(!calm&&fine){
      addEventListener('pointermove',function(e){var t=performance.now(),dx=e.clientX-lx,dy=e.clientY-ly;
        if(dx*dx+dy*dy<O.every*O.every&&t-lt<240)return;lx=e.clientX;ly=e.clientY;lt=t;add(lx,ly,1)},{passive:true});
      addEventListener('pointerdown',function(e){add(e.clientX,e.clientY,1.8)},{passive:true});
    }
    window.NisternDots={ripple:add};
  })();

  /* =============== 2. HERO PARTICLES =============== */
  (function(){
    var c=document.getElementById('halftone');if(!c)return;
    var box=c.parentNode,hero=box.closest('.hero');
    var SRC=(document.querySelector('script[src*="fx.js"]').src.split('js/fx.js')[0])+'img/hero-fern.jpg'; /* fern, Unsplash License, local copy */
    var gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});
    if(!gl){box.classList.add('nogl');return}

    function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(s);return s}
    function prog(vs,fs){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw gl.getProgramInfoLog(p);return p}

    var P=prog('#version 300 es\n\
in vec2 a_pos;in float a_lum;in float a_seed;in float a_kind;\n\
uniform vec2 u_res;uniform float u_dpr,u_time,u_intro,u_scroll,u_art;uniform vec3 u_ptr;uniform vec4 u_shock;\n\
out vec4 v_col;\n\
float h(float n){return fract(sin(n*91.7+17.3)*43758.5453);}\n\
void main(){\n\
  float s=a_seed;bool sub=a_kind>.5;vec2 p=a_pos;\n\
  p+=vec2(sin(u_time*.6+s*37.),cos(u_time*.5+s*23.))*(sub?.35:1.4);\n\
  vec2 d=p-u_ptr.xy;float L=length(d)+.001;float R=sub?95.:150.;\n\
  float heat=exp(-L*L/(R*R))*u_ptr.z;p+=d/L*heat*(sub?16.:30.);\n\
  float age=u_time-u_shock.z;\n\
  if(age>0.&&age<1.7){vec2 e=p-u_shock.xy;float M=length(e)+.001;float rr=age*640.;float w=exp(-pow((M-rr)/42.,2.))*(1.-age/1.7)*u_shock.w;p+=e/M*w*(sub?10.:26.);heat=max(heat,w);}\n\
  float k=clamp(u_intro*1.6-h(s*3.3)*.6,0.,1.);k=1.-pow(1.-k,3.);\n\
  vec2 from=a_pos+(vec2(h(s*5.1),h(s*7.9))-.5)*vec2(u_art,u_res.y)*vec2(1.2,1.4)*(sub?1.:.35);\n\
  p=mix(from,p,k);\n\
  float r=h(s*9.7);p+=vec2(.3,-1.)*pow(u_scroll,1.35)*(120.+950.*r)+vec2(sin(s*70.),cos(s*50.))*36.*u_scroll;\n\
  float a=(sub?(.22+.78*a_lum):(.05+.3*a_lum))*k*(1.-smoothstep(.45,1.,u_scroll));\n\
  vec3 col=mix(vec3(.953,.945,.933),vec3(.8,1.,0.),clamp(heat*1.4,0.,1.));\n\
  if(!sub&&h(s*2.2)>.93)col=vec3(.8,1.,0.);\n\
  v_col=vec4(col*a,a);\n\
  gl_Position=vec4((p/u_res*2.-1.)*vec2(1.,-1.),0.,1.);\n\
  gl_PointSize=(sub?1.6:1.1+a_lum*1.2)*u_dpr*(1.+heat*.5);\n\
}','#version 300 es\nprecision mediump float;in vec4 v_col;out vec4 o;void main(){if(v_col.a<.003)discard;o=v_col;}');

    var Lp=prog('#version 300 es\nin vec2 a_p;void main(){gl_Position=vec4(a_p,0.,1.);}','#version 300 es\n\
precision highp float;\n\
uniform vec2 u_res,u_look;uniform float u_dpr,u_on,u_dim;uniform vec3 u_lens;uniform sampler2D u_tex;\n\
out vec4 o;\n\
vec3 samp(vec2 px){return texture(u_tex,clamp(px/u_res,0.,1.)).rgb;}\n\
void main(){\n\
  vec2 fc=vec2(gl_FragCoord.x,u_res.y*u_dpr-gl_FragCoord.y)/u_dpr;\n\
  vec2 q=fc-u_lens.xy;float R=u_lens.z*u_on;float L=length(q);\n\
  if(R<1.){o=vec4(0.);return;}\n\
  float d=L-R;\n\
  if(d>0.){float ds=length(q-vec2(0.,16.))-R;float s=.6*exp(-max(ds,0.)/20.)*smoothstep(0.,2.,d);o=vec4(0.,0.,0.,s*u_on);return;}\n\
  float e=clamp(L/R,0.,1.);vec2 n=q/(L+1e-4);\n\
  vec2 off=q/1.12-n*pow(e,3.2)*R*.24;float ca=.022*e*e+.004;\n\
  vec3 col=vec3(samp(u_look+off*(1.+ca)).r,samp(u_look+off).g,samp(u_look+off*(1.-ca)).b);\n\
  col=col*1.08*u_dim+vec3(.018);\n\
  col*=1.-.32*smoothstep(.55,1.,e)*smoothstep(-.3,.9,q.y/R);\n\
  float spec=pow(max(0.,1.-length(q/R-vec2(-.38,-.46))/.5),3.)*.32;col+=spec;\n\
  float rim=smoothstep(.93,1.,e);col=mix(col,vec3(.86,1.,.35),rim*.55);\n\
  float aa=1.-smoothstep(-1.2,0.,d);\n\
  o=vec4(col,1.)*aa*u_on;\n\
}');

    var U={},UL={};
    ['u_res','u_dpr','u_time','u_intro','u_scroll','u_art','u_ptr','u_shock'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});
    ['u_res','u_look','u_dpr','u_on','u_dim','u_lens','u_tex'].forEach(function(n){UL[n]=gl.getUniformLocation(Lp,n)});
    var vao=gl.createVertexArray(),buf=gl.createBuffer(),quad=gl.createVertexArray(),qb=gl.createBuffer(),tex=gl.createTexture();
    gl.bindVertexArray(quad);gl.bindBuffer(gl.ARRAY_BUFFER,qb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    var ap=gl.getAttribLocation(Lp,'a_p');gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
    gl.bindVertexArray(null);

    var img=new Image();img.decoding='async';img.src=SRC;
    var W=0,H=0,X0=0,CR=0,dpr=1,count=0,ready=false,start=0,rect=null,lens={x:0,y:0,r:150,tx:0,ty:0,on:0},ptr={x:-1e4,y:-1e4,k:0,tk:0},shock=[-1e4,-1e4,-99,0],visible=true;

    /* where the photo sits: the fern on the right on desktop, centred in the art box on mobile */
    /* where the fern really is in the photo (2nd..98th percentile of bright pixels), measured once */
    var FB=null;
    function fernBounds(){
      if(FB)return FB;var w=240,h=Math.round(240*img.naturalHeight/img.naturalWidth),o=document.createElement('canvas');o.width=w;o.height=h;
      var x=o.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,w,h);var d=x.getImageData(0,0,w,h).data,xs=[];
      for(var j=0;j<h;j++)for(var i=0;i<w;i++){var k=(j*w+i)*4;if((d[k]*.3+d[k+1]*.59+d[k+2]*.11)/255>.16)xs.push(i/w)}
      xs.sort(function(a,b){return a-b});
      FB=xs.length?{l:xs[Math.floor(xs.length*.02)],r:xs[Math.floor(xs.length*.98)]}:{l:.14,r:.52};FB.c=(FB.l+FB.r)/2;return FB;
    }
    function layout(){
      /* the fern always sits right of the copy, never under it */
      var f=fernBounds(),mob=innerWidth<=900,ar=img.naturalWidth/img.naturalHeight;
      if(mob){var ih=H*1.45,iw=ih*ar;return{x:W*.5-iw*f.c,y:(H-ih)/2,w:iw,h:ih}}
      var A=W-X0,bl=box.getBoundingClientRect().left+X0,cr=0; /* A = width of the fern's side */
      [].forEach.call(hero.querySelectorAll('.hero-copy h1 .ln > span,.hero-copy .lead,.hero-btns'),function(e){cr=Math.max(cr,e.getBoundingClientRect().right-bl)});
      CR=X0+cr;cr+=Math.max(48,A*.05);
      var fw=f.r-f.l,ih=Math.min(H*1.25,A*1.1),iw=ih*ar,room=A-24-cr;
      if(iw*fw>room){iw=Math.max(room,A*.3)/fw;ih=iw/ar}
      var x=Math.max(A*.6-iw*f.c,cr-iw*f.l);x=Math.min(x,A-24-iw*f.r);
      return{x:X0+x,y:(H-ih)/2+H*.03,w:iw,h:ih};
    }
    function build(){
      dpr=Math.min(2,devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;if(!W||!H)return;X0=innerWidth<=900?0:W*.32;
      c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
      rect=layout();
      /* sharp texture for the lens */
      var t=document.createElement('canvas');t.width=Math.round(W*dpr);t.height=Math.round(H*dpr);var tc=t.getContext('2d');
      tc.fillStyle='#050506';tc.fillRect(0,0,t.width,t.height);tc.drawImage(img,rect.x*dpr,rect.y*dpr,rect.w*dpr,rect.h*dpr);
      gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      /* particles: stochastic dither of the photo's brightness */
      var step=W<600?2.2:2.35,gw=Math.ceil(rect.w/step),gh=Math.ceil(rect.h/step);
      var o=document.createElement('canvas');o.width=gw;o.height=gh;var oc=o.getContext('2d',{willReadFrequently:true});
      oc.drawImage(img,0,0,gw,gh);var px=oc.getImageData(0,0,gw,gh).data,data=[],seed=1;
      function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
      for(var j=0;j<gh;j++)for(var i=0;i<gw;i++){
        var k=(j*gw+i)*4,lum=(px[k]*.3+px[k+1]*.59+px[k+2]*.11)/255;
        var l=Math.min(1,Math.max(0,(lum-.1)/.5));l=Math.pow(l*l*(3-2*l),1.35);
        var X=rect.x+(i+rnd())*step,Y=rect.y+(j+rnd())*step;
        if(X<-4||X>W+4||Y<-4||Y>H+4)continue;
        if(rnd()<l*.92)data.push(X,Y,l,rnd(),1);
      }
      var stars=Math.round(W*H/2600);
      for(var s=0;s<stars;s++){var lu=Math.pow(rnd(),3);data.push(rnd()*W,rnd()*H,lu,rnd(),0)}
      count=data.length/5;
      gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
      var st=20;[['a_pos',2,0],['a_lum',1,8],['a_seed',1,12],['a_kind',1,16]].forEach(function(a){var l=gl.getAttribLocation(P,a[0]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,a[1],gl.FLOAT,false,st,a[2])});
      gl.bindVertexArray(null);
      /* the lens rests on the curl of the fern */
      lens.r=Math.max(96,Math.min(190,Math.min(W,H)*(innerWidth<=900?.2:.13)));
      lens.rx=rect.x+rect.w*(fernBounds().c+.01);lens.ry=rect.y+rect.h*.47;
      if(!ready){lens.x=lens.tx=lens.rx;lens.y=lens.ty=lens.ry}
    }
    /* over the fern the lens shows what is under it. Left of the fern there is only black, so it carries the fern
       along: the view slides into the plant as the lens moves away. Under the copy it dims, so the words stay readable */
    function look(){
      var b=fernBounds(),l=rect.x+rect.w*b.l,d=l-lens.x;if(d<=0||innerWidth<=900)return[lens.x,lens.y,1];
      var m=Math.min(1,d/(lens.r*1.5));m=m*m*(3-2*m);
      var u=Math.max(0,Math.min(1,(CR+lens.r-lens.x)/lens.r));u=u*u*(3-2*u);
      return[l+d*Math.min(1,rect.w*(b.r-b.l)*.62/Math.max(1,l)),lens.y+(lens.ry+(lens.y-lens.ry)*.45-lens.y)*m,1-.56*u];
    }
    function frame(now){
      if(!ready||!visible){return}
      var t=now/1000,intro=calm?1:Math.min(1,(now-start)/2600);
      var hr=box.getBoundingClientRect(),sc=calm?0:Math.max(0,Math.min(1,-hr.top/(hr.height*.85)));
      ptr.k+=(ptr.tk-ptr.k)*.08;
      if(ptr.tk<.5||calm){lens.tx=lens.rx+(calm?0:Math.cos(t*.45)*18);lens.ty=lens.ry+(calm?0:Math.sin(t*.6)*14)}
      lens.x+=(lens.tx-lens.x)*.1;lens.y+=(lens.ty-lens.y)*.1;
      var targetOn=intro>.55?1:0;lens.on+=(targetOn-lens.on)*.06;if(calm)lens.on=1;
      gl.viewport(0,0,c.width,c.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(P);gl.uniform2f(U.u_res,W,H);gl.uniform1f(U.u_dpr,dpr);gl.uniform1f(U.u_time,t);gl.uniform1f(U.u_intro,intro);gl.uniform1f(U.u_scroll,sc);gl.uniform1f(U.u_art,W-X0);
      gl.uniform3f(U.u_ptr,ptr.x,ptr.y,ptr.k);gl.uniform4f(U.u_shock,shock[0],shock[1],shock[2],shock[3]);
      gl.bindVertexArray(vao);gl.drawArrays(gl.POINTS,0,count);
      var lon=lens.on*(1-Math.min(1,sc*4));
      if(lon>.002){gl.useProgram(Lp);gl.uniform2f(UL.u_res,W,H);gl.uniform1f(UL.u_dpr,dpr);gl.uniform1f(UL.u_on,lon);gl.uniform3f(UL.u_lens,lens.x,lens.y,lens.r);var k=look();gl.uniform2f(UL.u_look,k[0],k[1]);gl.uniform1f(UL.u_dim,k[2]);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(UL.u_tex,0);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3)}
      gl.bindVertexArray(null);
      if(!calm)requestAnimationFrame(frame);
    }
    function go(){build();ready=true;start=performance.now();box.classList.add('live');requestAnimationFrame(frame)}
    img.onload=function(){(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go)};
    img.onerror=function(){box.classList.add('nogl')};
    var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){if(ready){build();if(calm)requestAnimationFrame(frame)}},150)});
    if(fine&&!calm){
      /* listens on the window, so the lens keeps following under the menu and over the copy */
      addEventListener('pointermove',function(e){var r=box.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
        if(y<0||y>r.height){ptr.tk=0;return}
        ptr.x=x;ptr.y=y;ptr.tk=1;lens.tx=x;lens.ty=y},{passive:true});
      document.documentElement.addEventListener('pointerleave',function(){ptr.tk=0});
      hero.addEventListener('pointerdown',function(e){var r=box.getBoundingClientRect();shock=[e.clientX-r.left,e.clientY-r.top,performance.now()/1000,1]});
    }
    if('IntersectionObserver' in window)new IntersectionObserver(function(es){var was=visible;visible=es[0].isIntersecting;if(visible&&!was&&ready&&!calm)requestAnimationFrame(frame)}).observe(box);
  })();
})();
