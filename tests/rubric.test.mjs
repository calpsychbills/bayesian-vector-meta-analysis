import test from 'node:test';import assert from 'node:assert/strict';import {ids,validateAssessment,attachAssessment} from '../js/rubric.mjs';
const make=()=>({study_id:'A',outcome:'Y',rubric_version:'0.4-draft',assessor:'Synthetic',assessments:ids.map(id=>({id,status:'rated',score:-1,rationale:'Synthetic fixture',locator:'fixture p1'}))});
test('complete score',()=>assert.equal(validateAssessment(make()).bias,.2));
test('missing score stays null',()=>{const a=make();a.assessments[0]={...a.assessments[0],status:'unclear',score:null};assert.equal(validateAssessment(a).bias,null)});
test('duplicate rejected',()=>{const a=make();a.assessments[0].id=a.assessments[1].id;assert.throws(()=>validateAssessment(a))});
test('missing locator rejected',()=>{const a=make();a.assessments[0].locator=null;assert.throws(()=>validateAssessment(a))});
test('unrated numeric score rejected',()=>{const a=make();a.assessments[0].status='unavailable';assert.throws(()=>validateAssessment(a))});
test('review and outcome required',()=>{assert.throws(()=>attachAssessment([{id:'A'}],make(),'Y',false));assert.throws(()=>attachAssessment([{id:'A'}],make(),'Z',true))});
test('attach preserves input and provenance',()=>{const s=[{id:'A',effect:.4}];const r=attachAssessment(s,make(),'Y',true);assert.equal(r[0].bias,.2);assert.equal(r[0].effect,.4);assert.ok(r[0].rubricReviewed);assert.equal(s[0].bias,undefined)});
