import {routes} from './city.js';

// Render road centre lines once. World units remain independent of screen size.
export function streetAtlas(width,depth,dead){
  const paper=document.createElement('canvas');
  paper.width=width*5; paper.height=depth*5;
  const g=paper.getContext('2d');
  g.scale(5,5); g.translate(width/2,depth/2);
  g.fillStyle='#20233e'; g.fillRect(-width/2,-depth/2,width,depth);
  for(let x=-64;x<64;x+=8)for(let z=-132;z<132;z+=8){
    g.fillStyle=Math.abs(x)>52?'#245052':(Math.sin(x*5+z)>.2?'#343c59':'#2c3351');
    g.fillRect(x+.6,z+.6,6.8,6.8);
  }
  // Include the waterfront and the road to the fort in the city plan.
  g.fillStyle='#177a93';g.strokeStyle='#66d5d9';g.lineWidth=.6;
  g.beginPath();g.moveTo(67,-5);g.bezierCurveTo(50,1,59,9,54,18);
  g.bezierCurveTo(52,27,63,25,65,35);g.fill();g.stroke();
  for(let z=5;z<=23;z+=6){
    g.beginPath();g.moveTo(59,z);g.quadraticCurveTo(61,z-2,63,z);g.stroke();
  }
  function courtyard(x,z,w,d){
    g.fillStyle='#7e534b';g.strokeStyle='#f3b974';
    g.fillRect(x,z,w,d);g.strokeRect(x,z,w,d);
    g.strokeRect(x+2,z+2,w-4,d-4);
    for(const u of [x,x+w]) for(const v of [z,z+d]){
      g.fillStyle='#f3b974';g.beginPath();g.arc(u,v,1.15,0,2*Math.PI);g.fill();
    }
  }
  courtyard(17,-125,32,13);
  for (const z of [-15,14]) courtyard(-62,z-9,7,18);
  g.lineJoin=g.lineCap='round';
  for(const [size,ink] of [[7,'#191e35'],[5,'#848fa8'],[3.8,'#566884']]){
    g.beginPath();
    for(const road of routes)road.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));
    g.strokeStyle=ink;g.lineWidth=size;g.stroke();
  }
  g.fillStyle='#ff765544';g.strokeStyle='#ff9066';g.lineWidth=.7;
  g.setLineDash([2,1.5]);g.beginPath();g.arc(dead.x,dead.z,dead.r,0,Math.PI*2);g.fill();g.stroke();
  return paper;
}

// Scenic stops live on their own circuit. Positions are viewing spots on the
// stylised game roads. They don't contribute to mission or garage unlocks.
export const sights = [
  {id:'hawa', name:'Hawa Mahal', x:-46, z:14, yaw:Math.PI/2, aim:5,
    note:'Look for rows of tiny windows across the five floors of the Palace of Winds.'},
  {id:'jantar', name:'Jantar Mantar', x:-46, z:-15, yaw:Math.PI/2, aim:4,
    note:'A giant stone sundial uses the position of a shadow to tell time.'},
  {id:'amer', name:'Amber Fort', x:33, z:-94, yaw:0, aim:4,
    note:'The terraces of Amer rise up the hillside above Maota Lake.'},
  {id:'jal', name:'Jal Mahal', x:46, z:14, yaw:-Math.PI/2, aim:2,
    note:'The Lake Palace sits in the water of Man Sagar Lake.'}
];
export const sightById = Object.fromEntries(sights.map(p=>[p.id,p]));
