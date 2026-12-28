import test from "node:test";
import assert from "node:assert/strict";
import {agendaMonth, commercialAgenda} from "../src/utils/commercialAgenda.js";

const today = "2026-12-28";
test("Ordena horas de Chile y muestra entregas sin hora al final",()=>{
  const crm = ["19:05:00","09:20"].map(followupTime=>({followup:today,followupTime}));
  const active = [{deadline:today,ref:"COT-1"},{}];
  const groups = commercialAgenda({today,active,crm});
  assert.deepEqual(groups.today.map(e=>e.time),["09:20","19:05",undefined]);
  assert.equal(groups.today[2].state.ref,"COT-1");
});
test("Distingue atrasos, próximos siete días y fechas posteriores al cambio de año",()=>{
  const crm = [{email:"a",followup:"2026-12-27"}];
  const active = [{deadline:"2027-01-05"}];
  const quote = {status:"sent",deadline:"04/01/2027",ref:"COT-2"};
  const quotes = {rows:[quote,{...quote,status:"accepted"},{...quote,project_id:1},{...quote,deadline:"27/12/2026"}]};
  const groups = commercialAgenda({today,active,crm,quotes});
  assert.equal(groups.late[0].state.alertEmail,"a");
  assert.equal(groups.week.length,1);
  assert.equal(groups.week[0].state.quoteRef,"COT-2");
  assert.equal(groups.later.length,1);
});

test("Calendario empieza el lunes y respeta febrero bisiesto",()=>{
  assert.equal(agendaMonth("2024-01-31").column,1);
  assert.equal(agendaMonth("2024-01-31",1).days.at(-1),"2024-02-29");
  assert.equal(agendaMonth("2025-02-01").days.length,28);
  assert.equal(agendaMonth("2026-02-01").column,7);
});
test("Navegación de calendario en ambos sentidos entre años",()=>{
  assert.equal(agendaMonth(today,1).days[0],"2027-01-01");
  assert.equal(agendaMonth("2027-01-01",-1).days.at(-1),"2026-12-31");
});
