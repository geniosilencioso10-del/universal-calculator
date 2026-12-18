const $ = (id) => document.getElementById(id);
const show = (el, html) => { el.innerHTML = html; el.classList.remove("hidden"); };
const escapeHTML = (s) => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(x => x.classList.toggle("active", x === btn));
  document.querySelectorAll(".panel").forEach(x => x.classList.toggle("active", x.id === btn.dataset.tab));
}));
$("themeBtn").addEventListener("click", () => document.body.classList.toggle("light"));

document.querySelectorAll("[data-insert]").forEach(btn => btn.addEventListener("click", () => {
  const input = $("expression"); input.value += btn.dataset.insert; input.focus();
}));
function calculateExpression(raw) {
  if (!window.math) throw new Error("A biblioteca matemática ainda está a carregar. Verifica a ligação à internet e tenta novamente.");
  if (!raw.trim()) throw new Error("Introduz uma expressão.");
  const result = math.evaluate(raw);
  if (typeof result === "function" || result === undefined) throw new Error("Expressão não reconhecida.");
  return result;
}
function explainExpression(raw, result) {
  return `<strong>Resultado</strong><span class="big">${escapeHTML(math.format(result, {precision: 14}))}</span>
  <p>Expressão interpretada: <code>${escapeHTML(raw)}</code></p>
  <p class="hint">O motor avaliou a expressão respeitando a ordem das operações, parênteses e funções matemáticas. Esta versão ainda não gera uma demonstração algébrica completa para todas as expressões.</p>`;
}
$("calculateBtn").addEventListener("click", () => {
  try { const raw = $("expression").value; const result = calculateExpression(raw); show($("mathResult"), explainExpression(raw, result)); }
  catch(e) { show($("mathResult"), `<strong>Não foi possível calcular</strong><p>${escapeHTML(e.message)}</p>`); }
});
$("expression").addEventListener("keydown", e => { if(e.key === "Enter") $("calculateBtn").click(); });

// Currency list is populated from the public open.er-api endpoint. Rates are indicative.
let currencyRates = null, currencyBase = null, currencyUpdated = null;
const currencyNames = {MZN:"Metical moçambicano",USD:"Dólar americano",EUR:"Euro",BRL:"Real brasileiro",ZAR:"Rand sul-africano",GBP:"Libra esterlina",JPY:"Iene japonês",CNY:"Yuan chinês",AOA:"Kwanza angolano",CVE:"Escudo cabo-verdiano",INR:"Rupia indiana",CAD:"Dólar canadiano",AUD:"Dólar australiano",CHF:"Franco suíço"};
async function loadCurrencies() {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    const data = await res.json();
    if(data.result !== "success") throw new Error("Fonte de câmbio indisponível.");
    currencyRates = data.rates; currencyBase = "USD"; currencyUpdated = data.time_last_update_utc;
    const codes = Object.keys(data.rates).sort();
    ["fromCurrency","toCurrency"].forEach((id, index) => {
      const select = $(id), preferred = index === 0 ? "MZN" : "USD";
      select.innerHTML = codes.map(code => `<option value="${code}">${code} — ${currencyNames[code] || code}</option>`).join("");
      select.value = preferred;
    });
  } catch(e) {
    $("currencyResult").classList.remove("hidden");
    $("currencyResult").textContent = "Não foi possível carregar as moedas. Verifica a ligação à internet e tenta novamente.";
  }
}
function convertCurrency() {
  const amount = Number($("amount").value), from = $("fromCurrency").value, to = $("toCurrency").value;
  if(!Number.isFinite(amount) || amount < 0) throw new Error("Introduz uma quantia válida.");
  if(!currencyRates) throw new Error("As taxas ainda não foram carregadas.");
  const result = amount / currencyRates[from] * currencyRates[to];
  const formatted = new Intl.NumberFormat("pt-PT",{maximumFractionDigits:6}).format(result);
  show($("currencyResult"), `<strong>Valor convertido</strong><span class="big">${formatted} ${to}</span><p>${new Intl.NumberFormat("pt-PT").format(amount)} ${from} = ${formatted} ${to}</p><p class="hint">Taxa de referência baseada em USD. Última atualização indicada pela fonte: ${escapeHTML(currencyUpdated || "não disponível")}. Não representa necessariamente a taxa de uma instituição financeira.</p>`);
}
$("convertBtn").addEventListener("click", () => { try{convertCurrency()}catch(e){show($("currencyResult"),escapeHTML(e.message))} });
$("swapCurrencies").addEventListener("click", () => { const a=$("fromCurrency").value; $("fromCurrency").value=$("toCurrency").value; $("toCurrency").value=a; });
loadCurrencies();

