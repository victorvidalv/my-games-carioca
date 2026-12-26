// Quién es cada rival en los modos que no son la Clásica: otra persona, con otro nombre, otro color, otra imagen
// (img/characters/<modo>/<id>.webp y <id>-head.webp) y su propia forma de jugar (plays: uno de los estilos de js/ai/styles.js, el que calza con
// cómo habla). Conserva el oficio del personaje de base, porque el id manda en lo demás: lo que dice por su oficio (js/talk/voices/base.js) y
// qué estrellas se le ganan. En cada modo están los diez estilos, y los seis que se conocen primero (unlocks.js) juegan distinto entre sí.
// Los nombres son ingleses y no se repiten en ningún modo.
export const SKINS = {
  // Copa: a bordo de un transatlántico de los años veinte.
  torneo: {
    vincent: { name: 'Evelyn', color: '#a5794a', plays: 'bloquea' },    // detective con lupa
    scarlett: { name: 'Edmund', color: '#8a93a8', plays: 'aligera' },   // caballero de sombrero de copa
    winston: { name: 'Margaret', color: '#9a83b5', plays: 'espera' },   // gran dama con impertinentes
    ruby: { name: 'Hattie', color: '#b8566b', plays: 'corre' },         // bailarina de charlestón
    charlie: { name: 'Toby', color: '#5f8fb0', plays: 'improvisa' },    // botones del hotel
    vivian: { name: 'Helen', color: '#4f6fa0', plays: 'calcula' },      // oficial del barco
    damian: { name: 'Julian', color: '#8f5a4a', plays: 'remata' },      // maestro de esgrima
    naomi: { name: 'Pearl', color: '#c08a7a', plays: 'disimula' },      // jugadora impenetrable
    rusty: { name: 'Walter', color: '#5c8f86', plays: 'espera' },       // director de la orquesta
    morgan: { name: 'Beatrice', color: '#5f9a7c', plays: 'improvisa' }, // vidente de sombrero con pluma
    marcus: { name: 'Frank', color: '#7a8a92', plays: 'bloquea' },      // fogonero y boxeador
    ginger: { name: 'Desmond', color: '#a65a5f', plays: 'remata' },     // maître de guantes blancos
    grace: { name: 'George', color: '#6a9a58', plays: 'arriesga' },     // crupier de visera verde
    audrey: { name: 'Simon', color: '#8d8064', plays: 'disimula' },     // espía
    daisy: { name: 'Kitty', color: '#5a9cc0', plays: 'arriesga' },      // tenista
    johnny: { name: 'Billie', color: '#c07a45', plays: 'corre' },       // corredora de motos
    arthur: { name: 'Edith', color: '#77855a', plays: 'curiosea' },     // arqueóloga
    oliver: { name: 'Theo', color: '#7d74b0', plays: 'calcula' },       // matemático de lentes
  },
  // Copa invertida: una noche de circo.
  invertido: {
    vincent: { name: 'Albert', color: '#b8893f', plays: 'bloquea' },     // vigilante nocturno
    scarlett: { name: 'Victoria', color: '#8a7fc0', plays: 'arriesga' }, // estrella del trapecio
    winston: { name: 'Reginald', color: '#b59a4e', plays: 'espera' },    // maestro de ceremonias
    ruby: { name: 'Amber', color: '#7a5a9a', plays: 'corre' },           // bailarina de fuego
    charlie: { name: 'Bobby', color: '#5a93b5', plays: 'improvisa' },    // payaso
    vivian: { name: 'Claire', color: '#b05f6d', plays: 'aligera' },      // equilibrista
    damian: { name: 'Silas', color: '#5f8a6a', plays: 'remata' },        // lanzador de cuchillos
    naomi: { name: 'Molly', color: '#c0685a', plays: 'disimula' },       // mimo
    rusty: { name: 'Humphrey', color: '#c49a45', plays: 'curiosea' },    // hombre orquesta
    morgan: { name: 'Stella', color: '#9a86c4', plays: 'calcula' },      // adivina de las estrellas
    marcus: { name: 'Bruce', color: '#7f8c70', plays: 'arriesga' },      // forzudo
    ginger: { name: 'Edgar', color: '#8a63a8', plays: 'disimula' },      // mago de guantes blancos
    grace: { name: 'Dorothy', color: '#cf8f9a', plays: 'calcula' },      // boletera
    audrey: { name: 'Robin', color: '#c28a55', plays: 'improvisa' },     // arlequín con antifaz
    daisy: { name: 'Penny', color: '#4f9a96', plays: 'aligera' },        // bufona
    johnny: { name: 'Jack', color: '#5577a5', plays: 'corre' },          // motociclista del globo de la muerte
    arthur: { name: 'Martha', color: '#6f8f7a', plays: 'bloquea' },      // cuentacuentos
    oliver: { name: 'Wilbur', color: '#7aa0b8', plays: 'curiosea' },     // cuidador de animales
  },
  // Torneo: duelistas de todas las tierras y épocas.
  eliminatoria: {
    vincent: { name: 'Jessie', color: '#6f8fa5', plays: 'bloquea' },    // cazarrecompensas
    scarlett: { name: 'William', color: '#b57a55', plays: 'arriesga' }, // mosquetero
    winston: { name: 'Harold', color: '#a5695f', plays: 'espera' },     // viejo maestro
    ruby: { name: 'Bonnie', color: '#3f8f95', plays: 'corre' },         // capitana pirata
    charlie: { name: 'Percy', color: '#6f9a5f', plays: 'improvisa' },   // escudero
    vivian: { name: 'Sophia', color: '#b5605a', plays: 'calcula' },     // reina del Nilo
    damian: { name: 'Alice', color: '#7f8fb8', plays: 'remata' },       // samurái
    naomi: { name: 'Adam', color: '#c79a5c', plays: 'disimula' },       // jinete del desierto
    rusty: { name: 'Dylan', color: '#4a9aa8', plays: 'aligera' },       // guerrero de las islas
    morgan: { name: 'Hazel', color: '#a87fb0', plays: 'curiosea' },     // bruja del bosque
    marcus: { name: 'Richard', color: '#5f7f9a', plays: 'arriesga' },   // vikingo
    ginger: { name: 'Sebastian', color: '#8f4f5f', plays: 'espera' },   // vampiro
    grace: { name: 'Eleanor', color: '#c2a050', plays: 'bloquea' },     // reina
    audrey: { name: 'Ethan', color: '#a08a5a', plays: 'disimula' },     // arquero encapuchado
    daisy: { name: 'Lily', color: '#6a9f8a', plays: 'improvisa' },      // campeona de kung-fu
    johnny: { name: 'Zoe', color: '#7a62b0', plays: 'corre' },          // piloto del futuro
    arthur: { name: 'Sylvia', color: '#5a80b0', plays: 'calcula' },     // filósofa
    oliver: { name: 'Leonard', color: '#74a07f', plays: 'curiosea' },   // inventor
  },
};

