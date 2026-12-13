import type { Guide } from './model'

const ink = '#1b1419'
const pink = '#ff72b8'
const berry = '#ac115b'
const skin = '#ffe1cb'
const stone = '#ebdce4'

type Point = [number,number]
type Pose = {kind:string; end:boolean}

// Each frame is drawn in its own 180 × 145 coordinate space.
function Limb({points,fill=skin,width=7}:{points:Point[];fill?:string;width?:number}) {
  const line = points.map(p=>p.join(',')).join(' ')
  return <g fill="none">
    <polyline points={line} stroke={ink} strokeWidth={width+3}/>
    <polyline points={line} stroke={fill} strokeWidth={width}/>
  </g>
}
function Arrow({x,y,toX,toY}:{x:number;y:number;toX:number;toY:number}) {
  const angle = Math.atan2(toY-y,toX-x)*180/Math.PI
  return <g fill="none" stroke={berry} strokeWidth="2.7">
    <path d={`M${x} ${y} L${toX} ${toY}`}/>
    <path transform={`translate(${toX},${toY}) rotate(${angle})`} d="M-5 -4L0 0 -5 4"/>
  </g>
}
function Head({x,y,profile=false}:{x:number;y:number;profile?:boolean}) {
  return <g transform={`translate(${x} ${y})`}>
    <circle r="9.5" fill={skin}/>
    <path fill={ink} d={profile?'M-9 3Q-15-10-2-11Q7-12 10-6L1-5 -4 1 -4 7Z':'M-8 5C-16-13 12-18 10 2L7 7Q-1 10-8 5Z'}/>
    {profile&&<circle cx="5" cy="-1" r="1.3" fill={ink} stroke="none"/>}
  </g>
}
function Shoe({at:[x,y],left=false}:{at:Point;left?:boolean}) {
  return <g transform={`translate(${x},${y}) scale(${left?-1:1} 1)`}>
    <path fill="white" d="M-5 -4L3 -4L7 -1Q15 -1 13 4H-5Z"/>
    <path d="M-4 2H12" stroke={ink} strokeWidth="1.5"/>
  </g>
}
function Back({x,y,tilt=0}:{x:number;y:number;tilt?:number}) {
  return <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    <path d="M-4 1V-12H4V1" fill={skin}/>
    <path d="M-11 29Q-9 19-13 10L-18 7L-15-1L-5-4Q0 0 5-4L15-1L18 7L13 10Q9 19 11 29Z" fill={pink}/>
    <path d="M-3 4L0 7 4 3" stroke={berry} fill="none"/>
    <Head x={0} y={-13}/>
  </g>
}
function Floor() {
  return <path stroke="#c6aab8" d="M20 132H160"/>
}
function Load({x,y,rotation=0}:{x:number;y:number;rotation?:number}) {
  return <g transform={`translate(${x} ${y}) rotate(${rotation})`} fill={ink}>
    <path d="M-10 0H10" strokeWidth="4"/>
    <rect x="-12" y="-7" width="5" height="14" rx="2"/>
    <rect x="7" y="-7" width="5" height="14" rx="2"/>
  </g>
}

