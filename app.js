
"use strict";

const $ = id => document.getElementById(id);
const UC = window.UC;

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[c]);
}

function showResult(id, title, answer, steps = []) {
  const el = $(id);
  if (!el) return;

  el.innerHTML = `
    <strong>${escapeHTML(title)}</strong>
    <span class="answer">${escapeHTML(answer)}</span>
    <h4>Resolução passo a passo</h4>
    <ol>${steps.map(s => `<li>${escapeHTML(s)}</li>`).join("")}</ol>
  `;
  el.classList.remove("hidden");
}

function showError(id, message) {
  const el = $(id);
  if (!el) return;

  el.innerHTML = `
    <strong>Não foi possível resolver</strong>
    <p>${escapeHTML(message)}</p>
  `;
  el.classList.remove("hidden");
}

function readNumber(id) {
  const el = $(id);

  if (!el || !el.value.trim()) {
    throw Error("Preenche todos os campos necessários.");
  }

  const n = Number(el.value);

  if (!Number.isFinite(n)) {
    throw Error("Introduz um valor numérico válido.");
  }

  return n;
}

function formatNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);

  return new Intl.NumberFormat("pt-PT", {
    maximumFractionDigits: 10
  }).format(n);
}

function safeListen(id, event, callback) {
  const el = $(id);
  if (el) el.addEventListener(event, callback);
}

// =====================================================
// NAVEGAÇÃO
// =====================================================

function openPage(page) {
  document.querySelectorAll(".page").forEach(el => {
    el.classList.toggle("active", el.id === page);
  });

  document.querySelectorAll(".nav-btn").forEach(el => {
    el.classList.toggle("active", el.dataset.page === page);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => {
    openPage(button.dataset.goto);
  });
});

// =====================================================
// ESTADO DA LIGAÇÃO
// =====================================================

function updateConnection() {
  const status = $("connectionStatus");
  if (status) {
    status.textContent = navigator.onLine ? "Online" : "Offline";
  }
}

updateConnection();
window.addEventListener("online", updateConnection);
window.addEventListener("offline", updateConnection);

// =====================================================
// MATEMÁTICA
// =====================================================

safeListen("mathSolve", "click", () => {
  try {
    const expression = $("mathExpression").value.trim();

    if (!expression) {
      throw Error("Introduz uma expressão ou equação.");
    }

    const result = UC.solveMath(expression);

    showResult(
      "mathResult",
      result.title,
      result.answer,
      result.steps || []
    );
  } catch (error) {
    showError("mathResult", error.message);
  }
});

safeListen("mathClear", "click", () => {
  $("mathExpression").value = "";
  $("mathResult").classList.add("hidden");
});

document.querySelectorAll("[data-math-action]").forEach(button => {
  button.addEventListener("click", () => {
    try {
      const expression = $("mathExpression").value.trim();

      if (!expression) {
        throw Error("Introduz uma expressão primeiro.");
      }

      const action = button.dataset.mathAction;
      let result;
      let title;

      if (action === "derivative") {
        result = UC.derivative(expression);
        title = "Derivada";
      } else if (action === "integral") {
        result = UC.integral(expression);
        title = "Integral indefinida";
      } else if (action === "limit") {
        const point = prompt("Para que valor tende x?");

        if (point === null || !point.trim()) return;

        result = UC.limit(expression, point);
        title = "Limite";
      } else {
        throw Error("Operação desconhecida.");
      }

      showResult("mathResult", title, result, [
        "Expressão original: " + expression,
        "Operação escolhida: " + title,
        "Resultado: " + result
      ]);
    } catch (error) {
      showError("mathResult", error.message);
    }
  });
});

// =====================================================
// FÍSICA — CÁLCULOS NORMAIS
// =====================================================

