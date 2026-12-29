// «Nuestra libreta»: parten en París y van a las ciudades donde mejor le ha ido a quien juega (home). En cada una Tessa anota algo de los tours anteriores, y al final firman.
// Va después de todas las otras, porque las recuerda: si se suma una historia, se agrega después de ésta.
export const nuestra = {
  id: 'nuestra', title: 'Nuestra libreta', home: true,
  open: [
    ['hola', '¡{Vuelta} vuelta! ¿Te fijaste? Partimos en París, igual que la primera vez.'],
    'pasada',
    ['libreta', 'Traje una libreta nueva. No es la de mi abuela. Esta es la nuestra.'],
    ['decidida', 'Vamos a las ciudades donde mejor te ha ido. En cada una voy a anotar algo que no quiero olvidar, y al final la firmamos.'],
  ],
  dates: [
    [['recuerda', 'Primera página: «Aquí nos conocimos». Yo te dije muy segura que era tu coach. Por dentro pensaba: ojalá le caiga bien.']],
    [['risa', 'Hoy anoté en nuestra libreta que ya no me da miedo volar. Me dormí antes de despegar, con la boca abierta. Hay testigos.']],
    [['lista', 'Hoy anoté la lista de mi abuela, la de las ciudades que le faltaron. Le habría encantado viajar contigo.']],
    [['bolso', 'Hoy anoté a don Anselmo, el del bolso cambiado. Me escribió: ya terminó su bufanda, y mide cuatro metros.']],
    [['risa', 'Hoy anoté a mi mamá, la que llamaba en cada ciudad. Sigue llamando. Pero ahora pide hablar contigo.']],
    [['megafono', 'Hoy anoté nuestra canción: «Yo viajo contigo, tú juegas, yo grito». La canté en el ascensor. Se bajaron todos.']],
    [['foto', 'Hoy anoté lo de los dibujos que hago dormida. Anoche hice otro. Volvió el pato, y ahora usa bastón.']],
    [['confidencia', 'Mi abuela anotó de todo en su libreta: puntos, trenes, cafés. Pero la escribió para ella.'],
      ['emocion', 'La nuestra la escribo con letra clara, porque es para que la leas tú.']],
    [['postal', 'Hoy anoté a Edmundo, el mayordomo que gritó bajito. Me mandó una postal. Venía planchada.']],
    [['recuerda', 'Hoy anoté la torta de mi abuela, con su pizca de sal. La hice anoche, y en el hotel ya nadie abrió las ventanas.']],
    [['risa', 'Hoy anoté los sobres con predicciones. Escribí uno más, que dice: «No tengo idea». Por fin acerté.']],
    { high: [['gana', 'Hoy anoté cómo vas en la tabla: arriba. Lo escribí con letra tan grande que ocupé dos páginas.']],
      mid: [['pulgar', 'Hoy anoté tu cara antes de jugar. La de ganar me gusta, pero esta es mi favorita.']],
      low: [['animo', 'Hoy anoté que la tabla viene cuesta arriba y aquí estás igual, con tus cartas. Eso no da puntos, pero da página.']] },
    [['hombros', 'Quedan pocas páginas en nuestra libreta. Estoy escribiendo con letra chiquita, para que dure más.']],
    [['confidencia', 'Al principio yo creía que venía a enseñarte. Mentira. La que más ha aprendido en estos viajes soy yo.']],
    [['emocion', 'Solo queda la última página, y está en blanco. La escribimos cuando termines de jugar.']],
  ],
  end: [
    ['libreta', 'Ya firmé: «Tessa, coach y amiga». Al lado dejé un espacio para ti. Haz como que te paso el lápiz.'],
    ['risa', 'Y atrás le pegué más hojas. No creías que esto se acababa aquí, ¿verdad?'],
  ],
};
