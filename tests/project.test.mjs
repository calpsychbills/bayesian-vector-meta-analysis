import test from 'node:test';import assert from 'node:assert/strict';import {emptyProject,verifiedStudies,analyzeProject,project3D,reportHTML} from '../js/project.mjs';
const make=()=>({...emptyProject(),settings:{outcome:'Y',scale:'SMD',reference:.3,confirmed:true,prior:{mean:0,sd:1,tau:0}},studies:[{id:'A',statistics:{effect:.5,se:.2},verification:{confirmed:true,locator:'p4',reviewer:'synthetic',timepoint:'8 weeks',comparison:'A vs B',outcome:'Y',scale:'SMD'}},{id:'B'}]});
test('unverified studies excluded',()=>assert.equal(verifiedStudies(make()).length,1));
test('verified provenance required',()=>{const p=make();p.studies[0].verification.locator='';assert.throws(()=>verifiedStudies(p));});
test('inequality p cannot be treated as exact',()=>{const p=make();p.studies[0].statistics.p=.001;p.studies[0].verification.pOperator='<';assert.throws(()=>verifiedStudies(p));});
test('wrong outcome rejected',()=>{const p=make();p.studies[0].verification.outcome='Z';assert.throws(()=>verifiedStudies(p));});
test('report reproducibility includes input and exclusions',()=>{const r=analyzeProject(make());assert.equal(r.excluded[0].id,'B');assert.ok(reportHTML(r).includes('Reproducibility appendix'));});
test('report escapes untrusted text',()=>{const p=make();p.studies[0].id='<script>alert(1)</script>';assert.ok(!reportHTML(analyzeProject(p)).includes('<script>'));});
test('3D missingness and axes',()=>{const rows=[{id:'A',vector:[.4,.01,null,.5,.2]},{id:'B',vector:[.3,.03,.2,.4,.1]}];assert.equal(project3D(rows,[0,2,4]).points.length,1);assert.throws(()=>project3D(rows,[0,0,1]));});