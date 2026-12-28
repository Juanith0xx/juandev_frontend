import test from "node:test";
import assert from "node:assert/strict";
import {commercialAnalytics,loadQuotes} from "../src/utils/commercialAnalytics.js";

const f={months:[{key:"2026-12"}],rate:40000,balance:50000};
const at="2026-12-10T12:00:00Z";
const project={name:"Web",events:[{action:"created",at}],currency:"UF",total:2};
const q={status:"sent",total:1,currency:"UF",created_at:at};

test("Conversión chilena y proyección sin duplicar proyectos",()=>{
  const rows=[q,{...q,status:"accepted"},{...q,status:"draft"},{...q,project_id:2},
    {...q,created_at:"2026-12-01T01:00:00Z"}];
  const a=commercialAnalytics(f,[project,{...project,stage:"cancelled"},{...project,total:1}],{rows});
  assert.equal(a.conversion,1/3);
  assert.equal(a.projection,90000);
  assert.equal(a.ticket,60000);
  assert.deepEqual(a.services,[{name:"Web",count:2,value:120000}]);
});

test("UF e historial faltantes no generan cifras ficticias",()=>{
  const a=commercialAnalytics({...f,rate:null},[project],{rows:[q]});
  assert.equal(a.ticket,null);
  assert.equal(a.projection,null);
  assert.equal(commercialAnalytics(f,[],null).projection,null);
  assert.equal(commercialAnalytics(f,[],{rows:[]}).conversion,null);
});

test("Recorre el historial sin duplicados y descarta información privada",async()=>{
  const result=await loadQuotes(async offset=>({
    rows:(offset?[2,3]:[1,2]).map(id=>({id,snapshot:{currency:"UF",client:"Privado"}})),
    more:!offset,accepted:1,pending:2
  }),new AbortController().signal);
  assert.equal(result.rows.length,3);
  assert.equal(JSON.stringify(result).includes("Privado"),false);
});
