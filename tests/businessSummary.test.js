import {businessSummary, monthlyCsv} from "../src/utils/businessSummary.js";
import test from "node:test";
import assert from "node:assert/strict";
const now=new Date("2026-12-28T12:00:00Z");
const p={currency:"UF",total:5,balance:3,paid:2,stage:"active",events:[
  {action:"payment",amount:2,at:"2026-12-01T01:00:00Z"},
  {action:"cost",id:"a",kind:"expense",day:"2026-12-05",amount:1000},
  {action:"cost",id:"b",kind:"time",minutes:60,day:"2026-12-05",amount:15000},
  {action:"voidCost",target:"a"}]};
test("Chile, pagos en UF y costos anulados",()=>{
 const f=businessSummary([p],{date:"2026-12-28",value:40000},3,now);
 assert.equal(f.months[1].income,80000);
 assert.equal(f.net,65000);
 assert.equal(f.balance,120000);
 assert.equal(f.margin,0.925);
 assert.equal(f.expenses,0);
});
test("Separa el período de la cartera y no inventa valores sin UF",()=>{
 const f=businessSummary([p],null,1,now);
 assert.equal(f.net,-15000);
 assert.equal(f.contracted,null);
 assert.equal(businessSummary([p],null,3,now).net,null);
});
test("Los proyectos cancelados conservan movimientos, sin sumar contrato",()=>{
 const f=businessSummary([{...p,stage:"cancelled",currency:"CLP"}],null,6,now);
 assert.equal(f.active.length,0);
 assert.equal(f.contracted,0);
 assert.equal(f.income,2);
});

test("CSV respeta el período y conserva las pérdidas y la UF decimal", () => {
  const csv = monthlyCsv(businessSummary([p], {date:"2026-12-28",value:41000.25}, 1, now));
  assert.equal(csv.trim().split("\r\n").length, 2);
  assert.match(csv, /2026-12;0;15000;0;-15000;2026-12-28;41000,25/);
});

test("CSV distingue cobros sin conversión de montos cero", () => {
  const csv = monthlyCsv(businessSummary([p], null, 2, now));
  assert.match(csv, /2026-11;N\/D;0;0;N\/D;/);
});
