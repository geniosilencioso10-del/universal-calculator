
"use strict";

const $ = id => document.getElementById(id);

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  })[c]);
}

function display(id, html) {
  const el = $(id);
  el.innerHTML = html;
  el.classList.remove("hidden");
}

function errorDisplay(id, message) {
  display(id, `<strong>Erro:</strong><p>${escapeHTML(message)}</p>`);
}

// =====================================
// NAVEGAÇÃO
// =====================================

document.querySelectorAll(".nav-button").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-button").forEach(b =>
      b.classList.toggle("active", b === button)
    );

    document.querySelectorAll(".page").forEach(page =>
      page.classList.toggle("active", page.id === button.dataset.page)
    );
  });
});

// =====================================
// TEMA
// =====================================

$("themeButton").addEventListener("click", () => {
  document.body.classList.toggle("light");
});

// =====================================
// CALCULADORA MATEMÁTICA
// =====================================

document.querySelectorAll("[data-key]").forEach(button => {
  button.addEventListener("click", () => {
    $("expression").value += button.dataset.key;
    $("expression").focus();
  });
});

document.querySelectorAll("[data-function]").forEach(button => {
  button.addEventListener("click", () => {
    $("expression").value += button.dataset.function;
    $("expression").focus();
  });
});

$("clearButton").addEventListener("click", () => {
  $("expression").value = "";
});

$("deleteButton").addEventListener("click", () => {
  $("expression").value =
    $("expression").value.slice(0, -1);
});

function evaluateExpression(expression) {
  if (!window.math) {
    throw new Error("O motor matemático ainda está a carregar.");
  }

  if (!expression.trim()) {
    throw new Error("Introduz uma expressão.");
  }

  // Não permite atribuições nem acesso a propriedades.
  if (/[=;[\]{}]/.test(expression) ||
      /\b(import|createUnit|evaluate|parse|simplify|derivative)\b/i.test(expression)) {
    throw new Error("Esta expressão contém operações não permitidas.");
  }

  const result = math.evaluate(expression);

  if (typeof result === "function" ||
      result === undefined ||
      result === null) {
    throw new Error("Não foi possível obter um resultado numérico.");
  }

  return result;
}

$("calculateButton").addEventListener("click", () => {
  try {
    const expression = $("expression").value;
    const answer = evaluateExpression(expression);

    display("mathResult", `
      <strong>RESULTADO</strong>
      <span class="answer">
        ${escapeHTML(math.format(answer, {precision: 14}))}
      </span>
      <p><b>Expressão:</b> ${escapeHTML(expression)}</p>
      <p class="muted">
        O motor calculou a expressão respeitando a prioridade
        das operações, os parênteses e as funções matemáticas.
      </p>
      <p class="muted">
        Nota: nem todas as expressões têm uma demonstração
        algébrica automática nesta versão.
      </p>
    `);

  } catch (error) {
    errorDisplay("mathResult", error.message);
  }
});

$("expression").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    $("calculateButton").click();
  }
});

// =====================================
// EQUAÇÃO DO PRIMEIRO GRAU
// ax + b = c
// =====================================

$("linearButton").addEventListener("click", () => {
  try {
    const a = Number($("linearA").value);
    const b = Number($("linearB").value);
    const c = Number($("linearC").value);

    if (![a,b,c].every(Number.isFinite)) {
      throw new Error("Preenche os três valores.");
    }

    if (a === 0) {
      throw new Error("O coeficiente a não pode ser zero.");
    }

    const x = (c - b) / a;

    display("linearResult", `
      <strong>RESOLUÇÃO PASSO A PASSO</strong>
      <ol>
        <li>Equação inicial: ${a}x + (${b}) = ${c}</li>
        <li>Passamos b para o segundo membro:
          ${a}x = ${c} - (${b})
        </li>
        <li>Simplificamos:
          ${a}x = ${c-b}
        </li>
        <li>Dividimos ambos os membros por ${a}.</li>
        <li>x = (${c-b}) / ${a}</li>
      </ol>
      <span class="answer">x = ${x}</span>
      <p>Verificação: ${a} × ${x} + ${b} = ${a*x+b}</p>
    `);

  } catch(error) {
    errorDisplay("linearResult", error.message);
  }
});

// =====================================
// EQUAÇÃO DO SEGUNDO GRAU
// ax² + bx + c = 0
// =====================================

