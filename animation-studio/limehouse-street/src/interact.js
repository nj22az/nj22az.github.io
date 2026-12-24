// Interactive cast dialogue & 1888 Limehouse mini-activities (inspired by Johansson World).

const DIALOGUE = {
  lizzie: {
    name: 'Lizzie',
    role: 'Cabaret Singer · Limehouse',
    dot: '#e8c474',
    lines: [
      '“Keep close to the gaslamps tonight — the river fog rolls straight up Narrow Street before the nine o’clock bell.”',
      '“The hearth is roaring inside The Hound & Hen. Step through the Saloon Bar door if you want to warm your hands.”',
      '“Funny thing about Rosie’s Laundry down the row — the steam and soap always make me feel I’ve known another laundry just like it, somewhere bright after rain.”',
      '“Polly’s waiting across the cobbles by the Concert Room arch. Once the piano strikes up, you can hear it half-way to St Anne’s.”',
      '“Mind the wet setts by the kerb — the coal cart just went past and the tide is turning down at the stairs.”',
    ],
    action: { label: 'Where’s the Saloon Bar?', toast: 'Take the Saloon Bar door under the pub sign. Push it from either side.' },
  },
  thuan: {
    name: 'Sue',
    role: 'Visitor on Limehouse Street',
    dot: '#f5c757',
    lines: [
      '“Even with the gaslight, you can still smell tar and river salt drifting up from the dockside.”',
      '“I walked past Rosie’s Laundry and the Ship Chandlery earlier — every shopfront has its own little world inside, just like a quiet harbour town I remember.”',
      '“If you follow the lane east past the Pawnbroker, you can walk all the way down the river stairs to the Thames foreshore.”',
      '“Check your Satchel if you pick up a Porter, a lantern, or a pawn ticket — every shop here still writes out a proper numbered receipt.”',
    ],
    action: { label: 'Walk to River Stairs', teleport: [33.4, 42.5, 0], toast: 'Arrived at the Limehouse River Stairs.' },
  },
  polly: {
    name: 'Polly',
    role: 'Concert Room Singer',
    dot: '#e87872',
    lines: [
      '“Evening, love. The chairman’s tapping his gavel inside — we’re on right after the comic turn.”',
      '“Across the road is The Black Lantern, and down the west end you can see the masts in the dock basin.”',
      '“Try the Pocket Camera if you want a proper 1888 plate of the street — Silver Gelatin looks grand in this fog.”',
    ],
    action: { label: 'Open 1888 Camera', camera: true },
  },
};

const ACTIVITIES = {
  'hound-bill': [{label:'Ask Lizzie & Polly to check the bill', pubMeet:true}],
  'hound-call': [{label:'Pull the brass bell for Lizzie & Polly', pubBell:true}],
  'hound-door-stay': [{label:'Hook or release the door stay', pubHold:true}],
  'hound-hen': [
    { label: 'Order Pint of Porter (2d)', buy: 'porter' },
    { label: 'Order Pie & Mash (4d)', buy: 'piemash' },
    { label: 'Inspect Tankard in 3D', prop3d: 'tankard' },
  ],
  'river-stairs': [
    { label: 'Check Thames Tide', toast: 'Limehouse Reach · Low Water Ebb — barges resting along the timber causeway.' },
  ],
  laundry: [
    { label: 'Buy Pressed Linen Voucher (3d)', buy: 'linen' },
    { label: 'Inspect Flat Iron in 3D', prop3d: 'flatiron' },
    { label: 'Check the Copper Boiler', toast: 'Steam rises from Rosie’s copper boiler — fresh linen swaying on the street line.' },
  ],
  chandlery: [
    { label: 'Buy Hurricane Lantern (1s)', buy: 'lantern' },
    { label: 'Buy Lucifer Matches (1d)', buy: 'matches' },
    { label: 'Inspect Hurricane Lantern in 3D', prop3d: 'lantern' },
  ],
  chandler: [
    { label: 'Buy Hurricane Lantern (1s)', buy: 'lantern' },
    { label: 'Buy Lucifer Matches (1d)', buy: 'matches' },
    { label: 'Inspect Hurricane Lantern in 3D', prop3d: 'lantern' },
  ],
  pawnbroker: [
    { label: 'Redeem Watch Ticket #1888 (6d)', buy: 'watch' },
    { label: 'Inspect Pocket Watch in 3D', prop3d: 'watch' },
  ],
  'pie-eel': [
    { label: 'Order Hot Jellied Eels (3d)', buy: 'eels' },
  ],
};

