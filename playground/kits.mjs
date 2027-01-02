// What can be put on each kind of map by hand, and what can be changed about it. This is
// data alone: `edit.mjs` works with the things that come of it, `objects.mjs` draws them out
// with the pointer, and `draw.mjs`, `dungeon.mjs`, `town.mjs` and `region.mjs` draw them.
//
//   label    what it is called                sample   the drawing element in its thumbnail
//   shape    how it is drawn out: a point, or   thing    what is put down, as plain data
//            a line, an area, whole cells or a  size     how wide and deep it is, if it is not round
//            link between two rooms             grows    the least and the most it measures, in cells
//   ends     2 for a line from one place to     brush    it can be strewn by the handful
//            another                            mix      other tools that a brush strews in its place
//   turns    it can be turned                  spins    a brush turns each its own way
//   clears   what was generated gives way       flat     nothing keeps off it
//   seeded   it is worked out from a seed       bare     it does not show in Ink
//   fields   its settings, see below

const choice = (key, title, values) => ({ key, title, values: Array.isArray(values) ? Object.fromEntries(values.map(v => [v, v[0].toUpperCase() + v.slice(1).replace(/([A-Z])/g, s => ' ' + s.toLowerCase())])) : values })
const range = (key, title, min, max, step = 0.1, unit = '') => ({ key, title, min, max, step, unit })
const share = (key, title) => range(key, title, 0.1, 1, 0.05, '%')
const text = (key, title) => ({ key, title, text: true })
const check = (key, title) => ({ key, title, check: true })

const trees = { oak: 'Oak', broadleaf: 'Broadleaf', birch: 'Birch', willow: 'Willow', fir: 'Fir', palm: 'Palm', mangrove: 'Mangrove', acacia: 'Acacia', dead: 'Dead' }
const canvas = { '#a3895c': 'Canvas', '#c2b184': 'Cream', '#96694c': 'Rust', '#84804f': 'Olive', '#7c4038': 'Red', '#4f6076': 'Blue' }
const lit = check('lit', 'Lit')
const curved = check('curved', 'Curved')
const low = ['fern', 'bush', 'heath', 'tussock', 'reeds', 'flowers']
const name = text('name', 'Name')