// Guided science calculations
const scienceDefinitions = {
 speed: {fields:[["distance","Distância (metros)","100"],["time","Tempo (segundos)","5"]]},
 force: {fields:[["mass","Massa (kg)","2"],["acceleration","Aceleração (m/s²)","3"]]},
 density: {fields:[["mass","Massa (kg)","10"],["volume","Volume (m³)","2"]]},
 ohm: {fields:[["voltage","Tensão (V)","12"],["resistance","Resistência (Ω)","4"]]},
 molar: {fields:[["formula","Fórmula química (ex.: H2O)","H2O","text"]]}
};
function renderScienceInputs(){
 const def=scienceDefinitions[$("scienceType").value];
 $("scienceInputs").innerHTML=def.fields.map(([id,label,value,type])=>`<label for="s_${id}">${label}</label><input class="field" id="s_${id}" ${type==="text"?'type="text"':'type="number" step="any"'} value="${value}">`).join("");
}
$("scienceType").addEventListener("change",renderScienceInputs); renderScienceInputs();
const atomicMass={H:1.008,He:4.0026,Li:6.94,Be:9.0122,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998,Ne:20.18,Na:22.99,Mg:24.305,Al:26.982,Si:28.085,P:30.974,S:32.06,Cl:35.45,Ar:39.948,K:39.098,Ca:40.078,Fe:55.845,Cu:63.546,Zn:65.38,Ag:107.868,I:126.904,Ba:137.327,Au:196.967};
function molarMass(formula){
 const tokens=formula.match(/[A-Z][a-z]?|\d+|[()]/g);
 if(!tokens || tokens.join("")!==formula.replace(/\s/g,"")) throw new Error("Fórmula não reconhecida. Usa fórmulas simples, como H2O ou CO2.");
 let i=0;
 function group(){
  let total=0;
  while(i<tokens.length && tokens[i]!==")"){
   if(tokens[i]==="("){i++;const inner=group();if(tokens[i]!==")")throw new Error("Parênteses incompletos.");i++;const n=Number(tokens[i])||1;if(tokens[i] && /^\d+$/.test(tokens[i]))i++;total+=inner*n;}
   else if(/^[A-Z]/.test(tokens[i])){const el=tokens[i++];if(!(el in atomicMass))throw new Error("Elemento não incluído nesta versão: "+el);const n=Number(tokens[i])||1;if(tokens[i] && /^\d+$/.test(tokens[i]))i++;total+=atomicMass[el]*n;}
   else throw new Error("Formato de fórmula inválido.");
  }
  return total;
 }
 const mass=group(); if(i!==tokens.length)throw new Error("Fórmula inválida.");return mass;
}
$("scienceBtn").addEventListener("click",()=>{
 try{
  const type=$("scienceType").value, val=id=>{const n=Number($("s_"+id).value);if(!Number.isFinite(n))throw new Error("Preenche todos os valores corretamente.");return n;};
  let title="",answer="",steps=[];
  if(type==="speed"){const d=val("distance"),t=val("time");if(t===0)throw new Error("O tempo não pode ser zero.");const v=d/t;title="Velocidade média";answer=`${v} m/s`;steps=[`Fórmula: v = distância ÷ tempo`,`Substituição: v = ${d} ÷ ${t}`,`Resultado: v = ${v} m/s`];}
  if(type==="force"){const m=val("mass"),a=val("acceleration"),f=m*a;title="Força resultante";answer=`${f} N`;steps=[`Fórmula: F = m × a`,`Substituição: F = ${m} × ${a}`,`Resultado: F = ${f} N`];}
  if(type==="density"){const m=val("mass"),v=val("volume");if(v===0)throw new Error("O volume não pode ser zero.");const d=m/v;title="Densidade";answer=`${d} kg/m³`;steps=[`Fórmula: ρ = m ÷ V`,`Substituição: ρ = ${m} ÷ ${v}`,`Resultado: ρ = ${d} kg/m³`];}
  if(type==="ohm"){const u=val("voltage"),r=val("resistance");if(r===0)throw new Error("A resistência não pode ser zero.");const i=u/r;title="Corrente elétrica";answer=`${i} A`;steps=[`Lei de Ohm: I = U ÷ R`,`Substituição: I = ${u} ÷ ${r}`,`Resultado: I = ${i} A`];}
  if(type==="molar"){const f=$("s_formula").value.trim(),m=molarMass(f);title="Massa molar de "+f;answer=`${m.toFixed(3)} g/mol`;steps=[`Identificar os elementos e as quantidades na fórmula ${f}.`,`Somar as massas atómicas de cada elemento, multiplicadas pelas respetivas quantidades.`,`Resultado: ${m.toFixed(3)} g/mol`];}
  show($("scienceResult"),`<strong>${title}</strong><span class="big">${escapeHTML(answer)}</span><ol class="steps">${steps.map(s=>`<li>${escapeHTML(s)}</li>`).join("")}</ol>`);
 }catch(e){show($("scienceResult"),`<strong>Verifica os dados</strong><p>${escapeHTML(e.message)}</p>`);}
});

