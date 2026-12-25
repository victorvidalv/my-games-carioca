// Quién es cada rival en los modos que no son la Clásica: otra persona, con otro nombre, otro color y otra imagen
// (img/characters/<modo>/<id>.webp y <id>-head.webp). Conserva el oficio del personaje de base, porque el id manda
// en lo demás: cómo juega (js/ai/styles.js), lo que dice por su oficio (js/talk/voices/base.js) y qué estrellas se le ganan.
// Los nombres son ingleses y no se repiten en ningún modo.
export const SKINS = {
  // Copa: a bordo de un transatlántico de los años veinte.
  torneo: {
    vincent: { name: 'Evelyn', color: '#a5794a' },    // detective con lupa
    scarlett: { name: 'Edmund', color: '#8a93a8' },   // caballero de sombrero de copa
    winston: { name: 'Margaret', color: '#9a83b5' },  // gran dama con impertinentes
    ruby: { name: 'Hattie', color: '#b8566b' },       // bailarina de charlestón
    charlie: { name: 'Toby', color: '#5f8fb0' },      // botones del hotel
    vivian: { name: 'Helen', color: '#4f6fa0' },      // oficial del barco
    damian: { name: 'Julian', color: '#8f5a4a' },     // maestro de esgrima
    naomi: { name: 'Pearl', color: '#c08a7a' },       // jugadora impenetrable
    rusty: { name: 'Walter', color: '#5c8f86' },      // director de la orquesta
    morgan: { name: 'Beatrice', color: '#5f9a7c' },   // vidente de sombrero con pluma
    marcus: { name: 'Frank', color: '#7a8a92' },      // fogonero y boxeador
    ginger: { name: 'Desmond', color: '#a65a5f' },    // maître de guantes blancos
    grace: { name: 'George', color: '#6a9a58' },      // crupier de visera verde
    audrey: { name: 'Simon', color: '#8d8064' },      // espía
    daisy: { name: 'Kitty', color: '#5a9cc0' },       // tenista
    johnny: { name: 'Billie', color: '#c07a45' },     // corredora de motos
    arthur: { name: 'Edith', color: '#77855a' },      // arqueóloga
    oliver: { name: 'Theo', color: '#7d74b0' },       // matemático de lentes
  },
  // Copa invertida: una noche de circo.
  invertido: {
    vincent: { name: 'Albert', color: '#b8893f' },    // vigilante nocturno
    scarlett: { name: 'Victoria', color: '#8a7fc0' }, // estrella del trapecio
    winston: { name: 'Reginald', color: '#b59a4e' },  // maestro de ceremonias
    ruby: { name: 'Amber', color: '#7a5a9a' },        // bailarina de fuego
    charlie: { name: 'Bobby', color: '#5a93b5' },     // payaso
    vivian: { name: 'Claire', color: '#b05f6d' },     // equilibrista
    damian: { name: 'Silas', color: '#5f8a6a' },      // lanzador de cuchillos
    naomi: { name: 'Molly', color: '#c0685a' },       // mimo
    rusty: { name: 'Humphrey', color: '#c49a45' },    // hombre orquesta
    morgan: { name: 'Stella', color: '#9a86c4' },     // adivina de las estrellas
    marcus: { name: 'Bruce', color: '#7f8c70' },      // forzudo
    ginger: { name: 'Edgar', color: '#8a63a8' },      // mago de guantes blancos
    grace: { name: 'Dorothy', color: '#cf8f9a' },     // boletera
    audrey: { name: 'Robin', color: '#c28a55' },      // arlequín con antifaz
    daisy: { name: 'Penny', color: '#4f9a96' },       // bufona
    johnny: { name: 'Jack', color: '#5577a5' },       // motociclista del globo de la muerte
    arthur: { name: 'Martha', color: '#6f8f7a' },     // cuentacuentos
    oliver: { name: 'Wilbur', color: '#7aa0b8' },     // cuidador de animales
  },
  // Torneo: duelistas de todas las tierras y épocas.
  eliminatoria: {
    vincent: { name: 'Jessie', color: '#6f8fa5' },    // cazarrecompensas
    scarlett: { name: 'William', color: '#b57a55' },  // mosquetero
    winston: { name: 'Harold', color: '#a5695f' },    // viejo maestro
    ruby: { name: 'Bonnie', color: '#3f8f95' },       // capitana pirata
    charlie: { name: 'Percy', color: '#6f9a5f' },     // escudero
    vivian: { name: 'Sophia', color: '#b5605a' },     // reina del Nilo
    damian: { name: 'Alice', color: '#7f8fb8' },      // samurái
    naomi: { name: 'Adam', color: '#c79a5c' },        // jinete del desierto
    rusty: { name: 'Dylan', color: '#4a9aa8' },       // guerrero de las islas
    morgan: { name: 'Hazel', color: '#a87fb0' },      // bruja del bosque
    marcus: { name: 'Richard', color: '#5f7f9a' },    // vikingo
    ginger: { name: 'Sebastian', color: '#8f4f5f' },  // vampiro
    grace: { name: 'Eleanor', color: '#c2a050' },     // reina
    audrey: { name: 'Ethan', color: '#a08a5a' },      // arquero encapuchado
    daisy: { name: 'Lily', color: '#6a9f8a' },        // campeona de kung-fu
    johnny: { name: 'Zoe', color: '#7a62b0' },        // piloto del futuro
    arthur: { name: 'Sylvia', color: '#5a80b0' },     // filósofa
    oliver: { name: 'Leonard', color: '#74a07f' },    // inventor
  },
};
