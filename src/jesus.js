// Where you can meet Jesus and the people around him, in "The Life of Jesus" only.
// Every word spoken here is taken from the Gospels in the World English Bible (public domain). Never paraphrase or add words.
// tools/check-words.mjs compares each line with the Bible text. Changing a line means recording it again (see README).
import { rng } from './people.js';

const J = 'am_michael';   // the recorded voice used for Jesus everywhere
const HIM = { robe: '#d8cdb6', cloak: '#b7a688', belt: '#6b5138', skin: '#a06f49', hairColor: '#33241a', eyes: '#3a2415', head: 'bare', beard: true, beardLength: 0.02, young: true, tassels: 0.06, hem: 0.3, girth: 1, scale: 1 };
const man = (robe, cloak, o = {}) => ({ robe, cloak, beard: true, head: 'bare', skin: '#9b6a45', tassels: 0.06, young: true, ...o });
const PETER = man('#a68d6c', null, { hairColor: '#3a2a1c', beardLength: 0.035, girth: 1.08 }), ANDREW = man('#c9b79a', '#7b6a57', { skin: '#a9774f' }), JAMES = man('#7b6a57', '#c9b79a', { head: 'cap', headColor: '#5d4028' }), JOHN = man('#cbbfa8', '#3e5b7a', { beardLength: 0.008, skin: '#b8865c' });

