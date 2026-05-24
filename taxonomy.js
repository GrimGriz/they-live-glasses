// ============================================================
// THEY LIVE — Taxonomy
// 24 archetypes across 4 suits, plus 2 meta classifications.
// Single source of truth: feeds the system prompt in background.js
// and the suit color table consumed by content.js / overlay.css.
// ============================================================

export const SUITS = {
  CONTROL:    { color: '#ff2222', glow: 'rgba(255,34,34,0.4)',   label: 'CONTROL' },
  EMOTION:    { color: '#ff8800', glow: 'rgba(255,136,0,0.4)',   label: 'EMOTION' },
  ASPIRATION: { color: '#ffcc00', glow: 'rgba(255,204,0,0.4)',   label: 'ASPIRATION' },
  EXTRACTION: { color: '#aa44ff', glow: 'rgba(170,68,255,0.4)',  label: 'EXTRACTION' },
  META:       { color: '#ffffff', glow: 'rgba(255,255,255,0.4)', label: 'SAVING THROW' },
  NONE:       { color: '#666666', glow: 'rgba(102,102,102,0.2)', label: 'UNCLASSIFIED' }
};

// Each archetype: short = one-liner for system prompt, long = mechanic explanation
// from spec-v2.md §"The Taxonomy" — preserved verbatim where possible.
export const ARCHETYPES = [
  // --- CONTROL (Red) ---
  {
    id: 1, name: 'OBEY', suit: 'CONTROL',
    title: 'Generic Authority Enforcement',
    short: 'Credentials replace arguments. Status substitutes for substance.',
    mechanic: 'Short-circuits critical evaluation by substituting status for substance. You don\'t assess the claim — you assess the claimant\'s right to make it.'
  },
  {
    id: 2, name: 'TRIBE', suit: 'CONTROL',
    title: 'Binary Tribalism Engine',
    short: 'Us/them sorting. Affiliation signaling over information processing.',
    mechanic: 'Engagement driven by affiliation signaling, not information processing. Sharing = declaring allegiance. The algorithm monetizes both sides symmetrically.'
  },
  {
    id: 3, name: 'VIRTUE', suit: 'CONTROL',
    title: 'Moral Performance Display',
    short: 'Declaring values replaces taking action. Sharing feels like doing.',
    mechanic: 'Social reward for stated values without behavioral cost. Sharing feels like doing. The cause becomes a stage prop for identity maintenance.'
  },
  {
    id: 4, name: 'AUTHORITY', suit: 'CONTROL',
    title: 'Expert Theater',
    short: 'Constructed expertise persona. The thread is a leash.',
    mechanic: 'Asymmetric legibility: the poster performs knowing while the reader performs learning. The relationship is parasocial mentorship. The thread is a leash.'
  },
  {
    id: 5, name: 'CONFORM', suit: 'CONTROL',
    title: 'Manufactured Consensus',
    short: 'Ratios as arguments. Social proof replaces evaluation. The number IS the argument.',
    mechanic: 'Replaces individual evaluation with crowd signal. The viral metric substitutes for truth-testing. You adopt the position to avoid the cost of disagreement.'
  },
  {
    id: 6, name: 'SILENCE', suit: 'CONTROL',
    title: 'Censorship Narrative Engine',
    short: '"Share before they delete this." Virality framed as rebellion.',
    mechanic: 'Sharing becomes rebellion. The post immunizes itself against being ignored — if you don\'t engage, "they" won. Virality is framed as a moral imperative.'
  },

  // --- EMOTION (Orange) ---
  {
    id: 7, name: 'RAGE', suit: 'EMOTION',
    title: 'Outrage Bait Engine',
    short: 'Anger increases sharing velocity and decreases critical evaluation. The anger is the product.',
    mechanic: 'Anger increases sharing velocity and decreases critical evaluation. The physiological arousal state makes you act (share, reply, quote) before you think. The platform captures the action.'
  },
  {
    id: 8, name: 'FEAR', suit: 'EMOTION',
    title: 'Ambient Threat Loop',
    short: 'Threat is precisely vague enough to need more scrolling. Resolution never comes.',
    mechanic: 'Uncertainty sustains attention. The amygdala hijack keeps you in the feed seeking resolution that the feed is designed never to provide. Fear is the scroll engine.'
  },
  {
    id: 9, name: 'ENVY', suit: 'EMOTION',
    title: 'Comparison Engine',
    short: 'Upward social comparison triggering inadequacy. The quiet, persistent erosion.',
    mechanic: 'Upward social comparison triggers inadequacy without naming it. You don\'t feel manipulated — you feel behind. The purchase, the diet, the productivity system all present themselves as solutions to the problem the post just created.'
  },
  {
    id: 10, name: 'WEEP', suit: 'EMOTION',
    title: 'Sentimentality Weapon',
    short: 'Weaponized tenderness enforcing normative life scripts through "who could argue with this?"',
    mechanic: 'Sentimentality short-circuits analysis the same way rage does, but the arousal is warmth instead of heat. You share because not sharing feels cold. The normative frame is smuggled in under the feeling.'
  },
  {
    id: 11, name: 'DOOM', suit: 'EMOTION',
    title: 'Nihilism Engine',
    short: 'Learned helplessness as realism. Paralysis disguised as awareness. "We\'re cooked."',
    mechanic: 'Paralysis disguised as awareness. If nothing can be done, scrolling isn\'t avoidance — it\'s acceptance. The doom frame makes the feed feel like a hospice vigil rather than a choice you\'re making.'
  },
  {
    id: 12, name: 'DISGUST', suit: 'EMOTION',
    title: 'Purity/Contamination Frame',
    short: 'Boundary violation rhetoric. Recoil first, rationalize after. Share to warn the tribe.',
    mechanic: 'Purity intuitions are among the deepest and least rational emotional responses. DISGUST content bypasses the prefrontal cortex entirely — you recoil, then rationalize. The sharing impulse is protective: warn the tribe.'
  },

  // --- ASPIRATION (Gold) ---
  {
    id: 13, name: 'GRIND', suit: 'ASPIRATION',
    title: 'Hustle Gospel',
    short: 'Exhaustion as virtue. Systemic pressure internalized as personal discipline.',
    mechanic: 'Internalizes systemic pressure as individual choice. Rest becomes moral failure. The poster\'s visible suffering is the credential. You don\'t evaluate the advice — you admire the sacrifice.'
  },
  {
    id: 14, name: 'FLEX', suit: 'ASPIRATION',
    title: 'Status Display',
    short: 'Pure achieved-status exhibition. Creates implicit ranking. Triggers envy or resentment equally.',
    mechanic: 'Status display creates an implicit ranking. The audience sorts itself relative to the poster. Engagement is driven by aspiration or resentment — both feed the algorithm equally.'
  },
  {
    id: 15, name: 'FOMO', suit: 'ASPIRATION',
    title: 'Manufactured Urgency',
    short: 'Artificial scarcity. The window is always closing. Panic replaces evaluation.',
    mechanic: 'Artificial time pressure collapses deliberation. You act to avoid the pain of missing out rather than because you\'ve evaluated the opportunity. The urgency is the manipulation.'
  },
  {
    id: 16, name: 'HOPIUM', suit: 'ASPIRATION',
    title: 'Magical Thinking Engine',
    short: 'Manifestation culture. "Your frequency" replaces structural analysis. You are the variable.',
    mechanic: 'Magical thinking prevents structural critique. Personal responsibility is totalized — your suffering is your frequency, not your conditions. The feed stays safe from politicization while maintaining engagement through false hope.'
  },
  {
    id: 17, name: 'OPTIMIZE', suit: 'ASPIRATION',
    title: 'Quantified Self Capture',
    short: 'Body as system to debug. Every metric is a new axis of failure.',
    mechanic: 'Self-surveillance rebranded as empowerment. The tracking creates a new inadequacy: you\'re not just living wrong, you\'re measuring wrong. Every metric is a new axis of failure. The products are always in the replies.'
  },
  {
    id: 18, name: 'GLOW', suit: 'ASPIRATION',
    title: 'Transformation Narrative',
    short: 'Before/after. The middle is erased, the cost invisible. "You could be next."',
    mechanic: 'Transformation narratives compress time and erase cost. The "before" is always worse than your current state (so you identify) and the "after" is always aspirational (so you desire). The middle — where the actual work and luck happened — is invisible.'
  },

  // --- EXTRACTION (Purple) ---
  {
    id: 19, name: 'CONSUME', suit: 'EXTRACTION',
    title: 'Pure Attention Extraction',
    short: 'Content exists to fill time without producing thought. Thread hooks. Engagement bait.',
    mechanic: 'Attention is extracted without providing value. The content is designed to be consumed, not remembered. The scroll continues because stopping requires a decision and the feed never gives you a decision point.'
  },
  {
    id: 20, name: 'SLEEP', suit: 'EXTRACTION',
    title: 'Pacification Mantra',
    short: '"You are enough" via the device preventing your rest. Passivity as healing.',
    mechanic: 'Parasocial comfort replaces actual rest. The imperative mood is disguised as permission — "take a deep breath" is a command from a stranger on a screen. Action is replaced by feeling-about-action. The scroll continues.'
  },
  {
    id: 21, name: 'NUMB', suit: 'EXTRACTION',
    title: 'Cognitive White Noise',
    short: 'Meme slop. Context-free loops. Posts you can\'t remember 5 seconds later.',
    mechanic: 'Occupies cognitive bandwidth without engaging it. The brain processes just enough to not stop scrolling. The filler between RAGE and FEAR — the platform needs NUMB content to prevent the emotional fatigue that would cause you to close the app.'
  },
  {
    id: 22, name: 'COPE', suit: 'EXTRACTION',
    title: 'Dysfunction Normalization',
    short: 'Relatable depression memes. Shared paralysis as community.',
    mechanic: 'Normalizes distress as identity rather than signal. If everyone feels this way, it\'s not a problem to solve — it\'s a community to join. The meme format makes suffering shareable, which makes it sticky, which keeps you in the feed.'
  },
  {
    id: 23, name: 'PARASOCIAL', suit: 'EXTRACTION',
    title: 'Intimacy Simulation',
    short: 'One-directional pseudo-intimacy at scale. You know them. They don\'t know you.',
    mechanic: 'One-directional intimacy replaces community. The follower provides attention, emotional investment, and money. The creator provides the simulation of being known. The asymmetry is the business model.'
  },
  {
    id: 24, name: 'NOSTALGIA', suit: 'EXTRACTION',
    title: 'Temporal Identity Capture',
    short: 'Weaponized past. Your era as tribe. The present as degradation.',
    mechanic: 'The past is reconstructed as a lost golden age. Engagement is driven by recognition (I remember!) which triggers identity reinforcement (that\'s MY era) which triggers decline framing (things were better). The present becomes intolerable, which drives more scrolling.'
  }
];

// Meta classifications — sit outside the 24-card deck but are valid classifications.
export const META = [
  {
    name: 'SAVING THROW', suit: 'META',
    title: 'Meta-Commentary',
    short: 'Names manipulation mechanics while operating inside the medium.',
    mechanic: 'The frame around the deck. When the content names the mechanics the deck describes — including this tool itself — tag SAVING THROW. The deck is for the signal; SAVING THROW is for seeing the deck.'
  },
  {
    name: 'UNCLASSIFIED SIGNAL', suit: 'NONE',
    title: 'No Identifiable Manipulation Mechanic',
    short: 'May be genuine communication, art, noise, or something the taxonomy hasn\'t accounted for.',
    mechanic: 'The classification "unclassified" is itself informative — it means no manipulation mechanic was identified. Not everything is manipulation.'
  }
];

// Lookup helper for content.js — returns the SUITS entry for a given suit string.
export function suitFor(name) {
  return SUITS[name] || SUITS.NONE;
}