function Board({kind,end}:Pose) {
  const released = kind==='repeater' && end
  const hang = kind==='hang' || kind==='repeater'
  const isOff = ['single','double','catch'].includes(kind)
  const moon = kind==='moon'
  const jugs = ['steps','vertical','circuit','rest','power','line','project','link','pace'].includes(kind)
  const down = kind==='updown' || kind==='circuit'
  const twoRungs = ['single','catch','match','lock','pause'].includes(kind)
  const match = ['catch','match'].includes(kind)
  const high = down ? !end : end && !hang && !['rest','steps'].includes(kind)
  const lift = high ? (down || match ? 22 : 12) : 0
  const cx = 90
  const cy = (hang ? 51 : 61) - lift
  const hipY = cy+30
  const raisedFoot = end && (moon||kind==='steps'||kind==='vertical'||kind==='line'||kind==='project'||kind==='link')
  const leftFoot:Point = [isOff ? 83 : 70,isOff ? 117-lift*.8 : 122]
  const rightFoot:Point = [isOff ? 98 : 110,isOff ? 122-lift*.8 : raisedFoot ? 103 : 122]
  const leftHand:Point = hang ? (end ? [60,90] : [70,13]) :
    end && kind==='rest' ? [61,81] : [68,high && (kind==='double'||match) ? 12 : high && down ? 30 : 48]
  const rightHand:Point = released ? [120,90] : [112, hang ? 13 : high ? (kind==='double' ? 30 : 12) : 48]
  if(moon && end) {
    leftHand[0]=82
    leftHand[1]=rightHand[1]=14
    rightHand[0]=98
    leftFoot[1]=104
  }
  if(end && kind==='pause') rightHand[1]=20
  if(end && kind==='lock') rightHand[1]=19
  return <>
    <rect x="32" y="3" width="116" height="135" rx="10" fill="#f7e3ed" stroke="none"/>
    {moon ? <>
      {Array.from({length:9},(_,y)=>Array.from({length:8},(_,x)=>
        <circle key={x+'-'+y} cx={41+14*x} cy={13+14*y} r="1.25" stroke="none" fill="#cdabbc"/>))}
      {[[68,48],[112,48],[110,105],[70,105],[110,126],[70,126],[124,76],[53,73],[42,24],[132,37]].map(([x,y],i)=>
        <path key={i} transform={`translate(${x} ${y}) rotate(${i%2===0?-12:12})`} strokeWidth="1.6"
          d="M-9 2L-6-2L6-3L9 1L7 6L-5 7Z" fill={i<2?pink:i<6?'white':ink}/>)}
      <rect x="75" y="10" width="30" height="10" rx="4" fill={pink}/>
    </> : jugs ? <>
      {[[68,48],[112,48],[112,12],[68,30],[leftFoot[0],127],[110,127],[110,108]].map(([x,y],i)=>
        <path key={i} transform={`translate(${x} ${y})`}
          d="M-10 4L-7-1Q1-5 9-1L11 4Q8 9-6 8Z" fill={i===2||i===6?pink:'white'}/>)}
    </> : <>
      {(hang ? [13] : twoRungs ? [12,48] : [12,30,48]).map(y=><g key={y}>
        <rect x="41" y={y-2} width="98" height="8" rx="3.5" fill={y===12?pink:'white'}/>
        {[46,134].map(x=><circle key={x} cx={x} cy={y+2} r="1.25" fill={ink} stroke="none"/>)}
      </g>)}
      {!isOff && <rect x="46" y="126" width="88" height="8" rx="3" fill={ink}/>}
      {isOff && <path stroke="#ba9ba9" d="M45 134H135" strokeDasharray="3 4"/>}
    </>}
    <Limb points={[[cx-5,hipY],[isOff?79:65,105-lift*.45],leftFoot]} fill={ink} width={9}/>
    <Limb points={[[cx+5,hipY],[isOff?100:117,(raisedFoot?89:105)-lift*.45],rightFoot]} fill={ink} width={9}/>
    <Shoe at={leftFoot} left/><Shoe at={rightFoot}/>
    <Limb points={[[cx-13,cy+3],hang?(end?[65,67]:[69,34]):[55,Math.round((cy+leftHand[1])/2)+5],leftHand]}/>
    <Limb points={[[cx+13,cy+3],released?[115,67]:[hang?110:high?114:125,Math.round((cy+rightHand[1])/2)+2],rightHand]}/>
    <Back x={cx} y={cy}/>
    <circle r="4.6" cx={leftHand[0]} cy={leftHand[1]} fill={skin}/>
    <circle r="4.6" cx={rightHand[0]} cy={rightHand[1]} fill={skin}/>
    {released && <Arrow x={134} y={50} toX={134} toY={76}/>}
    {end && (hang ? <Arrow x={46} y={50} toX={46} toY={76}/>
      : kind==='rest' ? <Arrow x={40} y={56} toX={40} toY={76}/>
      : moon ? <Arrow x={153} y={52} toX={153} toY={13}/>
      : raisedFoot ? <Arrow x={136} y={125} toX={136} toY={103}/>
      : <Arrow x={151} y={down?13:50} toX={151} toY={down?49:16}/>)}
    {!end && down && <Arrow x={151} y={49} toX={151} toY={13}/>}
  </>
}