export function createInteractions({ onTeleport, onToast, onOpenCamera, onInspect3D, onBuyItem, onTalk, onTalkLine, onTalkClose, onPubMeet, onPubBell, onPubHold }) {
  const talkSheet = document.getElementById('talk-sheet');
  const talkDot = document.getElementById('talk-dot');
  const talkTitle = document.getElementById('talk-title');
  const talkRole = document.getElementById('talk-role');
  const talkBody = document.getElementById('talk-body');
  const btnNext = document.getElementById('btn-talk-next');
  const btnAct = document.getElementById('btn-talk-action');
  const btnClose = document.getElementById('btn-talk-close');
  const inspectActions = document.getElementById('inspect-actions');

  const indices = { lizzie: 0, thuan: 0, polly: 0 };
  let activeChar = null;

  function renderTalk() {
    if (!activeChar || !talkSheet) return;
    const d = DIALOGUE[activeChar];
    const idx = indices[activeChar] % d.lines.length;
    if (talkDot) talkDot.style.background = d.dot;
    if (talkTitle) talkTitle.textContent = d.name;
    if (talkRole) talkRole.textContent = d.role;
    if (talkBody) talkBody.textContent = d.lines[idx];
    onTalkLine?.(activeChar,d.lines[idx]);
    if (btnAct) {
      if (d.action) {
        btnAct.hidden = false;
        btnAct.textContent = d.action.label;
      } else {
        btnAct.hidden = true;
      }
    }
  }

  function openTalk(id) {
    if (!DIALOGUE[id] || !talkSheet) return false;
    activeChar = id;
    renderTalk();
    talkSheet.hidden = false;
    if (onTalk) onTalk(id);
    return true;
  }

  function closeTalk() {
    if (talkSheet) talkSheet.hidden = true;
    onTalkClose?.();
    activeChar = null;
  }

  btnNext?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeChar) return;
    indices[activeChar] = (indices[activeChar] + 1) % DIALOGUE[activeChar].lines.length;
    renderTalk();
  });

  btnAct?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!activeChar) return;
    const act = DIALOGUE[activeChar].action;
    closeTalk();
    if (act?.teleport) {
      onTeleport(...act.teleport);
    } else if (act?.camera) {
      onOpenCamera();
    }
    if(act?.toast)onToast(act.toast);
  });

  btnClose?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeTalk();
  });

  function populateInspectActions(poiId) {
    if (!inspectActions) return;
    inspectActions.innerHTML = '';
    const acts = ACTIVITIES[poiId];
    if (!acts || !acts.length) {
      inspectActions.hidden = true;
      return;
    }
    inspectActions.hidden = false;
    for (const a of acts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'apple-pill pill-34 amber-pill';
      b.textContent = a.label;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if(a.pubMeet){onPubMeet?.();return;}
        if(a.pubBell){onPubBell?.();return;}
        if(a.pubHold){onPubHold?.();return;}
        if (a.buy && onBuyItem) onBuyItem(a.buy);
        else if (a.prop3d && onInspect3D) onInspect3D(a.prop3d);
        else if (a.toast) onToast(a.toast);
      });
      inspectActions.appendChild(b);
    }
  }

  return {
    isTalkOpen: () => !!(talkSheet && !talkSheet.hidden),
    openTalk,
    closeTalk,
    populateInspectActions,
  };
}