// at: where he is. sit: seated, as teachers sat. from: where you arrive. words: [text, reference]
export const PLACES = {
  capernaum: {
    at: [14, 39], face: Math.PI, sit: true, from: [15.5, 33.2],
    note: 'Jesus sat and taught by the lake (Matt 13:1).',
    words: [
      ['Behold, a farmer went out to sow. As he sowed, some seeds fell by the roadside, and the birds came and devoured them. Others fell on rocky ground, where they didn’t have much soil, and immediately they sprang up, because they had no depth of earth. When the sun had risen, they were scorched. Because they had no root, they withered away. Others fell among thorns. The thorns grew up and choked them. Others fell on good soil, and yielded fruit: some one hundred times as much, some sixty, and some thirty. He who has ears to hear, let him hear.', 'Matt 13:3-9'],
      ['The Kingdom of Heaven is like a grain of mustard seed, which a man took, and sowed in his field; which indeed is smaller than all seeds. But when it is grown, it is greater than the herbs, and becomes a tree, so that the birds of the air come and lodge in its branches.', 'Matt 13:31-32'],
      ['Again, the Kingdom of Heaven is like a man who is a merchant seeking fine pearls, who having found one pearl of great price, he went and sold all that he had, and bought it.', 'Matt 13:45-46'],
      ['Again, the Kingdom of Heaven is like a dragnet, that was cast into the sea, and gathered some fish of every kind, which, when it was filled, they drew up on the beach. They sat down, and gathered the good into containers, but the bad they threw away.', 'Matt 13:47-48'],
    ],
    with: [
      { name: 'Simon Peter', at: [17.6, 38], sit: true, look: PETER, words: [['Lord, to whom would we go? You have the words of eternal life. We have come to believe and know that you are the Christ, the Son of the living God.', 'John 6:68-69, spoken at Capernaum']] },
      { name: 'Andrew', at: [10.6, 38.2], sit: true, look: ANDREW, words: [['We have found the Messiah!', 'John 1:41']] },
      { name: 'James, son of Zebedee', at: [19.3, 35.4], look: JAMES, words: [['Explain to us the parable of the darnel weeds of the field.', 'Matt 13:36, asked by the disciples together']] },
      { name: 'John, son of Zebedee', at: [9, 35.4], look: JOHN, words: [['Teacher, don’t you care that we are dying?', 'Mark 4:38, the disciples in the storm on this lake']] },
    ],
    crowd: [[11.5, 33], [12.6, 31], [18.6, 32], [20.4, 33.2], [9.6, 31.4], [17.6, 29.8], [14, 29.2]],
  },
  chorazin: {
    at: [-60, -150], face: 0, sit: true, from: [-58.6, -144.4],
    note: 'Jesus went up onto the mountain and sat down (Matt 5:1). Which hill is not known; tradition points to the slopes near here, above Capernaum.',
    words: [
      ['Blessed are the poor in spirit, for theirs is the Kingdom of Heaven. Blessed are those who mourn, for they shall be comforted. Blessed are the gentle, for they shall inherit the earth. Blessed are those who hunger and thirst after righteousness, for they shall be filled. Blessed are the merciful, for they shall obtain mercy. Blessed are the pure in heart, for they shall see God. Blessed are the peacemakers, for they shall be called children of God.', 'Matt 5:3-9'],
      ['You are the light of the world. A city located on a hill can’t be hidden. Neither do you light a lamp, and put it under a measuring basket, but on a stand; and it shines to all who are in the house. Even so, let your light shine before men; that they may see your good works, and glorify your Father who is in heaven.', 'Matt 5:14-16'],
      ['See the birds of the sky, that they don’t sow, neither do they reap, nor gather into barns. Your heavenly Father feeds them. Aren’t you of much more value than they?', 'Matt 6:26'],
      ['Everyone therefore who hears these words of mine, and does them, I will liken him to a wise man, who built his house on a rock. The rain came down, the floods came, and the winds blew, and beat on that house; and it didn’t fall, for it was founded on the rock. Everyone who hears these words of mine, and doesn’t do them will be like a foolish man, who built his house on the sand. The rain came down, the floods came, and the winds blew, and beat on that house; and it fell—and great was its fall.', 'Matt 7:24-27'],
    ],
    with: [
      { name: 'Simon Peter', at: [-56.4, -148.8], sit: true, look: PETER, words: [['Behold, we have left everything, and followed you. What then will we have?', 'Matt 19:27']] },
      { name: 'John, son of Zebedee', at: [-63.6, -148.8], sit: true, look: JOHN, words: [['Lord, teach us to pray, just as John also taught his disciples.', 'Luke 11:1, asked by one of the disciples']] },
    ],
    crowd: [[-62.4, -144], [-64, -142.4], [-55, -143.4], [-53.4, -145], [-61.4, -140.6], [-56.6, -140.4], [-65.6, -145.4], [-52, -142]],
  },
  nazareth: {
    at: [-4, 56], face: 0, from: [-2.6, 61.6], carry: 'scroll',
    note: 'Luke sets this inside the village synagogue, which has not been found, so here he stands outdoors. The first words are read from Isaiah 61.',
    words: [
      ['The Spirit of the Lord is on me, because he has anointed me to preach good news to the poor. He has sent me to heal the broken hearted, to proclaim release to the captives, recovering of sight to the blind, to deliver those who are crushed, and to proclaim the acceptable year of the Lord.', 'Luke 4:18-19'],
      ['Today, this Scripture has been fulfilled in your hearing.', 'Luke 4:21'],
      ['Most certainly I tell you, no prophet is acceptable in his hometown.', 'Luke 4:24'],
    ],
    with: [{ name: 'Man of Nazareth', at: [-8, 58.6], look: man('#8e3b2e', null, { head: 'turban' }), words: [['Isn’t this Joseph’s son?', 'Luke 4:22']] }],
    crowd: [[-6.4, 60.6], [-0.4, 58.6], [0.6, 61], [-9, 61.4], [1.8, 58]],
  },
  sychar: {
    at: [17, 71.6], face: -1.2, sit: true, from: [13.6, 75.2], well: [19.4, 69],
    note: 'Tired from his journey, Jesus sat down by Jacob’s well (John 4:6).',
    words: [
      ['Everyone who drinks of this water will thirst again, but whoever drinks of the water that I will give him will never thirst again; but the water that I will give him will become in him a well of water springing up to eternal life.', 'John 4:13-14'],
      ['But the hour comes, and now is, when the true worshipers will worship the Father in spirit and truth, for the Father seeks such to be his worshipers. God is spirit, and those who worship him must worship in spirit and truth.', 'John 4:23-24'],
      ['I am he, the one who speaks to you.', 'John 4:26, when the woman spoke of the Messiah'],
    ],
    with: [
      { name: 'Woman of Samaria', at: [14.4, 69.4], look: { female: true, robe: '#8e3b2e', head: 'veil', headColor: '#cbbfa8', skin: '#a9774f', young: true }, words: [['Sir, give me this water, so that I don’t get thirsty, neither come all the way here to draw.', 'John 4:15'], ['Come, see a man who told me everything that I did. Can this be the Christ?', 'John 4:29']] },
      { name: 'Disciple', at: [5, 72], face: 1.5, look: { ...ANDREW, carry: 'basket' }, words: [['Rabbi, eat.', 'John 4:31, when the disciples came back with food']] },
    ],
    crowd: [],
  },
  jerusalem: {
    at: [104, -150], y: 31, face: -Math.PI / 2, from: [98.4, -148.4],
    note: 'Jesus taught in the Temple courts, and walked in Solomon’s porch on the east side (John 10:23).',
    words: [
      ['My sheep hear my voice, and I know them, and they follow me. I give eternal life to them. They will never perish, and no one will snatch them out of my hand.', 'John 10:27-28, in Solomon’s porch'],
      ['The greatest is, ‘Hear, Israel, the Lord our God, the Lord is one: you shall love the Lord your God with all your heart, and with all your soul, and with all your mind, and with all your strength.’ This is the first commandment. The second is like this, ‘You shall love your neighbor as yourself.’ There is no other commandment greater than these.', 'Mark 12:29-31'],
      ['But what do you think? A man had two sons, and he came to the first, and said, ‘Son, go work today in my vineyard.’ He answered, ‘I will not,’ but afterward he changed his mind, and went. He came to the second, and said the same thing. He answered, ‘I’m going, sir,’ but he didn’t go. Which of the two did the will of his father?', 'Matt 21:28-31'],
      ['I am the light of the world. He who follows me will not walk in the darkness, but will have the light of life.', 'John 8:12, by the Temple treasury'],
      ['Most certainly I tell you, this poor widow gave more than all those who are giving into the treasury, for they all gave out of their abundance, but she, out of her poverty, gave all that she had to live on.', 'Mark 12:43-44, by the Temple treasury'],
    ],
    with: [
      { name: 'Simon Peter', at: [105.6, -146.4], look: PETER, words: [['You are the Christ.', 'Mark 8:29, spoken earlier near Caesarea Philippi']] },
      { name: 'John, son of Zebedee', at: [105.6, -153.4], look: JOHN, words: [['Tell us, when will these things be? What is the sign that these things are all about to be fulfilled?', 'Mark 13:4, asked with Peter, James and Andrew on the Mount of Olives']] },
      { name: 'Disciple', at: [103, -144.2], look: ANDREW, words: [['Teacher, see what kind of stones and what kind of buildings!', 'Mark 13:1, said on leaving the Temple']] },
      { name: 'Scribe', at: [99, -153.6], look: man('#efe8d6', '#3e5b7a', { head: 'turban', hairColor: '#8d867c', beardLength: 0.06 }), words: [['Which commandment is the greatest of all?', 'Mark 12:28']] },
    ],
    crowd: [[97.6, -152], [96.4, -154.6], [99.6, -156.2], [95.6, -147], [97, -144.6], [100, -143.4]],
  },
};

