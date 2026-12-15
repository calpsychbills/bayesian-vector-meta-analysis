// Deterministic, local lexical retrieval. Source pages are never discarded.
export const queries={
randomization:'random randomised randomized randomisation randomization sequence allocation computer generated',
blinding:'blind blinded masking masked assessor placebo open label',
missing_data:'missing attrition dropout withdrawal imputation complete case intention treat',
heterogeneity:'heterogeneity between studies inconsistency subgroup',
population:'participants eligibility inclusion exclusion recruitment baseline population',
intervention:'intervention treatment protocol adherence fidelity dose',
comparator:'control comparator placebo usual care waitlist',
outcome:'outcome measure assessment instrument validity reliability endpoint',
confidence_interval:'confidence interval CI precision standard error',
sample_size:'sample size power participants enrollment calculation',
registration:'registration registered protocol clinicaltrials prespecified',
funnel_plot:'funnel plot asymmetry small study effects',
industry_funding:'funding sponsor conflict interests independence',
missing_studies:'publication bias unpublished search registry missing studies',
effect_size_variation:'effect size variation heterogeneity between studies',
overall_bias:'limitations bias confounding deviations sensitivity',
study_design:'design randomized observational cohort trial methods',
allocation_concealment:'allocation concealment sealed envelopes centralized assignment sequence',
participant_blinding:'participant patient masking blinded placebo open label',
personnel_blinding:'personnel therapist clinician investigator masking blinded',
assessor_blinding:'outcome assessor evaluator rater masking blinded',
baseline_comparability:'baseline characteristics imbalance group differences',
confounding_control:'confounding covariate adjustment matching propensity',
intervention_fidelity:'adherence fidelity protocol deviation contamination',
comparator_appropriateness:'comparator control usual care placebo contamination',
outcome_measurement:'outcome measure validity reliability assessment instrument',
attrition:'attrition dropout withdrawal lost follow up participant flow',
missing_data_management:'missing imputation complete case sensitivity intention treat',
statistical_analysis:'statistical analysis model regression estimand covariates intention treat',
selective_reporting:'prespecified registration protocol outcome reporting analysis plan',
stopping_rules:'early termination stopping interim analysis monitoring'
};
const tokens=s=>String(s).toLowerCase().match(/[a-z0-9]+/g)||[];
export function chunkPages(pages,size=1800,overlap=250){if(!Number.isInteger(size)||!Number.isInteger(overlap)||size<100||overlap<0||overlap>=size)throw Error('Invalid chunk parameters');return pages.flatMap(({page,text})=>{if(!Number.isSafeInteger(page)||page<1||typeof text!=='string')throw Error('Invalid page');const out=[];for(let start=0;start<text.length;start+=size-overlap){const end=Math.min(start+size,text.length);out.push({id:'p'+page+'-'+start,page,start,end,text:text.slice(start,end)});if(end===text.length)break;}return out;});}
export function rank(chunks,query,limit=4){if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid limit');const q=[...new Set(tokens(query))];if(!q.length||!chunks.length)return [];const docs=chunks.map(c=>tokens(c.text));const avg=docs.reduce((a,t)=>a+t.length,0)/docs.length||1;const df=new Map(q.map(t=>[t,docs.filter(d=>d.includes(t)).length]));return chunks.map((c,i)=>{const d=docs[i];let score=0;for(const t of q){const f=d.filter(x=>x===t).length;if(f)score+=Math.log(1+(docs.length-df.get(t)+.5)/(df.get(t)+.5))*f*2.2/(f+1.2*(.25+.75*d.length/avg));}return {...c,score};}).filter(c=>c.score>0).sort((a,b)=>b.score-a.score||a.page-b.page||a.start-b.start).slice(0,limit);}
export function packets(pages,criteria,limit=4){const chunks=chunkPages(pages);return criteria.map(c=>({criterion:c.id,level:c.level||'study',query:queries[c.id]||c.label,passages:c.level==='body'?[]:rank(chunks,queries[c.id]||c.label,limit),status:c.level==='body'?'requires evidence body':'retrieval candidates only'}));}
export function statisticalCandidates(pages){const patterns=[['p-value',/\bp\s*(?:[- ]?value\s*)?[=<>≤≥]\s*(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?/gi],['confidence interval',/\b(?:\d{2}\s*%\s*)?(?:CI|confidence interval)\b[^\n]{0,100}/gi],['effect / statistic',/\b(?:Hedges['’]?\s*g|Cohen['’]?s\s*d|odds ratio|risk ratio|mean difference|standard error|effect size|SMD|OR|RR|SE)\b[^\n]{0,75}/gi],['sample size',/\b[nN]\s*=\s*\d[\d,]*/g],['power',/\b(?:statistical power|power analysis|power calculation)\b[^\n]{0,90}/gi]];return pages.flatMap(({page,text})=>patterns.flatMap(([type,re])=>Array.from(text.matchAll(re),m=>({type,page,start:m.index,match:m[0],context:text.slice(Math.max(0,m.index-100),Math.min(text.length,m.index+m[0].length+100)),status:'unverified'}))));}
export function riskNorms(scores){if(!Array.isArray(scores)||scores.length!==16||scores.some(s=>!Number.isInteger(s)||s< -5||s>0))throw Error('16 complete deductions required');const b=scores.map(s=>-s);return {L1:b.reduce((a,x)=>a+x,0)/80,L2:Math.sqrt(b.reduce((a,x)=>a+x*x,0))/20,Linf:Math.max(...b)/5};}
