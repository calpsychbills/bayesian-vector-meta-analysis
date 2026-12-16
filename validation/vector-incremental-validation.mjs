// BVES directional profile incremental validity simulation.
// Run: node validation/vector-incremental-validation.mjs
// All parameters fixed before generating results; exploratory simulated profile, not validated BVES.
const scenarios=[
 {name:"No bias",scalar:0,directional:0,tau:.20,noise:0},
 {name:"Scalar bias only",scalar:.60,directional:0,tau:.20,noise:0},
 {name:"Stable directional bias",scalar:.60,directional:.90,tau:.20,noise:0},
 {name:"Noisy directional profile",scalar:.60,directional:.90,tau:.20,noise:.40},
 {name:"High heterogeneity",scalar:.60,directional:.90,tau:.60,noise:0},
 {name:"Direction reverses across reviews",scalar:.60,directional:.90,tau:.20,noise:0,reverse:true}
];
const seed=20261215, K=30, trainK=20, calibrationN=200, testN=1000, rhoPrior=1;
function rng(seed){let state=seed>>>0;return ()=>{state+=0x6D2B79F5;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
function gaussian(r){return Math.sqrt(-2*Math.log(Math.max(r(),1e-12)))*Math.cos(2*Math.PI*r())}
const mean=a=>a.reduce((s,x)=>s+x,0)/a.length,dot=(a,b)=>a.reduce((s,x,j)=>s+x*b[j],0),zeros=n=>Array(n).fill(0);
const matrix=n=>Array.from({length:n},()=>zeros(n));
const identity=n=>Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?rhoPrior:0));
function profile(r){let a=.05+.80*r(),b=.05+.80*r();return Array.from({length:16},(_,j)=>{let s=0;for(let z=0;z<5;z++)s+=r()<(j<8?a:b)?1:0;return s/5})}
function simulate(r,s){const mu=r()<.20?0:.30+.25*gaussian(r);const direction=s.reverse?(r()<.5?-1:1):1;const rows=Array.from({length:K},()=>{const truth=profile(r);const observed=truth.map(x=>r()<s.noise?Math.floor(6*r())/5:x);
const B=mean(truth),shape=mean(truth.slice(0,8))-mean(truth.slice(8)),bias=s.scalar*B+s.directional*direction*shape;
const se=Math.exp(Math.log(.08)+r()*Math.log(.45/.08));const g=mu+bias+s.tau*gaussian(r)+se*gaussian(r);
const b=mean(observed);return {g,se,scalar:[b],vector:[b,...observed.map(x=>(x-b)/4)]}});return {mu,rows}}
function dl(rows){const w=rows.map(r=>1/r.se**2),W=w.reduce((s,x)=>s+x,0),mu=rows.reduce((s,r,i)=>s+w[i]*r.g,0)/W;
const Q=rows.reduce((s,r,i)=>s+w[i]*(r.g-mu)**2,0),C=W-dot(w,w)/W,tau2=Math.max(0,(Q-(rows.length-1))/C);
const ww=rows.map(r=>1/(r.se**2+tau2)),WW=ww.reduce((s,x)=>s+x,0);return {tau2,m:rows.reduce((s,r,i)=>s+ww[i]*r.g,0)/WW,v:1/WW}}
function stats(rows,mode,tau2){const p=mode==="scalar"?1:mode==="vector"?17:0;const A=matrix(p),b=zeros(p),sx=zeros(p);let W=1,sy=0;
for(const row of rows){const w=1/(row.se**2+tau2),x=row[mode]??[];W+=w;sy+=w*row.g;for(let i=0;i<p;i++){sx[i]+=w*x[i];b[i]+=w*x[i]*row.g;for(let j=0;j<p;j++)A[i][j]+=w*x[i]*x[j]}}
for(let i=0;i<p;i++){b[i]-=sx[i]*sy/W;for(let j=0;j<p;j++)A[i][j]-=sx[i]*sx[j]/W}
return {A,b,c:sy/W,a:sx.map(x=>x/W),v:1/W}}
function add(A,B){return A.map((row,i)=>row.map((x,j)=>x+B[i][j]))}
function fit(A,b){const n=b.length,L=matrix(n);for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];if(i===j){if(!(s>0))throw Error("nonpositive Cholesky pivot");L[i][j]=Math.sqrt(s)}else L[i][j]=s/L[j][j]}
function forward(x){const y=zeros(n);for(let i=0;i<n;i++){let s=x[i];for(let j=0;j<i;j++)s-=L[i][j]*y[j];y[i]=s/L[i][i]}return y}
const y=forward(b),beta=zeros(n);for(let i=n-1;i>=0;i--){let s=y[i];for(let j=i+1;j<n;j++)s-=L[j][i]*beta[j];beta[i]=s/L[i][i]}
return {beta,variance:x=>{const z=forward(x);return dot(z,z)}}}
function calibration(reviews,mode,s,tauMode){const p=mode==="scalar"?1:17;let A=identity(p),b=zeros(p);for(const rev of reviews){const t=tauMode==="oracle"?s.tau**2:dl(rev.rows).tau2,st=stats(rev.rows,mode,t);A=add(A,st.A);b=b.map((x,i)=>x+st.b[i])}return {A,b}}
function prediction(rev,mode,cal,tau2,base){const tr=rev.rows.slice(0,trainK),te=rev.rows.slice(trainK);
if(mode==="DL")return {m:base.m,v:base.v,pred:te.map(r=>({m:base.m,v:base.v+base.tau2+r.se**2,y:r.g}))};
const keys=mode==="Bayes"?"none":mode,st=stats(tr,keys,tau2),A=cal?add(cal.A,st.A):[],b=cal?cal.b.map((x,i)=>x+st.b[i]):[];
const f=fit(A,b),m=st.c-dot(st.a,f.beta),v=st.v+f.variance(st.a);
const pred=te.map(r=>{const d=(r[keys]??[]).map((x,i)=>x-st.a[i]);return {m:st.c+dot(d,f.beta),v:r.se**2+tau2+st.v+f.variance(d),y:r.g}});return {m,v,pred}}
function summarize(records){const e=records.map(x=>x.m-x.mu),nulls=records.filter(x=>x.mu===0);return {logPredictiveDensity:mean(records.map(x=>x.log)),predictionRMSE:Math.sqrt(mean(records.map(x=>x.mse))),meanBias:mean(e),trueMeanRMSE:Math.sqrt(mean(e.map(x=>x*x))),coverage95:mean(records.map(x=>Math.abs(x.m-x.mu)<=1.95996398454*Math.sqrt(x.v)?1:0)),nullFalsePositiveRate:mean(nulls.map(x=>Math.abs(x.m)>1.95996398454*Math.sqrt(x.v)?1:0)),nullN:nulls.length}}
function pairedCI(a){const m=mean(a),sd=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1)),se=sd/Math.sqrt(a.length);return {mean:m,mcse:se,CI95:[m-1.96*se,m+1.96*se]}}
function run(s,seed,tauMode,calib,test){const models=["DL","Bayes","scalar","vector"],cal=Object.fromEntries(["scalar","vector"].map(m=>[m,calibration(calib,m,s,tauMode)]));const rec=Object.fromEntries(models.map(m=>[m,[]]));
for(const rev of test){const base=dl(rev.rows.slice(0,trainK)),tau2=tauMode==="oracle"?s.tau**2:base.tau2;for(const m of models){const z=prediction(rev,m,cal[m],tau2,base);const log=mean(z.pred.map(p=>-.5*(Math.log(2*Math.PI*p.v)+(p.y-p.m)**2/p.v))),mse=mean(z.pred.map(p=>(p.y-p.m)**2));if(!Number.isFinite(log)||!(z.v>0))throw Error("invalid prediction");rec[m].push({m:z.m,v:z.v,mu:rev.mu,log,mse})}}
return {scenario:s.name,tauMode,seed,models:Object.fromEntries(models.map(m=>[m,summarize(rec[m])])),vectorMinusScalarLog:pairedCI(rec.vector.map((x,i)=>x.log-rec.scalar[i].log)),vectorMinusScalarTrueMeanSquaredError:pairedCI(rec.vector.map((x,i)=>(x.m-x.mu)**2-(rec.scalar[i].m-x.mu)**2)),vectorMinusBayesLog:pairedCI(rec.vector.map((x,i)=>x.log-rec.Bayes[i].log))}}
function execute(){const results=[];for(let i=0;i<scenarios.length;i++){const s=scenarios[i],r=rng(seed+1009*i),calib=Array.from({length:calibrationN},()=>simulate(r,s)),test=Array.from({length:testN},()=>simulate(r,s));for(const tauMode of ["DL plug-in","oracle"])results.push(run(s,seed+1009*i,tauMode,calib,test))}
return {seed,K,trainK,calibrationN,testN,scenarios,results,notes:["M1 DL; M2 conditional Bayesian common intercept; M3 M2 + scalar bias score; M4 candidate directional methodological profile model adding centered 16-coordinate contrast vector with regularizing normal priors. All M2–M4 share the same heterogeneity value (DL fitted on training data or oracle). Priors N(0,1) on review mean and coefficients; known sampling SE. Calibration posterior updated using training studies of each test review; all methods use identical held-out studies. No held-out outcome, p-value, or effect-dependent feature used in prediction.","Synthetic ordinal profile with heterogeneous family rates; positive scores are magnitude of bias deductions. Calibration and evaluation reviews independently drawn within each scenario; no tuning on test reviews. Predictive log density for observed biased studies is not unbiased causal truth; true mean RMSE/coverage measured separately.","Paired 95% Monte Carlo intervals conditional on one calibration set per scenario. No multiplicity adjustment, no clinical superiority inference. Simulation constructed so directional signal can favor candidate model, scalar/no-bias/reversing scenarios serve as controls. Complete synthetic profiles, not validation of missing real data; M4 candidate tests only methodological subvector geometry, not full original five-axis vector."]}}
function selfCheck(){
const assert=(x,m)=>{if(!x)throw Error(m)},close=(a,b)=>Math.abs(a-b)<1e-10;
const f=fit([[4,1],[1,3]],[1,2]);assert(close(f.beta[0],1/11)&&close(f.beta[1],7/11),"Cholesky mean");assert(close(f.variance([1,0]),3/11),"Cholesky variance");
const rows=Array.from({length:30},(_,i)=>{const b=.1+(i%9)*.1;return {g:.2+b*.5+.03*(i%3),se:.2,scalar:[b],vector:[b,...Array(16).fill(0)]}}),rev={rows,mu:.2},s={tau:.2},base=dl(rows.slice(0,20));
const a=calibration([rev],"scalar",s,"oracle"),b=calibration([rev],"vector",s,"oracle"),pa=prediction(rev,"scalar",a,.04,base),pb=prediction(rev,"vector",b,.04,base);
assert(close(pa.m,pb.m)&&close(pa.v,pb.v),"Scalar nesting");assert(pa.pred.every((v,i)=>close(v.m,pb.pred[i].m)&&close(v.v,pb.pred[i].v)),"Nested prediction equivalence");
const zero=prediction(rev,"Bayes",null,.04,base),w=1/(.2**2+.04),W=1+20*w;assert(close(zero.m,w*rows.slice(0,20).reduce((a,b)=>a+b.g,0)/W)&&close(zero.v,1/W),"Bayesian intercept conjugacy");
const change={...rev,rows:rev.rows.map((r,i)=>i<20?r:{...r,g:r.g+100})},changed=prediction(change,"vector",b,.04,base);assert(changed.pred.every((v,i)=>close(v.m,pb.pred[i].m)&&close(v.v,pb.pred[i].v)),"Held-out outcome leakage");
return ["Cholesky known matrix","Scalar nested in vector","Normal-normal intercept formula","Held-out outcomes do not change predictive means or variances"];
}
const checks=selfCheck();const result=execute();result.checks=checks;
if(typeof process!=="undefined"&&process.versions?.node)console.log(JSON.stringify(result,null,2));