$("quadButton").addEventListener("click", () => {
  try {
    const a = Number($("quadA").value);
    const b = Number($("quadB").value);
    const c = Number($("quadC").value);

    if (![a,b,c].every(Number.isFinite)) {
      throw new Error("Preenche os três coeficientes.");
    }

    if (a === 0) {
      throw new Error("O coeficiente a não pode ser zero.");
    }

    const delta = b*b - 4*a*c;

    if (delta < 0) {
      const real = -b/(2*a);
      const imaginary = Math.sqrt(-delta)/(2*Math.abs(a));

      display("quadResult", `
        <strong>RESOLUÇÃO</strong>
        <ol>
          <li>Calculamos Δ = b² - 4ac.</li>
          <li>Δ = ${b}² - 4 × ${a} × ${c}</li>
          <li>Δ = ${delta}</li>
          <li>Como Δ é negativo, não existem raízes reais.</li>
        </ol>
        <span class="answer">
          x₁,₂ = ${real.toFixed(6)} ± ${imaginary.toFixed(6)}i
        </span>
      `);
      return;
    }

    const root = Math.sqrt(delta);
    const x1 = (-b + root)/(2*a);
    const x2 = (-b - root)/(2*a);

    display("quadResult", `
      <strong>RESOLUÇÃO PASSO A PASSO</strong>
      <ol>
        <li>Equação: ${a}x² + (${b})x + (${c}) = 0</li>
        <li>Fórmula discriminante: Δ = b² - 4ac</li>
        <li>Δ = ${b}² - 4 × ${a} × ${c}</li>
        <li>Δ = ${delta}</li>
        <li>Fórmula resolvente:
          x = (-b ± √Δ) / 2a
        </li>
        <li>√Δ = ${root}</li>
      </ol>
      <span class="answer">x₁ = ${x1}</span>
      <span class="answer">x₂ = ${x2}</span>
    `);

  } catch(error) {
    errorDisplay("quadResult", error.message);
  }
});

// =====================================
// CONVERSOR UNIVERSAL DE MOEDAS
// =====================================

let rates = null;
let rateDate = "";

const currencyNames = {
  MZN:"Metical moçambicano",
  USD:"Dólar americano",
  EUR:"Euro",
  BRL:"Real brasileiro",
  ZAR:"Rand sul-africano",
  GBP:"Libra esterlina",
  JPY:"Iene japonês",
  CNY:"Yuan chinês",
  AOA:"Kwanza angolano",
  CVE:"Escudo cabo-verdiano",
  INR:"Rupia indiana",
  CAD:"Dólar canadiano",
  AUD:"Dólar australiano",
  CHF:"Franco suíço",
  NGN:"Naira nigeriana",
  KES:"Xelim queniano",
  TZS:"Xelim tanzaniano",
  BWP:"Pula do Botswana",
  GHS:"Cedi ganês",
  XOF:"Franco CFA",
  XAF:"Franco CFA da África Central"
};

async function loadCurrencies() {
  try {
    const response = await fetch(
      "https://open.er-api.com/v6/latest/USD"
    );

    if (!response.ok) {
      throw new Error("Falha ao obter taxas.");
    }

    const data = await response.json();

    if (data.result !== "success") {
      throw new Error("Fonte de câmbio indisponível.");
    }

    rates = data.rates;
    rateDate = data.time_last_update_utc || "Não indicada";

    const currencies = Object.keys(rates).sort();

    ["fromCurrency", "toCurrency"].forEach((id, index) => {
      const select = $(id);

      select.innerHTML = currencies.map(code =>
        `<option value="${code}">
          ${code} — ${currencyNames[code] || code}
        </option>`
      ).join("");

      select.value = index === 0 ? "MZN" : "USD";
    });

  } catch(error) {
    errorDisplay("currencyResult",
      "Não foi possível carregar as taxas. Verifica a internet e tenta novamente."
    );
  }
}

function convertCurrency() {
  if (!rates) {
    throw new Error("As taxas ainda não foram carregadas.");
  }

  const amount = Number($("amount").value);
  const from = $("fromCurrency").value;
  const to = $("toCurrency").value;

  if (!Number.isFinite(amount) || amount < 0) {
    throw new Error("Introduz uma quantia válida.");
  }

  const converted = amount / rates[from] * rates[to];

  const formatted = new Intl.NumberFormat("pt-PT", {
    maximumFractionDigits: 6
  }).format(converted);

  display("currencyResult", `
    <strong>VALOR CONVERTIDO</strong>
    <span class="answer">${formatted} ${to}</span>
    <p>
      ${new Intl.NumberFormat("pt-PT").format(amount)}
      ${from} = ${formatted} ${to}
    </p>
    <p class="muted">
      Fonte: taxas de referência da API.
      Atualização indicada: ${escapeHTML(rateDate)}.
    </p>
  `);
}

