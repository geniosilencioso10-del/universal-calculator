"use strict";

const $ = id => document.getElementById(id);
const UC = window.UC;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);
}

function showResult(id,title,answer,steps=[]) {
  const el=$(id);
  el.innerHTML=`
    <strong>${escapeHTML(title)}</strong>
    <span class="answer">${escapeHTML(answer)}</span>
    <h4>Resolução passo a passo</h4>
    <ol>${steps.map(s=>`<li>${escapeHTML(s)}</li>`).join("")}</ol>
  `;
  el.classList.remove("hidden");
}

function showError(id,message) {
  const el=$(id);
  el.innerHTML=`<strong>Não foi possível resolver</strong><p>${escapeHTML(message)}</p>`;
  el.classList.remove("hidden");
}

function readNumber(id) {
  const el=$(id);
  if(!el || !el.value.trim()) throw Error("Preenche todos os campos.");
  const n=Number(el.value);
  if(!Number.isFinite(n)) throw Error("Introduz um valor numérico válido.");
  return n;
}

// =====================================
// NAVEGAÇÃO
// =====================================

function openPage(page) {
  document.querySelectorAll(".page").forEach(el =>
    el.classList.toggle("active",el.id===page)
  );
  document.querySelectorAll(".nav-btn").forEach(el =>
    el.classList.toggle("active",el.dataset.page===page)
  );
  window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll(".nav-btn").forEach(button =>
  button.addEventListener("click",()=>openPage(button.dataset.page))
);

document.querySelectorAll("[data-goto]").forEach(button =>
  button.addEventListener("click",()=>openPage(button.dataset.goto))
);

// =====================================
// ESTADO
// =====================================

function updateConnection() {
  $("connectionStatus").textContent=navigator.onLine ? "Online" : "Offline";
}
updateConnection();
window.addEventListener("online",updateConnection);
window.addEventListener("offline",updateConnection);

// =====================================
// MATEMÁTICA
// =====================================

$("mathSolve").addEventListener("click",()=>{
  try {
    const expression=$("mathExpression").value.trim();
    const result=UC.solveMath(expression);
    showResult("mathResult",result.title,result.answer,result.steps);
  } catch(error) {
    showError("mathResult",error.message);
  }
});

$("mathClear").addEventListener("click",()=>{
  $("mathExpression").value="";
  $("mathResult").classList.add("hidden");
});

document.querySelectorAll("[data-math-action]").forEach(button=>{
  button.addEventListener("click",()=>{
    try {
      const expression=$("mathExpression").value.trim();
      if(!expression) throw Error("Introduz uma expressão primeiro.");

      const action=button.dataset.mathAction;
      let result,title;

      if(action==="derivative") {
        result=UC.derivative(expression);
        title="Derivada";
      } else if(action==="integral") {
        result=UC.integral(expression);
        title="Integral indefinida";
      } else if(action==="limit") {
        const point=prompt("Valor para o qual x tende:");
        if(point===null || !point.trim()) return;
        result=UC.limit(expression,point);
        title="Limite";
      } else {
        throw Error("Operação desconhecida.");
      }

      showResult("mathResult",title,result,[
        "Expressão original: "+expression,
        "Operação escolhida: "+title,
        "Resultado obtido pelo motor algébrico: "+result
      ]);
    } catch(error) {
      showError("mathResult",error.message);
    }
  });
});

// =====================================
// FÍSICA
// =====================================

const physicsDefinitions={
  force:[
    ["mass","Massa (kg)",2],
    ["acceleration","Aceleração (m/s²)",3]
  ],
  speed:[
    ["distance","Distância (m)",100],
    ["time","Tempo (s)",5]
  ],
  acceleration:[
    ["initialVelocity","Velocidade inicial (m/s)",0],
    ["finalVelocity","Velocidade final (m/s)",20],
    ["time","Tempo (s)",5]
  ],
  weight:[
    ["mass","Massa (kg)",2],
    ["gravity","Gravidade (m/s²)",9.81]
  ],
  kinetic:[
    ["mass","Massa (kg)",2],
    ["velocity","Velocidade (m/s)",10]
  ],
  potential:[
    ["mass","Massa (kg)",2],
    ["gravity","Gravidade (m/s²)",9.81],
    ["height","Altura (m)",5]
  ],
  work:[
    ["force","Força (N)",10],
    ["distance","Distância (m)",5],
    ["angle","Ângulo (graus)",0]
  ],
  power:[
    ["work","Trabalho (J)",100],
    ["time","Tempo (s)",5]
  ],
  ohm:[
    ["voltage","Tensão (V)",12],
    ["resistance","Resistência (Ω)",4]
  ],
  density:[
    ["mass","Massa (kg)",10],
    ["volume","Volume (m³)",2]
  ],
  pressure:[
    ["force","Força (N)",100],
    ["area","Área (m²)",2]
  ],
  momentum:[
    ["mass","Massa (kg)",2],
    ["velocity","Velocidade (m/s)",10]
  ],
  heat:[
    ["mass","Massa (kg)",2],
    ["specificHeat","Calor específico (J/kg·°C)",4200],
    ["temperatureChange","Variação de temperatura (°C)",10]
  ],
  frequency:[
    ["period","Período (s)",2]
  ]
};

function renderPhysicsFields() {
  const type=$("physicsType").value;
  const fields=physicsDefinitions[type];
  $("physicsFields").innerHTML=fields.map(([id,label,value])=>`
    <label for="physics_${id}">${label}</label>
    <input class="field" id="physics_${id}" type="number" step="any" value="${value}">
  `).join("");
}

$("physicsType").addEventListener("change",renderPhysicsFields);
renderPhysicsFields();

$("physicsSolve").addEventListener("click",()=>{
  try {
    const type=$("physicsType").value;
    const values={};

    physicsDefinitions[type].forEach(([id])=>{
      values[id]=readNumber("physics_"+id);
    });

    const result=UC.physics(type,values);
    showResult("physicsResult","Resultado de Física",result.value+" "+result.unit,[
      "Fórmula: "+result.formula,
      ...result.steps
    ]);
  } catch(error) {
    showError("physicsResult",error.message);
  }
});

// =====================================
// QUÍMICA
// =====================================

$("chemistrySolve").addEventListener("click",()=>{
  try {
    const operation=$("chemistryType").value;
    const input=$("chemistryInput").value.trim();
    if(!input) throw Error("Introduz uma fórmula ou reação.");

    const result=UC.solveChemistry(input,operation);
    showResult("chemistryResult",result.title,result.answer,result.steps);
  } catch(error) {
    showError("chemistryResult",error.message);
  }
});

// =====================================
// CONVERSOR DE MOEDAS
// =====================================

let currencyRates=null;
let currencyUpdate="";

async function loadCurrencyRates() {
  try {
    $("currencyResult").textContent="A carregar taxas de câmbio...";
    $("currencyResult").classList.remove("hidden");

    const response=await fetch("https://open.er-api.com/v6/latest/USD");
    if(!response.ok) throw Error("Não foi possível consultar as taxas.");

    const data=await response.json();
    if(data.result!=="success") throw Error("Fonte de câmbio indisponível.");

    currencyRates=data.rates;
    currencyUpdate=data.time_last_update_utc || "Não indicada";
    $("currencyResult").classList.add("hidden");
  } catch(error) {
    showError("currencyResult",error.message);
  }
}

$("currencyConvert").addEventListener("click",()=>{
  try {
    if(!currencyRates) throw Error("As taxas ainda não estão disponíveis. Verifica a ligação à internet.");

    const amount=readNumber("currencyAmount");
    const from=$("currencyFrom").value.trim().toUpperCase();
    const to=$("currencyTo").value.trim().toUpperCase();

    if(amount<0) throw Error("A quantidade não pode ser negativa.");
    if(!(from in currencyRates) || !(to in currencyRates)) {
      throw Error("Código de moeda não suportado.");
    }

    const result=amount/currencyRates[from]*currencyRates[to];
    const formatted=new Intl.NumberFormat("pt-PT",{maximumFractionDigits:6}).format(result);

    showResult("currencyResult","Conversão de moedas",formatted+" "+to,[
      amount+" "+from+" para "+to,
      "Conversão com base nas taxas consultadas online.",
      "Resultado: "+formatted+" "+to,
      "Atualização indicada: "+currencyUpdate
    ]);
  } catch(error) {
    showError("currencyResult",error.message);
  }
});

loadCurrencyRates();

// =====================================
// RECONHECIMENTO DE IMAGENS
// =====================================

let selectedImage=null;
let imageURL=null;

$("exerciseImage").addEventListener("change",event=>{
  const file=event.target.files[0];
  if(!file) return;

  if(!file.type.startsWith("image/")) {
    $("imageStatus").textContent="Seleciona uma imagem válida.";
    return;
  }

  if(file.size>10*1024*1024) {
    $("imageStatus").textContent="A imagem deve ter menos de 10 MB.";
    return;
  }

  selectedImage=file;
  if(imageURL) URL.revokeObjectURL(imageURL);
  imageURL=URL.createObjectURL(file);

  $("imagePreview").src=imageURL;
  $("imagePreview").classList.remove("hidden");
  $("imageStatus").textContent="Imagem carregada. Agora reconhece o texto.";
  $("recognizedText").value="";
  $("imageResult").classList.add("hidden");
});

$("recognizeImage").addEventListener("click",async()=>{
  if(!selectedImage) {
    $("imageStatus").textContent="Seleciona uma imagem primeiro.";
    return;
  }

  if(!window.Tesseract) {
    $("imageStatus").textContent="Biblioteca OCR indisponível. Verifica a ligação à internet.";
    return;
  }

  const button=$("recognizeImage");
  button.disabled=true;
  $("imageStatus").textContent="A iniciar reconhecimento...";

  try {
    const result=await Tesseract.recognize(selectedImage,"por+eng",{
      logger:message=>{
        if(message.status==="recognizing text") {
          $("imageStatus").textContent=
            "A reconhecer texto: "+Math.round(message.progress*100)+"%";
        }
      }
    });

    $("recognizedText").value=result.data.text.trim();
    $("imageStatus").textContent=
      "Texto reconhecido. Revê-o e escolhe a disciplina antes de resolver.";
  } catch(error) {
    $("imageStatus").textContent="Falha no OCR: "+error.message;
  } finally {
    button.disabled=false;
  }
});

// =====================================
// ENCAMINHAR OCR PARA O MOTOR CORRETO
// =====================================

$("solveImageText").addEventListener("click",()=>{
  try {
    const text=$("recognizedText").value.trim();
    if(!text) throw Error("Não existe texto reconhecido para resolver.");

    const selected=$("imageSubject").value;
    const subject=selected==="auto" ? UC.detectSubject(text) : selected;

    $("imageStatus").textContent=
      "Disciplina identificada: "+
      (subject==="math"?"Matemática":subject==="physics"?"Física":"Química")+
      ". A encaminhar para o motor correspondente...";

    // Esta chamada escolhe explicitamente o motor especializado.
    const result=UC.solveExercise(text,subject);

    showResult(
      "imageResult",
      result.subject+" — "+result.title,
      result.answer,
      result.steps
    );

    $("imageStatus").textContent="Exercício resolvido pelo motor de "+result.subject+".";
  } catch(error) {
    showError("imageResult",error.message);
    $("imageStatus").textContent="Não foi possível concluir a resolução. Confirma o texto e a disciplina.";
  }
});

// =====================================
// ENTER E PWA
// =====================================

$("mathExpression").addEventListener("keydown",event=>{
  if(event.key==="Enter" && !event.shiftKey) {
    event.preventDefault();
    $("mathSolve").click();
  }
});

if("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load",()=>{
    navigator.serviceWorker.register("./sw.js")
      .catch(error=>console.error("Service Worker:",error));
  });
}

console.log("Universal Calculator: motores iniciados.");
