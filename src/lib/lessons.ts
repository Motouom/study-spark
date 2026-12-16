export const lessons = [
  {
    slug: "gce-o-level-maths-simultaneous-equations",
    description:
      "Turn two FCFA receipts into simultaneous equations. Solve by elimination, check both prices and try a second O Level maths question with a hidden solution.",
    intro:
      "At a stationery shop in Buea, two exercise books and three pens cost 1,350 FCFA. Three of the same books and two pens cost 1,650 FCFA. How much does one of each cost? Try writing both equations before reading on.",
    sections: [
      [
        "Translate the two receipts",
        "Let b be the price of one book and p the price of one pen, both in FCFA. The receipts give 2b + 3p = 1,350 and 3b + 2p = 1,650. Each coefficient counts items, so keep the prices in the same order on both lines.",
      ],
      [
        "Eliminate the pens",
        "Multiply the first equation by 2 and the second by 3. This gives 4b + 6p = 2,700 and 9b + 6p = 4,950. Subtract the first result from the second. The six pens cancel, leaving 5b = 2,250. One book costs 450 FCFA.",
        "Return to the first receipt. Two books cost 900 FCFA, leaving 450 FCFA for three pens. One pen costs 150 FCFA. The second receipt checks out because 3 × 450 + 2 × 150 = 1,650.",
      ],
      [
        "Spot a shortcut",
        "Adding the original equations gives 5b + 5p = 3,000. Divide by five to get b + p = 600. If a question asks only for the cost of a pair, you can stop here. If it asks for the individual prices, continue solving.",
      ],
    ],
    question:
      "At another shop, three books and one pen cost 1,400 FCFA. One book and two pens cost 800 FCFA. Find both prices.",
    answer:
      "Double the first receipt to get 6b + 2p = 2,800. Subtract b + 2p = 800 to get 5b = 2,000. A book costs 400 FCFA and a pen costs (800 − 400)/2 = 200 FCFA.",
  },
  {
    slug: "gce-o-level-physics-electricity",
    description:
      "Calculate equivalent resistance, current and voltage for two resistors. Compare series and parallel circuits and check your answer with a new example.",
    intro:
      "Two resistors of 6 Ω and 3 Ω are connected to an ideal 12 V supply. What happens to the total current when the arrangement changes from series to parallel? Start by predicting which arrangement offers more paths for charge.",
    sections: [
      [
        "Series circuit: follow the current",
        "There is only one path. Add the resistances to get 9 Ω. By Ohm’s law, I = V/R = 12/9 = 4/3 A. The same current flows through both resistors.",
        "Use the exact fraction to calculate each potential difference. The 6 Ω resistor has a drop of (4/3) × 6 = 8 V. The 3 Ω resistor has a drop of 4 V. Their sum matches the supply.",
      ],
      [
        "Parallel circuit: follow the voltage",
        "Each branch now has the full 12 V across it. The 6 Ω branch carries 2 A and the 3 Ω branch carries 4 A. The supply delivers 6 A in total. Equivalent resistance is 12/6 = 2 Ω.",
      ],
      [
        "Check before rounding",
        "The parallel resistance should be smaller than the smallest branch resistance. A result of 9 Ω means you added the resistances as if they were in series. If you obtained 0.5, you calculated 1/R and still need to take its reciprocal.",
      ],
    ],
    question:
      "Two identical 8 Ω resistors are connected in parallel across 12 V. What current does the supply deliver, and what happens if one branch opens?",
    answer:
      "Each branch carries 12/8 = 1.5 A, giving 3 A in total. With one branch open, the other still has 12 V across it, so the total falls to 1.5 A.",
  },
  {
    slug: "gce-a-level-maths-integration",
    description:
      "Learn when to split a definite integral at an intercept. Compare signed area and geometric area in two worked A Level calculus problems.",
    intro:
      "Find the area between y = x² − 4, the x-axis, x = 0 and x = 3. A single definite integral gives −3. The region has positive area, so what did that calculation measure?",
    sections: [
      [
        "Locate each change of sign",
        "Solve x² − 4 = 0. The roots are −2 and 2, but only 2 lies inside [0, 3]. At x = 0 the curve lies below the axis. At x = 3 it lies above. Split the region at x = 2.",
      ],
      [
        "Calculate the two contributions",
        "An antiderivative is F(x) = x³/3 − 4x. Differentiate it to recover x² − 4. Evaluate F(0) = 0, F(2) = −16/3 and F(3) = −3.",
        "From 0 to 2 the signed integral is −16/3. From 2 to 3 it is −3 − (−16/3) = 7/3. Add the magnitudes for a total area of 23/3 square units.",
      ],
      [
        "Read the command word",
        "If the task says evaluate the integral, keep the signs and report −3. If it asks for total area, reverse the negative contribution before adding. Taking the absolute value of the final integral would give 3 and lose the area cancelled in the sum.",
      ],
    ],
    question:
      "Find the area between y = 2x − 2 and the x-axis from x = 0 to x = 3. Check your result using two triangles.",
    answer:
      "The intercept is 1. With F(x) = x² − 2x, the two signed integrals are −1 and 4. The total area is 5 square units. The triangles have areas ½ × 1 × 2 = 1 and ½ × 2 × 4 = 4.",
  },
  {
    slug: "bepc-maths-pythagore",
    description:
      "Calcule une diagonale, vérifie un angle droit avec la réciproque de Pythagore et résous un exercice de troisième avec correction détaillée.",
    intro:
      "Une cour rectangulaire mesure 12 m de long et 9 m de large. Un élève traverse la cour en diagonale au lieu de longer deux côtés. Combien de mètres économise-t-il ?",
    sections: [
      [
        "Identifier le triangle rectangle",
        "Nomme A, B et C trois sommets consécutifs. Le triangle ABC est rectangle en B car les côtés du rectangle sont perpendiculaires. La diagonale AC est opposée à l’angle droit. C’est l’hypoténuse.",
      ],
      [
        "Calculer puis répondre à la question",
        "D’après le théorème de Pythagore, AC² = AB² + BC² = 12² + 9² = 225 m². Une longueur est positive, donc AC = √225 = 15 m.",
        "Le trajet le long des côtés mesure 12 + 9 = 21 m. L’élève économise donc 21 − 15 = 6 m. Une réponse de 15 m donnerait seulement la longueur de la diagonale.",
      ],
      [
        "Quand utiliser la réciproque ?",
        "Un autre triangle a pour côtés 7 cm, 24 cm et 25 cm. Pour savoir s’il est rectangle, compare le carré du plus grand côté à la somme des deux autres carrés. On obtient 625 et 49 + 576 = 625. La réciproque permet de conclure que l’angle opposé au côté de 25 cm est droit.",
      ],
    ],
    question:
      "Une échelle de 5 m repose contre un mur vertical sur un sol horizontal. Son pied est à 1,4 m du mur. À quelle hauteur arrive-t-elle ?",
    answer:
      "L’échelle est l’hypoténuse. La hauteur h vérifie h² = 5² − 1,4² = 23,04. Ainsi h = 4,8 m. La hauteur est bien inférieure à la longueur de l’échelle.",
  },
  {
    slug: "probatoire-maths-probabilites",
    description:
      "Construis un arbre pondéré pour deux tirages sans remise. Apprends à distinguer les ordres possibles et à vérifier le résultat par complémentarité.",
    intro:
      "Un sac contient trois jetons rouges et deux jetons bleus, tous indiscernables au toucher. On tire au hasard deux jetons successivement sans remettre le premier. Quelle est la probabilité d’obtenir deux couleurs différentes ?",
    sections: [
      [
        "Construire les branches",
        "Au premier tirage, P(R) = 3/5 et P(B) = 2/5. Après un rouge, il reste deux rouges et deux bleus. Après un bleu, il reste trois rouges et un bleu. Dans les deux cas, le second dénominateur vaut 4.",
      ],
      [
        "Compter les deux ordres",
        "Rouge puis bleu donne (3/5) × (2/4) = 6/20. Bleu puis rouge donne (2/5) × (3/4) = 6/20. Ces chemins sont incompatibles. On ajoute leurs probabilités pour obtenir 12/20 = 3/5.",
        "La réponse 6/20 conviendrait à une consigne imposant le rouge en premier. Ici, le texte laisse les deux ordres possibles.",
      ],
      [
        "Vérifier avec l’événement contraire",
        "Deux rouges ont pour probabilité (3/5) × (2/4) = 6/20. Deux bleus donnent (2/5) × (1/4) = 2/20. On retrouve 1 − 8/20 = 3/5 pour les couleurs différentes.",
      ],
    ],
    question:
      "On reprend le même sac et on remet cette fois le premier jeton avant le deuxième tirage. Quelle est la probabilité d’obtenir deux couleurs différentes ?",
    answer:
      "La composition du sac reste identique. Les deux ordres donnent (3/5) × (2/5) + (2/5) × (3/5) = 12/25. La remise explique pourquoi le dénominateur reste égal à 5.",
  },
  {
    slug: "bac-d-maths-logarithme-neperien",
    description:
      "Résous une équation avec ln en terminale D. Détermine le domaine, regroupe les logarithmes et écarte les solutions interdites.",
    intro:
      "Résous dans ℝ l’équation ln(x − 1) + ln(x + 1) = ln 8. Le calcul algébrique donne deux candidats. Pour savoir lesquels conserver, commence par les conditions d’existence.",
    sections: [
      [
        "Déterminer le domaine",
        "Il faut simultanément x − 1 > 0 et x + 1 > 0. La première condition donne x > 1 et la seconde x > −1. Leur intersection est ]1 ; +∞[. Garde cette condition visible sur ta copie.",
      ],
      [
        "Regrouper les logarithmes",
        "Pour deux réels strictement positifs a et b, ln a + ln b = ln(ab). Sur le domaine obtenu, le membre de gauche devient ln((x − 1)(x + 1)) = ln(x² − 1).",
        "La fonction ln est strictement croissante sur ]0 ; +∞[. L’égalité des logarithmes entraîne donc x² − 1 = 8. Il vient x² = 9, puis x = −3 ou x = 3.",
      ],
      [
        "Contrôler les candidats",
        "La valeur −3 rend les deux arguments initiaux négatifs. Même si leur produit vaut 8, les logarithmes de départ ne sont pas définis. Pour x = 3, on obtient ln 2 + ln 4 = ln 8. La seule solution est 3.",
      ],
    ],
    question: "Résous ln(x + 2) − ln x = ln 3. Pourquoi faut-il ici utiliser un quotient ?",
    answer:
      "Le domaine est x > 0. La différence des logarithmes donne ln((x + 2)/x). On résout (x + 2)/x = 3, donc x + 2 = 3x et x = 1. La vérification donne ln 3 − ln 1 = ln 3.",
  },
];