$("convertButton").addEventListener("click", () => {
  try {
    convertCurrency();
  } catch(error) {
    errorDisplay("currencyResult", error.message);
  }
});

$("swapButton").addEventListener("click", () => {
  const from = $("fromCurrency").value;
  $("fromCurrency").value = $("toCurrency").value;
  $("toCurrency").value = from;
});

loadCurrencies();

// =====================================
// MOTOR DE MATEMÁTICA, FÍSICA E QUÍMICA
// =====================================

const operations = {
  math: [
    ["percentage","Percentagem"],
    ["power","Potência"],
    ["pythagoras","Teorema de Pitágoras"]
  ],

  physics: [
    ["speed","Velocidade média"],
    ["force","Segunda lei de Newton"],
    ["weight","Peso"],
    ["density","Densidade"],
    ["pressure","Pressão"],
    ["ohm","Lei de Ohm"],
    ["energy","Energia cinética"]
  ],

  chemistry: [
    ["molar","Massa molar"]
  ]
};

const inputDefinitions = {
  percentage: [
    ["value","Valor"],
    ["percent","Percentagem"]
  ],

  power: [
    ["base","Base"],
    ["exponent","Expoente"]
  ],

  pythagoras: [
    ["sideA","Cateto A"],
    ["sideB","Cateto B"]
  ],

  speed: [
    ["distance","Distância (m)"],
    ["time","Tempo (s)"]
  ],

  force: [
    ["mass","Massa (kg)"],
    ["acceleration","Aceleração (m/s²)"]
  ],

  weight: [
    ["mass","Massa (kg)"],
    ["gravity","Gravidade (m/s²)"]
  ],

  density: [
    ["mass","Massa (kg)"],
    ["volume","Volume (m³)"]
  ],

  pressure: [
    ["force","Força (N)"],
    ["area","Área (m²)"]
  ],

  ohm: [
    ["voltage","Tensão (V)"],
    ["resistance","Resistência (Ω)"]
  ],

  energy: [
    ["mass","Massa (kg)"],
    ["velocity","Velocidade (m/s)"]
  ],

  molar: [
    ["formula","Fórmula química"]
  ]
};

const defaultValues = {
  value:100,
  percent:20,
  base:2,
  exponent:3,
  sideA:3,
  sideB:4,
  distance:100,
  time:5,
  mass:2,
  acceleration:3,
  gravity:9.81,
  volume:2,
  force:20,
  area:4,
  voltage:12,
  resistance:4,
  velocity:10,
  formula:"H2O"
};

function renderOperations() {
  const subject = $("subject").value;

  $("operation").innerHTML =
    operations[subject].map(item =>
      `<option value="${item[0]}">${item[1]}</option>`
    ).join("");

  renderScienceFields();
}

function renderScienceFields() {
  const operation = $("operation").value;
  const fields = inputDefinitions[operation];

  $("scienceFields").innerHTML = fields.map(([id,label]) => {
    const isText = id === "formula";

    return `
      <label for="science_${id}">${label}</label>
      <input
        id="science_${id}"
        class="field"
        ${isText ? 'type="text"' : 'type="number" step="any"'}
        value="${defaultValues[id]}"
      >
    `;
  }).join("");
}

$("subject").addEventListener("change", renderOperations);
$("operation").addEventListener("change", renderScienceFields);

renderOperations();

function getScienceValue(id) {
  const field = $("science_" + id);

  if (!field) {
    throw new Error("Campo não encontrado.");
  }

  if (id === "formula") {
    return field.value.trim();
  }

  const value = Number(field.value);

  if (!Number.isFinite(value)) {
    throw new Error("Introduz valores numéricos válidos.");
  }

  return value;
}

// =====================================
// TABELA DE MASSAS ATÓMICAS
// =====================================

const atomicMass = {
  H:1.008, He:4.0026, Li:6.94, Be:9.0122,
  B:10.81, C:12.011, N:14.007, O:15.999,
  F:18.998, Ne:20.18, Na:22.990, Mg:24.305,
  Al:26.982, Si:28.085, P:30.974, S:32.06,
  Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
  Cr:51.996, Mn:54.938, Fe:55.845, Co:58.933,
  Ni:58.693, Cu:63.546, Zn:65.38, Br:79.904,
  Ag:107.868, I:126.904, Ba:137.327, Au:196.967,
  Hg:200.592, Pb:207.2
};

