// Limehouse Street — Parallel Universe Companion Module
// Brings the core systems that make After the Rain & Johansson World feel alive into 1888 Limehouse:
// 1) Victorian Purse (shillings & pence) + Satchel + numbered 1888 receipts + 3D prop links
// 2) Persistent 1888 Pocket Photo Album (saved plates with location/film captions)
// 3) Living Evening Diary & 5 soft evening errands ("An Evening on Narrow Street")
// 4) Cast & Street Chronicle (magazine-style profiles with subtle parallel-universe echoes)
// 5) Rotating 1888 loading lore facts

const STORAGE_KEY = 'limehouse_parallel_v1';

export const LIMEHOUSE_LORE = [
  'The Hound & Hen keeps a coal hearth roaring against the Thames mist — two pence buys a dark pint of Porter.',
  'Rosie’s Laundry steams late on Narrow Street; inside, a brass Johansson plate hints at a sister laundry across another century.',
  'Lizzie pauses under the gaslamps outside the saloon door while Polly warms up for the Concert Room.',
  'Down the east branch past the Pawnbroker, stone river stairs descend all the way to the Thames foreshore.',
  'Thuan walked in from the dockside wondering why the rain-slicked cobbles feel so much like a quiet harbour town far away.',
  'Press C (or tap the camera icon) to shoot 1888 Gaslight, Sepia, Silver Gelatin, or Wet Plate exposures into your Pocket Album.',
  'Look above the shopfronts: washing lines, chimney smoke, and oil-painted pub signs tell the street’s evening story.',
];

export const CATALOG = {
  porter: {
    id: 'porter',
    name: 'Pint of Dark Porter',
    venue: 'The Hound & Hen',
    pence: 2,
    prop3d: 'tankard',
    note: 'Pulled from the cellar cask into a heavy tapered pewter tankard.',
  },
  piemash: {
    id: 'piemash',
    name: 'Steak Pie & Mash',
    venue: 'The Hound & Hen',
    pence: 4,
    prop3d: null,
    note: 'Crisp suet pastry, hot mash, and bright green parsley liquor.',
  },
  linen: {
    id: 'linen',
    name: 'Pressed Linen Voucher',
    venue: "Rosie's Laundry",
    pence: 3,
    prop3d: 'flatiron',
    note: 'Stamped by Rosie’s copper boiler counter — collars starched by dawn.',
  },
  lantern: {
    id: 'lantern',
    name: 'Brass Hurricane Lantern',
    venue: 'Ship Chandlery',
    pence: 12,
    prop3d: 'lantern',
    note: 'Storm-proof ribbed brass lantern for the Thames fog and river stairs.',
  },
  matches: {
    id: 'matches',
    name: 'Box of Lucifer Matches',
    venue: 'Ship Chandlery',
    pence: 1,
    prop3d: null,
    note: 'Wax-dipped vestas kept dry in a tin-lined pocket box.',
  },
  watch: {
    id: 'watch',
    name: 'Pawn Ticket #1888 (Pocket Watch)',
    venue: 'Pawnbroker',
    pence: 6,
    prop3d: 'watch',
    note: 'Redemption slip for a chased gold hunter pocket watch, still ticking.',
  },
  eels: {
    id: 'eels',
    name: 'Hot Jellied Eels & Vinegar',
    venue: 'Eel & Pie House',
    pence: 3,
    prop3d: null,
    note: 'Steaming china bowl seasoned with chilli vinegar from the counter.',
  },
};

export const ERRANDS = [
  { id: 'greet-lizzie', title: 'Greet Lizzie outside The Hound & Hen', hint: 'Walk up to Lizzie on the north pavement and talk to her.' },
  { id: 'pub-order', title: 'Order at The Hound & Hen', hint: 'Step into The Hound & Hen and order a Porter (2d) or Pie & Mash (4d).' },
  { id: 'visit-rosies', title: "Visit Rosie's Laundry", hint: "Step inside Rosie's Laundry to see the copper boiler and brass plate." },
  { id: 'snap-plate', title: 'Capture an 1888 Plate', hint: 'Open the Pocket Camera (C) and take a photograph for your album.' },
  { id: 'river-stairs', title: 'Walk down to the Thames River Stairs', hint: 'Follow the east lane past the Pawnbroker to the dockside stairs.' },
];

