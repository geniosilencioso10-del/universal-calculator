
"use strict";

window.UC = (() => {

  // =========================================
  // 1. UTILITÁRIOS
  // =========================================

  const masses = {
    H:1.008, He:4.0026, Li:6.94, Be:9.0122,
    B:10.81, C:12.011, N:14.007, O:15.999,
    F:18.998, Ne:20.18, Na:22.990, Mg:24.305,
    Al:26.982, Si:28.085, P:30.974, S:32.06,
    Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
    Sc:44.956, Ti:47.867, V:50.942, Cr:51.996,
    Mn:54.938, Fe:55.845, Co:58.933, Ni:58.693,
    Cu:63.546, Zn:65.38, Ga:69.723, Ge:72.630,
    As:74.922, Se:78.971, Br:79.904, Kr:83.798,
    Rb:85.468, Sr:87.62, Zr:91.224, Mo:95.95,
    Ag:107.868, Cd:112.414, Sn:118.710,
    I:126.904, Ba:137.327, W:183.84, Pt:195.084,
    Au:196.967, Hg:200.592, Pb:207.2
  };

  const clean = value => {
    const s = String(value ?? "").trim();

    if (!s || s.length > 500) {
      throw Error("Introduz um exercício válido (máximo 500 caracteres).");
    }

    if (/[;[\]{}]/.test(s) ||
        /\b(import|require|eval|function|createUnit)\b/i.test(s)) {
      throw Error("A expressão contém conteúdo não permitido.");
    }

    return s;
  };

  const number = (v, name) => {
    const n = Number(v);

    if (!Number.isFinite(n)) {
      throw Error("Valor inválido: " + name);
    }

    return n;
  };

  const gcd = (a,b) => {
    a = Math.abs(a);
    b = Math.abs(b);

    while (b) [a,b] = [b,a%b];

    return a || 1;
  };

  const nerdamerReady = () => {
    if (!window.nerdamer) {
      throw Error("Nerdamer não está carregado.");
    }
  };

  // =========================================
  // 2. MOTOR DE QUÍMICA
  // =========================================

  function parseFormula(formula) {
    const s = String(formula).replace(/\s/g,"");
    const tokens = s.match(/[A-Z][a-z]?|\d+|[()]/g);

    if (!tokens || tokens.join("") !== s) {
      throw Error("Fórmula química inválida.");
    }

    let i = 0;

    function parseGroup() {
      const out = {};

      while (i < tokens.length && tokens[i] !== ")") {

        if (tokens[i] === "(") {
          i++;

          const inner = parseGroup();

          if (tokens[i] !== ")") {
            throw Error("Parênteses incompletos.");
          }

          i++;

          const mult = /^\d+$/.test(tokens[i] || "")
            ? Number(tokens[i++])
            : 1;

          if (mult <= 0) {
            throw Error("Multiplicador inválido.");
          }

          Object.keys(inner).forEach(el => {
            out[el] = (out[el] || 0) + inner[el] * mult;
          });

        } else {
          const el = tokens[i++];

          if (!(el in masses)) {
            throw Error("Elemento químico não suportado: " + el);
          }

          const qty = /^\d+$/.test(tokens[i] || "")
            ? Number(tokens[i++])
            : 1;

          if (qty <= 0) {
            throw Error("Quantidade inválida.");
          }

          out[el] = (out[el] || 0) + qty;
        }
      }

      return out;
    }

    const result = parseGroup();

    if (i !== tokens.length || !Object.keys(result).length) {
      throw Error("Verifica a fórmula química.");
    }

    return result;
  }

  function molarMass(formula) {
    const composition = parseFormula(formula);

    const details = Object.entries(composition).map(
      ([element, quantity]) => ({
        element,
        quantity,
        atomicMass: masses[element],
        subtotal: masses[element] * quantity
      })
    );

    return {
      formula,
      details,
      total: details.reduce((sum,x) => sum + x.subtotal, 0),
      unit: "g/mol"
    };
  }

  function balanceEquation(raw) {
    const sides = String(raw)
      .replace(/→|⟶|=/g,"->")
      .split("->");

    if (sides.length !== 2) {
      throw Error("Escreve reagentes -> produtos.");
    }

    const left = sides[0].split("+").map(x=>x.trim()).filter(Boolean);
    const right = sides[1].split("+").map(x=>x.trim()).filter(Boolean);

    const all = [...left,...right];

    if (left.length < 1 || right.length < 1 || all.length > 6) {
      throw Error("A reação deve ter entre 2 e 6 substâncias.");
    }

    const formulas = all.map(parseFormula);

    const elements = [
      ...new Set(formulas.flatMap(x=>Object.keys(x)))
    ];

    const coefficients = Array(all.length).fill(1);
    let answer = null;

    function balanced() {
      return elements.every(el => {
        let l = 0;
        let r = 0;

        left.forEach((_,i) => {
          l += (formulas[i][el] || 0) * coefficients[i];
        });

        right.forEach((_,i) => {
          const j = left.length+i;
          r += (formulas[j][el] || 0) * coefficients[j];
        });

        return l === r;
      });
    }

    function search(pos) {
      if (answer) return;

      if (pos === coefficients.length) {
        if (balanced()) {
          const d = coefficients.reduce(gcd);
          answer = coefficients.map(x=>x/d);
        }

        return;
      }

      for (let n=1; n<=12; n++) {
        coefficients[pos] = n;
        search(pos+1);

        if (answer) return;
      }
    }

    search(0);

    if (!answer) {
      throw Error("Não encontrei coeficientes até 12.");
    }

    const format = (items, offset) => items.map((f,i) => {
      const c = answer[offset+i];
      return (c === 1 ? "" : c) + f;
    }).join(" + ");

    return {
      balanced:
        format(left,0) + " → " + format(right,left.length),
      coefficients: answer
    };
  }

  function solveChemistry(input, operation) {
    const s = String(input).trim();

    if (operation === "balance" || /->|→|⟶/.test(s)) {
      const result = balanceEquation(s);

      return {
        subject: "Química",
        title: "Balanceamento de reação",
        answer: result.balanced,
        steps: [
          "Identificámos os reagentes e os produtos.",
          "Contámos os átomos de cada elemento.",
          "Ajustámos os coeficientes.",
          "Verificámos a conservação dos átomos.",
          "Equação balanceada: " + result.balanced
        ]
      };
    }

    const match = s.match(
      /(?:massa\s+molar\s+(?:de\s+)?)?([A-Z][A-Za-z0-9()]*)/
    );

    const formula = operation === "molar"
      ? s
      : (match ? match[1] : s);

    const result = molarMass(formula);

    return {
      subject: "Química",
      title: "Massa molar",
      answer: result.total.toFixed(3) + " g/mol",
      steps: result.details.map(x =>
        x.element + ": " + x.atomicMass + " × " +
        x.quantity + " = " + x.subtotal.toFixed(3)
      ).concat(
        "Massa molar total = " + result.total.toFixed(3) + " g/mol"
      )
    };
  }

  // =========================================
  // 3. CÁLCULOS QUÍMICOS ADICIONAIS
  // =========================================

  function chemistryCalculation(operation, values) {
    const n = key => number(values[key],key);

    let result, formula, unit, steps;

    switch(operation) {

      case "moles": {
        const mass = n("mass");
        const M = n("molarMass");

        if (mass < 0 || M <= 0) {
          throw Error("Verifica a massa e a massa molar.");
        }

        result = mass / M;
        formula = "n = m / M";
        unit = "mol";

        steps = [
          "n = m / M",
          "n = " + mass + " / " + M,
          "n = " + result + " mol"
        ];
        break;
      }

      case "mass": {
        const moles = n("moles");
        const M = n("molarMass");

        if (moles < 0 || M <= 0) {
          throw Error("Verifica os valores.");
        }

        result = moles * M;
        formula = "m = n × M";
        unit = "g";

        steps = [
          "m = n × M",
          "m = " + moles + " × " + M,
          "m = " + result + " g"
        ];
        break;
      }

      case "concentration": {
        const moles = n("moles");
        const volume = n("volume");

        if (moles < 0 || volume <= 0) {
          throw Error("Verifica os valores.");
        }

        result = moles / volume;
        formula = "C = n / V";
        unit = "mol/L";

        steps = [
          "C = n / V",
          "C = " + moles + " / " + volume,
          "C = " + result + " mol/L"
        ];
        break;
      }

      case "dilution": {
        const c1 = n("initialConcentration");
        const v1 = n("initialVolume");
        const v2 = n("finalVolume");

        if (c1 < 0 || v1 <= 0 || v2 <= 0) {
          throw Error("Verifica os valores.");
        }

        result = c1 * v1 / v2;
        formula = "C1 × V1 = C2 × V2";
        unit = "mol/L";

        steps = [
          "C2 = (C1 × V1) / V2",
          "C2 = (" + c1 + " × " + v1 + ") / " + v2,
          "C2 = " + result + " mol/L"
        ];
        break;
      }

      default:
        throw Error("Cálculo químico não suportado.");
    }

    return {
      subject: "Química",
      title: "Cálculo químico",
      formula,
      answer: result + " " + unit,
      steps
    };
  }

  // =========================================
  // 4. MOTOR DE MATEMÁTICA
  // =========================================

  function calculateMath(expression) {
    if (!window.math) {
      throw Error("Math.js não está carregado.");
    }

    const s = clean(expression);
    const result = window.math.evaluate(s);

    if (result === undefined || result === null ||
        typeof result === "function") {
      throw Error("Não foi possível obter um resultado.");
    }

    return result;
  }

  function solveEquation(equation, variable="x", knownValues={}) {
    nerdamerReady();

    const parts = String(equation).split("=");

    if (parts.length !== 2) {
      throw Error("A equação precisa de um sinal =.");
    }

    if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(variable)) {
      throw Error("Nome de incógnita inválido.");
    }

    let left = clean(parts[0]);
    let right = clean(parts[1]);

    for (const [key,rawValue] of Object.entries(knownValues)) {
      if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(key)) {
        throw Error("Nome de variável inválido.");
      }

      const value = number(rawValue,key);
      const regex = new RegExp("\\b" + key + "\\b","g");

      left = left.replace(regex,"(" + value + ")");
      right = right.replace(regex,"(" + value + ")");
    }

    const result = window.nerdamer.solve(
      "(" + left + ")-(" + right + ")",
      variable
    ).toString();

    if (!result || result === "[]") {
      throw Error("Não foi possível encontrar " + variable + ".");
    }

    return result;
  }

  // =========================================
  // 5. MOTOR UNIVERSAL DE FÓRMULAS
  // =========================================

  function solveFormula(formula, knownValues={}, target="") {
    nerdamerReady();

    const parts = String(formula).split("=");

    if (parts.length !== 2) {
      throw Error("Escreve a fórmula com o sinal =.");
    }

    let left = clean(parts[0]);
    let right = clean(parts[1]);

    const variables = [
      ...new Set(
        (left + " " + right).match(/[a-zA-Z][a-zA-Z0-9_]*/g) || []
      )
    ];

    if (!target) {
      const unknown = variables.filter(v =>
        !Object.prototype.hasOwnProperty.call(knownValues,v)
      );

      if (unknown.length !== 1) {
        throw Error(
          "Indica a incógnita. Variáveis desconhecidas: " +
          unknown.join(", ")
        );
      }

      target = unknown[0];
    }

    if (!variables.includes(target)) {
      throw Error("A incógnita não existe nesta fórmula.");
    }

    for (const [key,rawValue] of Object.entries(knownValues)) {
      if (!variables.includes(key)) continue;

      const value = number(rawValue,key);
      const regex = new RegExp("\\b" + key + "\\b","g");

      left = left.replace(regex,"(" + value + ")");
      right = right.replace(regex,"(" + value + ")");
    }

    const equation = "(" + left + ")-(" + right + ")";

    const result = window.nerdamer.solve(
      equation,
      target
    ).toString();

    if (!result || result === "[]") {
      throw Error("Não foi possível resolver a fórmula.");
    }

    return {
      formula,
      variable: target,
      knownValues,
      result,
      steps: [
        "Fórmula original: " + formula,
        "Incógnita: " + target,
        "Substituímos os valores conhecidos.",
        "Isolámos algebricamente a incógnita.",
        target + " = " + result
      ]
    };
  }

  // =========================================
  // 6. DERIVADAS, INTEGRAIS E LIMITES
  // =========================================

  function derivative(expression,variable="x") {
    nerdamerReady();

    return window.nerdamer(
      "diff(" + clean(expression) + "," + variable + ")"
    ).toString();
  }

  function integral(expression,variable="x") {
    nerdamerReady();

    return window.nerdamer(
      "integrate(" + clean(expression) + "," + variable + ")"
    ).toString();
  }

  function limit(expression,point,variable="x") {
    nerdamerReady();

    return window.nerdamer(
      "limit(" + clean(expression) + "," +
      variable + "," + clean(point) + ")"
    ).toString();
  }

  function solveMath(input) {
    const s = clean(input);

    if (s.includes("=")) {
      const answer = solveEquation(s);

      return {
        subject: "Matemática",
        title: "Resolução de equação",
        answer: "x = " + answer,
        steps: [
          "Equação original: " + s,
          "Passámos todos os termos para um dos lados.",
          "Aplicámos o solucionador algébrico.",
          "Solução: x = " + answer
        ]
      };
    }

    const answer = calculateMath(s);
    const formatted = window.math.format(answer,{precision:14});

    return {
      subject: "Matemática",
      title: "Cálculo matemático",
      answer: formatted,
      steps: [
        "Expressão: " + s,
        "Aplicámos a prioridade das operações.",
        "Calculámos a expressão.",
        "Resultado: " + formatted
      ]
    };
  }

  // =========================================
  // 7. MOTOR DE FÍSICA
  // =========================================

  function physics(type,v) {
    const n = key => number(v[key],key);

    let value,unit,formula,steps;

    switch(type) {

      case "force": {
        const m=n("mass"), a=n("acceleration");
        value=m*a;
        unit="N";
        formula="F = m × a";
        steps=[`F = ${m} × ${a}`,`F = ${value} N`];
        break;
      }

      case "speed": {
        const d=n("distance"), t=n("time");
        if(t===0) throw Error("O tempo não pode ser zero.");
        value=d/t;
        unit="m/s";
        formula="v = d / t";
        steps=[`v = ${d} / ${t}`,`v = ${value} m/s`];
        break;
      }

      case "acceleration": {
        const vf=n("finalVelocity"), vi=n("initialVelocity");
        const t=n("time");
        if(t===0) throw Error("O tempo não pode ser zero.");
        value=(vf-vi)/t;
        unit="m/s²";
        formula="a = (vf - vi) / t";
        steps=[`a = (${vf} - ${vi}) / ${t}`,`a = ${value} m/s²`];
        break;
      }

      case "weight": {
        const m=n("mass");
        const g=v.gravity===undefined?9.81:n("gravity");
        value=m*g;
        unit="N";
        formula="P = m × g";
        steps=[`P = ${m} × ${g}`,`P = ${value} N`];
        break;
      }

      case "kinetic": {
        const m=n("mass"), speed=n("velocity");
        value=.5*m*speed**2;
        unit="J";
        formula="Ec = ½ × m × v²";
        steps=[`Ec = ½ × ${m} × ${speed}²`,`Ec = ${value} J`];
        break;
      }

      case "potential": {
        const m=n("mass"), h=n("height");
        const g=v.gravity===undefined?9.81:n("gravity");
        value=m*g*h;
        unit="J";
        formula="Ep = m × g × h";
        steps=[`Ep = ${m} × ${g} × ${h}`,`Ep = ${value} J`];
        break;
      }

      case "work": {
        const f=n("force"), d=n("distance");
        const angle=v.angle===undefined?0:n("angle");
        value=f*d*Math.cos(angle*Math.PI/180);
        unit="J";
        formula="W = F × d × cos(θ)";
        steps=[`W = ${f} × ${d} × cos(${angle}°)`,`W = ${value} J`];
        break;
      }

      case "power": {
        const w=n("work"), t=n("time");
        if(t===0) throw Error("O tempo não pode ser zero.");
        value=w/t;
        unit="W";
        formula="P = W / t";
        steps=[`P = ${w} / ${t}`,`P = ${value} W`];
        break;
      }

      case "ohm": {
        const u=n("voltage"), r=n("resistance");
        if(r===0) throw Error("A resistência não pode ser zero.");
        value=u/r;
        unit="A";
        formula="I = U / R";
        steps=[`I = ${u} / ${r}`,`I = ${value} A`];
        break;
      }

      case "density": {
        const m=n("mass"), volume=n("volume");
        if(volume===0) throw Error("O volume não pode ser zero.");
        value=m/volume;
        unit="kg/m³";
        formula="ρ = m / V";
        steps=[`ρ = ${m} / ${volume}`,`ρ = ${value} kg/m³`];
        break;
      }

      case "pressure": {
        const f=n("force"), area=n("area");
        if(area===0) throw Error("A área não pode ser zero.");
        value=f/area;
        unit="Pa";
        formula="p = F / A";
        steps=[`p = ${f} / ${area}`,`p = ${value} Pa`];
        break;
      }

      case "momentum": {
        const m=n("mass"), speed=n("velocity");
        value=m*speed;
        unit="kg·m/s";
        formula="p = m × v";
        steps=[`p = ${m} × ${speed}`,`p = ${value} kg·m/s`];
        break;
      }

      case "heat": {
        const m=n("mass"), c=n("specificHeat");
        const delta=n("temperatureChange");
        value=m*c*delta;
        unit="J";
        formula="Q = m × c × ΔT";
        steps=[`Q = ${m} × ${c} × ${delta}`,`Q = ${value} J`];
        break;
      }

      case "frequency": {
        const t=n("period");
        if(t===0) throw Error("O período não pode ser zero.");
        value=1/t;
        unit="Hz";
        formula="f = 1 / T";
        steps=[`f = 1 / ${t}`,`f = ${value} Hz`];
        break;
      }

      default:
        throw Error("Tipo de cálculo físico não suportado.");
    }

    return {value,unit,formula,steps};
  }

  // =========================================
  // 8. RECONHECIMENTO DE EXERCÍCIOS DE FÍSICA
  // =========================================

  function solvePhysicsText(input) {
    const s=String(input).toLowerCase();

    const nums=(String(input).match(/-?\d+(?:[.,]\d+)?/g)||[])
      .map(x=>Number(x.replace(",",".")));

    if(nums.length<2) {
      throw Error("Não encontrei valores numéricos suficientes.");
    }

    let type,values,title;

    if(/força|newton/.test(s)) {
      type="force";
      title="Força";
      values={mass:nums[0],acceleration:nums[1]};

    } else if(/velocidade|distância|distancia/.test(s)) {
      type="speed";
      title="Velocidade média";
      values={distance:nums[0],time:nums[1]};

    } else if(/acelera/.test(s)) {
      if(nums.length<3) throw Error("Preciso de três valores.");
      type="acceleration";
      title="Aceleração";
      values={
        initialVelocity:nums[0],
        finalVelocity:nums[1],
        time:nums[2]
      };

    } else if(/peso|gravidade/.test(s)) {
      type="weight";
      title="Peso";
      values={mass:nums[0],gravity:nums[1] || 9.81};

    } else if(/energia cinética|energia cinetica/.test(s)) {
      type="kinetic";
      title="Energia cinética";
      values={mass:nums[0],velocity:nums[1]};

    } else if(/energia potencial/.test(s)) {
      if(nums.length<3) throw Error("Preciso de três valores.");
      type="potential";
      title="Energia potencial";
      values={mass:nums[0],gravity:nums[1],height:nums[2]};

    } else if(/lei de ohm|resistência|resistencia|tensão|corrente elétrica/.test(s)) {
      type="ohm";
      title="Lei de Ohm";
      values={voltage:nums[0],resistance:nums[1]};

    } else if(/densidade/.test(s)) {
      type="density";
      title="Densidade";
      values={mass:nums[0],volume:nums[1]};

    } else if(/pressão|pressao/.test(s)) {
      type="pressure";
      title="Pressão";
      values={force:nums[0],area:nums[1]};

    } else if(/trabalho/.test(s)) {
      type="work";
      title="Trabalho";
      values={force:nums[0],distance:nums[1],angle:nums[2] || 0};

    } else if(/potência|potencia/.test(s)) {
      type="power";
      title="Potência";
      values={work:nums[0],time:nums[1]};

    } else {
      throw Error("Não identifiquei a fórmula de Física.");
    }

    const r=physics(type,values);

    return {
      subject:"Física",
      title,
      answer:r.value+" "+r.unit,
      steps:[r.formula,...r.steps]
    };
  }

  // =========================================
  // 9. ENCAMINHADOR INTELIGENTE
  // =========================================

  function detectSubject(input) {
    const s=String(input).trim();
    const lower=s.toLowerCase();

    if(/->|→|⟶|balance(ar|amento)|massa molar|mol(es)?|concentração|concentracao/.test(lower)) {
      return "chemistry";
    }

    if(/força|newton|velocidade|acelera|peso|gravidade|energia cinética|energia cinetica|energia potencial|lei de ohm|resistência|resistencia|tensão|corrente elétrica|densidade|pressão|pressao|trabalho|potência|potencia/.test(lower)) {
      return "physics";
    }

    if(/^[A-Z][A-Za-z0-9()]*$/.test(s)) {
      try {
        parseFormula(s);
        return "chemistry";
      } catch (_) {}
    }

    return "math";
  }

  function solveExercise(input,requestedSubject="auto") {
    const s=clean(input);

    const subject=requestedSubject==="auto"
      ? detectSubject(s)
      : requestedSubject;

    if(subject==="math") return solveMath(s);
    if(subject==="physics") return solvePhysicsText(s);
    if(subject==="chemistry") return solveChemistry(s);

    throw Error("Escolhe Matemática, Física ou Química.");
  }

  // =========================================
  // 10. EXPORTAR TODAS AS FUNÇÕES
  // =========================================

  return {
    masses,

    parseFormula,
    molarMass,
    balanceEquation,
    solveChemistry,
    chemistryCalculation,

    calculateMath,
    solveEquation,
    solveFormula,
    derivative,
    integral,
    limit,
    solveMath,

    physics,
    solvePhysicsText,

    detectSubject,
    solveExercise
  };

})();
