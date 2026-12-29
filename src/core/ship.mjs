// How a ship is laid out, for every style to draw the same one.
//
// She lies along x with her bow to the east, about her own middle, in cells.
// Port is to the north of her then, and starboard to the south.

// How broad a hull is so far along her, from 0 at the stern to 1 at the bow, as
// a part of her beam.
export const breadthAt = (t, { stern = 0.6, fullest = 0.42, entry = 2.3 } = {}) => (t < fullest ? stern + (1 - stern) * Math.sin((Math.max(0, t) / fullest) * (Math.PI / 2)) : (1 - Math.min(1, (t - fullest) / (1 - fullest)) ** entry) ** 0.72)

// The outline of a hull from above, clockwise from her port quarter. stern is how
// broad she is there for her beam, fullest how far along she is broadest, and
// entry how bluff her bow is: near 1 it is fine, and past 2 it is full.
export function hullOf(length, beam, { points = 18, ...lines } = {}) {
  // Points crowd to the bow, where she turns fastest.
  const ts = Array.from({ length: points + 1 }, (_, i) => Math.sin((i / points) * (Math.PI / 2))), side = ts.map((t) => [(t - 0.5) * length, -(beam / 2) * breadthAt(t, lines)])
  return [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [x, -y])]
}
