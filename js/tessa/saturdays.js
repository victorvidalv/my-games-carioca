// Los sábados de Tessa: cada visita trae su propia historia, contada de a poco durante el día. Se siguen en este orden y, cuando se acaban, vuelve la que hace más tiempo no se cuenta.
// Aquí sólo hay textos: cuándo va cada uno lo decide friend.js.
//   id     no se cambia: queda guardado · wear: con qué ropa llega (LOOKS, en poses.js) · needs: hecho que tiene que ser cierto, si pide alguno
//   eve    el viernes: que mañana viene, y una pista de cómo · notice al avisar que llegó · arrive: ya en el inicio · acts: uno cada vez que se vuelve al inicio con una partida terminada
//   ask    lo que pregunta si se la toca: { text, replies: { id, text: lo que se le contesta, mood: su cara (MOODS), back: lo que dice al tiro, later: con qué lo recuerda el sábado siguiente } }
//   tale   lo que cuenta si se la vuelve a tocar · next: con qué parte el sábado siguiente si no se le contestó
//   bye    la despedida de las 23:00, corta y de corazón · home: el domingo, ya de viaje
// No supone el género de quien juega ni qué pasó en la mesa, y no lleva nombres: así todo se puede grabar. Un sábado nuevo se agrega al final; `npm test` revisa que no le falte nada.
export const SATURDAYS = [
  {
    id: 'maleta', wear: 'normal',
    eve: 'Mañana voy a verte. Ya tengo la maleta casi lista: sólo faltan las galletas.',
    notice: 'Vine con una maleta y ningún plan. ¡Hoy me siento en la mesa que tú elijas!',
    arrive: 'Traje la maleta más chica que tengo. Adentro vienen galletas y un calcetín.',
    acts: ['Abrí la maleta. Las galletas llegaron molidas. Con cuchara quedan buenísimas.', 'Encontré otro calcetín. No es pareja del primero. Prefiero no preguntar.', 'La maleta ya no cierra. Y eso que sólo saqué cosas.'],
    ask: { text: '¿Cómo va tu día?', replies: [
      { id: 'bien', text: 'Muy bien', mood: 'gana', back: '¡Qué bueno! Se nota desde aquí. Entonces hoy jugamos con todo.', later: 'La otra vez tu día iba muy bien. Vine a ver si lo repetimos.' },
      { id: 'normal', text: 'Más o menos', mood: 'hola', back: 'Gracias por contarme. Aquí nadie tiene apuro: barajamos y vemos qué sale.', later: 'La otra vez tu día andaba más o menos. Hoy traje galletas enteras, por si acaso.' },
      { id: 'sueno', text: 'Con sueño', mood: 'pulgar', back: 'Entonces algo tranquilo. Yo bajo la voz.', later: '¿Descansaste? La otra vez andabas con sueño.' }] },
    tale: 'En el tren me dormí en el hombro de un señor. Desperté y él dormía en el mío. Quedamos a mano.',
    next: '¿Te acuerdas de la maleta que no cerraba? Ahora no abre.',
    bye: 'Vine por las cartas y me quedé por ti. Guárdame la silla.',
    home: 'La maleta se abrió en plena estación. Todo el andén comió galletas.',
  },
  {
    id: 'nieve', wear: 'abrigo',
    eve: 'Mañana voy a verte. Aquí nieva tanto que me voy a poner todos los chalecos.',
    notice: 'Vengo de la nieve con tres chalecos puestos. Dame cinco minutos para encontrar mis manos.',
    arrive: 'Ya me saqué un chaleco. Quedan dos, y algo que podría ser una bufanda.',
    acts: ['Segundo chaleco afuera. ¡Ya puedo doblar los codos!', 'La bufanda no era mía. En algún lugar hay alguien con mucho frío.', 'Ya entré en calor. Ahora no encuentro los chalecos.'],
    ask: { text: 'Voy a preparar algo caliente. ¿Qué te sirvo?', replies: [
      { id: 'te', text: 'Un té', mood: 'pulgar', back: 'Un té para ti, un café para mí. Y las cartas, lejos de las tazas.', later: 'Te tengo listo el té. Las cartas, lejos de la taza.' },
      { id: 'cafe', text: 'Un café', mood: 'gana', back: '¡Igual que yo! Dos cafés, y cuidado con los nervios en la última ronda.', later: 'Dos cafés, como la otra vez. ¿Partimos?' },
      { id: 'agua', text: 'Un vasito de agua', mood: 'pulgar', back: 'Agua, entonces. Es lo más sensato que se ha dicho en esta mesa.', later: 'Tu vasito de agua está servido. Yo voy por mi segundo café.' }] },
    tale: 'Hice un muñeco de nieve tan bueno que un señor le preguntó la hora. Se fue molesto: no le contestó.',
    next: 'Apareció el tercer chaleco. Lo tenía puesto.',
    bye: 'Afuera hace frío, pero me voy con el corazón calentito.',
    home: 'Llegué con dos chalecos. Si encuentras el tercero, es tuyo.',
  },
  {
    id: 'perro', wear: 'normal', needs: 'dog',
    eve: 'Mañana voy a verte, y llevo a Comodín. Ya está sentado en la puerta, por si parto sin él.',
    notice: 'Vine con Comodín. Prometió portarse bien. Yo no le creo, pero lo dijo muy serio.',
    arrive: 'Comodín ya olió toda la mesa. Dice que el mazo está fresco.',
    acts: ['Falta una carta de mi baraja de viaje. Comodín mira para otro lado.', 'Apareció la carta. No preguntes dónde. Ya la lavé.', 'Comodín se durmió patas arriba. Mueve la cola: está soñando que gana.'],
    ask: { text: 'Comodín se subió a la silla del lado. ¿Lo bajo?', replies: [
      { id: 'queda', text: 'Déjalo ahí', mood: 'gana', back: 'Ya te escuchó. Ahora no lo baja nadie.', later: 'Comodín pidió su silla apenas llegamos. Desde que lo dejaste, dice que es suya.' },
      { id: 'juega', text: 'Que juegue', mood: 'sorpresa', back: 'Le repartí. Tiene buena mano y muy mala cara de joker.', later: 'Comodín pregunta si hoy le reparten. Estuvo practicando la cara de joker.' },
      { id: 'baja', text: 'Mejor bájalo', mood: 'pulgar', back: 'Bajó, pero dejó una pata encima. Está negociando.', later: 'Comodín mandó decir que ya no se sube a las sillas. Se sube a la mesa.' }] },
    tale: 'En un hotel no aceptaban perros, así que lo anoté como mi primo. Le dieron la mejor pieza.',
    next: 'Comodín preguntó por ti toda la semana. A su manera: ladrando.',
    bye: 'Comodín se hizo el dormido para no irse. Yo casi hago lo mismo.',
    home: 'Comodín miró por la ventana todo el viaje. Creo que te buscaba.',
  },
  {
    id: 'lluvia', wear: 'lluvia',
    eve: 'Mañana voy a verte. Dicen que va a llover, pero yo tranquila: tengo paraguas.',
    notice: 'Me pilló la lluvia en el camino. Traía el paraguas, pero cerrado: me dio pena que se mojara.',
    arrive: 'Dejé los zapatos secándose. Si alguien pregunta, son una decoración.',
    acts: ['El paraguas ya se secó. Yo voy por la mitad.', 'Abrí el paraguas adentro. Dicen que trae mala suerte, así que lo cerré rápido y no cuenta.', 'Me puse los zapatos. Suenan a rana. Ya me encariñé.'],
    ask: { text: '¿Cartas con música o en silencio?', replies: [
      { id: 'musica', text: 'Con música', mood: 'gana', back: '¡Eso! Yo llevo el ritmo con el zapato mojado.', later: 'Hoy también con música, ¿cierto? Ya estoy moviendo el pie.' },
      { id: 'silencio', text: 'En silencio', mood: 'pulgar', back: 'Me gusta. Así se escucha hasta cuando alguien se pone nervioso.', later: 'Shhh. Me acuerdo de que te gusta jugar en silencio.' },
      { id: 'depende', text: 'Según el día', mood: 'pulgar', back: 'La mejor respuesta. Entonces cada día mandas tú.', later: '¿Hoy es día de música o de silencio? Tú mandas.' }] },
    tale: 'Una señora me enseñó a caminar entre las gotas para no mojarse. Llegamos empapadas y con estilo.',
    next: 'Los zapatos de la lluvia ya no suenan a rana. Los echo de menos.',
    bye: 'Si me ves los ojos mojados, es la lluvia. Bueno, casi toda.',
    home: 'Los zapatos se secaron justo al llegar. Ahí mismo empezó a llover.',
  },
  {
    id: 'playa', wear: 'calor',
    eve: 'Mañana voy a verte, directo desde la playa. Perdona la arena desde ya.',
    notice: 'Vengo de la playa. Tengo arena hasta en la libreta.',
    arrive: 'Sacudí la libreta y me salió un castillo. Chiquito, pero con vista al mazo.',
    acts: ['Hay un cangrejo en mi bolso. De juguete, creo. Me está mirando.', 'El cangrejo se movió. No es de juguete. Le estoy buscando nombre.', 'Se llama Tijeras. Ya eligió su mesa favorita: ésta.'],
    ask: { text: '¿Playa, campo o ciudad?', replies: [
      { id: 'playa', text: 'Playa', mood: 'gana', back: '¡Eso! Yo llevo la toalla. Tú, el quitasol, que a mí siempre se me olvida.', later: 'Te traje una concha. Dijiste playa, y yo lo anoto todo.' },
      { id: 'campo', text: 'Campo', mood: 'pulgar', back: 'Perfecto: pasto, silencio y una vaca mirándonos jugar.', later: 'Desde el tren saludé a una vaca de tu parte. Me contestó.' },
      { id: 'ciudad', text: 'Ciudad', mood: 'pulgar', back: 'Con un café en la esquina y gente que pasa. Yo les invento la vida a todos.', later: 'Hoy en la calle le inventé la vida a tres personas. La que ganaba siempre se parecía a ti.' }] },
    tale: 'Escribí mi nombre en la arena. Vino una ola y le agregó otra ese. Ahora soy más larga.',
    next: 'Tijeras mandó saludos. Fue una burbuja, pero yo le entendí.',
    bye: 'He visto muchos mares, y ninguno me cuesta tanto dejar como esta mesa.',
    home: 'Tijeras ya está en el mar. Se despidió con las pinzas en alto.',
  },
  {
    id: 'gala', wear: 'gala',
    eve: 'Mañana voy a verte, y pienso llegar elegante. No me preguntes por qué.',
    notice: 'Hoy vine de gala. Nadie me lo pidió, pero las cartas se merecen terciopelo.',
    arrive: 'Con esta chaqueta no me puedo agachar. Si se me cae una carta, ahí se queda.',
    acts: ['Se me cayó una carta. La estoy mirando desde arriba, con elegancia.', 'Ya la recogí. Nadie vio cómo. Por favor, nadie.', 'Me saqué los zapatos. Debajo de la mesa ya no estoy de gala.'],
    ask: { text: 'Te sale un joker al empezar. ¿Qué cara pones?', replies: [
      { id: 'poker', text: 'Ninguna, ni pestañeo', mood: 'pulgar', back: 'Qué envidia. Yo sonrío tanto que se bajan todos.', later: 'Me acuerdo de tu cara de joker: ni un pestañeo. Estoy practicando.' },
      { id: 'risa', text: 'Se me nota altiro', mood: 'gana', back: '¡A mí también! Tendríamos que jugar con lentes oscuros.', later: 'Traje lentes oscuros, por si nos sale un joker.' },
      { id: 'susto', text: 'Me da miedo gastarlo mal', mood: 'pulgar', back: 'A mí me pasó una vez. El joker me perdonó.', later: 'Hoy, si sale un joker, ningún miedo. Yo cruzo los dedos.' }] },
    tale: 'En una fiesta muy fina me ofrecieron caviar. Pregunté si había galletas. Terminamos cinco en la cocina.',
    next: 'De la chaqueta de gala me quedé con un botón. Sin querer. Queriendo un poco.',
    bye: 'He ido a fiestas con orquesta, y ninguna le gana a este sábado.',
    home: 'Devolví la chaqueta. Tenía dos cartas en el bolsillo, y nadie hizo preguntas.',
  },
  {
    id: 'relato', wear: 'normal',
    eve: 'Mañana voy a verte con un megáfono. Era sorpresa, así que haz como que no leíste esto.',
    notice: 'Hoy traje el megáfono. Voy a relatar tus partidas como si fueran la final del mundo.',
    arrive: 'Probando, probando. ¿Se escucha? Perfecto: ya despertamos al vecino.',
    acts: ['¡Terminó la partida, señoras y señores! El público, de pie: soy yo.', 'El vecino pidió que bajara la voz. Después preguntó cómo íbamos.', 'El vecino trajo una silla. Dice que él siempre estuvo con nuestro equipo.'],
    ask: { text: '¿Cómo se llama nuestro equipo?', replies: [
      { id: 'comodines', text: 'Los Comodines', mood: 'gana', back: '¡Los Comodines! Servimos para todo y aparecemos cuando nadie lo espera.', later: '¡Llegaron Los Comodines! Somos dos, pero hacemos ruido por cuatro.' },
      { id: 'bravas', text: 'Cartas Bravas', mood: 'sorpresa', back: '¡Cartas Bravas! Me asusté sola al decirlo. Queda.', later: 'Cartas Bravas, presente. Practiqué la cara de mala frente al espejo.' },
      { id: 'apuro', text: 'Sin Apuro', mood: 'pulgar', back: 'Sin Apuro. Qué elegante. Los rivales se van a poner nerviosos de tanta calma.', later: 'Equipo Sin Apuro, presente. Llegué tarde a propósito.' }] },
    tale: 'Una vez relaté un partido de ajedrez. Dos horas gritando «¡está pensando!». Quedé sin voz.',
    next: 'El vecino todavía tiene el megáfono. La cuadra entera sabe quién gana.',
    bye: 'Traje megáfono y me quedé sin palabras. Sólo una: gracias.',
    home: 'El vecino me pidió prestado el megáfono. Perdón de antemano.',
  },
  {
    id: 'magia', wear: 'gala',
    eve: 'Mañana voy a verte en tren. Me toca al lado de un mago: esto promete.',
    notice: 'Aprendí magia en el tren. El truco me sale perfecto una de cada nueve veces.',
    arrive: 'Elige una carta, la que sea. No me la muestres. Listo: no tengo idea cuál es.',
    acts: ['Hice desaparecer una moneda. Ahora viene la parte difícil.', 'La moneda no aparece. Digamos que el truco va en la mitad.', '¡Apareció la moneda! En mi zapato. Siempre estuvo planeado.'],
    ask: { text: 'Piensa en una carta. ¿De qué pinta es?', replies: [
      { id: 'corazon', text: 'Corazón', mood: 'gana', back: '¡Lo sabía! Bueno, lo sé ahora. El truco funciona mejor si me lo dices.', later: 'Tu carta era de corazones. ¿Ves? Practicando, adivino hasta lo que ya me dijeron.' },
      { id: 'trebol', text: 'Trébol', mood: 'pulgar', back: 'Trébol… Tenía diamante en la punta de la lengua. ¡Casi!', later: '¿Sigues pensando en un trébol? ¡Lo adiviné sin mirar! Estoy mejorando.' },
      { id: 'secreto', text: 'No te digo', mood: 'consejo', back: '¡Muy bien hecho! Es la regla uno de la magia. La dos no me la contaron.', later: 'Todavía no me dices qué carta pensaste. Tengo una lista con cincuenta y dos sospechosas.' }] },
    tale: 'El mago del tren sacó un conejo del sombrero. El conejo sacó el boleto. El mago no tenía.',
    next: 'Ya supe dónde quedó la moneda. Era de chocolate. Era.',
    bye: 'Mi mejor truco no es desaparecer. Es volver.',
    home: 'La moneda desapareció otra vez. Si la encuentras, el truco es tuyo.',
  },
];