function FingerMobility({kind,end}:Pose) {
  // Side view for the hook and palm view for the pen, with a neutral wrist.
  if (kind==='glide') return <>
    <path d="M16 77H48Q65 75 79 78L95 80V98L71 100L49 96H16" fill={skin}/>
    <path d="M40 80Q51 70 66 70H81Q91 70 91 76Q91 82 80 82H67" fill={skin}/>
    <path d="M17 74H41V99H17Q13 99 13 95V78Q13 74 17 74Z" fill={pink}/>
    <path fill={skin} d={end
      ? 'M81 80L104 80L104 62L91 59Q82 57 85 49Q86 45 92 45L115 49Q121 50 121 58L121 91Q121 98 113 98H84'
      : 'M81 80H148Q157 80 157 88Q157 96 148 96L84 98'}/>
    <path d={end?'M106 80H113M104 63L110 61':'M107 81V88M131 81V88'} stroke={berry} strokeWidth="1.6"/>
    {end&&<path d="M146 78Q146 39 112 31L120 27M112 31L116 39" fill="none" stroke={berry} strokeWidth="3"/>}
  </>
  return <>
    <path d={end ? "M72 125L71 111C58 100 53 83 43 68C37 56 48 51 57 61L66 72V63H121V84Q121 102 110 112V125Z" : "M72 125L71 111C58 100 53 83 43 68C37 56 48 51 57 61L66 72V39Q66 32 73 32Q79 32 79 39V27Q79 20 86 20Q93 20 93 27V34Q93 26 100 26Q107 26 107 34V46Q109 39 115 39Q121 39 121 46V84Q121 102 110 112V125Z"} fill={skin}/>
    <path d={end?"M66 72Q83 82 78 100":"M79 38V67M93 33V66M107 45V69M66 72Q83 82 78 100"} fill="none" strokeWidth="1.6"/>
    <rect x="68" y="114" width="46" height="14" rx="4" fill={pink}/>
    <g transform={end?'translate(0 29)':'translate(0 0)'}>
      <path d="M43 46H139L151 51L139 56H43Z" fill={pink}/>
      <path d="M139 46V56M52 46V56" fill="none"/>
    </g>
    {end && [66,80,94,108].map((x,i)=><rect key={i} x={x} y={i===3?56:50} width="13" height={i===3?25:31} rx="6" fill={skin}/>)}
    {end&&<Arrow x={139} y={39} toX={139} toY={66}/>}
  </>
}

