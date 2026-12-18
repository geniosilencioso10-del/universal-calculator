
"use strict";

window.UC = (() => {

  const masses = {
    H:1.008, He:4.0026, Li:6.94, Be:9.0122,
    B:10.81, C:12.011, N:14.007, O:15.999,
    F:18.998, Ne:20.18, Na:22.990, Mg:24.305,
    Al:26.982, Si:28.085, P:30.974, S:32.06,
    Cl:35.45, Ar:39.948, K:39.098, Ca:40.078,
    Cr:51.996, Mn:54.938, Fe:55.845, Co:58.933,
    Ni:58.693, Cu:63.546, Zn:65.38, Br:79.904,
    Ag:107.868, I:126.904, Ba:137.327,
    Au:196.967, Hg:200.592, Pb:207.2
  };

  function parseFormula(formula) {
    const s = formula.replace(/\s/g, "");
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

          if (tokens[i++] !== ")") {
            throw Error("Parênteses inválidos.");
          }

          const multiplier =
            /^\d+$/.test(tokens[i] || "") ? +tokens[i++] : 1;

          Object.keys(inner).forEach(el => {
            out[el] = (out[el] || 0) + inner[el] * multiplier;
          });

        } else {
          const el = tokens[i++];

          if (!(el in masses)) {
            throw Error("Elemento não suportado: " + el);
          }

          const n = /^\d+$/.test(tokens[i] || "") ? +tokens[i++] : 1;
          out[el] = (out[el] || 0) + n;
        }
      }

      return out;
    }

    const result = group();

    if (i !== tokens.length) {
      throw Error("Parênteses incompletos.");
    }

    return result;
  }

  function molarMass(formula) {
    const composition = parseFormula(formula);

    const details = Object.entries(composition).map(([el,n]) => ({
      element: el,
      quantity: n,
      atomicMass: masses[el],
      subtotal: masses[el] * n
    }));

    return {
      formula,
      details,
      total: details.reduce((s,x) => s + x.subtotal, 0)
    };
  }

  function balanceEquation(raw) {
    const sides = raw.replace(/→|=/g, "->").split("->");

    if (sides.length !== 2) {
      throw Error("Formato: reagentes -> produtos.");
    }

    const left = sides[0].split("+").map(x => x.trim()).filter(Boolean);
    const right = sides[1].split("+").map(x => x.trim()).filter(Boolean);
    const all = [...left, ...right];

    if (all.length < 2 || all.length > 5) {
      throw Error("Usa entre 2 e 5 substâncias.");
    }

    const formulas = all.map(parseFormula);
    const elements = [...new Set(formulas.flatMap(x => Object.keys(x)))];
    const c = Array(all.length).fill(1);
    let answer = null;

    function gcd(a,b) {
      while (b) [a,b] = [b,a%b];
      return a;
    }

    function valid() {
      return elements.every(el => {
        let l = 0, r = 0;

        left.forEach((_,i) => l += (formulas[i][el] || 0) * c[i]);

        right.forEach((_,i) => {
          const j = left.length + i;
          r += (formulas[j][el] || 0) * c[j];
        });

        return l === r;
      });
    }

    function search(pos) {
      if (answer) return;

      if (pos === c.length) {
        if (valid()) {
          const g = c.reduce(gcd);
          answer = c.map(x => x/g);
        }
        return;
      }

      for (let n = 1; n <= 10; n++) {
        c[pos] = n;
        search(pos+1);
        if (answer) return;
      }
    }

    search(0);

    if (!answer) {
      throw Error("Não foi encontrado um balanceamento simples.");
    }

    function format(arr,offset) {
      return arr.map((x,i) =>
        (answer[offset+i] === 1 ? "" : answer[offset+i]) + x
      ).join(" + ");
    }

    return format(left,0) + " → " + format(right,left.length);
  }

  function solveEquation(equation) {
    if (!window.nerdamer) throw Error("Motor algébrico indisponível.");

    const parts = equation.split("=");

    if (parts.length !== 2) throw Error("Equação inválida.");

    return nerdamer(
      "solve((" + parts[0] + ")-(" + parts[1] + "),x)"
    ).toString();
  }

  function derivative(expr) {
    return nerdamer("diff(" + expr + ",x)").toString();
  }

  function integral(expr) {
    return nerdamer("integrate(" + expr + ",x)").toString();
  }

  function limit(expr, point) {
    return nerdamer("limit(" + expr + ",x," + point + ")").toString();
  }

  function calculateMath(expression) {
    if (!window.math) throw Error("Math.js indisponível.");

    return math.evaluate(expression);
  }

  function physics(type,v) {
    const n = k => {
      const x = Number(v[k]);
      if (!Number.isFinite(x)) throw Error("Valor inválido: " + k);
      return x;
    };

    switch(type) {
      case "force": {
        const m=n("mass"), a=n("acceleration");
        return {value:m*a,unit:"N",formula:"F = m × a",
          steps:[`F = ${m} × ${a}`,`F = ${m*a} N`]};
      }
      case "speed": {
        const d=n("distance"),t=n("time");
        if(t===0) throw Error("O tempo não pode ser zero.");
        return {value:d/t,unit:"m/s",formula:"v = d / t",
          steps:[`v = ${d} / ${t}`,`v = ${d/t} m/s`]};
      }
      case "weight": {
        const m=n("mass"),g=v.gravity===undefined?9.81:n("gravity");
        return {value:m*g,unit:"N",formula:"P = m × g",
          steps:[`P = ${m} × ${g}`,`P = ${m*g} N`]};
      }
      case "kinetic": {
        const m=n("mass"),speed=n("velocity");
        const e=.5*m*speed**2;
        return {value:e,unit:"J",formula:"Ec = ½mv²",
          steps:[`Ec = ½ × ${m} × ${speed}²`,`Ec = ${e} J`]};
      }
      case "ohm": {
        const u=n("voltage"),r=n("resistance");
        if(r===0) throw Error("Resistência não pode ser zero.");
        return {value:u/r,unit:"A",formula:"I = U / R",
          steps:[`I = ${u} / ${r}`,`I = ${u/r} A`]};
      }
      default: throw Error("Cálculo físico desconhecido.");
    }
  }

  function solveText(text) {
    const s = String(text).trim();
    const lower = s.toLowerCase();

    if (!s) throw Error("Introduz um exercício.");

    if (s.includes("->") || s.includes("→")) {
      const result = balanceEquation(s);
      return {
        subject:"Química",
        title:"Balanceamento químico",
        answer:result,
        steps:[
          "Identificamos os reagentes e produtos.",
          "Contamos os átomos de cada elemento.",
          "Ajustamos os coeficientes.",
          "Equação final: " + result
        ]
      };
    }

    const mm = s.match(/massa molar\s+(?:de\s+)?([A-Z][A-Za-z0-9()]*)/i);

    if (mm) {
      const r = molarMass(mm[1]);
      return {
        subject:"Química",
        title:"Massa molar",
        answer:r.total.toFixed(3)+" g/mol",
        steps:r.details.map(x =>
          `${x.element}: ${x.atomicMass} × ${x.quantity} = ${x.subtotal.toFixed(3)}`
        ).concat("Massa molar total = "+r.total.toFixed(3)+" g/mol")
      };
    }

    if (s.includes("=") && /[xX]/.test(s)) {
      const r=solveEquation(s);
      return {
        subject:"Matemática",
        title:"Equação algébrica",
        answer:"x = "+r,
        steps:[
          "Equação original: "+s,
          "Organizamos a expressão.",
          "Resolvemos em ordem a x.",
          "Resultado: x = "+r
        ]
      };
    }

    if (/^(?:[0-9+\-*/^().,%\s]+)$/.test(s)) {
      const r=calculateMath(s.replace(/,/g,"."));
      return {
        subject:"Matemática",
        title:"Cálculo numérico",
        answer:String(r),
        steps:[
          "Expressão: "+s,
          "Aplicamos a prioridade das operações.",
          "Resultado: "+r
        ]
      };
    }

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

    throw Error("Este tipo de exercício ainda não é reconhecido automaticamente. Verifica o enunciado ou usa os módulos específicos.");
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
    solveText
  };

})();
