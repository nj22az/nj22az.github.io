// Interactive cast dialogue & 1888 Limehouse mini-activities (inspired by Johansson World).

const DIALOGUE = {
  lizzie: {
    name: 'Lizzie',
    role: 'Cabaret Singer · Limehouse',
    dot: '#e8c474',
    lines: [
      '“Keep close to the gaslamps tonight — the river fog rolls straight up Narrow Street before the nine o’clock bell.”',
      '“The hearth is roaring inside The Hound & Hen. Step through the Saloon Bar door if you want to warm your hands.”',
      '“Polly’s waiting across the cobbles by the Concert Room arch. Once the piano strikes up, you can hear it half-way to St Anne’s.”',
      '“Mind the wet setts by the kerb — the coal cart just went past and the tide is turning down at the stairs.”',
    ],
    action: { label: 'Step into The Hound & Hen', teleport: [1.55, -7.25, Math.PI / 2], toast: 'Stepped inside The Hound & Hen.' },
  },
  thuan: {
    name: 'Thuan',
    role: 'Visitor on Limehouse Street',
    dot: '#f5c757',
    lines: [
      '“Even with the gaslight, you can still smell tar and river salt drifting up from the dockside.”',
      '“I walked past Rosie’s Laundry and the Ship Chandlery earlier — every shopfront has its own little world inside.”',
      '“If you follow the lane east past the Pawnbroker, you can walk all the way down the river stairs to the Thames foreshore.”',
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
  'hound-hen': [
    { label: 'Order Pint of Porter (2d)', toast: 'The landlord pulls a dark pint of Porter — 2d. Hearth fire crackles nearby.' },
    { label: 'Inspect Tankard in 3D', prop3d: 'tankard' },
    { label: 'Order Pie & Mash (4d)', toast: 'Hot meat pie, mash & parsley liquor served fresh at the bar — 4d.' },
  ],
  'river-stairs': [
    { label: 'Check Thames Tide', toast: 'Limehouse Reach · Low Water Ebb — barges resting along the timber causeway.' },
  ],
  laundry: [
    { label: 'Inspect Flat Iron in 3D', prop3d: 'flatiron' },
    { label: 'Check the Copper Boiler', toast: 'Steam rises from Rosie’s copper boiler — fresh linen swaying on the street line.' },
  ],
  chandlery: [
    { label: 'Inspect Hurricane Lantern in 3D', prop3d: 'lantern' },
  ],
  chandler: [
    { label: 'Inspect Hurricane Lantern in 3D', prop3d: 'lantern' },
  ],
};

export function createInteractions({ onTeleport, onToast, onOpenCamera, onInspect3D }) {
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
    return true;
  }

  function closeTalk() {
    if (talkSheet) talkSheet.hidden = true;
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
      if (act.toast) onToast(act.toast);
    } else if (act?.camera) {
      onOpenCamera();
    }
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
        if (a.prop3d && onInspect3D) onInspect3D(a.prop3d);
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