// ---- Scenes ------------------------------------------------------------------
const nature = {
  tree: { label: 'Tree', sample: 'tree:oak', thing: { kind: 'tree', tree: 'oak', r: 1.1 }, grows: [0.6, 5], brush: true, fields: [choice('tree', 'Kind', trees)] },
  pine: { label: 'Pine', sample: 'pine', thing: { kind: 'tree', tree: 'fir', r: 0.9 }, grows: [0.6, 5], brush: true, fields: [choice('tree', 'Kind', trees)] },
  fern: { label: 'Fern', sample: 'fern', thing: { kind: 'fern', r: 0.35 }, grows: [0.3, 1.6], brush: true, fields: [choice('kind', 'Kind', low)] },
  bush: { label: 'Bush', sample: 'tree:broadleaf', thing: { kind: 'bush', r: 0.45, tint: 0.4 }, grows: [0.3, 2], brush: true, fields: [choice('kind', 'Kind', low)] },
  flowers: { label: 'Flowers', sample: 'flowers', thing: { kind: 'flowers', r: 0.32 }, grows: [0.3, 1.4], brush: true, fields: [choice('kind', 'Kind', low)] },
  boulder: { label: 'Rock', sample: 'boulder', thing: { kind: 'boulder', r: 0.55 }, grows: [0.2, 4], brush: true, fields: [] },
  fallen: { label: 'Fallen tree', sample: 'fallenTree', thing: { kind: 'fallen', r: 1.5, turn: 20, moss: 0.4 }, grows: [1.6, 6], turns: true, spins: true, fields: [] },
  stump: { label: 'Stump', sample: 'stump', thing: { kind: 'stump', r: 0.3 }, grows: [0.3, 1.2], brush: true, fields: [] },
  cave: { label: 'Cave mouth', sample: 'caveMouth', thing: { kind: 'cave', r: 0.9, turn: 0 }, grows: [1, 5], turns: true, fields: [] },
  woods: { label: 'Woods', sample: 'tree:willow', shape: 'brush', mix: ['tree', 'tree', 'tree', 'bush', 'fern', 'fern', 'stump', 'boulder'], thing: {}, fields: [] },
}
const camp = {
  tent: { label: 'Tent', sample: 'tent:ridge', thing: { kind: 'tent', tent: 'ridge', w: 1.9, d: 2.5, turn: 0, color: '#a3895c' }, size: [1.9, 2.5], grows: [1.4, 5], turns: true, fields: [choice('tent', 'Kind', { ridge: 'Ridge', bell: 'Bell', lean: 'Lean-to' }), choice('color', 'Canvas', canvas), check('down', 'Collapsed')] },
  bell: { label: 'Bell tent', sample: 'tent:bell', thing: { kind: 'tent', tent: 'bell', w: 2.7, d: 2.7, turn: 0, color: '#c2b184' }, size: [2.7, 2.7], grows: [1.4, 5], turns: true, fields: [choice('tent', 'Kind', { ridge: 'Ridge', bell: 'Bell', lean: 'Lean-to' }), choice('color', 'Canvas', canvas), check('down', 'Collapsed')] },
  fire: { label: 'Campfire', sample: 'campfire:lit', thing: { kind: 'fire', r: 0.5, lit: true }, fields: [lit] },
  torch: { label: 'Torch', sample: 'torch', thing: { kind: 'torch', r: 0.15, lit: true }, fields: [lit] },
  bedroll: { label: 'Bedroll', sample: 'bedroll', thing: { kind: 'bedroll', turn: 0 }, size: [0.7, 1.7], turns: true, fields: [] },
  log: { label: 'Log seat', sample: 'logSeat', thing: { kind: 'log', r: 0.62, turn: 0 }, size: [1.3, 0.4], grows: [0.6, 4], turns: true, spins: true, fields: [] },
  rack: { label: 'Weapon rack', sample: 'weaponRack', thing: { kind: 'rack', w: 1.5, turn: 0 }, size: [1.5, 0.5], turns: true, fields: [] },
  cart: { label: 'Cart', sample: 'cart', thing: { kind: 'cart', turn: 0 }, size: [2.4, 1.35], turns: true, fields: [] },
  stall: { label: 'Market stall', sample: 'stall:fruit', thing: { kind: 'stall', w: 2, d: 1.35, turn: 0, goods: 'fruit' }, size: [2, 1.35], turns: true, fields: [choice('goods', 'Goods', ['fruit', 'bread', 'fish', 'cloth', 'pots', 'arms', 'potions'])] },
  lookout: { label: 'Lookout', sample: 'lookout', thing: { kind: 'lookout', r: 0.85, turn: 0 }, turns: true, fields: [] },
}
const stores = {
  crate: { label: 'Crate', sample: 'crate', thing: { kind: 'crate', r: 0.36, turn: 0 }, grows: [0.4, 1.6], turns: true, brush: true, spins: true, fields: [] },
  barrel: { label: 'Barrel', sample: 'barrel', thing: { kind: 'barrel', r: 0.36 }, grows: [0.4, 1.4], brush: true, fields: [] },
  sack: { label: 'Sack', sample: 'sack', thing: { kind: 'sack', r: 0.3, turn: 0 }, turns: true, brush: true, spins: true, fields: [] },
  chest: { label: 'Chest', sample: 'chest', thing: { kind: 'chest', r: 0.36, turn: 0 }, turns: true, fields: [check('open', 'Open')] },
  table: { label: 'Table', sample: 'laidTable:supper', thing: { kind: 'table', w: 1.8, d: 0.9, r: 0.45, turn: 0, laid: 'supper' }, size: [1.8, 0.9], grows: [1, 5], turns: true, fields: [choice('laid', 'Laid with', { bare: 'Nothing', supper: 'Supper', charts: 'Charts' })] },
  stool: { label: 'Stool', sample: 'stool', thing: { kind: 'stool', w: 0.4, d: 0.4, r: 0.22 }, fields: [] },
  bunk: { label: 'Bed', sample: 'bunk', thing: { kind: 'bunk', w: 0.9, d: 1.9, r: 0.45, turn: 0 }, size: [0.9, 1.9], turns: true, fields: [check('bare', 'Stripped')] },
  stove: { label: 'Stove', sample: 'stove', thing: { kind: 'stove', w: 1, d: 0.95, r: 0.48, turn: 0, lit: true }, size: [1, 0.95], turns: true, fields: [lit] },
}
const stone = {
  well: { label: 'Well', sample: 'well', thing: { kind: 'well', r: 0.7 }, fields: [] },
  fountain: { label: 'Fountain', sample: 'fountain', thing: { kind: 'fountain', r: 1.1 }, grows: [1.2, 5], fields: [] },
  statue: { label: 'Statue', sample: 'statue', thing: { kind: 'statue', r: 0.4, turn: 0 }, turns: true, fields: [] },
  altar: { label: 'Altar', sample: 'altar', thing: { kind: 'altar', w: 1.8, d: 0.9, turn: 0 }, size: [1.8, 0.9], turns: true, fields: [] },
  column: { label: 'Column', sample: 'column:standing', thing: { kind: 'column', r: 0.34, turn: 0, state: 'standing', fall: 40, length: 2.6 }, grows: [0.4, 1.6], fields: [choice('state', 'State', ['standing', 'broken', 'fallen'])] },
  brazier: { label: 'Brazier', sample: 'brazier', thing: { kind: 'brazier', r: 0.35, lit: true }, fields: [lit] },
  lantern: { label: 'Lantern', sample: 'lantern', thing: { kind: 'lantern', r: 0.16, lit: true }, fields: [lit] },
  rubble: { label: 'Rubble', sample: 'rubble', thing: { kind: 'rubble', r: 0.5, n: 7 }, grows: [0.5, 3], brush: true, fields: [] },
}
const ground = {
  road: { label: 'Road', sample: 'road', shape: 'line', thing: { kind: 'road', width: 1.2, ruts: true, curved: true }, clears: true, fields: [range('width', 'Width', 0.4, 4), check('ruts', 'Wheel ruts'), curved] },
  stream: { label: 'River', sample: 'stream', shape: 'line', thing: { kind: 'stream', width: 1.4, curved: true }, clears: true, fields: [range('width', 'Width', 0.4, 6), curved] },
  pool: { label: 'Pool', sample: 'water', shape: 'area', thing: { kind: 'pool', curved: true }, clears: true, fields: [curved] },
  paving: { label: 'Paving', sample: 'paved', shape: 'area', thing: { kind: 'paving', laid: 'flags', gone: 0 }, clears: true, fields: [choice('laid', 'Stones', { flags: 'Flagstones', cobbles: 'Cobbles' }), range('gone', 'Missing', 0, 0.8, 0.05, '%'), curved] },
  boards: { label: 'Floorboards', sample: 'boards', shape: 'area', thing: { kind: 'boards', turn: 0 }, clears: true, fields: [choice('turn', 'Laid', { 0: 'Across', 90: 'Down' })] },
  mud: { label: 'Mud', sample: 'mud:wet', shape: 'area', thing: { kind: 'mud', wet: 0.6, curved: true }, flat: true, bare: true, fields: [range('wet', 'Wet', 0, 1, 0.05, '%'), curved] },
  earth: { label: 'Bare earth', sample: 'mud:dry', shape: 'area', thing: { kind: 'bare', curved: true }, flat: true, bare: true, fields: [curved] },
  leaves: { label: 'Leaves', sample: 'leaves', shape: 'area', thing: { kind: 'leaves', density: 0.6, curved: true }, flat: true, bare: true, fields: [share('density', 'Cover'), curved] },
  moss: { label: 'Moss', sample: 'moss', shape: 'area', thing: { kind: 'moss', curved: true }, flat: true, bare: true, fields: [curved] },
  brambles: { label: 'Brambles', sample: 'brambles', shape: 'area', thing: { kind: 'brambles', curved: true }, bare: true, fields: [curved] },
  wall: { label: 'Wall', sample: 'stoneWall', shape: 'line', thing: { kind: 'wall', width: 0.5 }, clears: true, fields: [choice('of', 'Built of', { stone: 'Stone', timber: 'Timber' }), range('width', 'Width', 0.2, 1.2), check('low', 'Low or ruined'), curved] },
  palisade: { label: 'Stakes', sample: 'palisade', shape: 'line', thing: { kind: 'palisade', gone: 0.05 }, clears: true, fields: [range('gone', 'Missing', 0, 0.8, 0.05, '%'), curved] },
  bridge: { label: 'Bridge', sample: 'footbridge', shape: 'line', ends: 2, thing: { kind: 'bridge', width: 1.2 }, clears: true, fields: [range('width', 'Width', 0.6, 3), check('ropes', 'Ropes')] },
  ledge: { label: 'Ledge', sample: 'ledge', shape: 'line', thing: { kind: 'ledge', side: 1, drop: 0.8, curved: true }, clears: true, fields: [choice('side', 'Falls to', { 1: 'The right', '-1': 'The left' }), range('drop', 'Drop', 0.3, 2), curved] },
  ravine: { label: 'Ravine', sample: 'ravine', shape: 'line', thing: { kind: 'ravine', width: 1.8, floor: 'dark', curved: true }, clears: true, fields: [range('width', 'Width', 0.8, 5), choice('floor', 'Bottom', { dark: 'Dark', water: 'Water' }), curved] },
}
const words = { label: { label: 'Label', sample: 'label', thing: { kind: 'label', text: 'Label', size: 0.8, turn: 0 }, turns: true, flat: true, fields: [text('text', 'Words'), range('size', 'Letters', 0.4, 2.4)] } }

