// Device space is in half lid widths (phone: half body heights).
// Extrude a rounded outline along a quarter-circle bevel on either face.
// Bake the keyboard deck rotation into its vertices so each device batches
// into a single draw, including the glass, side controls and camera rings.
export const legends = [
  ["esc","☀","☀","▦","⌕","◉","☾","◀","▶","▶▶","◁","◀","◀","◎"],
  ["~","1","2","3","4","5","6","7","8","9","0","-","=","⌫"],
  ["⇥",..."QWERTYUIOP","[","]","|"],
  ["⇪",..."ASDFGHJKL",";","’","↵"],
  ["⇧",..."ZXCVBNM",",",".","/","⇧"],
  ["fn","⌃","⌥","⌘","","⌘","⌥","◀","▲","▶"],
];

export function hardware(phone:boolean) {
  const data:number[]=[], indices:number[]=[];
  // The display assembly opens about the hinge, independently of the deck.
  const tilt=phone?0:-.128,cos=Math.cos(tilt),sin=Math.sin(tilt);
  function part(x:number,y:number,z:number,w:number,h:number,d:number,r:number,
    material=0,deck=false,steps=10,upper=.013,lower=upper) {

    function vertex(a:number,b:number,c:number,nx:number,ny:number,nz:number){
      const id=data.length/9;
      if(deck)data.push(x+a,y+c,z-b,nx,nz,-ny);
      else {
        const height=y+b+.653;
        data.push(x+a,height*cos-(z+c)*sin-.653,height*sin+(z+c)*cos,
          nx,ny*cos-nz*sin,ny*sin+nz*cos);
      }
      data.push(a/w+.5,.5-b/h,material);
      return id;
    }
    let previous:number[]=[];
    for(const side of [-1,1]){
      const bevel=Math.min(d*.49,r*.95,side>0?upper:lower);
      const center=vertex(0,0,side*d/2,0,0,side);
      const segments=steps>4?4:1;
      for(let j=0;j<=segments;j++){
        const angle=(side<0?segments-j:j)*Math.PI/2/segments;
        const radial=Math.cos(angle),axial=side*Math.sin(angle);
        const radius=r-bevel*(1-radial);
        const ring=[];
        for(let q=0;q<4;q++)for(let k=0;k<=steps;k++){
          // Mill the thumb recess into the front lip of the upper case.
          if(deck && w===2 && q===3 && k===0){
            const depth=Math.max(0,(side*(d/2-bevel)+bevel*axial+.002)/(d/2+.002));
            for(const a of [-.21,-.202,-.197,-.19,.19,.197,.202,.21]){
              const inset=Math.min(1,(.21-Math.abs(a))/.02);
              ring.push(vertex(a,-h/2+r-radius+depth*inset*.018,
                side*(d/2-bevel)+bevel*axial,0,-radial,axial+inset*depth*.45));
            }
          }
          const t=(q+k/steps)*Math.PI/2;
          const u=Math.cos(t),v=Math.sin(t);
          ring.push(vertex((q===0||q===3?1:-1)*(w/2-r)+radius*u,
            (q<2?1:-1)*(h/2-r)+radius*v,side*(d/2-bevel)+bevel*axial,
            radial*u,radial*v,axial));
        }
        for(let i=0;i<ring.length;i++){
          const next=(i+1)%ring.length;
          if(previous.length)indices.push(previous[i]!,previous[next]!,ring[i]!,ring[i]!,ring[next]!,previous[next]!);
          if(Math.abs(axial)>.999)indices.push(center,ring[i]!,ring[next]!);
        }
        previous=ring;
      }
    }
  }
  if(phone){
    // Separate satin rail, gasket, cover glass, OLED and sensor apertures.
    part(0,0,0,.958,2,.105,.174,0,false,18,.021);
    part(0,0,-.051,.933,1.975,.01,.163,7,false,16);
    part(0,0,.05,.937,1.979,.011,.164,1,false,18);
    part(0,0,.056,.929,1.971,.006,.159,1,false,18);
    part(0,0,.059,1.93*1170/2532,1.93,.001,.141,2,false,20);
    part(0,.91,.061,.274,.074,.002,.037,1);
    part(.098,.91,.063,.042,.042,.003,.021,4);
    part(0,.979,.055,.16,.006,.004,.003,1);
    for(const [x,y,h] of [[-.48,.55,.09],[-.48,.37,.155],[-.48,.16,.155],[.48,.28,.24],[.48,-.5,.16]] as const){
      part(x,y,0,.01,h+.012,.045,.005,1);
      part(x*1.009,y,0,.014,h,.037,.007,0);
    }
    for(const side of [-1,1]){
      for(const y of [-.768,.768])part(side*.478,y,0,.004,.013,.084,.002,7,false,2);
      for(let j=0;j<5;j++)part(side*(.15+j*.034),-.999,0,.018,.018,.0025,.009,1,true,4);
    }
    part(0,-1,0,.128,.046,.001,.023,1,true);
    part(0,-1.0006,0,.094,.012,.0005,.006,0,true);
    part(.21,.72,-.063,.487,.49,.038,.119,7);
    for(const [x,y] of [[.323,.83],[.323,.607],[.118,.72]] as const){
      for(const [depth,r,m] of [[-.092,.215,0],[-.109,.199,1],[-.112,.185,4],[-.115,.11,1],[-.118,.081,4]] as const)
        part(x,y,depth,r,r,m===0?.033:.004,r/2,m,false,12);
    }
    part(.106,.876,-.084,.078,.078,.005,.039,8);
    part(.106,.56,-.084,.082,.082,.005,.041,1);
    part(.051,.606,-.084,.015,.015,.005,.0075,1);
  }else{
    part(0,0,0,2,1.307,.025,.054,0,false,16,.003,.012);
    part(0,0,.013,1.989,1.296,.005,.048,1);
    part(0,.002,.016,1.948,1.948*1912/2940,.001,.031,2);
    part(0,-.655,.028,1.69,.06,.062,.03,1,true);
    // Milled upper case, radiused lower shell and a fine bottom seam.
    part(0,-.69,.677,2,1.354,.064,.071,0,true,16,.004,.029);
    part(0,-.722,.677,1.945,1.299,.003,.05,7,true);
    part(0,-.725,.677,1.941,1.295,.006,.049,0,true);
    part(0,-.658,.402,1.73,.669,.004,.032,1,true);
    for(let row=0;row<6;row++){
      const count=legends[row]!.length;
      const widths=[
        [1,1],[1,1.52],[1.51,1.51],[1.76,2.26],[2.26,2.76],
        [1,1,1,1.28,5.2,1.28,1,1,1,1]
      ][row]!;
      const units=legends[row]!.map((_,i)=>row===5?widths[i]!:i===0?widths[0]!:i===count-1?widths[1]!:1);
      const pitch=1.708/units.reduce((a,b)=>a+b,0);
      let edge=-.854;
      for(let i=0;i<count;i++){
        const size=pitch*units[i]!,cx=edge+size/2,cz=.131+row*.108;
        part(cx,-.654,cz,size-.012,.096,.011,.013,10+row*16+i,true,4,.004);
        if(row===0 && i===13)part(cx,-.647,cz,.072,.072,.004,.036,1,true);
        edge+=size;
      }
    }
    part(0,-.658,1.034,.865,.543,.002,.035,1,true);
    part(0,-.657,1.034,.859,.537,.002,.033,6,true);

    for(const side of [-1,1]){
      part(side*.922,-.6575,.401,.082,.635,.0015,.007,5,true,3);
      for(const z of side<0?[.153,.325,.437,.56]:[.185,.324,.51]){
        const width=z===.51?.168:z===.185?.101:.065;
        part(side,-.687,z,.003,width,.023,.001,1,true,2);
        if(width===.065)part(side*1.002,-.687,z,.002,.045,.005,.001,7,true,2);
      }
    }
  }
  return {vertices:new Float32Array(data),indices:new Uint16Array(indices)};
}