const physicsDefinitions = {
  force: [
    ["mass", "Massa (kg)", 2],
    ["acceleration", "Aceleração (m/s²)", 3]
  ],

  speed: [
    ["distance", "Distância (m)", 100],
    ["time", "Tempo (s)", 5]
  ],

  acceleration: [
    ["initialVelocity", "Velocidade inicial (m/s)", 0],
    ["finalVelocity", "Velocidade final (m/s)", 20],
    ["time", "Tempo (s)", 5]
  ],

  weight: [
    ["mass", "Massa (kg)", 2],
    ["gravity", "Gravidade (m/s²)", 9.81]
  ],

  kinetic: [
    ["mass", "Massa (kg)", 2],
    ["velocity", "Velocidade (m/s)", 10]
  ],

  potential: [
    ["mass", "Massa (kg)", 2],
    ["gravity", "Gravidade (m/s²)", 9.81],
    ["height", "Altura (m)", 5]
  ],

  work: [
    ["force", "Força (N)", 10],
    ["distance", "Distância (m)", 5],
    ["angle", "Ângulo (graus)", 0]
  ],

  power: [
    ["work", "Trabalho (J)", 100],
    ["time", "Tempo (s)", 5]
  ],

  ohm: [
    ["voltage", "Tensão (V)", 12],
    ["resistance", "Resistência (Ω)", 4]
  ],

  density: [
    ["mass", "Massa (kg)", 10],
    ["volume", "Volume (m³)", 2]
  ],

  pressure: [
    ["force", "Força (N)", 100],
    ["area", "Área (m²)", 2]
  ],

  momentum: [
    ["mass", "Massa (kg)", 2],
    ["velocity", "Velocidade (m/s)", 10]
  ],

  heat: [
    ["mass", "Massa (kg)", 2],
    ["specificHeat", "Calor específico (J/kg·°C)", 4200],
    ["temperatureChange", "Variação de temperatura (°C)", 10]
  ],

  frequency: [
    ["period", "Período (s)", 2]
  ]
};