// ---- Dungeons ----------------------------------------------------------------
const doors = { door: 'Door', arch: 'Open arch', gate: 'Gate', secret: 'Secret door', vault: 'Vault door' }
const cells = (label, sample, plan, more) => ({ label, sample, shape: 'cells', fields: [name], ...more, thing: { plan, ...more?.thing } })
const rooms = {
  room: cells('Room', 'room', 'room'),
  round: cells('Round room', 'round', 'round', { thing: { round: true }, square: true }),
  corridor: cells('Corridor', 'corridor', 'corridor', { fields: [] }),
  cave: cells('Cave', 'cave', 'cave', { thing: { round: true } }),
  chasm: cells('Chasm', 'chasm', 'chasm', { fields: [] }),
  span: cells('Bridge', 'bridge', 'bridge', { fields: [] }),
  stairs: cells('Stairs', 'stairs', 'stairs', { thing: { way: 'S' }, fields: [choice('way', 'Lead down to', { N: 'North', E: 'East', S: 'South', W: 'West' })] }),
}
const links = Object.fromEntries(Object.entries(doors).map(([kind, label]) => [kind, { label, sample: kind === 'door' ? 'door:single' : kind, shape: 'link', thing: { plan: 'link', door: kind }, fields: [choice('door', 'Kind', doors), { key: 'len', title: 'Width', min: 1, max: 4, step: 1, unit: ' cells' }] }]))
const from = (kit, ...list) => Object.fromEntries(list.map(key => [key, kit[key]]))

