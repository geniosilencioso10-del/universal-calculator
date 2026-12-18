
"use strict";

/* UNIVERSAL CALCULATOR - ADVANCED ENGINE 2.0 */

(() => {
  const UC = {};

  // ==============================
  // 1. ELEMENTOS QUÍMICOS
  // ==============================

  const atomicMass = {
    H:1.008, He:4.0026, Li:6.94, Be:9.0122,
    B:10.81, C:12.011, N:14.007, O:15.999,
    F:18.998, Ne:20.18, Na:22.990, Mg:24.305,
    Al:26.982, Si:28.085, P:30.974, S:32.06,
    Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
    Cr:51.996, Mn:54.938, Fe:55.845,
    Co:58.933, Ni:58.693, Cu:63.546,
    Zn:65.38, Br:79.904, Ag:107.868,
    I:126.904, Ba:137.327, Au:196.967,
    Hg:200.592, Pb:207.2
  };

  // ==============================
  // 2. ANALISAR FÓRMULAS QUÍMICAS
  // ==============================

  function parseFormula(formula) {
    const clean = String(formula).replace(/\s/g, "");
    const tokens = clean.match(/[A-Z][a-z]?|\d+|[()]/g);

    if (!tokens || tokens.join("") !== clean) {
      throw Error("Fórmula química inválida.");
    }

    let i = 0;

    function parseGroup() {
      const result = {};

      while (i < tokens.length && tokens[i] !== ")") {

        if (tokens[i] === "(") {
          i++;

          const inner = parseGroup();

          if (tokens[i] !== ")") {
            throw Error("Parênteses incompletos.");
          }

          i++;

          const multiplier =
            /^\d+$/.test(tokens[i] || "")
              ? Number(tokens[i++])
              : 1;

          for (const element in inner) {
            result[element] =
              (result[element] || 0) +
              inner[element] * multiplier;
          }

        } else {

          const element = tokens[i++];

          if (!(element in atomicMass)) {
            throw Error("Elemento não suportado: " + element);
          }

          const quantity =
            /^\d+$/.test(tokens[i] || "")
              ? Number(tokens[i++])
              : 1;

          result[element] =
            (result[element] || 0) + quantity;
        }
      }

      return result;
    }

    const result = parseGroup();

    if (i !== tokens.length) {
      throw Error("Verifica a fórmula química.");
    }

    return result;
  }

  // ==============================
  // 3. MASSA MOLAR
  // ==============================

  function molarMass(formula) {
    const composition = parseFormula(formula);

    const details = Object.entries(composition).map(
      ([element, quantity]) => ({
        element,
        quantity,
        atomicMass: atomicMass[element],
        subtotal: atomicMass[element] * quantity
      })
    );

    const total = details.reduce(
      (sum, item) => sum + item.subtotal,
      0
    );

    return {
      formula,
      details,
      total,
      unit: "g/mol"
    };
  }

  // ==============================
  // 4. BALANCEAMENTO QUÍMICO
  // ==============================

  function balanceEquation(equation) {

    const sides = String(equation)
      .replace(/→|=/g, "->")
      .split("->");

    if (sides.length !== 2) {
      throw Error("Usa reagentes -> produtos.");
    }

    const left = sides[0].split("+").map(x => x.trim()).filter(Boolean);
    const right = sides[1].split("+").map(x => x.trim()).filter(Boolean);

    const compounds = [...left, ...right];

    if (compounds.length < 2 || compounds.length > 5) {
      throw Error("Esta versão aceita entre 2 e 5 substâncias.");
    }

    const compositions = compounds.map(parseFormula);

    const elements = [
      ...new Set(compositions.flatMap(x => Object.keys(x)))
    ];

    const coefficients = Array(compounds.length).fill(1);
    let answer = null;

    function gcd(a, b) {
      return b === 0 ? a : gcd(b, a % b);
    }

    function isBalanced() {
      return elements.every(element => {

        let leftTotal = 0;
        let rightTotal = 0;

        for (let i = 0; i < left.length; i++) {
          leftTotal +=
            (compositions[i][element] || 0) *
            coefficients[i];
        }

        for (let i = 0; i < right.length; i++) {
          const index = left.length + i;

          rightTotal +=
            (compositions[index][element] || 0) *
            coefficients[index];
        }

        return leftTotal === rightTotal;
      });
    }

    function search(position) {
      if (answer) return;

      if (position === coefficients.length) {

        if (isBalanced()) {
          const divisor = coefficients.reduce(gcd);

          answer = coefficients.map(x => x / divisor);
        }

        return;
      }

      for (let n = 1; n <= 10; n++) {
        coefficients[position] = n;
        search(position + 1);

        if (answer) return;
      }
    }

    search(0);

    if (!answer) {
      throw Error(
        "Não foi encontrado um balanceamento simples. Verifica a reação."
      );
    }

    function format(items, offset) {
      return items.map((formula, index) => {
        const coefficient = answer[offset + index];

        return (coefficient === 1 ? "" : coefficient) + formula;
      }).join(" + ");
    }

    return {
      balanced:
        format(left, 0) + " → " +
        format(right, left.length),
      coefficients: answer
    };
  }

  // ==============================
  // 5. MATEMÁTICA AVANÇADA
  // ==============================

  function solveEquation(equation, variable = "x") {

    if (!window.nerdamer) {
      throw Error("Biblioteca matemática não carregada.");
    }

    const parts = equation.split("=");

    if (parts.length !== 2) {
      throw Error("Escreve uma equação com sinal =.");
    }

    const expression =
      "(" + parts[0] + ")-(" + parts[1] + ")";

    return nerdamer.solve(expression, variable).toString();
  }

  function derivative(expression, variable = "x") {

    if (!window.nerdamer) {
      throw Error("Biblioteca matemática não carregada.");
    }

    return nerdamer(
      "diff(" + expression + "," + variable + ")"
    ).toString();
  }

  function integral(expression, variable = "x") {

    if (!window.nerdamer) {
      throw Error("Biblioteca matemática não carregada.");
    }

    return nerdamer(
      "integrate(" + expression + "," + variable + ")"
    ).toString();
  }

  function limit(expression, variable, point) {

    if (!window.nerdamer) {
      throw Error("Biblioteca matemática não carregada.");
    }

    return nerdamer(
      "limit(" + expression + "," +
      variable + "," + point + ")"
    ).toString();
  }

  // ==============================
  // 6. FÍSICA
  // ==============================

  function physics(type, values) {

    const n = key => {
      const value = Number(values[key]);

      if (!Number.isFinite(value)) {
        throw Error("Valor inválido: " + key);
      }

      return value;
    };

    switch (type) {

      case "speed": {
        const d = n("distance");
        const t = n("time");

        if (t === 0) throw Error("Tempo não pode ser zero.");

        return {
          formula: "v = d / t",
          steps: [
            "v = " + d + " / " + t,
            "v = " + (d / t) + " m/s"
          ],
          value: d / t,
          unit: "m/s"
        };
      }

      case "force": {
        const m = n("mass");
        const a = n("acceleration");

        return {
          formula: "F = m × a",
          steps: [
            "F = " + m + " × " + a,
            "F = " + (m * a) + " N"
          ],
          value: m * a,
          unit: "N"
        };
      }

      case "ohm": {
        const u = n("voltage");
        const r = n("resistance");

        if (r === 0) throw Error("Resistência não pode ser zero.");

        return {
          formula: "I = U / R",
          steps: [
            "I = " + u + " / " + r,
            "I = " + (u / r) + " A"
          ],
          value: u / r,
          unit: "A"
        };
      }

      case "kinetic": {
        const m = n("mass");
        const v = n("velocity");
        const energy = 0.5 * m * v * v;

        return {
          formula: "Ec = ½ × m × v²",
          steps: [
            "Ec = ½ × " + m + " × " + v + "²",
            "Ec = " + energy + " J"
          ],
          value: energy,
          unit: "J"
        };
      }

      case "weight": {
        const m = n("mass");
        const g = values.gravity === undefined
          ? 9.81
          : n("gravity");

        return {
          formula: "P = m × g",
          steps: [
            "P = " + m + " × " + g,
            "P = " + (m * g) + " N"
          ],
          value: m * g,
          unit: "N"
        };
      }

      default:
        throw Error("Tipo de cálculo desconhecido.");
    }
  }

  // ==============================
  // 7. INTERPRETADOR DE EXERCÍCIOS
  // ==============================

  function solveText(text) {

    const input = String(text || "").trim();

    if (!input) {
      throw Error("Introduz um exercício.");
    }

    // Química: balanceamento

    if (input.includes("->") || input.includes("→")) {

      const result = balanceEquation(input);

      return {
        subject: "Química",
        title: "Balanceamento químico",
        answer: result.balanced,
        steps: [
          "Identificamos os reagentes e produtos.",
          "Contamos os átomos dos elementos.",
          "Ajustamos os coeficientes.",
          "Resultado: " + result.balanced
        ]
      };
    }

    // Química: massa molar

    const massMatch = input.match(
      /massa molar\s+(?:de\s+)?([A-Z][A-Za-z0-9()]*)/i
    );

    if (massMatch) {

      const result = molarMass(massMatch[1]);

      return {
        subject: "Química",
        title: "Massa molar",
        answer: result.total.toFixed(3) + " g/mol",
        steps: result.details.map(item =>
          item.element + ": " +
          item.atomicMass + " × " +
          item.quantity + " = " +
          item.subtotal.toFixed(3)
        ).concat(
          "Massa molar total = " +
          result.total.toFixed(3) + " g/mol"
        )
      };
    }

    // Matemática: equações

    if (input.includes("=") && /[xX]/.test(input)) {

      const result = solveEquation(input);

      return {
        subject: "Matemática",
        title: "Resolução de equação",
        answer: "x = " + result,
        steps: [
          "Equação original: " + input,
          "Organizamos os termos.",
          "Resolvemos a equação simbolicamente.",
          "Resultado: x = " + result
        ]
      };
    }

    // Matemática: operações numéricas

    if (
      window.math &&
      /^[0-9+\-*/^().,\s%]+$/.test(input)
    ) {

      const result = math.evaluate(
        input.replace(/,/g, ".")
      );

      return {
        subject: "Matemática",
        title: "Cálculo numérico",
        answer: String(result),
        steps: [
          "Expressão: " + input,
          "Aplicamos a prioridade das operações.",
          "Resultado: " + result
        ]
      };
    }

    throw Error(
      "Ainda não reconheço este tipo de exercício automaticamente."
    );
  }

  // ==============================
  // 8. DISPONIBILIZAR OS MOTORES
  // ==============================

  UC.parseFormula = parseFormula;
  UC.molarMass = molarMass;
  UC.balanceEquation = balanceEquation;
  UC.solveEquation = solveEquation;
  UC.derivative = derivative;
  UC.integral = integral;
  UC.limit = limit;
  UC.physics = physics;
  UC.solveText = solveText;

  window.UniversalEngine = UC;

})();
