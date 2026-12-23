import test from "node:test";
import assert from "node:assert/strict";
import {projectFinance} from "../src/utils/projectFinance.js";
const project={currency:"UF",total:5,paid:0,costs:[3,25000,0,10000],events:[
  {action:"cost",kind:"time",minutes:240,amount:100000,id:"a"},
  {action:"cost",kind:"expense",amount:10000,id:"b"}]};
test("Distingue contrato, cobros y estimación",()=>{
  const f=projectFinance(project,{value:41606});
  assert.equal(f.profit,98030);
  assert.equal(f.net,-110000);
  assert.equal(f.estimatedProfit,123030);
  assert.equal(projectFinance(project,null).profit,null);
});
test("Anular conserva el historial sin duplicar descuentos",()=>{
  const f=projectFinance({...project,currency:"CLP",paid:20000,events:[...project.events,{action:"voidCost",target:"b"}]});
  assert.equal(f.cost,100000);
  assert.equal(f.net,-80000);
});
test("Sin costos no informa margen ni utilidad",()=>{
  const f=projectFinance({...project,events:[],paid:2.5},{value:40000});
  assert.equal(f.profit,null);
  assert.equal(f.margin,null);
  assert.equal(f.paymentRatio,0.5);
  assert.equal(f.plannedMinutes,180);
  assert.equal(f.segments,null);
});
test("El gráfico de pérdidas representa solo los costos",()=>{
  const f=projectFinance({...project,total:2},{value:40000});
  assert.equal(f.profit,-30000);
  assert.equal(f.margin,-0.375);
  assert.deepEqual(f.segments,[100000/110000,1]);
  assert.equal(f.minutes-f.plannedMinutes,60);
});