// ---- Towns -------------------------------------------------------------------
const covers = { '': 'As it comes', terracotta: 'Terracotta', slate: 'Slate', thatch: 'Thatch', shingle: 'Shingle', lead: 'Lead', copper: 'Copper' }
const wealth = choice('wealth', 'Wealth', ['poor', 'modest', 'rich'])
const building = (label, kind, w, d, more) => ({ label, sample: kind, thing: { kind, turn: 0 }, size: [w, d], grows: [0.4, 6], turns: true, fields: [name, choice('cover', 'Roof', covers)], ...more })
const laid = { cobbles: 'Cobbles', flags: 'Flagstones', earth: 'Earth' }
const quarters = {
  district: { label: 'District', sample: 'district:medieval', shape: 'area', seeded: true, thing: { kind: 'district', streets: 'medieval', density: 0.8, wealth: 'modest', trade: 'homes', paved: 'cobbles', edges: true }, fields: [name, choice('streets', 'Streets', { medieval: 'Winding', grid: 'Grid', radial: 'From the middle' }), choice('trade', 'Trade', { homes: 'Homes', market: 'Market', port: 'Port', farms: 'Farms' }), wealth, share('density', 'Density'), choice('paved', 'Paving', laid), check('edges', 'Street round it')] },
  village: { label: 'Village', sample: 'village', shape: 'area', seeded: true, thing: { kind: 'village', density: 0.7, wealth: 'modest', green: 'pond', farmed: 0.6 }, fields: [name, wealth, share('density', 'Houses'), range('farmed', 'Farmland', 0, 1, 0.05, '%'), choice('green', 'On the green', { pond: 'Pond', well: 'Well', trees: 'Trees' })] },
  castle: { label: 'Castle', sample: 'castle:round', shape: 'area', seeded: true, thing: { kind: 'castle', style: 'round', density: 0.7, ditch: true }, fields: [name, choice('style', 'Towers', ['round', 'square']), share('density', 'Buildings'), check('ditch', 'Moat')] },
}
const ways = {
  street: { label: 'Road', sample: 'street:cobbles', shape: 'line', thing: { kind: 'street', width: 0.6, laid: 'earth', curved: true }, fields: [name, choice('laid', 'Surface', laid), range('width', 'Width', 0.3, 1.2, 0.05), curved] },
  river: { label: 'River', sample: 'canal:earth', shape: 'line', thing: { kind: 'canal', width: 1, banks: 'earth', curved: true }, fields: [name, range('width', 'Width', 0.4, 3), choice('banks', 'Banks', { earth: 'Earth', stone: 'Stone' }), curved] },
  water: { label: 'Water', sample: 'water', shape: 'area', thing: { kind: 'water', curved: true }, fields: [name, curved] },
  ramparts: { label: 'Town wall', sample: 'wall', shape: 'area', thing: { kind: 'ramparts', towers: 'round', moat: false }, fields: [choice('towers', 'Towers', { round: 'Round', square: 'Square', bastion: 'Bastions' }), check('moat', 'Moat')] },
  wall: { label: 'Wall', sample: 'wall:open', shape: 'line', thing: { kind: 'wall', towers: 'round' }, fields: [choice('towers', 'Towers', { round: 'Round', square: 'Square' })] },
  plaza: { label: 'Square', sample: 'plaza', shape: 'area', thing: { kind: 'plaza', laid: 'flags', stalls: false }, fields: [name, choice('laid', 'Surface', { ...laid, grass: 'Grass' }), check('stalls', 'Market stalls')] },
  span: { label: 'Bridge', sample: 'bridge', shape: 'line', ends: 2, thing: { kind: 'bridge', width: 0.6, of: 'stone' }, fields: [choice('of', 'Built of', { stone: 'Stone', timber: 'Timber' }), range('width', 'Width', 0.3, 1.4, 0.05), check('houses', 'Houses on it')] },
}
const houses = {
  house: building('House', 'house', 0.85, 1.2), shop: building('Shop', 'shop', 0.95, 1.25), tavern: building('Tavern', 'tavern', 1.75, 1.8),
  temple: building('Temple', 'temple', 2, 2.8), townHall: building('Town hall', 'townHall', 2.9, 2), guildhall: building('Guildhall', 'guildhall', 2.2, 1.75),
  warehouse: building('Warehouse', 'warehouse', 1.5, 2.3), barn: building('Barn', 'barn', 1.15, 1.9), farm: building('Farm', 'farm', 3.2, 2.6, { grows: [2, 6], fields: [name, choice('cover', 'Roof', { thatch: 'Thatch', shingle: 'Shingle', terracotta: 'Terracotta' })] }),
  windmill: { label: 'Windmill', sample: 'windmill', thing: { kind: 'windmill', r: 0.5, turn: 24 }, turns: true, fields: [name] },
  watermill: building('Watermill', 'watermill', 1, 1.3), tower: { label: 'Tower', sample: 'turret', thing: { kind: 'tower', r: 0.4, turn: 0, of: 'round', cover: '' }, grows: [0.4, 2], turns: true, fields: [name, choice('of', 'Shape', ['round', 'square']), choice('cover', 'Roof', { '': 'Battlements', slate: 'Slate', terracotta: 'Terracotta', shingle: 'Shingle' })] },
}
const greens = {
  tree: { label: 'Tree', sample: 'tree:oak', thing: { kind: 'tree', r: 0.3, of: 'oak' }, grows: [0.3, 1.4], brush: true, fields: [choice('of', 'Kind', { oak: 'Oak', fruit: 'Fruit tree', fir: 'Fir', bare: 'Bare' })] },
  fields: { label: 'Fields', sample: 'fields', shape: 'area', seeded: true, thing: { kind: 'fields' }, fields: [name] },
  orchard: { label: 'Orchard', sample: 'orchard', shape: 'area', seeded: true, thing: { kind: 'orchard' }, fields: [name] },
  garden: { label: 'Garden', sample: 'garden:formal', shape: 'area', seeded: true, thing: { kind: 'garden', of: 'kitchen' }, fields: [name, choice('of', 'Kind', { kitchen: 'Kitchen garden', lawn: 'Lawn', formal: 'Formal' })] },
  graveyard: { label: 'Graveyard', sample: 'graveyard', shape: 'area', seeded: true, thing: { kind: 'graveyard' }, fields: [name] },
  copse: { label: 'Copse', sample: 'trees', shape: 'area', seeded: true, thing: { kind: 'trees', of: 'oak' }, fields: [name, choice('of', 'Kind', { oak: 'Oak', fruit: 'Fruit trees', fir: 'Fir', bare: 'Bare' })] },
  well: { label: 'Well', sample: 'well', thing: { kind: 'well', r: 0.34 }, fields: [] },
  fountain: { label: 'Fountain', sample: 'fountain', thing: { kind: 'fountain', r: 0.5 }, grows: [0.5, 2], fields: [] },
  monument: { label: 'Monument', sample: 'monument', thing: { kind: 'monument', r: 0.4, turn: 0 }, turns: true, fields: [name] },
  haystack: { label: 'Haystack', sample: 'haystack', thing: { kind: 'haystack', r: 0.16 }, brush: true, fields: [] },
}
const afloat = {
  quay: { label: 'Quay', sample: 'quay', shape: 'line', thing: { kind: 'quay', width: 0.8, side: 1 }, fields: [name, choice('side', 'Water on', { 1: 'The left', '-1': 'The right' }), range('width', 'Width', 0.4, 1.6)] },
  pier: { label: 'Pier', sample: 'pier', shape: 'line', ends: 2, thing: { kind: 'pier', width: 0.32 }, fields: [range('width', 'Width', 0.2, 0.8, 0.05)] },
  crane: { label: 'Crane', sample: 'crane', thing: { kind: 'crane', r: 0.35, turn: 0 }, turns: true, fields: [] },
  ship: { label: 'Ship', sample: 'ship', thing: { kind: 'ship', turn: 0, sails: 'furled' }, size: [2.6, 0.75], grows: [1, 6], turns: true, fields: [choice('sails', 'Sails', { furled: 'Furled', set: 'Set', '': 'None' })] },
  boat: { label: 'Boat', sample: 'boat', thing: { kind: 'boat', turn: 0 }, size: [0.6, 0.25], turns: true, fields: [] },
}