function Wrist({kind,end}:Pose) {
  if (kind==='rock') {
    const shift=end?16:0
    return <>
      <Floor/>
      <Limb points={[[30,125],[63,125],[61+shift,76]]} fill={ink} width={12}/>
      <Limb points={[[61+shift,76],[112+shift,71]]} fill={pink} width={19}/>
      <Limb points={[[112+shift,71],[112+shift/2,98],[112,126],[128,127]]}/>
      <Head x={129+shift} y={66} profile/>
      <Shoe at={[27,126]} left/>
      <path d="M100 131H132" stroke={berry} strokeWidth="3"/>
      {end && <Arrow x={80} y={41} toX={119} toY={41}/>}
    </>
  }
  if(kind==='ball') {
    const offset=end?-9:0
    return <>
      <rect x="128" y="17" width="13" height="111" rx="3" fill={stone} stroke="none"/>
      <circle cx="108" cy={76+offset} r="20" fill={pink}/>
      <path d={`M19 68L77 ${68+offset}L84 ${49+offset}Q89 ${42+offset} 91 ${51+offset}L92 ${72+offset}L96 ${81+offset}Q93 ${92+offset} 79 ${85+offset}L19 86Z`} fill={skin}/>
      <path d="M18 63H43V90H18" fill={ink}/>
      <path d="M65 44C50 7 107 6 108 34L102 28M108 34L113 26" fill="none" stroke={berry} strokeWidth="2.8"/>
      {end && <Arrow x={63} y={83} toX={63} toY={61}/>}
    </>
  }
  if (kind==='turn') {
    return <>
      <rect x="45" y="105" width="90" height="11" rx="5" fill={stone} stroke="none"/>
      <path d="M77 128L80 79H100L103 128" fill={skin}/>
      <g transform={`rotate(${end?48:0} 90 78)`}>
        <path d="M76 44L68 68Q67 77 78 77H102Q113 77 112 68L104 44" strokeWidth="8" fill="none"/>
        <rect x="66" y="12" width="48" height="42" rx="17" fill={pink}/>
        <path d="M78 65Q92 62 102 67L104 80L100 88H81L76 77Z" fill={skin}/>
        <path d="M83 66V74M90 65V74M97 66V74" strokeWidth="1.4"/>
      </g>
      {end&&<path d="M85 14Q112 11 129 28L119 26M129 28L128 18" fill="none" stroke={berry} strokeWidth="3"/>}
    </>
  }
  const dy = end ? -9 : 0
  return <>
    <Floor/>
    <g transform={`translate(0 ${dy})`}>
      <rect x="63" y="113" width="54" height="16" rx="5" fill={ink}/>
      <path d="M90 112V78" fill="none" strokeWidth="3"/>
      <rect x="60" y="65" width="60" height="20" rx="4" fill={pink}/>
      <path fill={skin} d={end?'M36 52L80 49L95 34L118 57Q121 65 113 65H105L91 51L83 64L36 70Z':'M36 44L76 44L94 47L110 57Q114 65 106 65H97L83 59L36 62Z'}/>
      <circle cx="90" cy="76" r="2.6" fill="white"/>
    </g>
    {end && <Arrow x={136} y={125} toX={136} toY={88}/>}
  </>
}

function UpperBody({kind,end}:Pose) {
  const reverse=kind==='pull'
  const high = reverse ? !end : end
  const lateral=kind==='lateral'
  const slide=kind==='slide'
  const band=kind==='rotate'
  const hands:Point = band ? (end ? [53,81]:[17,81]) : lateral ? (end ? [62,59]:[22,103]) :
    high ? [26,13] : [43,42]
  const elbows:Point = band ? [22,79] : lateral ? (end?[40,56]:[21,81]) :
    high ? [29,34] : [41,64]
  return <>
    {slide && <rect x="22" y="5" width="136" height="133" fill="#f7e0ec" rx="10" stroke="none"/>}
    {!slide && <path d="M52 101H128" strokeWidth="9"/>}
    <Limb points={[[82,88],[68,106],[68,128]]} fill={ink} width={11}/>
    <Limb points={[[98,88],[112,106],[112,128]]} fill={ink} width={11}/>
    {[1,-1].map(side=><g key={side} transform={`translate(90 0) scale(${side} 1)`}>
      <Limb points={[[14,59],elbows,hands]}/>
      {!slide&&!reverse&&!band&&<Load x={hands[0]} y={hands[1]} rotation={lateral&&!end ? 80:0}/>}
      <circle cx={hands[0]} cy={hands[1]} r="4.5" fill={skin}/>
    </g>)}
    {band && <path d={`M${90-hands[0]} 81H${90+hands[0]}`} stroke={berry} strokeWidth="4"/>}
    {reverse && <>
      <path d={`M90 2V${hands[1]}`} strokeWidth="2"/>
      <path d={`M32 ${hands[1]}H148`} strokeWidth="5"/>
    </>}
    <Back x={90} y={57}/>
    {end && (band ? <Arrow x={118} y={35} toX={150} toY={35}/> :
      <Arrow x={lateral?157:150} y={reverse?18:lateral?99:51} toX={lateral?157:150} toY={reverse?54:lateral?68:16}/>)}
  </>
}

