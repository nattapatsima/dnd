// The Play tab: everything needed for a turn on one landscape screen.
import {
  SKILLS, abilityMod, acNow, attackLabel, fillNumbers, itemDamage, climbNow, coldStrikeBonus, hasAdvantage, reachText, speedNow, coverBonus, damageText, fmt, otherAttacks, passive, profBonus,
  rangeText, saveBonus, skillBonus, skillMark, sneakDice, toHit, hexDamage,
} from './derive.js';
import { TRANCE_TOOLS, TRANCE_WEAPONS } from './trance-options.js';

// Escape text for HTML. Apostrophes are left alone; attributes always use double quotes.
export const esc = (value) => String(value).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

export const ABILITIES = [['str', 'Str'], ['dex', 'Dex'], ['con', 'Con'], ['int', 'Int'], ['wis', 'Wis'], ['cha', 'Cha']];

export function chip(action, arg, label, on) {
  return `<button class="chip${on ? ' on' : ''}" data-action="${action}" data-arg="${esc(arg)}" aria-pressed="${Boolean(on)}">${esc(label)}</button>`;
}

// One tappable dot per flag. `filled(flag)` decides whether the dot is drawn filled.
export function dots(action, argPrefix, flags, filled, label) {
  return flags.map((flag, i) => (
    `<button class="dot${filled(flag) ? ' on' : ''}" data-action="${action}" data-arg="${esc(argPrefix)}${i}" aria-label="${esc(label)} ${i + 1}"></button>`
  )).join('');
}

// The message line under the rest buttons (and on Notes): the latest message, Undo when it can
// be undone, and Reload once a new version of the app is ready.
export function messageLine(ui = {}) {
  const text = ui.message || (ui.update ? 'New version ready' : '');
  return `<div id="message" class="label msg" role="status"><span>${esc(text)}</span>`
    + `${ui.canUndo ? '<button class="link" data-action="undo">Undo</button>' : ''}`
    + `${ui.update ? `<button class="link" data-action="reload-app">${ui.message ? 'Update' : 'Reload'}</button>` : ''}</div>`;
}

const stat = (label, value) => `<div><div class="label">${label}</div><b>${value}</b></div>`;

// Burst of Speed: the Speed cell itself is the toggle, so it costs no extra height.
const burstCell = (c, t) => `<button class="stat-btn${t.burst ? ' on' : ''}" data-action="toggle" data-arg="burst" aria-pressed="${Boolean(t.burst)}">`
  + `<div class="label">${t.burst ? 'Burst · no OAs' : 'Speed'}</div><b>${speedNow(c, t)}</b></button>`;

// Shadow Bind: one choice per long rest. Cover needs a 15-ft move in dim light or darkness each turn.
function shadowBindPanel(c, state) {
  const cover = state.bind === 'cover';
  const effect = {
    cold: `+${profBonus(c.level)} cold, one hit per turn`,
    cover: state.toggles.moved ? '+2 AC and Dex saves' : 'move 15 ft in the dark: +2 AC',
  }[state.bind] ?? 'pick after the ritual';
  return `<div class="panel" data-box="bind">
      <div class="label">Shadow Bind · ${esc(effect)}</div>
      <div class="chips">${chip('bind', 'cold', 'Cold', state.bind === 'cold')}${chip('bind', 'cover', 'Cover', cover)}${cover ? chip('toggle', 'moved', 'Moved 15 ft', state.toggles.moved) : ''}</div>
    </div>`;
}

// Trance: the rifle is fixed; the second weapon or tool is picked each long rest.
function trancePanel(state) {
  const option = (o) => `<option value="${esc(o.id)}"${o.id === state.trancePick ? ' selected' : ''}>${esc(o.name)}</option>`;
  return `<div class="panel" data-box="trance">
      <div class="row"><label class="label" for="trance-pick">Trance · Rifle +</label>
      <select id="trance-pick" data-trance aria-label="Trance second proficiency">
        <option value=""${state.trancePick ? '' : ' selected'}>Pick one</option>
        <optgroup label="Weapons">${TRANCE_WEAPONS.map(option).join('')}</optgroup>
        <optgroup label="Tools">${TRANCE_TOOLS.map(option).join('')}</optgroup>
      </select></div>
    </div>`;
}