// ---- Regional maps -----------------------------------------------------------
const hands = { realm: 'Realm', region: 'Region', range: 'Mountains', wood: 'Wood', sea: 'Sea', water: 'River', city: 'City', town: 'Town', note: 'Note', title: 'Title' }
const sides = { e: 'East', w: 'West', n: 'North', s: 'South', ne: 'North-east', nw: 'North-west', se: 'South-east', sw: 'South-west' }
const place = (label, kind, size, foot = [1.1, 0.9], more) => ({ label, sample: kind, thing: { kind, size, foot, side: 's' }, grows: [0.3, 3.5], fields: [name, choice('side', 'Name stands', sides)], ...more })
const grown = { oak: 'Oak', beech: 'Beech', fir: 'Fir', poplar: 'Poplar', willow: 'Willow', palm: 'Palm', dead: 'Dead' }
const over = (label, kind, more) => ({ label, sample: kind, shape: 'area', seeded: true, thing: { kind, ...more?.thing }, fields: [name, ...more?.fields ?? []] })
const relief = {
  land: { label: 'Land', sample: 'sea', shape: 'area', seeded: true, thing: { kind: 'land', rough: 0.4 }, fields: [name, range('rough', 'Coast', 0, 1, 0.05, '%')] },
  lake: { label: 'Lake', sample: 'lake', shape: 'area', seeded: true, thing: { kind: 'lake', rough: 0.4 }, fields: [name, range('rough', 'Shore', 0, 1, 0.05, '%')] },
  river: { label: 'River', sample: 'river', shape: 'line', seeded: true, thing: { kind: 'river', width: 5 }, fields: [name, range('width', 'Width', 2, 14, 1)] },
  range: { label: 'Mountains', sample: 'range', shape: 'line', seeded: true, thing: { kind: 'range', height: 1.8, breadth: 3, shade: 'hatch' }, fields: [name, range('height', 'Height', 0.6, 3), range('breadth', 'Breadth', 1, 6), choice('shade', 'Shading', { hatch: 'Hatched', solid: 'Black', bare: 'None' })] },
  hills: over('Hills', 'hills'),
  forest: over('Forest', 'forest', { thing: { trees: 'oak', tint: '' }, fields: [choice('trees', 'Trees', grown), choice('tint', 'Color', { '': 'None', verdigris: 'Green', ochre: 'Yellow', umber: 'Brown' })] }),
  marsh: over('Marsh', 'marsh'), dunes: over('Dunes', 'dunes'), grass: over('Grass', 'grass'), waste: over('Waste', 'waste'), fields: over('Fields', 'fields'),
  scarp: { label: 'Cliff', sample: 'scarp', shape: 'line', seeded: true, thing: { kind: 'scarp', side: 1 }, fields: [choice('side', 'Falls to', { 1: 'The right', '-1': 'The left' })] },
  mountain: { label: 'Peak', sample: 'mountain:hatch', thing: { kind: 'mountain', size: 1.8, foot: [1.1, 1], side: 's', shade: 'hatch' }, grows: [0.5, 5], brush: true, fields: [name, choice('shade', 'Shading', { hatch: 'Hatched', solid: 'Black', bare: 'None' })] },
  volcano: { label: 'Volcano', sample: 'volcano', thing: { kind: 'volcano', size: 1.8, foot: [1.3, 1], side: 's' }, grows: [0.8, 5], fields: [name] },
  tree: { label: 'Tree', sample: 'tree:oak', thing: { kind: 'tree', size: 0.75, foot: [0.8, 1], trees: 'oak' }, grows: [0.3, 2.5], brush: true, fields: [choice('trees', 'Kind', grown)] },
}
const routes = {
  road: { label: 'Road', sample: 'road:road', shape: 'line', seeded: true, thing: { kind: 'road', of: 'track' }, fields: [name, choice('of', 'Kind', { track: 'Track', road: 'Made road', path: 'Path' })] },
  border: { label: 'Border', sample: 'border:chain', shape: 'line', seeded: true, thing: { kind: 'border', of: 'chain' }, fields: [choice('of', 'Kind', { chain: 'Dots and dashes', dots: 'Dots', dashes: 'Dashes', double: 'Double' })] },
  rampart: { label: 'Long wall', sample: 'rampart', shape: 'line', thing: { kind: 'rampart' }, fields: [name] },
  realm: { label: 'Realm', sample: 'wash', shape: 'area', seeded: true, thing: { kind: 'wash', color: 'ochre', banded: true }, fields: [name, choice('color', 'Color', { woad: 'Blue', verdigris: 'Green', ochre: 'Yellow', madder: 'Red', umber: 'Brown', plum: 'Plum' }), check('banded', 'Edge only')] },
}
const places = {
  city: place('City', 'city', 1.4, [1.45, 1.15]), town: place('Town', 'town', 1, [1.6, 1.15]), village: place('Village', 'village', 0.7, [1.5, 1]), keep: place('Castle', 'keep', 0.9, [1.3, 1]), tower: place('Tower', 'tower', 1, [0.5, 1]),
  ruin: place('Ruin', 'ruin', 0.8), stones: place('Standing stones', 'stones', 0.7), barrow: place('Barrow', 'barrow', 0.7), cave: place('Cave', 'cave', 0.8), camp: place('Camp', 'camp', 0.6, [1.5, 1]), mill: place('Mill', 'mill', 0.9, [0.8, 1]), beacon: place('Beacon', 'beacon', 0.8, [0.6, 1]),
}
const flip = check('flip', 'Facing the other way')
const beast = (label, kind, size, foot) => ({ label, sample: kind, thing: { kind, size, foot, side: 's' }, grows: [0.5, 5], fields: [name, flip] })
const beasts = { ship: beast('Ship', 'ship', 1, [1, 1]), serpent: beast('Sea serpent', 'serpent', 1.8, [1, 0.5]), whale: beast('Whale', 'whale', 1.3, [1, 0.6]), dragon: beast('Dragon', 'dragon', 2.6, [1.2, 0.85]) }
// Lettering on a town or a regional map, in any of Atlas's hands.
const lettering = hand => ({
  label: { label: 'Label', sample: 'atlas label:town', thing: { kind: 'label', text: 'Name', hand, scale: 1, turn: 0 }, turns: true, flat: true, fields: [{ ...text('text', 'Words'), rows: 2 }, choice('hand', 'Style', hands), range('scale', 'Letters', 0.5, 2.5, 0.1, '×')] },
  title: { label: 'Title', sample: 'atlas cartouche', thing: { kind: 'title', text: 'A New Land', note: '', of: 'scroll', scale: 1 }, flat: true, fields: [text('text', 'Title'), text('note', 'Below it'), choice('of', 'Panel', { scroll: 'Scroll', notched: 'Notched', ruled: 'Ruled' })] },
  rose: { label: 'Compass', sample: 'atlas rose:8 points', thing: { kind: 'rose', r: 1.2 }, grows: [1, 6], flat: true, fields: [range('north', 'North', 0, 345, 15, '°')] },
  scale: { label: 'Scale', sample: 'atlas scaleBar', thing: { kind: 'scale', step: 10, said: 'Miles' }, size: [6, 1], flat: true, fields: [range('step', 'Each length', 1, 200, 1), text('said', 'Measured in')] },
})

