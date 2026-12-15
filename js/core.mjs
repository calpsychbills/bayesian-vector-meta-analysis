export function rubricRisk(scores) {
  if (!Array.isArray(scores) || scores.length !== 16 || scores.some(x=>!Number.isInteger(x)||x < -5||x>0)) throw new Error('16 complete integer deductions required');
  return -scores.reduce((a,b)=>a+b,0)/80 || 0;
}
export function geometry(rows) {
  if (!Array.isArray(rows)||!rows.length||rows.some(r=>!Array.isArray(r)||r.length!==5||r.some(x=>!Number.isFinite(x))||r[1]<0||r[1]>1||r[2]<0||r[2]>1||r[3]<0||r[3]>1||r[4]<=0)) throw new Error('Complete valid five-coordinate rows required');
  const sum=rows.reduce((a,r)=>a.map((x,j)=>x+r[j]),[0,0,0,0,0]);
  return {sum,centroid:sum.map(x=>x/rows.length),n:rows.length};
}
export function bayesReference(rows,{mean=0,sd=1,tau=0}={}) {
  if(!Array.isArray(rows)||!rows.length||![mean,sd,tau].every(Number.isFinite)||sd<=0||tau<0) throw new Error('Invalid model inputs');
  let precision=1/sd**2, information=mean*precision;
  for(const {effect,se} of rows){if(!Number.isFinite(effect)||!Number.isFinite(se)||se<=0)throw new Error('Invalid effect or SE');const w=1/(se**2+tau**2);precision+=w;information+=w*effect;}
  if(!Number.isFinite(precision)||!Number.isFinite(information)||precision<=0) throw new Error('Numerical overflow');
  return {mean:information/precision,sd:1/Math.sqrt(precision)};
}