// Hex is on: pick the ability whose checks the target makes with Disadvantage.
function hexPick(state) {
  const option = ([k, label]) => `<option value="${k}"${state.hexAbility === k ? ' selected' : ''}>Disadv. ${label} checks</option>`;
  return `<select class="hex-pick" data-hex-ability aria-label="Hex: Disadvantage on checks with">`
    + `<option value=""${state.hexAbility ? '' : ' selected'}>Disadv. on…</option>${ABILITIES.map(option).join('')}</select>`;
}

// Focus Points and what they buy (the Monk): the point dots, then one line per use.
function focusPanel(c, state) {
  const p = c.focusPanel;
  return `<div class="panel" data-box="focus">
      <div class="label">${esc(fillNumbers(c, p.title))}</div>
      ${c.resources.filter((r) => r.focus).map(useRow(state)).join('')}
      ${p.items.map((i) => `<div class="label"><b>${esc(i.name)}</b> · ${esc(fillNumbers(c, i.text))}</div>`).join('')}
    </div>`;
}

// Ways to hold a foe: who rolls to make each one work, then the check the foe needs to get out.
function holdPanel(c) {
  const p = c.holdPanel;
  const cells = [[p.title, p.note, 'Foe escapes'], ...p.items.map((i) => [i.name, i.hold, i.escape])];
  return `<div class="panel" data-box="hold"><table class="hold label"><tbody>${cells.map((cols, n) => {
    const tag = n ? 'td' : 'th';
    return `<tr>${cols.map((text) => `<${tag}>${esc(fillNumbers(c, text))}</${tag}>`).join('')}</tr>`;
  }).join('')}</tbody></table></div>`;
}

// Magic items the character makes: tap one on or off. The build sets how many can exist at once.
function magicItemsPanel(c, state) {
  const { items, max } = c.magicItems;
  return `<div class="panel" data-box="items">
      <div class="label">Magic items · ${state.items.length} of ${max} made</div>
      <div class="chips">${items.map((i) => chip('item', i.id, i.name, state.items.includes(i.id))).join('')}</div>
    </div>`;
}

// One daily use: its name, then a dot per use.
export const useRow = (state) => (r) => `<div class="row"><span>${esc(r.name)}</span><span class="dots">${dots('use', `${r.id}:`, state.uses[r.id] ?? [], (f) => !f, r.name)}</span></div>${r.note ? `<div class="label">${esc(r.note)}</div>` : ''}`;

// Bonus Actions worth a number at the table. The bonus is worked out from the build.
function bonusActionPanel(c) {
  const bonus = (b) => (b.skill ? skillBonus(c, b.skill) : abilityMod(c.abilities[b.ability]));
  return `<div class="panel" data-box="bonus-actions">
      <div class="label">Bonus Actions</div>
      ${c.playBonusActions.map((b) => `<div class="row"><span>${esc(b.name)}</span><b>${fmt(bonus(b))} ${esc(b.roll)}</b></div><div class="label">${esc(b.text)}</div>`).join('')}
    </div>`;
}