export const kits = {
  field: { style: 'paint', groups: { Ground: ground, Nature: nature, Camp: camp, Goods: stores, Stone: stone, Words: words } },
  plan: { style: 'ink', groups: {
    Rooms: rooms, Doors: links,
    Furniture: { ...from(stone, 'column', 'altar', 'statue', 'well', 'fountain', 'brazier', 'lantern', 'rubble'), ...from(stores, 'table', 'stool', 'bunk', 'stove', 'chest', 'crate', 'barrel', 'sack'), ...from(camp, 'rack', 'torch', 'bedroll', 'fire'),
      pool: ground.pool },
    Words: words,
  } },
  town: { style: 'town', groups: { Quarters: quarters, 'Roads and water': ways, Buildings: houses, Greens: greens, Harbor: afloat, Words: lettering('note') } },
  chart: { style: 'atlas', groups: { Land: relief, Routes: routes, Places: places, Creatures: beasts, Words: lettering('region') } },
}
const all = Object.fromEntries(Object.entries(kits).map(([medium, { groups }]) => [medium, Object.assign({}, ...Object.values(groups))]))
export const toolOf = (medium, tool) => tool === undefined ? undefined : all[medium]?.[tool]
export const mediumOf = ({ kind }) => ({ plan: 'plan', town: 'town', chart: 'chart' })[kind] ?? 'field'

// What can be changed about a thing: its tool's settings, its size and its turn. Generated
// things have no tool, and so the kind of thing says what there is.
export const lotFields = [
  choice('kind', 'Building', ['house', 'shop', 'tavern', 'warehouse', 'guildhall', 'temple', 'townHall', 'barn', 'shed']),
  choice('cover', 'Roof', covers), name,
]
export function toolFor(medium, thing) {
  const own = toolOf(medium, thing.tool)
  if (own) return own
  const same = Object.values(all[medium]).filter(tool => tool.thing.kind === thing.kind && !tool.shape)
  return same.find(tool => tool.thing[thing.kind] === thing[thing.kind]) ?? same[0] ?? { fields: [], thing: {}, turns: thing.turn !== undefined && !!thing.outline }
}
