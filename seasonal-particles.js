'use strict';
// The scene manager owns timing, visibility and disposal. Only immutable sprites are shared.
window.QuickJiraParticles = (() => {
  const tau = Math.PI*2;
  const sprites = new Map();
  function sprite(name) {
    if (sprites.has(name)) return sprites.get(name);
    const tile=document.createElement('canvas');
    tile.width=tile.height=96;
    const g=tile.getContext('2d');
    g.translate(48,48);
    function disc(x,y,r,color) {
      g.fillStyle=color; g.beginPath(); g.arc(x,y,r,0,tau); g.fill();
    }
    if(name==='coin') {
      const gold=g.createLinearGradient(-30,-35,30,35);
      ['#ffae00','#fff7a4','#e68b00','#fff28b'].forEach((c,i)=>gold.addColorStop(i/3,c));
      disc(0,3,44,'#b85900'); disc(0,0,44,gold); disc(0,0,37,'#bf7505'); disc(0,0,33,gold);
      g.fillStyle='#ffef9b';g.fillRect(-14,-13,28,30);g.clearRect(-13,-13,26,26);
    } else if(name==='flower') {
      for(let i=0;i<5;i++){g.rotate(tau/5);disc(0,23,20,i%2?'#ffe575':'#ffcf23');}
      disc(0,0,10,'#ee8908');
    } else if(name==='star'||name==='sun') {
      const count=name==='sun'?14:4;
      for(let i=0;i<count;i++){
        g.rotate(tau/count);g.beginPath();g.moveTo(-3,0);g.lineTo(0,46);g.lineTo(3,0);
        g.fillStyle=name==='sun'?'#fff4bf99':'#fffde5';g.fill();
      }
      disc(0,0,5,'#fff');
    } else {
      const rgb=name==='gold'?'255,185,55':name==='shade'?'35,32,36':'255,255,255';
      const glow=g.createRadialGradient(0,0,0,0,0,48);
      glow.addColorStop(0,'rgba('+rgb+',1)');
      glow.addColorStop(.42,'rgba('+rgb+',.52)');
      glow.addColorStop(1,'rgba('+rgb+',0)');
      disc(0,0,48,glow);
    }
    sprites.set(name,tile);
    return tile;
  }

  function create(canvas,id,variant) {
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const winter=id==='christmas', wealth=id==='wealth';
    const count=winter?(variant?108:70):wealth?(variant?15:8):16;
    const points=Array.from({length:count},(_,i)=>({
      x:(i*.618034+.11)%1, y:(i*.414214+.07)%1, z:(i*.754878+.3)%1, angle:i*2.4
    }));
    const lamps=[[199,79],[247,80],[301,62],[333,42],[369,28]];
    const crystals=[[156,86],[218,47],[315,47],[252,112],[206,74],[41,77],[364,101],[404,33],[277,61],[437,78],[188,12],[232,81],[303,79]];
    const gold=sprite('gold'),star=sprite('star'),white=sprite('white');
    const sun=winter&&sprite('sun'),shade=winter&&sprite('shade');
    const object=!winter&&sprite(wealth?'coin':'flower');
    let sx,sy;
    function resize(){
      const ratio=Math.min(2,window.devicePixelRatio||1);
      const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
      if(w!==canvas.width||h!==canvas.height){canvas.width=w;canvas.height=h;}
      sx=w/468; sy=h/122;
    }
    resize();
    function stamp(img,x,y,size,alpha,angle=0,flip=1){
      if(alpha<.012)return;
      const c=Math.cos(angle)*size/96,s=Math.sin(angle)*size/96;
      ctx.setTransform(c*sx*flip,s*sy*flip,-s*sx,c*sy,x*sx,y*sy);
      ctx.globalAlpha=Math.min(1,alpha);
      ctx.drawImage(img,-48,-48);
    }
    function draw(t){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      const w=t*tau/8;
      if(winter && this.light){
        const a=.5+.5*Math.sin(2*w-.7);
        stamp(gold,94,35,180,.18+.28*a);
        stamp(sun,94,35,110,.38+.58*a,.12*Math.sin(w));
        stamp(white,94,35,42,.86);
        stamp(star,94,35,69,.8,.12*Math.sin(w));
        for(let i=0;i<crystals.length;i++){
          const p=crystals[i],k=Math.pow(.5+.5*Math.cos(w*2+i*2.41),18);
          stamp(gold,p[0],p[1],23,k*.55);
          stamp(star,p[0],p[1],18+i%3*6,k,.23*Math.sin(w+i));
        }
      }else if(winter){
        for(let i=0;i<lamps.length;i++){
          const [x,y]=lamps[i],a=.5+.5*Math.cos(3*w-i*1.45+.4*Math.sin(2*w+i));
          stamp(shade,x,y,32,.53*(1-a));
          stamp(gold,x,y,68,.82*a);
          stamp(white,x,y,21,a);
          stamp(star,x,y,39,a**5,.1*Math.sin(w));
        }
      }
      for(let i=0;i<count;i++){
        const p=points[i],fall=wealth||(!variant&&i<7);
        const phase=(p.y+t*(winter?(1+Math.floor(3*p.z))/8:1/(4+p.z*2)))%1;
        const y=phase*150-14,a=Math.min(1,phase*9,(1-phase)*9);
        const x=p.x*(wealth?242:468)+10*Math.sin(w*2+p.angle);
        if(winter){
          const size=2.1+4*p.z*p.z;
          if(this.light)stamp(shade,x,y,size*1.6,.13*a);
          stamp(white,x,y,size,a*(.7+p.z*.3));
        }else if(fall){
          stamp(object,x+12,y,9+6*p.z,a*.94,p.angle+phase*3.5,wealth?Math.max(.13,Math.abs(Math.cos(phase*4*Math.PI))):1);
          if(wealth&&!variant)stamp(star,x+11,y-3,12,a*Math.pow(.5+.5*Math.cos(4*w+i),9));
        }else{
          stamp(gold,x,122-y,6,a);
          stamp(white,x,122-y,2.4,a);
        }
      }
    }
    return {draw,resize,light:false};
  }
  return {create};
})();