// OCR: text extraction only; user reviews the transcription before solving.
let selectedImage=null;
$("imageFile").addEventListener("change",e=>{
 selectedImage=e.target.files[0]; if(!selectedImage)return;
 if(!selectedImage.type.startsWith("image/")){selectedImage=null;return;}
 $("imagePreview").src=URL.createObjectURL(selectedImage);$("imagePreview").classList.remove("hidden");$("readImageBtn").disabled=false;$("ocrStatus").textContent="Imagem carregada. Confirma se está nítida.";
});
$("readImageBtn").addEventListener("click",async()=>{
 if(!selectedImage||!window.Tesseract){$("ocrStatus").textContent="OCR indisponível. Verifica a ligação e tenta novamente.";return;}
 $("readImageBtn").disabled=true;$("ocrStatus").textContent="A reconhecer o texto. Isto pode demorar...";
 try{const result=await Tesseract.recognize(selectedImage,"por+eng",{logger:m=>{if(m.status==="recognizing text")$("ocrStatus").textContent=`A reconhecer: ${Math.round((m.progress||0)*100)}%`;}});$("ocrText").value=result.data.text;$("ocrStatus").textContent="Reconhecimento concluído. Revê e corrige o texto antes de calcular.";}
 catch(e){$("ocrStatus").textContent="Não foi possível reconhecer esta imagem. Tenta uma fotografia mais nítida.";}
 finally{$("readImageBtn").disabled=false;}
});
$("solveOcrBtn").addEventListener("click",()=>{
 const text=$("ocrText").value.trim();if(!text){$("ocrStatus").textContent="Ainda não há texto para enviar.";return;}
 $("expression").value=text;document.querySelector('[data-tab="calculator"]').click();$("ocrStatus").textContent="Texto enviado. Se for uma expressão matemática simples, toca em Calcular; corrige símbolos que o OCR tenha interpretado mal.";
});
if("serviceWorker" in navigator && location.protocol.startsWith("http")) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
