// The words people say in step 6 (D-092), as the planning chat and Matt wrote them (the plan doc, "Words for
// step 6"). They are shown as lines of text; voices and real conversations come with step 8.

/** What each of the six says when you first look at them close by, by how they treat you; and what anyone else says. */
export const GREETINGS = {
  odessa: { warm: ['There you are. Walk with me a minute.'], neutral: ['Morning. Mind the tide.'], cold: ['I’ve nothing for you today.'] },
  faye: { warm: ['My favorite associate! Have a Greater Good day.'], neutral: ['Welcome! Have you had your guide?'], cold: ['I forgive you. I’ve written that down.'] },
  lottie: { warm: ['Your stool’s free. I kept it that way.'], neutral: ['If you’re staying, sit.'], cold: ['I count the mugs when you leave.'] },
  amos: { warm: ['Good to see a friendly face. Come in, come in.'], neutral: ['Looking’s free.'], cold: ['Hands where I can see them, please.'] },
  junie: { warm: ['Here’s trouble. The good kind.'], neutral: ['You working or watching?'], cold: ['Not today. Not you.'] },
  eli: { warm: ['Sit a while. The nets can wait.'], neutral: ['Tide’s on the turn.'], cold: ['I’d sooner be left alone.'] },
  townsfolk: {
    warm: ['Good to have you home.', 'Morning to you!', 'Heard good things.'],
    neutral: ['Morning.', 'Mind yourself.', 'Tide’s coming.'],
    cold: ['Keep walking.', 'We know what you did.', 'Not near my door.'],
  },
};
/** Hated, or a serious crime remembered: they will not talk. */
export const REFUSAL = 'I’ve nothing to say to you.';
/** A gun in your hand, to whoever is near. */
export const DRAWN_GUN = ['Put that away!', 'Not in the square, for pity’s sake.'];
/** Caught in a private room: told to leave, and then told again. */
export const PRIVATE_ROOM = { warn: 'This isn’t your room. Out.', again: 'I asked you once.' };

/** Faye's favor: three guides to three neighbors. `takes`: whether they keep the pamphlet. */
export const PAMPHLETS = {
  ask: 'Could you do me the tiniest favor? Three guides, three neighbors. People take them so much better from one of their own.',
  done: 'Three guides placed! I’ve put a star by your name.',
  replies: {
    townsperson: { says: 'From you? All right, then.', takes: true },
    eli: { says: 'Another? I’ll keep it with the first.', takes: true },
    amos: { says: 'Very kind. I’ll read it tonight.', takes: true },
    lottie: { says: 'The fire thanks you.', takes: true },
    junie: { says: 'Hand me that and you’ll be wearing it.', takes: false },
    odessa: { says: 'You’re carrying her paper now? I’ll remember that.', takes: false, remembers: true },
  },
};
/** Odessa's favor: the Cult's banner by the square. */
export const BANNER = {
  ask: 'See that rag by the square? It went up in the night and nobody voted for it. Bring it to me.',
  done: 'Good. It’ll make a fine net patch.',
  faye: 'That banner was hand-stitched. I’m not angry. I’m noting it.',
};
