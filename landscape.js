function landscape(){
 let seed=8991
 const r=()=> (seed=seed*16807%2147483647)/2147483647
 let svg='<svg aria-hidden="true" viewBox="0 0 850 220" preserveAspectRatio="none"><defs><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3"/></filter></defs><circle cx="535" cy="78" r="38" fill="#df8262" opacity=".88"/>'
 function ridge(points,color,n,trees){
 let d='M0 230',p=1,y=0,ink=''
 for(let x=0;x<=850;x++){
 if(x>points[p][0]) p++
 const [a,b]=points[p-1],[c,e]=points[p]
 y=y*.89+(r()-.5)*n
 const h=Math.round(b+(e-b)*(x-a)/(c-a)+y)
 d+='L'+x+' '+h
 if(trees&&r()<.33){
 let t=r()*trees+2
 ink+='M'+x+' '+(h+6)+'l1 -'+t+'l2 '+t
 }
 }
 svg+='<path fill="'+color+'" d="'+d+'V230Z'+ink+'"/>'
 }
 ridge([[0,190],[192,135],[223,142],[316,88],[354,111],[405,81],[456,112],[529,128],[680,50],[850,88]],'#d5ded1',4)
 ridge([[0,210],[180,175],[268,125],[348,154],[414,133],[503,150],[588,97],[626,92],[698,45],[734,65],[814,19],[850,42]],'#afc7be',5,7)
 ridge([[0,210],[230,180],[339,133],[412,153],[460,173],[535,163],[660,108],[710,115],[788,65],[850,76]],'#81a9a0',4,10)
 svg+='<path fill="#e0e7dc" d="M0 179Q400 165 850 179V220H0Z"/>'
 for(let i=0;i<60;i++)svg+='<path stroke="#faf6e7" stroke-width="1.2" d="M'+r()*800+' '+(179+r()*41)+'h'+r()*80+'"/>'
 ridge([[0,210],[154,177],[242,162],[285,177],[365,189],[422,208],[470,227],[850,240]],'#608f85',3,10)
 ridge([[0,240],[473,226],[550,203],[613,188],[715,151],[739,159],[801,110],[850,97]],'#42776e',3,15)
 ridge([[0,250],[585,228],[700,201],[815,148],[850,149]],'#20554e',3,26)
 svg+='<g fill="#264e46" transform="translate(702 151)"><path d="M-12 3V-50H12V3M-1-54V-78H1V-54"/>'
 for(let i=0;i<4;i++){
 const w=29-3*i
 svg+='<path transform="translate(0 '+(-9-14*i)+')" d="M-'+w+' -5Q-19 0 0 -17Q19 0 '+w+' -5Q18 5 0 3Q-18 5 -'+w+' -5"/><path fill="#f3d5a5" d="M-7 5h3v5h-3zm6 0h3v5h-3zm6 0h3v5h-3z"/>'
 }
 svg+='</g><g stroke="#385c52" stroke-width="1.6" fill="none">'
 for(let [x,y] of [[386,56],[418,42],[450,59],[411,70],[478,38]])svg+='<path transform="translate('+x+' '+y+')" d="M-8 -3Q-2 -3 0 2Q2 -4 9 -5"/>'
 return svg+'</g><rect width="100%" height="100%" filter="url(#grain)" opacity=".15"/></svg>'
}
const art=landscape()
