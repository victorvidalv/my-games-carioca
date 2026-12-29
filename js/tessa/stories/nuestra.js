// «Nuestra libreta»: parten en París y van a las ciudades donde mejor le ha ido a quien juega (home). En cada una Tessa anota algo de los tours anteriores, y al final firman.
// Va después de todas las otras, porque las recuerda: si se suma una historia, se agrega después de ésta.
export const nuestra = {
  id: 'nuestra', title: 'Nuestra libreta', home: true,
  open: [
    ['hola', '¡{Vuelta} vuelta! ¿Te fijaste? Partimos en París, igual que la primera vez.'],
    'pasada',
    ['libreta', 'Traje una libreta nueva. No es la de mi abuela. Esta es la nuestra.', { voice: 'nuestra-libreta' }],
    ['decidida', 'Vamos a las ciudades donde mejor te ha ido. En cada una voy a anotar algo que no quiero olvidar, y al final la firmamos.', { voice: 'nuestra-firmamos' }],
  ],
  dates: [
    [['recuerda', 'Primera página: «Aquí nos conocimos». Yo te dije muy segura que era tu coach. Por dentro pensaba: ojalá le caiga bien.', { voice: 'nuestra-conocimos' }]],
    [['risa', 'Hoy anoté en nuestra libreta que ya no me da miedo volar. Me dormí antes de despegar, con la boca abierta. Hay testigos.']],
    [['lista', 'Hoy anoté la lista de mi abuela, la de las ciudades que le faltaron. Le habría encantado viajar contigo.', { voice: 'nuestra-lista' }]],
    [['bolso', 'Hoy anoté a don Anselmo, el del bolso cambiado. Me escribió: ya terminó su bufanda, y mide cuatro metros.', { voice: 'nuestra-anselmo' }]],
    [['risa', 'Hoy anoté a mi mamá, la que llamaba en cada ciudad. Sigue llamando. Pero ahora pide hablar contigo.', { voice: 'nuestra-mama' }]],
    [['megafono', 'Hoy anoté nuestra canción: «Yo viajo contigo, tú juegas, yo grito». La canté en el ascensor. Se bajaron todos.', { voice: 'nuestra-cancion' }]],
    [['foto', 'Hoy anoté lo de los dibujos que hago dormida. Anoche hice otro. Volvió el pato, y ahora usa bastón.', { voice: 'nuestra-pato' }]],
    [['confidencia', 'Mi abuela anotó de todo en su libreta: puntos, trenes, cafés. Pero la escribió para ella.', { voice: 'nuestra-abuela' }],
      ['emocion', 'La nuestra la escribo con letra clara, porque es para que la leas tú.', { voice: 'nuestra-leas' }]],
    [['postal', 'Hoy anoté a Edmundo, el mayordomo que gritó bajito. Me mandó una postal. Venía planchada.', { voice: 'nuestra-edmundo' }]],
    [['recuerda', 'Hoy anoté la torta de mi abuela, con su pizca de sal. La hice anoche, y en el hotel ya nadie abrió las ventanas.', { voice: 'nuestra-torta' }]],
    [['risa', 'Hoy anoté los sobres con predicciones. Escribí uno más, que dice: «No tengo idea». Por fin acerté.', { voice: 'nuestra-sobres' }]],
    { high: [['gana', 'Hoy anoté cómo vas en la tabla: arriba. Lo escribí con letra tan grande que ocupé dos páginas.']],
      mid: [['pulgar', 'Hoy anoté tu cara antes de jugar. La de ganar me gusta, pero esta es mi favorita.']],
      low: [['animo', 'Hoy anoté que la tabla viene cuesta arriba y aquí estás igual, con tus cartas. Eso no da puntos, pero da página.']] },
    [['hombros', 'Quedan pocas páginas en nuestra libreta. Estoy escribiendo con letra chiquita, para que dure más.', { voice: 'nuestra-chiquita' }]],
    [['confidencia', 'Al principio yo creía que venía a enseñarte. Mentira. La que más ha aprendido en estos viajes soy yo.', { voice: 'nuestra-aprendi' }]],
    [['emocion', 'Solo queda la última página, y está en blanco. La escribimos cuando termines de jugar.', { voice: 'nuestra-blanco' }]],
  ],
  end: [
    ['libreta', 'Ya firmé: «Tessa, coach y amiga». Al lado dejé un espacio para ti. Haz como que te paso el lápiz.', { voice: 'nuestra-firma' }],
    ['risa', 'Y atrás le pegué más hojas. No creías que esto se acababa aquí, ¿verdad?', { voice: 'nuestra-hojas' }],
  ],
};
