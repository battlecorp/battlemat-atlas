export const FACES = {
  fell: [['Fell', 'im-fell-english-latin-400-normal', 'normal'], ['Fell', 'im-fell-english-latin-400-italic', 'italic']],
  sc: [['Fell SC', 'im-fell-english-sc-latin-400-normal']],
  title: [['Pirata', 'pirata-one-latin-400-normal']],
  hand: [['Fondamento', 'fondamento-latin-400-normal', 'normal'], ['Fondamento', 'fondamento-latin-400-italic', 'italic']],
  uncial: [['Uncial', 'uncial-antiqua-latin-400-normal']],
}

export const filename = (font, italic = false) => (FACES[font][italic ? 1 : 0] ?? FACES[font][0])[1]