// Calcula massas molares de fórmulas simples e grupos entre parênteses.
function calculateMolarMass(formula) {
  const clean = formula.replace(/\s/g, "");

  if (!clean || !/^[A-Z0-9a-z()]+$/.test(clean)) {
    throw new Error("Introduz uma fórmula química válida.");
  }

  const tokens = clean.match(/[A-Z][a-z]?|\d+|[()]/g);

  if (!tokens || tokens.join("") !== clean) {
    throw new Error("Não foi possível interpretar a fórmula.");
  }

  let index = 0;
  const breakdown = [];

  function parseGroup() {
    let total = 0;

    while (index < tokens.length && tokens[index] !== ")") {
      if (tokens[index] === "(") {
        index++;
        const inner = parseGroup();

        if (tokens[index] !== ")") {
          throw new Error("Parênteses incompletos.");
        }

        index++;

        const multiplier =
          /^\d+$/.test(tokens[index] || "") ? Number(tokens[index++]) : 1;

        total += inner * multiplier;
        continue;
      }

      const element = tokens[index++];

      if (!(element in atomicMass)) {
        throw new Error("Elemento não suportado: " + element);
      }

      const quantity =
        /^\d+$/.test(tokens[index] || "") ? Number(tokens[index++]) : 1;

      const contribution = atomicMass[element] * quantity;
      total += contribution;

      breakdown.push(
        `${element}: ${atomicMass[element]} × ${quantity} = ${contribution.toFixed(3)}`
      );
    }

    return total;
  }

  const mass = parseGroup();

  if (index !== tokens.length) {
    throw new Error("Verifica os parênteses da fórmula.");
  }

  return {mass, breakdown};
}

// =====================================
// RESOLVER CÁLCULOS CIENTÍFICOS
// =====================================

$("scienceButton").addEventListener("click", () => {
  try {
    const op = $("operation").value;

    let title = "";
    let answer = "";
    let steps = [];

    switch(op) {

      case "percentage": {
        const v = getScienceValue("value");
        const p = getScienceValue("percent");
        const r = v*p/100;

        title = "Cálculo de percentagem";
        answer = r;
        steps = [
          `Fórmula: resultado = valor × percentagem ÷ 100`,
          `Substituição: ${v} × ${p} ÷ 100`,
          `Resultado: ${r}`
        ];
        break;
      }

      case "power": {
        const b = getScienceValue("base");
        const e = getScienceValue("exponent");
        const r = Math.pow(b,e);

        title = "Potência";
        answer = r;
        steps = [
          `Base: ${b}`,
          `Expoente: ${e}`,
          `Cálculo: ${b} elevado a ${e}`,
          `Resultado: ${r}`
        ];
        break;
      }

      case "pythagoras": {
        const a = getScienceValue("sideA");
        const b = getScienceValue("sideB");
        const c = Math.sqrt(a*a+b*b);

        title = "Teorema de Pitágoras";
        answer = c;
        steps = [
          "Fórmula: c² = a² + b²",
          `c² = ${a}² + ${b}²`,
          `c² = ${a*a+b*b}`,
          `c = √${a*a+b*b}`,
          `c = ${c}`
        ];
        break;
      }

      case "speed": {
        const d = getScienceValue("distance");
        const t = getScienceValue("time");

        if(t===0) throw new Error("O tempo não pode ser zero.");

        const r = d/t;
        title = "Velocidade média";
        answer = r + " m/s";
        steps = [
          "Fórmula: v = distância ÷ tempo",
          `v = ${d} ÷ ${t}`,
          `v = ${r} m/s`
        ];
        break;
      }

      case "force": {
        const m = getScienceValue("mass");
        const a = getScienceValue("acceleration");
        const r = m*a;

        title = "Segunda lei de Newton";
        answer = r + " N";
        steps = [
          "Fórmula: F = m × a",
          `F = ${m} × ${a}`,
          `F = ${r} N`
        ];
        break;
      }

      case "weight": {
        const m = getScienceValue("mass");
        const g = getScienceValue("gravity");
        const r = m*g;

        title = "Peso";
        answer = r + " N";
        steps = [
          "Fórmula: P = m × g",
          `P = ${m} × ${g}`,
          `P = ${r} N`
        ];
        break;
      }

      case "density": {
        const m = getScienceValue("mass");
        const v = getScienceValue("volume");

        if(v===0) throw new Error("O volume não pode ser zero.");

        const r = m/v;
        title = "Densidade";
        answer = r + " kg/m³";
        steps = [
          "Fórmula: ρ = massa ÷ volume",
          `ρ = ${m} ÷ ${v}`,
          `ρ = ${r} kg/m³`
        ];
        break;
      }

      case "pressure": {
        const f = getScienceValue("force");
        const a = getScienceValue("area");

        if(a===0) throw new Error("A área não pode ser zero.");

        const r = f/a;
        title = "Pressão";
        answer = r + " Pa";
        steps = [
          "Fórmula: p = F ÷ A",
          `p = ${f} ÷ ${a}`,
          `p = ${r} Pa`
        ];
        break;
      }

      case "ohm": {
        const u = getScienceValue("voltage");
        const r0 = getScienceValue("resistance");

        if(r0===0) throw new Error("A resistência não pode ser zero.");

        const i = u/r0;
        title = "Lei de Ohm";
        answer = i + " A";
        steps = [
          "Fórmula: I = U ÷ R",
          `I = ${u} ÷ ${r0}`,
          `I = ${i} A`
        ];
        break;
      }

      case "energy": {
        const m = getScienceValue("mass");
        const v = getScienceValue("velocity");
        const r = 0.5*m*v*v;

        title = "Energia cinética";
        answer = r + " J";
        steps = [
          "Fórmula: Ec = ½ × m × v²",
          `Ec = ½ × ${m} × ${v}²`,
          `Ec = 0,5 × ${m} × ${v*v}`,
          `Ec = ${r} J`
        ];
        break;
      }

      case "molar": {
        const formula = getScienceValue("formula");
        const result = calculateMolarMass(formula);

        title = "Massa molar";
        answer = result.mass.toFixed(3) + " g/mol";

        steps = [
          `Fórmula química: ${formula}`,
          ...result.breakdown,
          `Soma das massas atómicas = ${result.mass.toFixed(3)} g/mol`
        ];
        break;
      }

      default:
        throw new Error("Operação não reconhecida.");
    }

    display("scienceResult", `
      <strong>${escapeHTML(title)}</strong>
      <span class="answer">${escapeHTML(answer)}</span>
      <h4>Explicação passo a passo</h4>
      <ol>
        ${steps.map(step => `<li>${escapeHTML(step)}</li>`).join("")}
      </ol>
    `);

  } catch(error) {
    errorDisplay("scienceResult", error.message);
  }
});

