// Conservative text-layer candidates. No inferred outcome or automatic confirmation.
const N='[+−-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
const number=s=>Number(s.replace('−','-'));
export function suggestions(pages,scale){
 const out={effect:[],se:[],p:[],lower:[],upper:[],level:[]};
 const add=(k,v,p,m)=>{if(!Number.isFinite(v)||(k==='p'&&!(v>0&&v<=1))||(k==='se'&&v<=0))return;out[k].push({value:v,page:p.page,locator:'PDF page '+p.page+'; '+m[0],context:p.text.slice(Math.max(0,m.index-100),m.index+m[0].length+100)});};
 const scalePattern=/^hedges.? g$/i.test(scale)?"Hedges['’]?\\s*g":/^cohen.? d$/i.test(scale)?"Cohen['’]?\\s*d":/^mean difference$/i.test(scale)?'mean difference':/^fisher z(?: correlation)?$/i.test(scale)?'Fisher\\s*z':/^log odds ratio$/i.test(scale)?'log odds ratio':/^log risk ratio$/i.test(scale)?'log risk ratio':null;
 for(const p of pages||[]){
 if(scalePattern)for(const m of p.text.matchAll(new RegExp('\\b(?:'+scalePattern+')\\s*(?:=|:)\\s*('+N+')(?![\\d.eE])','gi')))add('effect',number(m[1]),p,m);
 for(const m of p.text.matchAll(new RegExp('\\b(?:SE|standard error)\\s*(?:=|:)\\s*('+N+')(?![\\d.eE])','gi')))add('se',number(m[1]),p,m);
 for(const m of p.text.matchAll(new RegExp('\\bp\\s*(?:[- ]?value\\s*)?=\\s*('+N+')(?![\\d.eE])','gi')))add('p',number(m[1]),p,m);
 for(const m of p.text.matchAll(new RegExp('\\b(\\d{2}(?:\\.\\d+)?)\\s*%\\s*(?:CI|confidence interval)\\s*[:=]?\\s*[\\[(]?\\s*('+N+')\\s*(?:,|;|to|–|—)\\s*('+N+')','gi'))){const l=number(m[2]),u=number(m[3]),level=number(m[1])/100;if(l<u&&level>0&&level<1){add('lower',l,p,m);add('upper',u,p,m);add('level',level,p,m);}}
 }
 return out;
}
export function singleSuggestions(options){return Object.fromEntries(Object.entries(options).filter(([k,v])=>v.length===1).map(([k,v])=>[k,v[0]]));}