export const CHRONICLE = [
  {
    id: 'lizzie',
    name: 'Lizzie',
    role: 'Cabaret Singer · Limehouse Street',
    dot: '#e8c474',
    echo: 'Parallel echo · Ruta (After the Rain & Johansson World)',
    quote: '“Keep close to the gaslamps tonight — the river fog rolls straight up Narrow Street before the nine o’clock bell.”',
    bio: 'Standing outside The Hound & Hen in her 1888 boned corset and velvet ribbons, Lizzie knows every regular, barge captain, and piano cue along Narrow Street.',
    teleport: [4.8, -2.1, 0.35],
  },
  {
    id: 'polly',
    name: 'Polly',
    role: 'Concert Room Headliner · 1888 Couture',
    dot: '#e87872',
    echo: 'Limehouse Original · Concert Room Arch',
    quote: '“Evening, love. The chairman’s tapping his gavel inside — we’re on right after the comic turn.”',
    bio: 'Dressed in garnet silk brocade, ecru pleated ruche, black opera gloves, and her signature crimson plume, Polly commands the Concert Room stage across the cobbles.',
    teleport: [-2.35, 1.65, -0.1],
  },
  {
    id: 'thuan',
    name: 'Thuan',
    role: 'Traveller from the Harbour',
    dot: '#f5c757',
    echo: 'Parallel echo · Thuận (Minato Shōten · After the Rain)',
    quote: '“Even with the gaslight, you can still smell tar and river salt drifting up from the dockside.”',
    bio: 'Strolling the damp flagstones between the pub and the chandlery, Thuan pauses at every lit shopfront — noticing an uncanny kinship between 1888 Limehouse and her own seaside shop after rain.',
    teleport: [2.8, -2.0, 0.25],
  },
  {
    id: 'rosies',
    name: "Rosie's Laundry",
    role: 'Steam Laundry & Mangle · North Row',
    dot: '#7ec4cf',
    echo: 'Parallel echo · R-Wash (After the Rain) & Rosie’s (Johansson World)',
    quote: '“Steam rises from the copper boiler while fresh linen sways above the wet cobbles.”',
    bio: 'The quiet anchor linking all three Johansson worlds: an 1888 Victorian steam laundry carrying a brass Johansson equipment plate on its brick wall.',
    teleport: [-15.2, -8.4, Math.PI],
  },
  {
    id: 'hound-hen',
    name: 'The Hound & Hen',
    role: 'Saloon Bar & Hearth · Hero Block',
    dot: '#e8a848',
    echo: 'Parallel echo · Evening Izakaya (Johansson World)',
    quote: '“Dark Porter 2d, Steak Pie & Mash 4d, and a coal fire that dries the Thames mist off your coat.”',
    bio: 'Modelled after old riverside London taverns with black-and-gold fascia, Georgian mullion windows, hanging oil-painted sign, and a glowing interior hearth.',
    teleport: [1.55, -7.25, Math.PI / 2],
  },
  {
    id: 'dockside',
    name: 'Limehouse Reach & River Stairs',
    role: 'Thames Foreshore · East Branch',
    dot: '#6ca0dc',
    echo: 'Parallel echo · Kitano Pier & Harbour Quay',
    quote: '“Low water ebb — Thames barges resting along the timber causeway under fog-veiled masts.”',
    bio: 'Where Narrow Street meets the tide. Follow the downstream branch past the Pawnbroker to stand on the weathered river stairs and watch the water.',
    teleport: [33.4, 42.5, 0],
  },
];

export function formatLsd(totalPence) {
  const p = Math.max(0, Math.round(totalPence));
  const shillings = Math.floor(p / 12);
  const pence = p % 12;
  if (shillings > 0 && pence > 0) return `${shillings}s ${pence}d`;
  if (shillings > 0) return `${shillings}s`;
  return `${pence}d`;
}

function limehouseTimeStr() {
  const now = new Date();
  const mins = String(now.getMinutes()).padStart(2, '0');
  // Map current minute into a cozy 1888 evening window (8:xx PM or 9:xx PM)
  const hr = (now.getHours() % 2 === 0) ? 8 : 9;
  return `${hr}:${mins} PM · 1888`;
}

export function startLoadingLore(el, interval = 4200) {
  if (!el) return () => {};
  let idx = Math.floor(Math.random() * LIMEHOUSE_LORE.length);
  const show = () => {
    el.textContent = LIMEHOUSE_LORE[idx % LIMEHOUSE_LORE.length];
    idx++;
  };
  show();
  const t = setInterval(show, interval);
  return () => clearInterval(t);
}

function defaultState() {
  return {
    pence: 30, // 2s 6d starting purse
    bag: [],   // [{ id, qty, receiptNo, time }]
    receipts: 0,
    errands: {},
    diary: [
      { time: limehouseTimeStr(), text: 'Stepped onto Limehouse Street in the evening Thames fog with 2s 6d in your pocket.' },
    ],
    album: [], // [{ id, dataUrl, place, lens, look, time }]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return { ...defaultState(), ...parsed };
  } catch {
    return defaultState();
  }
}

