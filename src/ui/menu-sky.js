// Draw once per viewport change. The existing starfield shines through the sky.
export function mountMenuSky(canvas){
  const draw=()=>{
    if(!canvas.clientWidth)return;
    const w=canvas.width=Math.round(canvas.clientWidth/3),h=canvas.height=Math.round(canvas.clientHeight/3);
    const c=canvas.getContext('2d');
    const dot=(x,y,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),1,1);};
    const glow=(x,y,r,color)=>{
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    };
    glow(.2*w,h,w*.53,'#00639999');glow(.82*w,.27*h,w*.36,'#44378280');
    function planet(cx,cy,r,rings){
      const ring=front=>{
        for(let t=0;t<Math.PI;t+=.009)for(let j=1.28;j<1.94;j+=.025){
          if(j>1.65&&j<1.76)continue;
          const a=t+(front?0:Math.PI),x=Math.cos(a)*j*r,y=Math.sin(a)*j*r*.22;
          dot(cx+x+y*.32,cy+y-x*.32,j<1.45?'#a26883':j<1.8?'#f5ac88':'#ffe2aa');
        }
      };
      if(rings)ring(false);
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
        const d=(x*x+y*y)/r/r;if(d>1)continue;
        const light=(.3*Math.sqrt(1-d)-x/r*.68-y/r*.43);
        const band=Math.sin((y+.27*x+.045*r*Math.sin(x*.14))*1.2);
        const colors=rings?['#201c49','#462859','#85416a','#c3646b','#efa06e','#ffe7ac']:['#11213c','#203055','#38517a','#5084a6','#85cdd5','#e7fff8'];
        dot(cx+x,cy+y,colors[Math.min(5,Math.max(0,Math.floor(1.4+light*4+band*.55)))]);
      }
      if(rings)ring(true);
    }
    planet(w*.83,h*.27,Math.round(Math.min(w*.064,h*.118)),true);
    planet(w*.13,h*.39,Math.round(h*.048),false);
    for(const [x,y] of [[.24,.23],[.73,.54],[.9,.63],[.08,.65],[.69,.12],[.18,.51]]){
      for(let i=-2;i<=2;i++){dot(w*x,h*y+i,i?'#66afcb':'#fff3bd');dot(w*x+i,h*y,i?'#98cfdb':'white');}
    }
    // Distant layers of the foreground moon.
    for(let x=0;x<w;x++){
      const u=x/w,edge=h*(.97-1.02*(u-.5)**2);
      const ridge=(f,p)=>Math.sin(x*f+p)*.028+Math.cos(x*f*2.4+p)*.012+Math.sin(x*.93)*.006;
      for(const [i,color] of ['#67c3d2','#2d6d91','#213d68','#152747','#0a142e','#050c1c'].entries()){
        const y=Math.round(edge+(i<2?i*.013:.04*(i-1)+ridge(.039*i,i))*h);
        c.fillStyle=color;c.fillRect(x,y,1,h-y);
      }
    }
  };
  new ResizeObserver(draw).observe(canvas);draw();
}