export function renderPlay(c, state, ui = {}) {
  const t = state.toggles;
  const shot = c.attacks.find((a) => a.main);
  const others = otherAttacks(c, state);
  const cold = coldStrikeBonus(c, state);
  const cover = coverBonus(c, state);
  const hex = hexDamage(c, t);
  // Spell slots and Focus Points sit in the middle column, the other daily uses in the right one.
  const slots = c.resources.filter((r) => r.slot);
  const hasAssistedAim = c.resources.some((r) => r.id === 'assistedAim');
  const hitText = `${hasAdvantage(t) ? '2d20 high' : 'd20'} ${fmt(toHit(c, shot, { assistedAim: t.assistedAim }))}`;
  const con = abilityMod(c.abilities.con);
  const conText = `${con < 0 ? '−' : '+'} ${Math.abs(con)}`;
  // Fifth stat cell: Climb, else Darkvision, else Size (which then leaves the hit dice row more room).
  const sizeInGrid = !c.darkvision && !c.climb;
  let fifthCell = stat('Size', c.size);
  if (c.darkvision) fifthCell = stat('Darkvision', `${c.darkvision} ft`);
  else if (c.climb) fifthCell = stat('Climb', `${climbNow(c, t)} ft`);
  const dice = c.hp.hitDice;
  const dieDots = (h) => dots('hit-die', `d${h.die}:`, state.hitDiceSpent[`d${h.die}`] ?? [], (f) => !f, `d${h.die} hit die`);
  let hitDice;
  if (dice.length === 1) {
    const [h] = dice;
    hitDice = `Hit ${h.count === 1 ? 'die' : 'dice'} ${h.count}d${h.die} ${conText}${dieDots(h)}`;
  } else {
    hitDice = `Hit dice ${dice.map((h) => `${h.count}d${h.die}${dieDots(h)}`).join(' ')} ${conText} each`;
  }

  return `
<div class="play">
  <section class="col">
    <div class="panel">
      <div class="label">Hit points</div>
      <div class="row"><span><span id="hp" class="big">${state.hp.current}</span><span class="muted"> / ${state.hp.max}</span></span><span class="muted">temp ${state.hp.temp}</span></div>
      <input id="amount" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="Amount" aria-label="Amount">
      <div class="btnrow"><button data-action="damage">Damage</button><button data-action="heal">Heal</button><button data-action="temp">Temp</button></div>
      <div id="error" class="error" role="alert">${esc(ui.error ?? '')}</div>
    </div>
    <div class="panel">
      <div class="label">Death saves</div>
      <div class="row"><span>Success</span><span class="dots">${dots('death-save', 'success:', state.deathSaves.success, (f) => f, 'Death save success')}</span></div>
      <div class="row"><span>Failure</span><span class="dots">${dots('death-save', 'failure:', state.deathSaves.failure, (f) => f, 'Death save failure')}</span></div>
    </div>
    <div class="panel stats">
      ${stat('AC', acNow(c, state))}${stat('Init', fmt(abilityMod(c.abilities.dex)))}${c.effects?.burst ? burstCell(c, t) : stat('Speed', speedNow(c, t))}
      ${stat('Prof', fmt(profBonus(c.level)))}${fifthCell}${stat('Passive', passive(c, 'perception'))}
    </div>
    <div class="row tight">${sizeInGrid ? '' : `<span class="label">Size ${c.size}</span>`}<span class="label${dice.length === 1 && dice[0].count > 5 ? ' many-dice' : ''}">${hitDice}</span></div>
  </section>

  <section class="col">
    <div class="panel">
      <div class="label">${{ melee: 'Attack', spell: 'Spell' }[shot.kind] ?? 'Shot'} · ${esc(shot.name)}</div>
      <div class="row"><span>To hit</span><span class="hit">${hitText}</span></div>
      <div class="row"><span>Damage</span><b>${damageText(c, shot, { bonus: itemDamage(c, state, shot) })}${shot.damageType ? ` ${esc(shot.damageType)}` : ''}${cold ? ` + ${cold} cold` : ''}${hex ? ` + ${esc(hex)}` : ''}</b></div>
      ${shot.sneak ? `<div class="row"><span>Sneak Attack</span><b>+${sneakDice(c)}</b></div>` : ''}
      <div class="label">${shot.rangeLabel ? esc(shot.rangeLabel) : shot.reach ? esc(reachText(c, shot, t)) : rangeText(shot, { assistedAim: t.assistedAim })} · ${esc(fillNumbers(c, shot.note))}</div>
      ${shot.extraLine ? `<div class="label">${esc(fillNumbers(c, shot.extraLine))}</div>` : ''}
      <div class="chips">${chip('toggle', 'advantage', 'Advantage', t.advantage)}${hasAssistedAim ? chip('toggle', 'assistedAim', 'Assisted Aim', t.assistedAim) : ''}${c.effects?.steadyAim ? chip('toggle', 'steadyAim', 'Steady Aim', t.steadyAim) : ''}${c.effects?.lengthened ? chip('toggle', 'lengthened', 'Lengthened Strike', t.lengthened) : ''}${c.effects?.hex ? chip('toggle', 'hex', 'Hex', t.hex) : ''}${c.effects?.hex && t.hex ? hexPick(state) : ''}</div>
    </div>
    <div class="panel">
      <div class="label">${c.keySpells ? 'Key spells' : 'Other attacks'}</div>
      ${others.map((a) => `<div class="row"><span>${esc(attackLabel(c, a, t))}</span><b>${fmt(toHit(c, a, { assistedAim: t.assistedAim }))} · ${damageText(c, a, { compact: true, bonus: itemDamage(c, state, a) })}${hex ? `+${esc(hex.split(' ')[0])}` : ''}</b></div>`).join('')}
      ${(c.keySpells ?? []).map((s) => `<div class="row"><span>${esc(s.name)}</span><b>${esc(fillNumbers(c, s.summary))}</b></div>`).join('')}
    </div>
    ${c.focusPanel ? focusPanel(c, state) : ''}
    ${c.playBonusActions ? bonusActionPanel(c) : ''}
    ${c.rifle ? `<div class="panel row ammo"><span>Rifle</span><span class="dots">${dots('shot', '', state.shotsFired, (f) => !f, 'Rifle shot')}</span><button data-action="reload" aria-label="Reload from ${state.bullets} spare bullets">Reload · <span id="bullets">${state.bullets}</span></button></div>` : ''}
    ${slots.length ? `<div class="panel" data-box="slots"><div class="label">Spell slots</div>${slots.map(useRow(state)).join('')}</div>` : ''}
    ${c.magicItems ? magicItemsPanel(c, state) : ''}
    ${c.holdPanel ? messageLine(ui) : '' /* the table fills the right column */}
  </section>

  <section class="col">
    <div class="panel">
      <div class="label">Daily uses</div>
      ${c.resources.filter((r) => !r.slot && !r.focus && !r.companion).map(useRow(state)).join('')}
      <div class="row"><span>Inspiration</span>${chip('toggle', 'inspiration', 'Have it', t.inspiration)}</div>
      ${c.playNote ? `<div class="label">${esc(fillNumbers(c, c.playNote))}</div>` : ''}
    </div>
${c.shadowBind ? shadowBindPanel(c, state) : ''}
${c.trance ? trancePanel(state) : ''}
${c.holdPanel ? holdPanel(c) : ''}
    <div class="btnrow rest"><button data-action="short-rest">Short rest</button><button data-action="long-rest">Long rest</button></div>
    ${c.holdPanel ? '' : messageLine(ui)}
  </section>
</div>

<div class="panel abilities" data-box="abilities">
  <div class="ab-grid">${ABILITIES.map(([k, label]) => `<div><div class="label">${label} ${c.abilities[k]}</div><b>${fmt(abilityMod(c.abilities[k]))}</b><div class="label">save ${fmt(saveBonus(c, k) + (k === 'dex' ? cover : 0))}${c.saveProf.includes(k) ? ' ●' : ''}</div></div>`).join('')}</div>
  <div class="label">${esc(c.traitsLine)}</div>
</div>

<div class="panel">
  <div class="label">Your skills · ● proficient, ●● expertise · full list on Checks</div>
  <div>${c.playSkills.map((id) => `${SKILLS[id].name} ${fmt(skillBonus(c, id))}${skillMark(c, id) === '●●' ? ' ●●' : ''}`).join(' · ')}</div>
</div>`;
}