// =====================================
// RECONHECIMENTO DE IMAGENS - OCR
// =====================================

let selectedImage = null;

$("imageInput").addEventListener("change", event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    $("ocrStatus").textContent = "Seleciona um ficheiro de imagem válido.";
    return;
  }

  selectedImage = file;

  $("imagePreview").src = URL.createObjectURL(file);
  $("imagePreview").classList.remove("hidden");

  $("ocrButton").disabled = false;
  $("ocrStatus").textContent =
    "Imagem carregada. Podes iniciar o reconhecimento.";
});

$("ocrButton").addEventListener("click", async () => {
  if (!selectedImage) return;

  if (!window.Tesseract) {
    $("ocrStatus").textContent =
      "Biblioteca OCR indisponível. Verifica a internet.";
    return;
  }

  $("ocrButton").disabled = true;
  $("ocrStatus").textContent = "A reconhecer a imagem...";

  try {
    const result = await Tesseract.recognize(
      selectedImage,
      "por+eng",
      {
        logger: message => {
          if(message.status === "recognizing text") {
            $("ocrStatus").textContent =
              "Reconhecimento: " +
              Math.round(message.progress*100) + "%";
          }
        }
      }
    );

    $("recognizedText").value = result.data.text;

    $("ocrStatus").textContent =
      "Reconhecimento concluído. Confirma o texto e corrige os erros.";

  } catch(error) {
    $("ocrStatus").textContent =
      "Não foi possível reconhecer a imagem. Tenta outra fotografia.";

  } finally {
    $("ocrButton").disabled = false;
  }
});

$("sendRecognized").addEventListener("click", () => {
  const text = $("recognizedText").value.trim();

  if (!text) {
    $("ocrStatus").textContent = "Não existe texto reconhecido.";
    return;
  }

  $("expression").value = text;

  document.querySelector('[data-page="calculator"]').click();

  $("ocrStatus").textContent =
    "Texto enviado. Revê a expressão e corrige símbolos antes de calcular.";
});

// =====================================
// INSTALAÇÃO PWA
// =====================================

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.error("PWA:", error));
  });
}
