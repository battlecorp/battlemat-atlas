// The settings of the object that is picked up: those of its tool, its turn and its size.
import { label, scaled, sizeOf, turned } from './edit.mjs'
import { lotFields, toolFor } from './kits.mjs'
import { $, button, choices, field, hidePopup, make, select, showPopup, slider, toggle, words } from './ui.mjs'

// picker() gives the objects on the map, and map() what kind of map it is.
export function inspector(picker, map) {
  const fieldsOf = ({ thing, lot }) => lot ? lotFields : toolFor(map().medium, thing).fields
  const layered = ({ own, thing }) => own && !!thing.points && map().medium !== 'plan'
  function open(trigger) {
    showPopup(trigger, () => {
      const popup = $('#popup'), { chosen } = picker(), { thing, lot } = chosen, tool = toolFor(map().medium, thing)
      popup.append(make('h2', '', label(thing, map().medium)))
      // A lot only says what is changed about it, and a thing is changed whole.
      const now = () => picker().chosen?.thing ?? thing, set = (key, value) => picker().alter(one => ({ ...one, [key]: value }))
      for (const { key, title, values, min, max, step, unit, text, check } of fieldsOf(chosen)) {
        const value = key === 'len' ? thing.link.len : thing[key] ?? (lot && key === 'cover' ? '' : undefined)
        if (values) field(title, select(values, String(value ?? Object.keys(values)[0]), next => set(key, typeof value === 'number' && next !== '' ? +next : next)))
        else if (text) field(title, words(value ?? '', next => set(key, next)))
        else if (check) field(title, toggle(!!value, next => set(key, next)))
        else if (key === 'len') field(title, slider(value, { min, max, step, unit }, len => picker().alter(one => ({ ...one, link: { ...one.link, len } }))))
        else field(title, slider(value ?? min, { min, max, step, unit }, next => set(key, next), next => picker().alter(one => ({ ...one, [key]: next }), true)))
      }
      if (!lot && tool.turns) field('Turn', slider(Math.round(((thing.turn ?? 0) % 360 + 360) % 360), { max: 355, step: 5, unit: '°' }, turn => picker().alter(one => turned(one, turn)), turn => picker().alter(one => turned(one, turn), true)))
      if (!lot && tool.grows && !thing.points) {
        const [least, most] = tool.grows, size = one => Math.max(...sizeOf(one)), to = (one, next) => scaled(one, next / size(one), tool.grows)
        field('Size', slider(Math.min(most, Math.max(least, size(thing))), { min: least, max: most, step: 0.05 }, next => picker().alter(one => to(one, next)), next => picker().alter(() => to(now(), next), true)))
      }
      if (layered(chosen)) {
        const bar = choices({ back: 'To the back', front: 'To the front' }, '', way => { hidePopup(); picker().stack(way === 'front') })
        bar.classList.add('wide')
        popup.append(bar)
      }
      if (!popup.querySelector('.row')) popup.append(make('p', 'empty', 'Nothing to set.'))
      popup.append(button('Done', hidePopup, null, 'full'))
    }, 'inspect')
  }
  open.any = chosen => layered(chosen) || fieldsOf(chosen).length > 0 || (!chosen.lot && (!!toolFor(map().medium, chosen.thing).turns || (!!toolFor(map().medium, chosen.thing).grows && !chosen.thing.points)))
  return open
}