// Invitados: los que existen en un solo modo, además de los 18. No están en CHARACTERS, así que en los otros modos no aparecen, no se
// descubren ni dan estrellas. Para sumar a alguien basta con ponerlo aquí, con sus dos imágenes en img/characters/<modo> (también en sw.js) y su voz.
export const INVITED = {
  // Torneo: los rivales salen al azar, y con doce más son treinta.
  eliminatoria: {
    gordon: { name: 'Gordon', color: '#b5673f', plays: 'arriesga' },    // gladiador
    abigail: { name: 'Abigail', color: '#5f74b0', plays: 'bloquea' },   // generala
    hubert: { name: 'Hubert', color: '#5f9fc0', plays: 'corre' },       // kan de las estepas
    heather: { name: 'Heather', color: '#c47a45', plays: 'improvisa' }, // guerrera de las tierras altas
    stanley: { name: 'Stanley', color: '#3f9f9f', plays: 'remata' },    // luchador enmascarado
    cedric: { name: 'Cedric', color: '#5f8f6f', plays: 'calcula' },     // autómata de cuerda
    ivy: { name: 'Ivy', color: '#b0935a', plays: 'curiosea' },          // cazadora de las cavernas
    bernard: { name: 'Bernard', color: '#a07a5f', plays: 'aligera' },   // fraile
    megan: { name: 'Megan', color: '#9a85c8', plays: 'remata' },        // campeona de videojuegos
    norman: { name: 'Norman', color: '#8a9aa8', plays: 'aligera' },     // astronauta
    raymond: { name: 'Raymond', color: '#c98f3f', plays: 'espera' },    // hijo del Sol
    natalie: { name: 'Natalie', color: '#4f8a88', plays: 'disimula' },  // jinete de la estepa
  },
  // Tour mundial: con catorce más son 32, y en sus quince fechas nadie se repite.
  invertido: {
    harriet: { name: 'Harriet', color: '#b5774a', plays: 'remata' },    // domadora
    chester: { name: 'Chester', color: '#a35a5a', plays: 'corre' },     // hombre bala
    muriel: { name: 'Muriel', color: '#6a9f7a', plays: 'aligera' },       // zancuda
    oscar: { name: 'Oscar', color: '#7a6fa8', plays: 'disimula' },      // ventrílocuo con su muñeco
    cordelia: { name: 'Cordelia', color: '#a84f6f', plays: 'arriesga' }, // tragasables
    felix: { name: 'Felix', color: '#4f8fb0', plays: 'calcula' },       // el que arma la carpa: planos y nudos
    agnes: { name: 'Agnes', color: '#cf8f7a', plays: 'curiosea' },      // vendedora de algodón de azúcar
    rupert: { name: 'Rupert', color: '#8f8a55', plays: 'calcula' },     // director de pulgas amaestradas
    daphne: { name: 'Daphne', color: '#4f9fa0', plays: 'disimula' },    // contorsionista vestida de sirena
    mortimer: { name: 'Mortimer', color: '#7f7a8a', plays: 'espera' },  // sastre del circo
    winifred: { name: 'Winifred', color: '#a8705a', plays: 'bloquea' }, // mujer barbuda
    barnaby: { name: 'Barnaby', color: '#5f8fa5', plays: 'improvisa' }, // malabarista
    lottie: { name: 'Lottie', color: '#c07f9f', plays: 'remata' },      // acróbata a caballo
    clifford: { name: 'Clifford', color: '#b59a5f', plays: 'espera' },  // faquir
  },
};