function SideView({kind,end}:Pose) {
  const pressed=kind==='press'||kind==='incline'
  const row=kind==='row'||kind==='oneRow'
  const squat=kind==='squat'
  const rise=kind==='stepup'
  const curl=kind==='leg'
  const bench=kind==='incline'
  const lowRow=kind==='oneRow'
  const stand=(squat||rise) && end
  const hip:Point=stand?[109,rise?60:72]:lowRow?[64,74]:[70,88]
  const shoulder:Point=stand?[109,rise?26:36]:bench?[46,57]:lowRow?[105,70]:[70,53]
  const knee:Point=stand?[112,rise?86:100]:rise?[112,77]:lowRow?[79,98]:[108,90]
  const foot:Point=rise?[114,107]:lowRow?[65,127]:curl&&!end?[143,95]:[111,127]
  const hand:Point=pressed ? (end ? (bench?[61,13]:[120,54]) : (bench?[65,44]:[90,59])) :
    row ? (end ? (lowRow?[98,86]:[89,64]) : (lowRow?[118,115]:[121,59])) :
    squat||rise ? (end?[119,shoulder[1]+30]:[116,58]):[84,82]
  const elbow:Point=pressed ? (end ? (bench?[53,35]:[96,54]) : (bench?[51,74]:[61,76])) :
    row ? (end ? (lowRow?[84,58]:[52,73]) : (lowRow?[114,95]:[96,57])) :
    squat||rise ? (end?[110,shoulder[1]+15]:[92,64]):[74,71]
  return <>
    <Floor/>
    {rise && <rect x="96" y="112" width="52" height="20" rx="3" fill="#e7c5d7"/>}
    {squat && <rect x="37" y="96" width="48" height="36" rx="3" fill="#e7c5d7"/>}
    {!squat&&!rise&&!lowRow && <>
      <path d="M70 99V131M48 130H90" strokeWidth="5"/>
      <path d="M48 97H96" strokeWidth="9"/>
      {pressed && <path d={bench?'M59 94L22 46':'M56 94V36'} strokeWidth="7"/>}
    </>}
    {lowRow && <>
      <path d="M139 90V130M126 130H152" strokeWidth="5"/>
      <rect x="117" y="86" width="36" height="9" rx="3" fill={ink}/>
      <Limb points={[hip,[52,101],[38,127]]} fill="#66525e" width={10}/>
      <Shoe at={[38,127]}/>
    </>}
    {row&&!lowRow && <path d="M85 47V74" strokeWidth="8"/>}
    {lowRow && <Limb points={[[105,70],[126,85]]}/>}
    {row&&!lowRow && <path d={`M151 54L${hand[0]} ${hand[1]}`} fill="none"/>}
    {rise && <><Limb points={[hip,end?[77,89]:[66,106],end?[78,104]:[61,127]]} fill={ink}/><Shoe at={end?[78,104]:[61,127]}/></>}
    <Limb points={[hip,knee,foot]} fill={ink} width={11}/>
    <Shoe at={foot}/>
    <Limb points={[hip,shoulder]} fill={pink} width={19}/>
    <Head x={shoulder[0]+(bench?-6:lowRow?14:2)} y={shoulder[1]-(lowRow?8:17)} profile/>
    <Limb points={[shoulder,elbow,hand]}/>
    {(pressed||row) && <Load x={hand[0]} y={hand[1]} rotation={lowRow||bench?0:90}/>}
    {curl && <circle r="7" cx={foot[0]-5} cy={foot[1]-8} fill={pink}/>}
    {end && (curl ? <Arrow x={141} y={100} toX={127} toY={122}/> :
      lowRow ? <Arrow x={137} y={119} toX={137} toY={97}/> :
      squat||rise||bench ? <Arrow x={rise?144:bench?96:31} y={rise?86:66} toX={rise?144:bench?96:31} toY={rise?53:29}/> :
      <Arrow x={row?130:95} y={33} toX={row?98:127} toY={33}/>)}
  </>
}