// Houses and trees are scattered differently in each town, so slide the whole group to the nearest spot with nothing in the way.
function clearSpot(W, p) {
  if (!p) return null;
  const all = [p.at, p.from, ...p.with.map(d => d.at), ...p.crowd];
  const hit = (x, z) => W.colliders.some(c => { if (p.y && c.top <= p.y) return false; const dx = x - c.x, dz = z - c.z, r = c.r ?? Math.hypot(c.hw, c.hd); return Math.hypot(dx, dz) < r + 1; });
  const tries = []; for (let dx = -40; dx <= 40; dx += 2) for (let dz = -30; dz <= 0; dz += 2) tries.push([dx, dz, Math.abs(dx) + 2 * Math.abs(dz)]);
  tries.sort((a, b) => a[2] - b[2]);
  const t = tries.find(([dx, dz]) => !all.some(([x, z]) => hit(x + dx, z + dz))) || [0, 0], mv = ([x, z]) => [x + t[0], z + t[1]];
  return { ...p, at: mv(p.at), from: mv(p.from), well: p.well && mv(p.well), with: p.with.map(d => ({ ...d, at: mv(d.at) })), crowd: p.crowd.map(mv) };
}

export function addJesus(W, site) {
  const p = clearSpot(W, PLACES[site]); if (!p) return;
  const r = rng(site.length * 7 + site.charCodeAt(1)), pick = a => a[Math.floor(r() * a.length)], [jx, jz] = p.at;
  const put = (x, z, s) => { const n = W.npc(x, z, { y: p.y, ...s }); n.phase = r() * 10; return n; };
  const spoken = w => ({ lines: w.map(a => a[0]), refs: w.map(a => a[1]) });
  if (p.well) W.well(...p.well);
  W.jesus = { from: p.from, y: p.y, npc: put(jx, jz, { name: 'Jesus', him: true, kv: J, behavior: p.sit ? 'sit' : 'teach', face: p.face, look: { ...HIM, carry: p.carry }, note: p.note, ...spoken(p.words) }) };
  const toHim = (x, z) => Math.atan2(jx - x, jz - z);
  for (const d of p.with) put(d.at[0], d.at[1], { name: d.name, gospel: true, behavior: d.sit ? 'sit' : 'stand', face: d.face ?? toHim(...d.at), look: d.look, ...spoken(d.words) });
  for (const [x, z] of p.crowd) { // listeners: nobody to talk to, they are listening
    const f = r() < 0.4, robe = pick(['#d9ccb2', '#a68d6c', '#7b6a57', '#c9b79a', '#8e3b2e', '#3e5b7a', '#cbbfa8']);
    put(x, z, { behavior: r() < 0.6 ? 'sit' : 'stand', face: toHim(x, z), look: { robe, female: f, beard: !f && r() < 0.85, head: f ? 'veil' : pick(['scarf', 'cap', 'bare', 'turban']), headColor: pick(['#cbbfa8', '#e6dcc6', '#a68d6c', '#7a3b34']), cloak: !f && r() < 0.5 ? pick(['#c9b79a', '#7b6a57', '#d9ccb2', '#5f6f7d']) : null, skin: pick(['#a9774f', '#9b6a45', '#b8865c']), scale: r() < 0.15 ? 0.68 : undefined } });
  }
}
