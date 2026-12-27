// Quién es cada rival en los modos que no son Individual: otra persona, con otro nombre, otro color, otra imagen
// (img/characters/<modo>/<id>.webp y <id>-head.webp) y su propia forma de jugar (plays: uno de los estilos de js/ai/styles.js, el que calza con
// cómo habla). Conserva el oficio del personaje de base, porque el id manda en lo demás: lo que dice por su oficio (js/people/voices/base.js) y
// qué estrellas se le ganan. En cada modo están los diez estilos, y los seis que se conocen primero (unlocks.js) juegan distinto entre sí.
// Los nombres son ingleses y no se repiten en ningún modo.
import { ONLINE, PAIRS, TOUR, TOURNAMENT } from '../engine/names.js';
export const SKINS = {
  // Parejas (Copa, hasta la 1.71): a bordo de un transatlántico de los años veinte.
  [PAIRS]: {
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
  [TOUR]: {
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
  [TOURNAMENT]: {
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

// Invitados: los que existen en un solo modo, además de los 18. No están en CHARACTERS, así que en los otros modos no aparecen. Tampoco
// dan estrellas ni hay que descubrirlos, salvo en Online, donde no hay nadie más (APART). Para sumar a alguien basta con ponerlo aquí, con sus dos imágenes en img/characters/<modo> (también en sw.js) y su voz.
// Los que traen about, su oficio, se abren jugando: cuánto pide cada uno está en guests.js.
export const INVITED = {
  // Torneo: los rivales salen al azar, y con doce más son treinta de partida. Los seis últimos se abren jugando.
  [TOURNAMENT]: {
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
    // Se abren jugando torneos (guests.js).
    paige: { name: 'Paige', color: '#8fa8c4', plays: 'disimula', about: 'Ninja' },
    morris: { name: 'Morris', color: '#4a93a5', plays: 'espera', about: 'Buzo de escafandra' },
    mortimer: { name: 'Mortimer', color: '#b5764a', plays: 'bloquea', about: 'Médico de la peste' },
    agatha: { name: 'Agatha', color: '#c98a72', plays: 'remata', about: 'Medusa' },
    angus: { name: 'Angus', color: '#94a35c', plays: 'corre', about: 'Minotauro' },
    winifred: { name: 'Winifred', color: '#9068b5', plays: 'curiosea', about: 'Embajadora de otra galaxia' },
  },
  // Tour mundial: gente de otras ciudades y oficios, además de los 18 del circo.
  [TOUR]: {
    rupert: { name: 'Rupert', color: '#cc7a68', plays: 'espera' }, // surfista de olas gigantes
    florence: { name: 'Florence', color: '#5fa88c', plays: 'calcula' }, // cirujana
    maxwell: { name: 'Maxwell', color: '#8aa83f', plays: 'corre' }, // guitarrista punk
    constance: { name: 'Constance', color: '#8488a4', plays: 'espera' }, // jueza
    clive: { name: 'Clive', color: '#a8794c', plays: 'curiosea' }, // taxista nocturno
    phoebe: { name: 'Phoebe', color: '#cf6796', plays: 'improvisa' }, // muralista
    barnaby: { name: 'Barnaby', color: '#c79d6a', plays: 'aligera' }, // panadero
    cordelia: { name: 'Cordelia', color: '#d092a0', plays: 'remata' }, // primera bailarina
    nigel: { name: 'Nigel', color: '#d57f3e', plays: 'arriesga' }, // rey de la música disco
    priscilla: { name: 'Priscilla', color: '#9b9ba8', plays: 'remata' }, // editora de moda
    duncan: { name: 'Duncan', color: '#c99b36', plays: 'disimula' }, // pescador de altura
    josephine: { name: 'Josephine', color: '#8c69b6', plays: 'curiosea' }, // florista
    wesley: { name: 'Wesley', color: '#7fa23c', plays: 'bloquea' }, // arquero
    matilda: { name: 'Matilda', color: '#c9584a', plays: 'calcula' }, // alpinista
    // Se abren jugando fechas (guests.js).
    ernest: { name: 'Ernest', color: '#cf9d4f', plays: 'aligera', about: 'Cartero' },
    melissa: { name: 'Melissa', color: '#6fa0b8', plays: 'bloquea', about: 'Apicultora' },
    archibald: { name: 'Archibald', color: '#86a077', plays: 'disimula', about: 'Guardia de palacio' },
    kelly: { name: 'Kelly', color: '#4b86ad', plays: 'corre', about: 'Piloto de carreras' },
    rodney: { name: 'Rodney', color: '#9280b8', plays: 'improvisa', about: 'Director de cine' },
    octavia: { name: 'Octavia', color: '#c9788c', plays: 'arriesga', about: 'Cantante de ópera' },
  },
  // Online: la gente de la cuadra, que saca una mesa plegable a la vereda.
  [ONLINE]: {
    howard: { name: 'Howard', color: '#c9973a', plays: 'aligera' },     // cocinero de carrito
    roxanne: { name: 'Roxanne', color: '#c2683c', plays: 'arriesga' },  // patinadora de skate
    trevor: { name: 'Trevor', color: '#5474c4', plays: 'improvisa' },   // bailarín de break
    gloria: { name: 'Gloria', color: '#a566b8', plays: 'remata' },      // DJ de fiestas de barrio
    kenneth: { name: 'Kenneth', color: '#4f9468', plays: 'bloquea' },   // basquetbolista de cancha abierta
    tabitha: { name: 'Tabitha', color: '#9c8bc6', plays: 'espera' },    // coleccionista de zapatillas
    warren: { name: 'Warren', color: '#3f9a9c', plays: 'corre' },       // mensajero en bicicleta
    meredith: { name: 'Meredith', color: '#9d6470', plays: 'curiosea' },// fotógrafa callejera
    chester: { name: 'Chester', color: '#c7a13a', plays: 'improvisa' }, // rapero de improvisación
    lorraine: { name: 'Lorraine', color: '#d97b78', plays: 'disimula' },// reina de los patines
    douglas: { name: 'Douglas', color: '#a08a68', plays: 'calcula' },   // ajedrecista de plaza
    imogen: { name: 'Imogen', color: '#5a9ecb', plays: 'arriesga' },    // diseñadora de moda urbana
    philip: { name: 'Philip', color: '#8fae3e', plays: 'aligera' },     // baterista de tarros
    wendy: { name: 'Wendy', color: '#c65054', plays: 'corre' },         // campeona de salto de cuerda
    spencer: { name: 'Spencer', color: '#a05260', plays: 'curiosea' },  // barbero del barrio
    amelia: { name: 'Amelia', color: '#72916a', plays: 'calcula' },     // deportista de parkour
    harriet: { name: 'Harriet', color: '#4fb595', plays: 'bloquea' },   // paseadora de perros
    graham: { name: 'Graham', color: '#73879c', plays: 'espera' },      // saxofonista del metro
  },
};
/** De visita: se sientan sólo algunos días (js/tessa/visit.js) y sólo de pareja. No cuentan entre los personajes de su modo: ni estrellas, ni descubrirlos, ni sorteos. */
export const VISITORS = { [PAIRS]: { tessa: { name: 'Tessa', color: '#e8703f', plays: 'improvisa' } } };
/** Los elencos que no son de ningún modo de SCORING: ahí todos son invitados, y las estrellas se les ganan a ellos. */
export const APART = Object.keys(INVITED).filter((id) => !Object.hasOwn(SKINS, id));