export function createParallelUniverse({ onToast, onTeleport, onInspect3D }) {
  const state = loadState();
  let activeTab = 'satchel';

  const btnBag = document.getElementById('btn-bag');
  const lblBag = document.getElementById('lbl-bag');
  const sheet = document.getElementById('journal-sheet');
  const btnClose = document.getElementById('journal-close');
  const tabBtns = Array.from(document.querySelectorAll('#journal-tabs button'));
  const bodyEl = document.getElementById('journal-body');
  const purseReadout = document.getElementById('journal-purse');

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // If album filled quota, trim oldest photo and retry once
      if (state.album.length > 3) {
        state.album.pop();
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
      }
    }
  }

  function bagCount() {
    return state.bag.reduce((sum, it) => sum + (it.qty || 1), 0);
  }

  function errandDoneCount() {
    return ERRANDS.filter((e) => state.errands[e.id]).length;
  }

  function syncPill() {
    const cnt = bagCount();
    if (lblBag) {
      lblBag.textContent = cnt > 0 ? `${formatLsd(state.pence)} · ${cnt}` : formatLsd(state.pence);
    }
    if (purseReadout) {
      purseReadout.textContent = `Purse: ${formatLsd(state.pence)} · Errands: ${errandDoneCount()}/${ERRANDS.length}`;
    }
  }

  function addDiary(text) {
    if (state.diary[0]?.text === text) return;
    state.diary.unshift({ time: limehouseTimeStr(), text });
    if (state.diary.length > 40) state.diary.length = 40;
    save();
  }

  function completeErrand(id, diaryNote) {
    if (!ERRANDS.some((e) => e.id === id)) return false;
    const isNew = !state.errands[id];
    if (isNew) {
      state.errands[id] = true;
      const err = ERRANDS.find((e) => e.id === id);
      addDiary(diaryNote || `Completed evening errand: ${err.title}.`);
      save();
      syncPill();
      if (onToast) onToast(`Notebook updated · ${err.title}`);
      if (sheet && !sheet.hidden) renderTab();
    }
    return isNew;
  }

  function buyItem(itemId) {
    const item = CATALOG[itemId];
    if (!item) return false;
    if (state.pence < item.pence) {
      if (onToast) onToast(`Need ${formatLsd(item.pence)} — open your Satchel to collect wharf wages.`);
      return false;
    }
    state.pence -= item.pence;
    state.receipts += 1;
    const receiptNo = `LH-1888-${String(state.receipts).padStart(2, '0')}`;
    const existing = state.bag.find((b) => b.id === item.id);
    if (existing) {
      existing.qty += 1;
      existing.receiptNo = receiptNo;
      existing.time = limehouseTimeStr();
    } else {
      state.bag.unshift({ id: item.id, qty: 1, receiptNo, time: limehouseTimeStr() });
    }
    addDiary(`Purchased ${item.name} (${formatLsd(item.pence)}) at ${item.venue} — Receipt ${receiptNo}.`);
    if (item.venue === 'The Hound & Hen') {
      state.errands['pub-order'] = true;
    }
    save();
    syncPill();
    if (onToast) onToast(`${item.name} (${formatLsd(item.pence)}) added to Satchel · ${receiptNo}`);
    if (sheet && !sheet.hidden) renderTab();
    return true;
  }

  function addPhotoPlate({ dataUrl, place, lens, look }) {
    if (!dataUrl) return;
    const id = `plate-${Date.now()}`;
    state.album.unshift({
      id,
      dataUrl,
      place: place || 'Limehouse Street',
      lens: lens || '35mm',
      look: look || 'Gaslight',
      time: limehouseTimeStr(),
    });
    if (state.album.length > 12) state.album.length = 12;
    const isNewErrand = completeErrand('snap-plate', `Exposed a ${look} plate (${lens}) at ${place || 'Limehouse Street'}.`);
    if (!isNewErrand) addDiary(`Exposed a ${look} plate (${lens}) at ${place || 'Limehouse Street'}.`);
    save();
    if (sheet && !sheet.hidden && activeTab === 'album') renderTab();
  }

  function notePlaceVisit(placeLabel) {
    const p = (placeLabel || '').toLowerCase();
    if (p.includes('laundry') || p.includes('rosie')) {
      completeErrand('visit-rosies', "Visited Rosie's Laundry and noticed the brass Johansson plate.");
    } else if (p.includes('river stairs') || p.includes('foreshore')) {
      completeErrand('river-stairs', 'Walked down the stone river stairs to the Thames foreshore.');
    }
  }

  function noteCharacterTalk(charId) {
    if (charId === 'lizzie') {
      completeErrand('greet-lizzie', 'Spoke with Lizzie under the gaslamps outside The Hound & Hen.');
    } else if (charId === 'thuan') {
      addDiary('Chatted with Thuan along the wet flagstones of Narrow Street.');
    } else if (charId === 'polly') {
      addDiary('Greeted Polly outside the Concert Room arch before her turn.');
    }
  }

  function renderSatchel() {
    const wrap = document.createElement('div');
    wrap.className = 'journal-section';

    const bar = document.createElement('div');
    bar.className = 'purse-summary-card';
    bar.innerHTML = `
      <div>
        <div class="purse-amt">${formatLsd(state.pence)}</div>
        <div class="purse-sub">1888 Pocket Purse · ${bagCount()} item${bagCount() === 1 ? '' : 's'} in Satchel</div>
      </div>
    `;
    const wageBtn = document.createElement('button');
    wageBtn.type = 'button';
    wageBtn.className = 'apple-pill pill-34 tertiary-pill';
    wageBtn.textContent = '+ 1s Wharf Wage';
    wageBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.pence += 12;
      addDiary('Collected 1s evening tally wage at the Limehouse wharf.');
      save();
      syncPill();
      renderTab();
      if (onToast) onToast('Collected 1s at the wharf.');
    });
    bar.appendChild(wageBtn);
    wrap.appendChild(bar);

    if (!state.bag.length) {
      const empty = document.createElement('p');
      empty.className = 'sheet-copy';
      empty.textContent = 'Your canvas satchel is empty. Visit The Hound & Hen, Rosie’s Laundry, Ship Chandlery, Pawnbroker, or Eel & Pie House to pick up 1888 keepsakes and receipts.';
      wrap.appendChild(empty);
    } else {
      const list = document.createElement('div');
      list.className = 'bag-list';
      for (const entry of state.bag) {
        const meta = CATALOG[entry.id];
        if (!meta) continue;
        const card = document.createElement('div');
        card.className = 'bag-item-card';
        card.innerHTML = `
          <div class="bag-item-top">
            <strong>${meta.name}${entry.qty > 1 ? ` ×${entry.qty}` : ''}</strong>
            <span class="receipt-tag">${entry.receiptNo}</span>
          </div>
          <div class="bag-item-meta">${meta.venue} · ${formatLsd(meta.pence)} · ${entry.time}</div>
          <div class="bag-item-note">${meta.note}</div>
        `;
        if (meta.prop3d && onInspect3D) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'apple-pill pill-34 amber-pill';
          btn.style.marginTop = '8px';
          btn.textContent = 'Inspect in 3D';
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            close();
            onInspect3D(meta.prop3d);
          });
          card.appendChild(btn);
        }
        list.appendChild(card);
      }
      wrap.appendChild(list);
    }
    return wrap;
  }

  function renderAlbum() {
    const wrap = document.createElement('div');
    wrap.className = 'journal-section';
    if (!state.album.length) {
      const empty = document.createElement('p');
      empty.className = 'sheet-copy';
      empty.textContent = 'No 1888 glass plates yet. Open the Pocket Camera (C) to shoot Gaslight, Sepia, Silver Gelatin, or Wet Plate photographs — every exposure is saved here automatically.';
      wrap.appendChild(empty);
      return wrap;
    }
    const grid = document.createElement('div');
    grid.className = 'album-grid';
    for (const pl of state.album) {
      const fig = document.createElement('div');
      fig.className = 'album-card';
      fig.innerHTML = `
        <img src="${pl.dataUrl}" alt="${pl.place}" loading="lazy">
        <div class="album-cap">
          <strong>${pl.place}</strong>
          <span>${pl.lens} · ${pl.look} · ${pl.time}</span>
        </div>
      `;
      const row = document.createElement('div');
      row.className = 'album-actions';
      const dl = document.createElement('button');
      dl.type = 'button';
      dl.className = 'apple-pill pill-34 tertiary-pill';
      dl.textContent = 'Save PNG';
      dl.addEventListener('click', (e) => {
        e.stopPropagation();
        const a = document.createElement('a');
        a.href = pl.dataUrl;
        a.download = `limehouse-1888-${pl.look.toLowerCase().replace(/\s+/g, '-')}.jpg`;
        a.click();
      });
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'apple-pill pill-34 tertiary-pill';
      del.textContent = 'Remove';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        state.album = state.album.filter((x) => x.id !== pl.id);
        save();
        renderTab();
      });
      row.append(dl, del);
      fig.appendChild(row);
      grid.appendChild(fig);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  function renderNotebook() {
    const wrap = document.createElement('div');
    wrap.className = 'journal-section';

    const h1 = document.createElement('h3');
    h1.className = 'journal-h3';
    h1.textContent = `An Evening on Narrow Street (${errandDoneCount()}/${ERRANDS.length})`;
    wrap.appendChild(h1);

    const errList = document.createElement('div');
    errList.className = 'errand-list';
    for (const er of ERRANDS) {
      const done = !!state.errands[er.id];
      const row = document.createElement('div');
      row.className = `errand-row${done ? ' done' : ''}`;
      row.innerHTML = `
        <span class="errand-check">${done ? '✓' : '○'}</span>
        <div>
          <div class="errand-title">${er.title}</div>
          <div class="errand-hint">${er.hint}</div>
        </div>
      `;
      errList.appendChild(row);
    }
    wrap.appendChild(errList);

    const h2 = document.createElement('h3');
    h2.className = 'journal-h3';
    h2.textContent = 'Evening Diary';
    wrap.appendChild(h2);

    const log = document.createElement('div');
    log.className = 'diary-list';
    for (const d of state.diary.slice(0, 12)) {
      const item = document.createElement('div');
      item.className = 'diary-item';
      item.innerHTML = `<span class="diary-time">${d.time}</span><span>${d.text}</span>`;
      log.appendChild(item);
    }
    wrap.appendChild(log);
    return wrap;
  }

  function renderChronicle() {
    const wrap = document.createElement('div');
    wrap.className = 'journal-section';
    const intro = document.createElement('p');
    intro.className = 'sheet-copy';
    intro.textContent = 'Limehouse Street (1888) shares a parallel-universe thread with After the Rain and Johansson World — familiar faces, laundries, and harbour corners reimagined under Victorian gaslight.';
    wrap.appendChild(intro);

    const list = document.createElement('div');
    list.className = 'chronicle-list';
    for (const c of CHRONICLE) {
      const card = document.createElement('div');
      card.className = 'chronicle-card';
      card.innerHTML = `
        <div class="chronicle-hdr">
          <span class="dot" style="background:${c.dot}"></span>
          <div>
            <strong>${c.name}</strong>
            <div class="chronicle-role">${c.role}</div>
          </div>
        </div>
        <div class="chronicle-echo">${c.echo}</div>
        <p class="chronicle-quote">${c.quote}</p>
        <p class="chronicle-bio">${c.bio}</p>
      `;
      if (c.teleport && onTeleport) {
        const go = document.createElement('button');
        go.type = 'button';
        go.className = 'apple-pill pill-34 tertiary-pill';
        go.textContent = `Go to ${c.name}`;
        go.addEventListener('click', (e) => {
          e.stopPropagation();
          close();
          onTeleport(...c.teleport);
          if (onToast) onToast(`Arrived at ${c.name}.`);
        });
        card.appendChild(go);
      }
      list.appendChild(card);
    }
    wrap.appendChild(list);
    return wrap;
  }

  function renderTab() {
    if (!bodyEl) return;
    syncPill();
    tabBtns.forEach((b) => {
      const on = b.dataset.tab === activeTab;
      b.classList.toggle('amber-pill', on);
      b.classList.toggle('tertiary-pill', !on);
      b.setAttribute('aria-selected', String(on));
    });
    bodyEl.innerHTML = '';
    if (activeTab === 'satchel') bodyEl.appendChild(renderSatchel());
    else if (activeTab === 'album') bodyEl.appendChild(renderAlbum());
    else if (activeTab === 'notebook') bodyEl.appendChild(renderNotebook());
    else bodyEl.appendChild(renderChronicle());
  }

  function open(tab) {
    if (tab) activeTab = tab;
    if (!sheet) return;
    renderTab();
    sheet.hidden = false;
  }

  function close() {
    if (sheet) sheet.hidden = true;
  }

  function toggle(tab) {
    if (sheet && !sheet.hidden && (!tab || tab === activeTab)) close();
    else open(tab);
  }

  btnBag?.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
  btnClose?.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  tabBtns.forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      activeTab = b.dataset.tab || 'satchel';
      renderTab();
    });
  });

  syncPill();

  return {
    isOpen: () => !!(sheet && !sheet.hidden),
    open,
    close,
    toggle,
    buyItem,
    addPhotoPlate,
    notePlaceVisit,
    noteCharacterTalk,
    getState: () => ({
      pence: state.pence,
      purse: formatLsd(state.pence),
      bagCount: bagCount(),
      errandsDone: errandDoneCount(),
      albumCount: state.album.length,
    }),
  };
}