function renderPhysicsFields() {
  const type = $("physicsType").value;
  const fields = physicsDefinitions[type];

  if (!fields) return;

  $("physicsFields").innerHTML = fields.map(([id, label, value]) => `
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

safeListen("physicsType", "change", renderPhysicsFields);
renderPhysicsFields();

safeListen("physicsSolve", "click", () => {
  try {
    const type = $("physicsType").value;
    const values = {};

    physicsDefinitions[type].forEach(([id]) => {
      values[id] = readNumber("physics_" + id);
    });

    const result = UC.physics(type, values);

    showResult(
      "physicsResult",
      "Resultado de Física",
      result.value + " " + result.unit,
      [
        "Fórmula: " + result.formula,
        ...(result.steps || [])
      ]
    );
  } catch (error) {
    showError("physicsResult", error.message);
  }
});

// =====================================================
// FÍSICA — MANIPULADOR UNIVERSAL DE FÓRMULAS
// =====================================================

// Cada fórmula tem variáveis independentes.
// O utilizador escolhe qual variável pretende descobrir.

const physicsFormulas = {
  force: {
    name: "Força",
    formula: "F=m*a",
    variables: {
      F: "Força (N)",
      m: "Massa (kg)",
      a: "Aceleração (m/s²)"
    }
  },

  speed: {
    name: "Velocidade",
    formula: "v=d/t",
    variables: {
      v: "Velocidade (m/s)",
      d: "Distância (m)",
      t: "Tempo (s)"
    }
  },

  acceleration: {
    name: "Aceleração",
    formula: "a=(vf-vi)/t",
    variables: {
      a: "Aceleração (m/s²)",
      vf: "Velocidade final (m/s)",
      vi: "Velocidade inicial (m/s)",
      t: "Tempo (s)"
    }
  },

  weight: {
    name: "Peso",
    formula: "P=m*g",
    variables: {
      P: "Peso (N)",
      m: "Massa (kg)",
      g: "Gravidade (m/s²)"
    }
  },

  kinetic: {
    name: "Energia cinética",
    formula: "Ec=(m*v^2)/2",
    variables: {
      Ec: "Energia cinética (J)",
      m: "Massa (kg)",
      v: "Velocidade (m/s)"
    }
  },

  potential: {
    name: "Energia potencial",
    formula: "Ep=m*g*h",
    variables: {
      Ep: "Energia potencial (J)",
      m: "Massa (kg)",
      g: "Gravidade (m/s²)",
      h: "Altura (m)"
    }
  },

  work: {
    name: "Trabalho",
    formula: "W=F*d*cos(theta)",
    variables: {
      W: "Trabalho (J)",
      F: "Força (N)",
      d: "Distância (m)",
      theta: "Ângulo (graus)"
    }
  },

  power: {
    name: "Potência",
    formula: "Pot=W/t",
    variables: {
      Pot: "Potência (W)",
      W: "Trabalho (J)",
      t: "Tempo (s)"
    }
  },

  ohm: {
    name: "Lei de Ohm",
    formula: "V=R*I",
    variables: {
      V: "Tensão (V)",
      R: "Resistência (Ω)",
      I: "Corrente (A)"
    }
  },

  density: {
    name: "Densidade",
    formula: "rho=m/V",
    variables: {
      rho: "Densidade (kg/m³)",
      m: "Massa (kg)",
      V: "Volume (m³)"
    }
  },

  pressure: {
    name: "Pressão",
    formula: "p=F/A",
    variables: {
      p: "Pressão (Pa)",
      F: "Força (N)",
      A: "Área (m²)"
    }
  },

  momentum: {
    name: "Quantidade de movimento",
    formula: "Q=m*v",
    variables: {
      Q: "Quantidade de movimento (kg·m/s)",
      m: "Massa (kg)",
      v: "Velocidade (m/s)"
    }
  },

  heat: {
    name: "Calorimetria",
    formula: "Q=m*c*deltaT",
    variables: {
      Q: "Calor (J)",
      m: "Massa (kg)",
      c: "Calor específico (J/kg·°C)",
      deltaT: "Variação de temperatura (°C)"
    }
  },

  frequency: {
    name: "Frequência",
    formula: "f=1/T",
    variables: {
      f: "Frequência (Hz)",
      T: "Período (s)"
    }
  }
};

function createFormulaPanel() {
  const physicsPanel = $("physicsFields").parentElement;

  if ($("formulaManipulator")) return;

  const panel = document.createElement("div");
  panel.id = "formulaManipulator";
  panel.className = "panel";
  panel.style.marginTop = "20px";

  panel.innerHTML = `
    <div class="panel-subtitle">Manipulador de fórmulas</div>

    <p class="hint">
      Escolhe uma fórmula, seleciona a incógnita e introduz os valores
      que já conheces. O motor tenta isolar a variável desconhecida.
    </p>

    <label for="formulaChoice">Fórmula física</label>
    <select id="formulaChoice">
      ${Object.entries(physicsFormulas).map(([key, item]) => `
        <option value="${key}">${item.name}</option>
      `).join("")}
    </select>

    <p id="formulaDisplay" class="hint"></p>

    <label for="formulaTarget">O que pretendes descobrir?</label>
    <select id="formulaTarget"></select>

    <div id="formulaKnownFields"></div>

    <button class="primary full" id="formulaSolve">
      Resolver fórmula
    </button>

    <div id="formulaResult" class="result hidden"></div>
  `;

  physicsPanel.appendChild(panel);

  $("formulaChoice").addEventListener("change", renderFormulaInputs);
  $("formulaTarget").addEventListener("change", renderFormulaInputs);

  $("formulaSolve").addEventListener("click", solveManipulatedFormula);

  renderFormulaInputs();
}

function renderFormulaInputs() {
  const key = $("formulaChoice").value;
  const item = physicsFormulas[key];

  if (!item) return;

  $("formulaDisplay").textContent = "Fórmula original: " + item.formula;

  const targetSelect = $("formulaTarget");
  const previousTarget = targetSelect.value;

  targetSelect.innerHTML = Object.entries(item.variables).map(([variable, label]) => `
    <option value="${variable}">${label}</option>
  `).join("");

  if (item.variables[previousTarget]) {
    targetSelect.value = previousTarget;
  }

  const target = targetSelect.value;

  $("formulaKnownFields").innerHTML = Object.entries(item.variables)
    .filter(([variable]) => variable !== target)
    .map(([variable, label]) => `
      <label for="known_${variable}">${label}</label>
      <input
        class="field"
        type="number"
        step="any"
        id="known_${variable}"
        placeholder="Introdu o valor de ${variable}"
      >
    `).join("");

  $("formulaResult").classList.add("hidden");
}

function solveManipulatedFormula() {
  try {
    if (typeof UC.solveFormula !== "function") {
      throw Error(
        "O motor de fórmulas não foi encontrado. Confirma se substituíste o engines.js pela versão atualizada."
      );
    }

    const key = $("formulaChoice").value;
    const item = physicsFormulas[key];
    const target = $("formulaTarget").value;

    const knownValues = {};

    for (const variable of Object.keys(item.variables)) {
      if (variable === target) continue;

      const input = $("known_" + variable);

      if (!input || !input.value.trim()) {
        throw Error("Preenche o valor de " + variable + ".");
      }

      const value = Number(input.value);

      if (!Number.isFinite(value)) {
        throw Error("O valor de " + variable + " não é válido.");
      }

      knownValues[variable] = value;
    }

    const answer = UC.solveFormula(
      item.formula,
      knownValues,
      target
    );

    const steps = [
      "Fórmula original: " + item.formula,
      "Variável desconhecida: " + target,
      ...Object.entries(knownValues).map(([name, value]) =>
        name + " = " + value
      ),
      "A variável foi isolada pelo motor algébrico."
    ];

    showResult(
      "formulaResult",
      "Resultado — " + item.variables[target],
      String(answer),
      steps
    );

  } catch (error) {
    showError("formulaResult", error.message);
  }
}

createFormulaPanel();

// =====================================================
// QUÍMICA
// =====================================================

safeListen("chemistrySolve", "click", () => {
  try {
    const operation = $("chemistryType").value;
    const input = $("chemistryInput").value.trim();

    if (!input) {
      throw Error("Introduz uma fórmula ou reação química.");
    }

    const result = UC.solveChemistry(input, operation);

    showResult(
      "chemistryResult",
      result.title,
      result.answer,
      result.steps || []
    );
  } catch (error) {
    showError("chemistryResult", error.message);
  }
});

// =====================================================
// CONVERSOR DE MOEDAS
// =====================================================

let currencyRates = null;
let currencyUpdate = "";

async function loadCurrencyRates() {
  try {
    $("currencyResult").textContent = "A carregar taxas de câmbio...";
    $("currencyResult").classList.remove("hidden");

    const response = await fetch(
      "https://open.er-api.com/v6/latest/USD"
    );

    if (!response.ok) {
      throw Error("Não foi possível consultar as taxas.");
    }

    const data = await response.json();

    if (data.result !== "success") {
      throw Error("Fonte de câmbio indisponível.");
    }

    currencyRates = data.rates;
    currencyUpdate = data.time_last_update_utc || "Não indicada";

    $("currencyResult").classList.add("hidden");

  } catch (error) {
    showError("currencyResult", error.message);
  }
}

safeListen("currencyConvert", "click", () => {
  try {
    if (!currencyRates) {
      throw Error(
        "As taxas ainda não estão disponíveis. Verifica a ligação à internet."
      );
    }

    const amount = readNumber("currencyAmount");
    const from = $("currencyFrom").value.trim().toUpperCase();
    const to = $("currencyTo").value.trim().toUpperCase();

    if (amount < 0) {
      throw Error("A quantidade não pode ser negativa.");
    }

    if (!(from in currencyRates) || !(to in currencyRates)) {
      throw Error("Código de moeda não suportado.");
    }

    const result = amount / currencyRates[from] * currencyRates[to];
    const formatted = formatNumber(result);

    showResult(
      "currencyResult",
      "Conversão de moedas",
      formatted + " " + to,
      [
        amount + " " + from + " para " + to,
        "Conversão baseada nas taxas consultadas online.",
        "Resultado: " + formatted + " " + to,
        "Atualização indicada: " + currencyUpdate
      ]
    );

  } catch (error) {
    showError("currencyResult", error.message);
  }
});

loadCurrencyRates();

// =====================================================
// RECONHECIMENTO DE IMAGENS — OCR
// =====================================================

let selectedImage = null;
let imageURL = null;

safeListen("exerciseImage", "change", event => {
  const file = event.target.files[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    $("imageStatus").textContent = "Seleciona uma imagem válida.";
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    $("imageStatus").textContent =
      "A imagem deve ter menos de 10 MB.";
    return;
  }

  selectedImage = file;

  if (imageURL) {
    URL.revokeObjectURL(imageURL);
  }

  imageURL = URL.createObjectURL(file);

  $("imagePreview").src = imageURL;
  $("imagePreview").classList.remove("hidden");

  $("imageStatus").textContent =
    "Imagem carregada. Agora reconhece o texto.";

  $("recognizedText").value = "";
  $("imageResult").classList.add("hidden");
});

safeListen("recognizeImage", "click", async () => {
  if (!selectedImage) {
    $("imageStatus").textContent =
      "Seleciona uma imagem primeiro.";
    return;
  }

  if (!window.Tesseract) {
    $("imageStatus").textContent =
      "Biblioteca OCR indisponível. Verifica a ligação à internet.";
    return;
  }

  const button = $("recognizeImage");
  button.disabled = true;

  $("imageStatus").textContent = "A iniciar reconhecimento...";

  try {
    const result = await Tesseract.recognize(
      selectedImage,
      "por+eng",
      {
        logger: message => {
          if (message.status === "recognizing text") {
            $("imageStatus").textContent =
              "A reconhecer texto: " +
              Math.round(message.progress * 100) + "%";
          }
        }
      }
    );

    $("recognizedText").value = result.data.text.trim();

    $("imageStatus").textContent =
      "Texto reconhecido. Revê-o antes de resolver.";

  } catch (error) {
    $("imageStatus").textContent =
      "Falha no OCR: " + error.message;

  } finally {
    button.disabled = false;
  }
});

safeListen("solveImageText", "click", () => {
  try {
    const text = $("recognizedText").value.trim();

    if (!text) {
      throw Error("Não existe texto reconhecido para resolver.");
    }

    const selected = $("imageSubject").value;

    const subject = selected === "auto"
      ? UC.detectSubject(text)
      : selected;

    $("imageStatus").textContent =
      "Disciplina identificada: " +
      (subject === "math" ? "Matemática" :
       subject === "physics" ? "Física" : "Química") +
      ". A encaminhar para o motor correspondente...";

    const result = UC.solveExercise(text, subject);

    showResult(
      "imageResult",
      result.subject + " — " + result.title,
      result.answer,
      result.steps || []
    );

    $("imageStatus").textContent =
      "Exercício encaminhado para o motor de " +
      result.subject + ".";

  } catch (error) {
    showError("imageResult", error.message);

    $("imageStatus").textContent =
      "Não foi possível concluir a resolução. Confirma o texto e a disciplina.";
  }
});

// =====================================================
// TECLA ENTER
// =====================================================

safeListen("mathExpression", "keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    $("mathSolve").click();
  }
});

// =====================================================
// SERVICE WORKER / PWA
// =====================================================

if ("serviceWorker" in navigator &&
    location.protocol.startsWith("http")) {

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => {
        console.error("Service Worker:", error);
      });
  });
}

console.log("Universal Calculator: aplicação iniciada.");
