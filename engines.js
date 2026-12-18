
"use strict";

window.UC = (() => {

  // ===================================
  // MASSAS ATÓMICAS
  // ===================================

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
    Ag:107.868, Cd:112.414, Sn:118.710,
    I:126.904, Ba:137.327, Pt:195.084,
    Au:196.967, Hg:200.592, Pb:207.2
  };

  // ===================================
  // UTILITÁRIOS
  // ===================================

  function gcd(a,b) {
    a = Math.abs(a);
    b = Math.abs(b);

    while (b) [a,b] = [b,a%b];

    return a || 1;
  }

  function validateNumber(value,name) {
    const n = Number(value);

    if (!Number.isFinite(n)) {
      throw Error("Valor inválido: " + name);
    }

    return n;
  }

  function cleanExpression(s) {
    s = String(s).trim();

    if (!s || s.length > 500) {
      throw Error("Expressão vazia ou demasiado extensa.");
    }

    if (/[;[\]{}]/.test(s) ||
        /\b(import|require|eval|function|createUnit)\b/i.test(s)) {
      throw Error("Expressão não permitida.");
    }

    return s;
  }

  // ===================================
  // FÓRMULAS QUÍMICAS
  // ===================================

  function parseFormula(formula) {
    const s = String(formula).replace(/\s/g,"");

    const tokens = s.match(/[A-Z][a-z]?|\d+|[()]/g);

    if (!tokens || tokens.join("") !== s) {
      throw Error("Fórmula química inválida.");
    }

    let i = 0;

    function group() {
      const out = {};

      while (i < tokens.length && tokens[i] !== ")") {

        if (tokens[i] === "(") {
          i++;

          const inner = group();

          if (tokens[i] !== ")") {
            throw Error("Parênteses incompletos.");
          }

          i++;

          const multiplier =
            /^\d+$/.test(tokens[i] || "")
              ? Number(tokens[i++])
              : 1;

          if (multiplier <= 0) {
            throw Error("Multiplicador inválido.");
          }

          Object.keys(inner).forEach(el => {
            out[el] = (out[el] || 0) +
              inner[el] * multiplier;
          });

        } else {

          const el = tokens[i++];

          if (!(el in masses)) {
            throw Error("Elemento não suportado: " + el);
          }

          const quantity =
            /^\d+$/.test(tokens[i] || "")
              ? Number(tokens[i++])
              : 1;

          if (quantity <= 0) {
            throw Error("Quantidade inválida.");
          }

          out[el] = (out[el] || 0) + quantity;
        }
      }

      return out;
    }

    const result = group();

    if (i !== tokens.length) {
      throw Error("Parênteses inválidos.");
    }

    return result;
  }

  function molarMass(formula) {
    const composition = parseFormula(formula);

    const details = Object.entries(composition).map(([el,n]) => ({
      element:el,
      quantity:n,
      atomicMass:masses[el],
      subtotal:masses[el]*n
    }));

    return {
      formula,
      details,
      total:details.reduce((sum,x) => sum+x.subtotal,0)
    };
  }

  // ===================================
  // BALANCEAMENTO QUÍMICO
  // ===================================

  function balanceEquation(raw) {

    const sides = String(raw)
      .replace(/→|=/g,"->")
      .split("->");

    if (sides.length !== 2) {
      throw Error("Formato: reagentes -> produtos.");
    }

    const left = sides[0].split("+").map(x=>x.trim()).filter(Boolean);
    const right = sides[1].split("+").map(x=>x.trim()).filter(Boolean);

    const all = [...left,...right];

    if (all.length < 2 || all.length > 6) {
      throw Error("Usa entre 2 e 6 substâncias.");
    }

    const formulas = all.map(parseFormula);

    const elements = [...new Set(
      formulas.flatMap(x=>Object.keys(x))
    )];

    const coefficients = Array(all.length).fill(1);
    let answer = null;

    function valid() {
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

        if (valid()) {
          const divisor = coefficients.reduce(gcd);
          const candidate = coefficients.map(x=>x/divisor);

          if (candidate.every(x=>x>0)) {
            answer = candidate;
          }
        }

        return;
      }

      for (let n=1;n<=12;n++) {
        coefficients[pos]=n;
        search(pos+1);

        if (answer) return;
      }
    }

    search(0);

    if (!answer) {
      throw Error(
        "Não foi encontrado um balanceamento com coeficientes até 12."
      );
    }

    function format(items,offset) {
      return items.map((formula,i) => {
        const coefficient = answer[offset+i];

        return (coefficient===1 ? "" : coefficient) + formula;
      }).join(" + ");
    }

    return format(left,0) + " → " +
      format(right,left.length);
  }

  // ===================================
  // MATEMÁTICA
  // ===================================

  function calculateMath(expression) {
    if (!window.math) {
      throw Error("Math.js não está disponível.");
    }

    const s = cleanExpression(expression);

    const result = math.evaluate(s);

    if (result === undefined || result === null ||
        typeof result === "function") {
      throw Error("Não foi obtido um resultado.");
    }

    return result;
  }

  function solveEquation(equation) {

    if (!window.nerdamer) {
      throw Error("Motor algébrico indisponível.");
    }

    const parts = String(equation).split("=");

    if (parts.length !== 2) {
      throw Error("Usa uma equação com sinal de igual.");
    }

    return nerdamer(
      "solve((" + cleanExpression(parts[0]) +
      ")-(" + cleanExpression(parts[1]) + "),x)"
    ).toString();
  }

  function derivative(expression) {
    return nerdamer(
      "diff(" + cleanExpression(expression) + ",x)"
    ).toString();
  }

  function integral(expression) {
    return nerdamer(
      "integrate(" + cleanExpression(expression) + ",x)"
    ).toString();
  }

  function limit(expression,point) {
    return nerdamer(
      "limit(" + cleanExpression(expression) +
      ",x," + cleanExpression(point) + ")"
    ).toString();
  }

  // ===================================
  // FÍSICA
  // ===================================

  function physics(type,v) {

    const n = key => validateNumber(v[key],key);

    switch(type) {

      case "force": {
        const m=n("mass"), a=n("acceleration");
        const result=m*a;

        return {
          value:result,unit:"N",
          formula:"F = m × a",
          steps:[
            `F = ${m} × ${a}`,
            `F = ${result} N`
          ]
        };
      }

      case "speed": {
        const d=n("distance"),t=n("time");

        if(t===0) throw Error("O tempo não pode ser zero.");

        const result=d/t;

        return {
          value:result,unit:"m/s",
          formula:"v = d / t",
          steps:[
            `v = ${d} / ${t}`,
            `v = ${result} m/s`
          ]
        };
      }

      case "weight": {
        const m=n("mass");
        const g=v.gravity===undefined?9.81:n("gravity");
        const result=m*g;

        return {
          value:result,unit:"N",
          formula:"P = m × g",
          steps:[
            `P = ${m} × ${g}`,
            `P = ${result} N`
          ]
        };
      }

      case "kinetic": {
        const m=n("mass"),speed=n("velocity");
        const result=.5*m*speed**2;

        return {
          value:result,unit:"J",
          formula:"Ec = ½ × m × v²",
          steps:[
            `Ec = ½ × ${m} × ${speed}²`,
            `Ec = ${result} J`
          ]
        };
      }

      case "ohm": {
        const u=n("voltage"),r=n("resistance");

        if(r===0) throw Error("Resistência não pode ser zero.");

        const result=u/r;

        return {
          value:result,unit:"A",
          formula:"I = U / R",
          steps:[
            `I = ${u} / ${r}`,
            `I = ${result} A`
          ]
        };
      }

      default:
        throw Error("Operação física desconhecida.");
    }
  }

  // ===================================
  // SOLUCIONADOR AUTOMÁTICO
  // ===================================

  function solveText(text) {

    const s=String(text).trim();
    const lower=s.toLowerCase();

    if (!s) throw Error("Introduz um exercício.");

    // Química: balanceamento
    if (s.includes("->") || s.includes("→")) {

      const result=balanceEquation(s);

      return {
        subject:"Química",
        title:"Balanceamento químico",
        answer:result,
        steps:[
          "Identificamos os reagentes e produtos.",
          "Contamos os átomos de cada elemento.",
          "Ajustamos os coeficientes.",
          "Resultado: "+result
        ]
      };
    }

    // Química: massa molar
    const mm=s.match(
      /massa molar\s+(?:de\s+)?([A-Z][A-Za-z0-9()]*)/i
    );

    if (mm) {

      const r=molarMass(mm[1]);

      return {
        subject:"Química",
        title:"Massa molar",
        answer:r.total.toFixed(3)+" g/mol",
        steps:r.details.map(x =>
          `${x.element}: ${x.atomicMass} × ${x.quantity} = ${x.subtotal.toFixed(3)}`
        ).concat(
          "Massa molar total = "+r.total.toFixed(3)+" g/mol"
        )
      };
    }

    // Matemática: equações
    if (s.includes("=") && /[xX]/.test(s)) {

      const result=solveEquation(s);

      return {
        subject:"Matemática",
        title:"Resolução de equação",
        answer:"x = "+result,
        steps:[
          "Equação inicial: "+s,
          "Organizamos a equação.",
          "Aplicamos o motor algébrico.",
          "Resultado: x = "+result
        ]
      };
    }

    // Física: força
    if (/força/i.test(lower)) {

      const nums=s.match(/-?\d+(?:[.,]\d+)?/g);

      if(nums && nums.length>=2) {

        const r=physics("force",{
          mass:Number(nums[0].replace(",",".")),
          acceleration:Number(nums[1].replace(",","."))
        });

        return {
          subject:"Física",
          title:"Segunda lei de Newton",
          answer:r.value+" N",
          steps:[r.formula,...r.steps]
        };
      }
    }

    // Física: velocidade
    if (/velocidade/i.test(lower)) {

      const nums=s.match(/-?\d+(?:[.,]\d+)?/g);

      if(nums && nums.length>=2) {

        const r=physics("speed",{
          distance:Number(nums[0].replace(",",".")),
          time:Number(nums[1].replace(",","."))
        });

        return {
          subject:"Física",
          title:"Velocidade média",
          answer:r.value+" m/s",
          steps:[r.formula,...r.steps]
        };
      }
    }

    // Cálculo numérico
    if (/^[0-9+\-*/^().,%\s]+$/.test(s)) {

      const result=calculateMath(s.replace(/,/g,"."));

      return {
        subject:"Matemática",
        title:"Cálculo numérico",
        answer:String(result),
        steps:[
          "Expressão: "+s,
          "Aplicamos a prioridade das operações.",
          "Resultado: "+result
        ]
      };
    }

    throw Error(
      "Não consegui identificar automaticamente este exercício. Confirma o enunciado ou utiliza o módulo correspondente."
    );
  }

  return {
    parseFormula,
    molarMass,
    balanceEquation,
    solveEquation,
    derivative,
    integral,
    limit,
    calculateMath,
    physics,
    solveText,
    masses
  };

})();
