export interface Member {
  name: string;
  role: string;
  photo: string;
  bio: string[];
}

/** Musiciens du groupe (accueil et page Membres). */
export const MEMBERS: Member[] = [
  {
    name: "Fabrice",
    role: "Chant",
    photo: "images/membres/fabrice.jpg",
    bio: [
      "Je m’appelle Fabrice et je suis le chanteur du groupe Vasko. J’ai commencé la musique avec un groupe de camarades de lycée. Mon tout premier projet s’appelait VIGGEN, un groupe de reprises inspiré par des références du metal comme Manowar, Kreator, Megadeth ou encore Iron Maiden.",
      "Par la suite, j’ai créé avec d’autres amis le groupe Otherside, un projet de heavy metal aux influences marquées d’Iron Maiden, mais avec des textes chantés en français.",
      "Après une pause de quelques années, je suis revenu à la musique avec mes frères Gaëtan et Fred en fondant ALCANTARA, un groupe de compositions originales influencé par le hard rock mélodique dans l'esprit de Bon Jovi, Scorpions, Firehouse et Warrant. J'ai également fait partie du groupe AcoustikHard avec Christophe, un projet de reprises acoustiques à 2.",
      "En 2014, j’ai rejoint VASKO, marquant une nouvelle étape importante de mon parcours musical. Après une période de pause, le groupe a repris son activité fin 2023 avec les membres actuels. Une fois encore, la musique est devenue une véritable histoire de famille."
    ]
  },
  {
    name: "Fred",
    role: "Basse",
    photo: "images/membres/fred.jpg",
    bio: [
      "Baigné dans le hard rock depuis mes 15 ans, j'ai gratté la guitare jusqu'en 2005. Par la suite, j'ai rejoint le groupe ALCANTARA en tant que bassiste, de 2005 à 2011.",
      "S'en est suivi un cover de Motörhead, KILLMISTER, puis un tribute à Bon Jovi avec BEND JOVI.",
      "En 2014, je propose à mon entourage musical de monter un tribute à Vasco Rossi. Le groupe s'arrête en 2019, puis Pandorax prend le relais jusqu'en 2021.",
      "Fin 2023, je décide de reformer VASKO avec d'anciens membres et de nouveaux musiciens."
    ]
  },
  {
    name: "Christophe",
    role: "Guitare",
    photo: "images/membres/christophe.jpg",
    bio: [
      "Me concernant, j'ai commencé la musique par le piano, que j'ai pratiqué jusqu'à l'adolescence. Avec l'arrivée de l'époque new wave, le synthé s'est naturellement imposé. La guitare est venue plus tard, à partir de mes 18 ans, et est rapidement devenue mon instrument de prédilection.",
      "Depuis mes 16 ans, j’ai joué dans différents groupes, parmi lesquels Thunders, AcoustikHard, Pandorax et plus récemment OldBack. Depuis 2014, je fais également partie de l’aventure Vasko."
    ]
  },
  {
    name: "Lélyan",
    role: "Batterie",
    photo: "images/membres/lelyan.jpg",
    bio: [
      "Je suis Lélyan le batteur de VASKO. J'ai commencé la batterie à l'âge de 7 ans. J'ai fait des cours de batterie pendant 8 ans avant de rejoindre mon premier groupe PANDORAX en 2017, un groupe de reprises de rock et de métal.",
      "J'ai ensuite rejoint VASKO en 2024, où j'ai eu l'opportunité de jouer sur scène en famille. C'est une expérience incroyable de partager la musique avec mes proches et de faire partie de cette aventure musicale."
    ]
  }
];