function Bike({end}:{end:boolean}) {
  const near:Point=end?[98,116]:[101,81]
  const far:Point=end?[101,81]:[98,116]
  return <>
    <Floor/>
    <path d="M42 128H143M50 127L88 93L128 127M68 71V109M123 116L139 40H123" strokeWidth="6"/>
    <circle cx="116" cy="105" r="22" fill="white"/>
    <circle cx="100" cy="98" r="12" fill={ink}/>
    <path d="M100 78V118M52 75H81" strokeWidth="5"/>
    <Limb points={[[69,65],end?[101,62]:[94,83],far]} fill="#66525e" width={9}/>
    <Shoe at={far}/>
    <Limb points={[[68,65],[91,33]]} fill={pink} width={18}/>
    <Head x={99} y={20} profile/>
    <Limb points={[[94,35],[104,50],[128,40]]}/>
    <Limb points={[[69,65],end?[96,84]:[101,62],near]} fill={ink} width={10}/>
    <Shoe at={near}/>
    <path d="M120 76Q145 95 130 115L129 105M130 115L139 111" stroke={berry} strokeWidth="2.4"/>
  </>
}

function FloorCore({kind,end}:Pose) {
  const extend=end && kind==='dead'
  const tap=end && kind==='tap'
  return <>
    <Floor/>
    <Limb points={[[97,119],[98,80],[132,80]]} fill="#66525e" width={9}/>
    <Shoe at={[132,80]}/>
    <Limb points={[[56,115],[56,69]]} fill="#ecc2aa"/>
    <Limb points={[[96,118],[55,118]]} fill={pink} width={20}/>
    <Head x={33} y={120} profile/>
    <Limb points={[[92,118],extend?[121,113]:tap?[103,89]:[92,83],extend?[147,111]:tap?[119,126]:[127,83]]} fill={ink} width={10}/>
    <Shoe at={extend?[147,111]:tap?[119,126]:[127,83]}/>
    <Limb points={[[56,114],extend?[20,88]:[63,71]]}/>
    {end && <Arrow x={145} y={76} toX={145} toY={99}/>}
    {extend && <Arrow x={52} y={56} toX={21} toY={74}/>}
  </>
}

export function Movement({guide}: {guide:Guide}) {
  const kind=guide.figure
  const pose=(end:boolean)=>{
    const props={kind,end}
    switch(kind) {
      case 'glide': case 'pen': return <FingerMobility {...props}/>
      case 'rock': case 'turn': case 'ball': case 'curl':
        return <Wrist {...props}/>
      case 'bike': return <Bike end={end}/>
      case 'dead': case 'tap':
        return <FloorCore {...props}/>
      case 'overhead': case 'slide': case 'rotate': case 'lateral': case 'pull':
        return <UpperBody {...props}/>
      case 'press': case 'incline': case 'row': case 'oneRow': case 'squat': case 'stepup': case 'leg':
        return <SideView {...props}/>
      default:
        return <Board {...props}/>
    }
  }
  return <figure className="movement">
    <svg viewBox="0 0 360 145" fill="none" stroke={ink} strokeLinecap="round" strokeLinejoin="round"
      role="img" aria-label={guide.start + ' → ' + guide.finish}>
      {pose(false)}
      <g transform="translate(180 0)">{pose(true)}</g>
      <circle cx="180" cy="73" r="13" fill="white" stroke="none"/>
      <path d="M174 73H186M181 68L186 73L181 78" strokeWidth="2.3"/>
    </svg>
    <figcaption><span>{guide.start}</span><span>{guide.finish}</span></figcaption>
  </figure>
}
