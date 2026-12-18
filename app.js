
"use strict";

// =====================================
// UNIVERSAL CALCULATOR - MOTOR PRINCIPAL
// =====================================

const $ = id => document.getElementById(id);

const UC = window.UC;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  })[c]);
}

function showResult(id,title,answer,steps=[]) {
  const el=$(id);

  el.innerHTML=`
    <strong>${escapeHTML(title)}</strong>
    <span class="answer">${escapeHTML(answer)}</span>
    <h4>Resolução passo a passo</h4>
    <ol>
      ${steps.map(s=>`<li>${escapeHTML(s)}</li>`).join("")}
    </ol>
  `;

  el.classList.remove("hidden");
}

function showError(id,message) {
  const el=$(id);

  el.innerHTML=`
    <strong>Erro</strong>
    <p>${escapeHTML(message)}</p>
  `;

  el.classList.remove("hidden");
}

function readNumber(id) {
  const el=$(id);
  const value=Number(el.value);

  if(!el.value.trim() || !Number.isFinite(value)) {
    throw Error("Preenche corretamente todos os campos.");
  }

  return value;
}

// =====================================
// NAVEGAÇÃO
// =====================================

function openPage(page) {

  document.querySelectorAll(".page").forEach(el => {
    el.classList.toggle("active",el.id===page);
  });

  document.querySelectorAll(".nav-btn").forEach(el => {
    el.classList.toggle("active",el.dataset.page===page);
  });

  window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll(".nav-btn").forEach(button=>{
  button.addEventListener("click",()=>{
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach(button=>{
  button.addEventListener("click",()=>{
    openPage(button.dataset.goto);
  });
});

// =====================================
// ESTADO DA APLICAÇÃO
// =====================================

$("connectionStatus").textContent =
  navigator.onLine ? "Online" : "Offline";

window.addEventListener("online",()=>{
  $("connectionStatus").textContent="Online";
});

window.addEventListener("offline",()=>{
  $("connectionStatus").textContent="Offline";
});

// =====================================
// MATEMÁTICA
// =====================================

$("mathSolve").addEventListener("click",()=>{

  try {

    const expression=$("mathExpression").value.trim();

    if(!expression) {
      throw Error("Introduz uma expressão ou equação.");
    }

    if(expression.includes("=")) {

      const result=UC.solveEquation(expression);

      showResult(
        "mathResult",
        "Resolução de equação",
        "x = "+result,
        [
          "Equação inicial: "+expression,
          "Organizamos os termos.",
          "Aplicamos o motor algébrico.",
          "Resultado: x = "+result
        ]
      );

    } else {

      const result=UC.calculateMath(expression);

      showResult(
        "mathResult",
        "Resultado matemático",
        math.format(result,{precision:14}),
        [
          "Expressão: "+expression,
          "Respeitamos a prioridade das operações.",
          "Calculamos as operações matemáticas.",
          "Resultado: "+math.format(result,{precision:14})
        ]
      );
    }

  } catch(error) {
    showError("mathResult",error.message);
  }

});

$("mathClear").addEventListener("click",()=>{
  $("mathExpression").value="";
  $("mathResult").classList.add("hidden");
});

// Operações avançadas

document.querySelectorAll("[data-math-action]").forEach(button=>{

  button.addEventListener("click",()=>{

    try {

      const expression=$("mathExpression").value.trim();

      if(!expression) {
        throw Error("Introduz uma expressão primeiro.");
      }

      const action=button.dataset.mathAction;

      let result;
      let title;

      if(action==="derivative") {
        result=UC.derivative(expression);
        title="Derivada";
      }

      else if(action==="integral") {
        result=UC.integral(expression);
        title="Integral indefinida";
      }

      else if(action==="limit") {

        const point=prompt("Calcular limite quando x tende para:");

        if(point===null || !point.trim()) return;

        result=UC.limit(expression,point);
        title="Limite";
      }

      showResult(
        "mathResult",
        title,
        result,
        [
          "Expressão original: "+expression,
          "Operação: "+title,
          "Aplicámos o motor algébrico Nerdamer.",
          "Resultado: "+result
        ]
      );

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

  weight:[
    ["mass","Massa (kg)",2],
    ["gravity","Gravidade (m/s²)",9.81]
  ],

  kinetic:[
    ["mass","Massa (kg)",2],
    ["velocity","Velocidade (m/s)",10]
  ],

  ohm:[
    ["voltage","Tensão (V)",12],
    ["resistance","Resistência (Ω)",4]
  ]

};

function renderPhysicsFields() {

  const type=$("physicsType").value;
  const fields=physicsDefinitions[type];

  $("physicsFields").innerHTML=fields.map(([id,label,value])=>`
    <label for="physics_${id}">${label}</label>
    <input
      class="field"
      id="physics_${id}"
      type="number"
      step="any"
      value="${value}"
    >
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

    showResult(
      "physicsResult",
      "Resultado de Física",
      result.value+" "+result.unit,
      [
        "Fórmula: "+result.formula,
        ...result.steps
      ]
    );

  } catch(error) {
    showError("physicsResult",error.message);
  }

});

// =====================================
// QUÍMICA
// =====================================

$("chemistrySolve").addEventListener("click",()=>{

  try {

    const type=$("chemistryType").value;
    const input=$("chemistryInput").value.trim();

    if(!input) {
      throw Error("Introduz uma fórmula ou reação.");
    }

    if(type==="molar") {

      const result=UC.molarMass(input);

      const steps=result.details.map(x=>
        `${x.element}: ${x.atomicMass} × ${x.quantity} = ${x.subtotal.toFixed(3)}`
      );

      steps.push(
        "Massa molar total = "+result.total.toFixed(3)+" g/mol"
      );

      showResult(
        "chemistryResult",
        "Massa molar de "+input,
        result.total.toFixed(3)+" g/mol",
        steps
      );

    }

    else if(type==="balance") {

      const result=UC.balanceEquation(input);

      showResult(
        "chemistryResult",
        "Equação química balanceada",
        result,
        [
          "Identificámos os reagentes.",
          "Identificámos os produtos.",
          "Contámos os átomos de cada elemento.",
          "Ajustámos os coeficientes.",
          "Resultado final: "+result
        ]
      );

    }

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

    $("currencyResult").innerHTML="A carregar taxas de câmbio...";
    $("currencyResult").classList.remove("hidden");

    const response=await fetch(
      "https://open.er-api.com/v6/latest/USD"
    );

    if(!response.ok) {
      throw Error("Não foi possível consultar as taxas.");
    }

    const data=await response.json();

    if(data.result!=="success") {
      throw Error("Fonte de câmbio indisponível.");
    }

    currencyRates=data.rates;
    currencyUpdate=data.time_last_update_utc || "Não indicada";

    $("currencyResult").innerHTML="";
    $("currencyResult").classList.add("hidden");

  } catch(error) {
    showError("currencyResult",error.message);
  }

}

function convertCurrency() {

  if(!currencyRates) {
    throw Error("As taxas ainda estão a carregar.");
  }

  const amount=readNumber("currencyAmount");

  const from=$("currencyFrom").value.trim().toUpperCase();
  const to=$("currencyTo").value.trim().toUpperCase();

  if(amount<0) {
    throw Error("A quantidade não pode ser negativa.");
  }

  if(!currencyRates[from] || !currencyRates[to]) {
    throw Error("Código de moeda inválido ou não suportado.");
  }

  const result=amount/currencyRates[from]*currencyRates[to];

  const formatted=new Intl.NumberFormat("pt-PT",{
    maximumFractionDigits:6
  }).format(result);

  showResult(
    "currencyResult",
    "Conversão de moedas",
    formatted+" "+to,
    [
      amount+" "+from+" para "+to,
      "Taxa de referência consultada online.",
      "Resultado: "+formatted+" "+to,
      "Última atualização indicada: "+currencyUpdate
    ]
  );

}

$("currencyConvert").addEventListener("click",()=>{

  try {
    convertCurrency();
  } catch(error) {
    showError("currencyResult",error.message);
  }

});

loadCurrencyRates();

// =====================================
// RECONHECIMENTO DE IMAGENS - OCR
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

  $("imageStatus").textContent=
    "Imagem carregada. Podes iniciar o reconhecimento.";

  $("recognizedText").value="";
  $("imageResult").classList.add("hidden");

});

$("recognizeImage").addEventListener("click",async()=>{

  if(!selectedImage) {
    $("imageStatus").textContent="Seleciona uma imagem primeiro.";
    return;
  }

  if(!window.Tesseract) {
    $("imageStatus").textContent="Biblioteca OCR indisponível.";
    return;
  }

  const button=$("recognizeImage");

  button.disabled=true;

  $("imageStatus").textContent="A preparar reconhecimento...";

  try {

    const result=await Tesseract.recognize(
      selectedImage,
      "por+eng",
      {
        logger:message=>{

          if(message.status==="recognizing text") {

            $("imageStatus").textContent=
              "A reconhecer: "+
              Math.round(message.progress*100)+"%";

          }
        }
      }
    );

    $("recognizedText").value=result.data.text.trim();

    $("imageStatus").textContent=
      "Reconhecimento concluído. Corrige possíveis erros antes de resolver.";

  } catch(error) {

    $("imageStatus").textContent=
      "Erro no reconhecimento. Experimenta outra imagem.";

  } finally {

    button.disabled=false;

  }

});

// =====================================
// INTERPRETAR E RESOLVER IMAGEM
// =====================================

$("solveImageText").addEventListener("click",()=>{

  try {

    const text=$("recognizedText").value.trim();

    if(!text) {
      throw Error("Não existe texto para resolver.");
    }

    const result=UC.solveText(text);

    showResult(
      "imageResult",
      result.subject+" — "+result.title,
      result.answer,
      result.steps
    );

  } catch(error) {
    showError("imageResult",error.message);
  }

});

// =====================================
// TECLADO ENTER
// =====================================

$("mathExpression").addEventListener("keydown",event=>{

  if(event.key==="Enter" && !event.shiftKey) {
    event.preventDefault();
    $("mathSolve").click();
  }

});

// =====================================
// SERVICE WORKER / PWA
// =====================================

if("serviceWorker" in navigator &&
   location.protocol.startsWith("http")) {

  window.addEventListener("load",()=>{

    navigator.serviceWorker.register("./sw.js")
      .catch(error=>console.error("PWA:",error));

  });

}

console.log("Universal Calculator: motor principal iniciado.");
