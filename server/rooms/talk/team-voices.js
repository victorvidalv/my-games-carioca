// Lo que cada personaje de la calle dice sólo cuando se juega por equipos (las escenas, en team.js). Se suma a sus frases de siempre (voices.js), con las mismas reglas.
// {tu} es aquí su compañero de equipo; en palWon, {otro} es su compañero y no se le habla a él.
export const TEAM_LINES = {
  howard: {
    helloMate: ['{tu}, hoy cocinamos a medias', '{tu} pica y yo revuelvo. ¡Vamos!'], helloTeams: ['Dos cocinas, una sola olla'],
    mateDown: ['¡Eso, {tu}! Ese plato es de los dos', '¡Así se atiende, {tu}!'], mateOne: ['Dale, {tu}, que se enfría'], mateWon: ['¡Mesa servida, {tu}! ¡Buen equipo!', '¡{tu} cerró la cocina por los dos!'],
    iWonMate: ['¡Va con dos cucharas, {tu}!'], palWon: ['{otro} cocina, yo pongo la mesa'], ourLead: ['{tu}, nos está quedando rico'],
  },
  roxanne: {
    helloMate: ['¡{tu}, tú y yo! ¡A la rampa!', '¡Con {tu} me tiro de cualquiera!'], helloTeams: ['¡Dos contra dos! ¡Qué buena plaza!'],
    mateDown: ['¡Bien, {tu}! ¡Ya abriste la rampa!', '¡Vas tú, {tu}, y yo te sigo!'], mateOne: ['¡Suéltate, {tu}, que ya llegas!'], mateWon: ['¡{tu}! ¡Ese truco fue de los dos!', '¡Choca los codos, {tu}!'],
    iWonMate: ['¡Te lo dedico, {tu}! ¡Somos equipo!'], palWon: ['¡{otro} patina conmigo! ¡Qué suerte!'], ourLead: ['¡Vamos arriba, {tu}! ¡No frenes!'],
  },
  trevor: {
    helloMate: ['{tu}, hoy bailamos sincronizados', 'Sígueme el paso, {tu}. O yo a ti'], helloTeams: ['Batalla de parejas. ¡Mi favorita!'],
    mateDown: ['¡Esa es mi pareja de baile, {tu}!', '¡{tu} entró por los dos!'], mateOne: ['¡Remata tú, {tu}, yo aplaudo!'], mateWon: ['¡Pose doble, {tu}! ¡Foto!', '¡{tu} y yo! ¡Qué dúo, qué dúo!'],
    iWonMate: ['¡Esa pose va contigo, {tu}!'], palWon: ['{otro} baila en mi equipo. Je'], ourLead: ['{tu}, la pista es de los dos'],
  },
  gloria: {
    helloMate: ['{tu}, hoy mezclamos a cuatro manos', 'Tú la letra, {tu}. Yo el bajo'], helloTeams: ['Dos y dos. Suena equilibrado'],
    mateDown: ['Esa es la mía, {tu}. Sigue así', 'Entraste justo, {tu}. Ahora voy yo'], mateOne: ['Cierra tú, {tu}. Yo bajo la luz'], mateWon: ['Nuestro mejor tema, {tu}', '{tu}, eso sonó a los dos'],
    iWonMate: ['Esta la firmamos juntos, {tu}'], palWon: ['{otro} y yo compartimos cabina'], ourLead: ['Vamos adelante, {tu}. Suave'],
  },
  kenneth: {
    helloMate: ['{tu}, mismo equipo. Confío en ti', 'Tú arriba, {tu}. Yo defiendo'], helloTeams: ['Dos contra dos. Media cancha'],
    mateDown: ['Bien, {tu}. Ahora me toca a mí', 'Esa es mi dupla. Bien, {tu}'], mateOne: ['Tira, {tu}. Yo cubro'], mateWon: ['Gran cierre, {tu}. Ganó el equipo', 'Por eso juego contigo, {tu}'],
    iWonMate: ['Es de los dos, {tu}'], palWon: ['Buen cierre, {otro}. Somos equipo'], ourLead: ['Vamos arriba, {tu}. Sin relajarse'],
  },
  tabitha: {
    helloMate: ['{tu}, somos un par. Qué emoción', 'El izquierdo y el derecho, {tu}'], helloTeams: ['De a pares, como debe ser'],
    mateDown: ['¡Qué orgullo de par, {tu}!', 'Lo dejaste reluciente, {tu}'], mateOne: ['Un nudito más, {tu}. Tú puedes'], mateWon: ['¡El par ganador, {tu}!', 'Guardemos esta en vitrina, {tu}'],
    iWonMate: ['Mitad tuya, mitad mía, {tu}'], palWon: ['{otro} es mi par. Combinamos'], ourLead: ['Vamos bien, {tu}. Ni una mancha'],
  },
  warren: {
    helloMate: ['¡{tu}, reparto compartido!', '¡Tú esa calle, {tu}! ¡Yo la otra!'], helloTeams: ['¡Dos rutas, cuatro mensajeros!'],
    mateDown: ['¡Entrega del equipo, {tu}!', '¡Ya voy detrás de ti, {tu}!'], mateOne: ['¡Toca el timbre, {tu}! ¡Toca!'], mateWon: ['¡Llegamos los dos, {tu}!', '¡{tu} firmó por el equipo!'],
    iWonMate: ['¡Llegué por los dos, {tu}!'], palWon: ['¡{otro} reparte conmigo!'], ourLead: ['¡Vamos con ventaja, {tu}! ¡Pedalea!'],
  },
  meredith: {
    helloMate: ['{tu}, conmigo en la foto. ¡Clic!', 'Tú posas, {tu}. Yo enfoco'], helloTeams: ['Dos retratos de a dos. Me gusta'],
    mateDown: ['Qué toma, {tu}. Es nuestra', 'Ahora entro yo al cuadro, {tu}'], mateOne: ['Quieta la cámara. Termina, {tu}'], mateWon: ['Esta la enmarcamos juntos, {tu}', 'Foto de equipo, {tu}. ¡Clic!'],
    iWonMate: ['Salimos bien los dos, {tu}'], palWon: ['{otro} y yo, en la misma foto'], ourLead: ['{tu}, salimos primero. No te muevas'],
  },
  chester: {
    helloMate: ['Contigo, {tu}, ¿quién se resiste?', '{tu} y yo, ¡así se armó!'], helloTeams: ['Dos y dos, ¡qué buena voz!'],
    mateDown: ['Bajó mi dupla, ¡que nadie lo dude!', '{tu} bajó y el equipo sumó'], mateOne: ['Una más, {tu}, y no miras atrás'], mateWon: ['{tu} cerró, ¡y ganamos los dos!', 'Con {tu} al lado, ¡asunto cerrado!'],
    iWonMate: ['Gané yo, {tu}, ¡pero va por los dos!'], palWon: ['{otro} y yo, ¡la dupla cumplió!'], ourLead: ['Vamos delante, {tu}, ¡qué elegante!'],
  },
  lorraine: {
    helloMate: ['{tu}, corazón, ¿bailamos juntos?', 'Dame la mano, {tu}, y a la pista'], helloTeams: ['Dos parejas en la pista. ¡Divino!'],
    mateDown: ['¡Esa es mi pareja! ¡Bravo, {tu}!', '¡Qué giro, {tu}! Ahora voy yo'], mateOne: ['Un pasito más, {tu}, corazón'], mateWon: ['¡La corona es de los dos, {tu}!', '{tu}, ¡contigo hasta el último tema!'],
    iWonMate: ['¡Saluda conmigo, {tu}, corazón!'], palWon: ['{otro} baila conmigo, corazones'], ourLead: ['{tu}, qué lindo se ve desde arriba'],
  },
  douglas: {
    helloMate: ['{tu}, compartimos tablero', 'Dos cabezas, {tu}. Yo pongo media'], helloTeams: ['Partida a cuatro manos. Curioso'],
    mateDown: ['Buena, {tu}. Nuestro flanco avanza', 'Tal como lo habría hecho yo, {tu}'], mateOne: ['El mate es tuyo, {tu}. Remata'], mateWon: ['Ganamos, {tu}. No lo repetiré', 'Buena sociedad, {tu}. Muy buena'],
    iWonMate: ['Anótalo a nombre de ambos, {tu}'], palWon: ['{otro} mueve por los dos. Bien'], ourLead: ['Ventaja nuestra, {tu}. Calma'],
  },
  imogen: {
    helloMate: ['{tu}, ¡hoy vamos combinados!', '¡{tu}, mi dupla de pasarela!'], helloTeams: ['¡Dos marcas, un solo desfile!'],
    mateDown: ['¡Eso es estilo de la casa, {tu}!', '¡{tu} luce nuestra colección!'], mateOne: ['¡Última puntada, {tu}! ¡Dale!'], mateWon: ['¡{tu}! ¡Portada para los dos!', '¡Qué bien cerró la casa, {tu}!'],
    iWonMate: ['¡Diseño de ambos, {tu}!'], palWon: ['{otro} y yo somos la misma marca'], ourLead: ['{tu}, ¡somos la tendencia!'],
  },
  philip: {
    helloMate: ['¡{tu}, tenemos banda! ¡Pum!', '¡Tú platillos, {tu}! ¡Yo tarros!'], helloTeams: ['¡Duelo de bandas! ¡Pa, pum!'],
    mateDown: ['¡Esa es mi banda, {tu}! ¡Pum!', '¡Sigue, {tu}, que ya entro yo!'], mateOne: ['¡El golpe final, {tu}! ¡Dale!'], mateWon: ['¡Pum doble, {tu}! ¡Ganó la banda!', '¡{tu}! ¡Otra, otra, otra juntos!'],
    iWonMate: ['¡Pum por los dos, {tu}!'], palWon: ['¡{otro} toca en mi banda! ¡Pa!'], ourLead: ['¡La banda va primera, {tu}!'],
  },
  wendy: {
    helloMate: ['¡{tu}, cuerda doble tú y yo!', '¡Yo giro y tú saltas, {tu}!'], helloTeams: ['¡Dos equipos, dos cuerdas!'],
    mateDown: ['¡Bien, {tu}! ¡Ahora salto yo!', '¡{tu} entró por el equipo!'], mateOne: ['¡Un saltito más, {tu}! ¡Vamos!'], mateWon: ['¡{tu}! ¡Saltamos los dos! ¡Ra, ra!', '¡Qué cierre, {tu}! ¡Equipazo!'],
    iWonMate: ['¡Salté por los dos, {tu}!'], palWon: ['¡{otro} me gira la cuerda!'], ourLead: ['¡Vamos arriba, {tu}! ¡Sigue, sigue!'],
  },
  spencer: {
    helloMate: ['{tu}, hoy atendemos a medias', 'Dos sillones, {tu}. Uno es tuyo'], helloTeams: ['Dos contra dos. Esto da que hablar'],
    mateDown: ['Bien ahí, {tu}. Ya tenemos cliente', 'Qué mano, {tu}. Trabajas conmigo'], mateOne: ['El toque final es tuyo, {tu}'], mateWon: ['{tu}, hoy cerramos temprano', 'Buen trabajo, {tu}. Buena dupla'],
    iWonMate: ['La propina es a medias, {tu}'], palWon: ['{otro} atiende en mi local'], ourLead: ['{tu}, se comenta que vamos arriba'],
  },
  amelia: {
    helloMate: ['{tu}, cruzamos juntos', 'Yo miro el muro, {tu}. Tú el salto'], helloTeams: ['Dos rutas. A ver cuál llega'],
    mateDown: ['Buen salto, {tu}. Voy detrás', 'Me abriste camino, {tu}'], mateOne: ['Un paso más, {tu}. Te cubro'], mateWon: ['Llegamos, {tu}. Los dos', 'Contigo el muro es bajito, {tu}'],
    iWonMate: ['Subimos juntos, {tu}'], palWon: ['{otro} me tendió la mano. Equipo'], ourLead: ['Vamos adelante, {tu}. No mires abajo'],
  },
  graham: {
    helloMate: ['{tu}, un sombrero para los dos', 'Tú cantas, {tu}. Yo soplo'], helloTeams: ['Dos por vagón. Se viaja mejor'],
    mateDown: ['Ese es mi dúo. Bien, {tu}', 'Guárdame asiento, {tu}. Ya subo'], mateOne: ['Baja tú, {tu}. Yo cuido las cosas'], mateWon: ['Mitad y mitad del sombrero, {tu}', 'Llegamos en el mismo tren, {tu}'],
    iWonMate: ['Pagué dos pasajes, {tu}'], palWon: ['{otro} toca conmigo. Se nota'], ourLead: ['Vamos sentados y adelante, {tu}'],
  },
  harriet: {
    helloMate: ['¡{tu}, Pulga y yo! ¡Somos tres!', '¡Toma esta correa, {tu}!'], helloTeams: ['¡Dos jaurías en el mismo parque!'],
    mateDown: ['¡Esa es mi jauría, {tu}!', '¡Bien, {tu}! ¡Voy tras tu huella!'], mateOne: ['¡Corre, {tu}! ¡La reja está ahí!'], mateWon: ['¡{tu}! ¡Hueso para los dos!', '¡Pulga salta por ti, {tu}!'],
    iWonMate: ['¡Paseo para los dos, {tu}!'], palWon: ['¡{otro} es de mi jauría!'], ourLead: ['¡Al frente, {tu}! ¡Sin tironear!'],
  },
};
