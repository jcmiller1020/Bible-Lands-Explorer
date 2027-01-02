// Where you can meet Jesus and the people around him, in "The Life of Jesus" only.
// Every word spoken here is taken from the Gospels in the Christian Standard Bible, used within its
// publisher's limit for quoting (1,000 verses, with the credit in src/sources.js). Never paraphrase or add words.
// tools/check-words.mjs compares each line with the Bible text. Changing a line means recording it again (see README).
import * as THREE from 'three';
import { rng } from './people.js';
import { bigTree } from './kit.js';

const J = 'am_michael';   // the recorded voice used for Jesus everywhere
export const HIM = { robe: '#d8cdb6', cloak: '#b7a688', belt: '#6b5138', skin: '#a06f49', hairColor: '#33241a', eyes: '#3a2415', head: 'bare', beard: true, beardLength: 0.02, young: true, tassels: 0.06, hem: 0.3, girth: 1, scale: 1 };
const man = (robe, cloak, o = {}) => ({ robe, cloak, beard: true, head: 'bare', skin: '#9b6a45', tassels: 0.06, young: true, ...o });
export const PETER = man('#a68d6c', null, { hairColor: '#3a2a1c', beardLength: 0.035, girth: 1.08 }), ANDREW = man('#c9b79a', '#7b6a57', { skin: '#a9774f' }), JAMES = man('#7b6a57', '#c9b79a', { head: 'cap', headColor: '#5d4028' }), JOHN = man('#cbbfa8', '#3e5b7a', { beardLength: 0.008, skin: '#b8865c' });

// at: where he is. sit: seated, as teachers sat. from: where you arrive. words: [text, reference]
export const PLACES = {
  capernaum: {
    at: [14, 39], face: Math.PI, sit: true, from: [15.5, 33.2],
    note: 'Jesus sat and taught by the lake (Matt 13:1).',
    words: [
      ['Consider the sower who went out to sow. As he sowed, some seed fell along the path, and the birds came and devoured them. Other seed fell on rocky ground where it didn’t have much soil, and it grew up quickly since the soil wasn’t deep. But when the sun came up, it was scorched, and since it had no root, it withered away. Other seed fell among thorns, and the thorns came up and choked it. Still other seed fell on good ground and produced fruit: some a hundred, some sixty, and some thirty times what was sown. Let anyone who has ears listen.', 'Matt 13:3-9'],
      ['The kingdom of heaven is like a mustard seed that a man took and sowed in his field. It’s the smallest of all the seeds, but when grown, it’s taller than the garden plants and becomes a tree, so that the birds of the sky come and nest in its branches.', 'Matt 13:31-32'],
      ['Again, the kingdom of heaven is like a merchant in search of fine pearls. When he found one priceless pearl, he went and sold everything he had and bought it.', 'Matt 13:45-46'],
      ['Again, the kingdom of heaven is like a large net thrown into the sea. It collected every kind of fish, and when it was full, they dragged it ashore, sat down, and gathered the good fish into containers, but threw out the worthless ones.', 'Matt 13:47-48'],
    ],
    with: [
      { name: 'Simon Peter', at: [17.6, 38], sit: true, look: PETER, words: [['Lord, to whom will we go? You have the words of eternal life. We have come to believe and know that you are the Holy One of God.', 'John 6:68-69, spoken at Capernaum']] },
      { name: 'Andrew', at: [10.6, 38.2], sit: true, look: ANDREW, words: [['We have found the Messiah', 'John 1:41']] },
      { name: 'James, son of Zebedee', at: [19.3, 35.4], look: JAMES, words: [['Explain to us the parable of the weeds in the field.', 'Matt 13:36, asked by the disciples together']] },
      { name: 'John, son of Zebedee', at: [9, 35.4], look: JOHN, words: [['Teacher! Don’t you care that we’re going to die?', 'Mark 4:38, the disciples in the storm on this lake']] },
    ],
    crowd: [[11.5, 33], [12.6, 31], [18.6, 32], [20.4, 33.2], [9.6, 31.4], [17.6, 29.8], [14, 29.2]],
  },
  chorazin: {
    at: [-60, -150], face: 0, sit: true, from: [-58.6, -144.4],
    note: 'Jesus went up onto the mountain and sat down (Matt 5:1). Which hill is not known; tradition points to the slopes near here, above Capernaum.',
    words: [
      ['Blessed are the poor in spirit, for the kingdom of heaven is theirs. Blessed are those who mourn, for they will be comforted. Blessed are the humble, for they will inherit the earth. Blessed are those who hunger and thirst for righteousness, for they will be filled. Blessed are the merciful, for they will be shown mercy. Blessed are the pure in heart, for they will see God. Blessed are the peacemakers, for they will be called sons of God.', 'Matt 5:3-9'],
      ['You are the light of the world. A city situated on a hill cannot be hidden. No one lights a lamp and puts it under a basket, but rather on a lampstand, and it gives light for all who are in the house. In the same way, let your light shine before others, so that they may see your good works and give glory to your Father in heaven.', 'Matt 5:14-16'],
      ['Consider the birds of the sky: They don’t sow or reap or gather into barns, yet your heavenly Father feeds them. Aren’t you worth more than they?', 'Matt 6:26'],
      ['Therefore, everyone who hears these words of mine and acts on them will be like a wise man who built his house on the rock. The rain fell, the rivers rose, and the winds blew and pounded that house. Yet it didn’t collapse, because its foundation was on the rock. But everyone who hears these words of mine and doesn’t act on them will be like a foolish man who built his house on the sand. The rain fell, the rivers rose, the winds blew and pounded that house, and it collapsed. It collapsed with a great crash.', 'Matt 7:24-27'],
    ],
    with: [
      { name: 'Simon Peter', at: [-56.4, -148.8], sit: true, look: PETER, words: [['See, we have left everything and followed you. So what will there be for us?', 'Matt 19:27']] },
      { name: 'John, son of Zebedee', at: [-63.6, -148.8], sit: true, look: JOHN, words: [['Lord, teach us to pray, just as John also taught his disciples.', 'Luke 11:1, asked by one of the disciples']] },
    ],
    crowd: [[-62.4, -144], [-64, -142.4], [-55, -143.4], [-53.4, -145], [-61.4, -140.6], [-56.6, -140.4], [-65.6, -145.4], [-52, -142]],
  },
  nazareth: {
    at: [-4, 56], face: 0, from: [-2.6, 61.6], carry: 'scroll',
    note: 'Luke sets this inside the village synagogue, which has not been found, so here he stands outdoors. The first words are read from Isaiah 61.',
    words: [
      ['The Spirit of the Lord is on me, because he has anointed me to preach good news to the poor. He has sent me to proclaim release to the captives and recovery of sight to the blind, to set free the oppressed, to proclaim the year of the Lord’s favor.', 'Luke 4:18-19'],
      ['Today as you listen, this Scripture has been fulfilled.', 'Luke 4:21'],
      ['Truly I tell you, no prophet is accepted in his hometown.', 'Luke 4:24'],
    ],
    with: [{ name: 'Man of Nazareth', at: [-8, 58.6], look: man('#8e3b2e', null, { head: 'turban' }), words: [['Isn’t this Joseph’s son?', 'Luke 4:22']] }],
    crowd: [[-6.4, 60.6], [-0.4, 58.6], [0.6, 61], [-9, 61.4], [1.8, 58]],
  },
  sychar: {
    at: [17, 71.6], face: -1.2, sit: true, from: [13.6, 75.2], well: [19.4, 69],
    note: 'Tired from his journey, Jesus sat down by Jacob’s well (John 4:6).',
    words: [
      ['Everyone who drinks from this water will get thirsty again. But whoever drinks from the water that I will give him will never get thirsty again. In fact, the water I will give him will become a well of water springing up in him for eternal life.', 'John 4:13-14'],
      ['But an hour is coming, and is now here, when the true worshipers will worship the Father in Spirit and in truth. Yes, the Father wants such people to worship him. God is spirit, and those who worship him must worship in Spirit and in truth.', 'John 4:23-24'],
      ['I, the one speaking to you, am he.', 'John 4:26, when the woman spoke of the Messiah'],
    ],
    with: [
      { name: 'Woman of Samaria', at: [14.4, 69.4], look: { female: true, robe: '#8e3b2e', head: 'veil', headColor: '#cbbfa8', skin: '#a9774f', young: true }, words: [['Give me this water so that I won’t get thirsty and come here to draw water.', 'John 4:15'], ['Come, see a man who told me everything I ever did. Could this be the Messiah?', 'John 4:29']] },
      { name: 'Disciple', at: [5, 72], face: 1.5, look: { ...ANDREW, carry: 'basket' }, words: [['Rabbi, eat something.', 'John 4:31, when the disciples came back with food']] },
    ],
    crowd: [],
  },
  jerusalem: {
    at: [104, -150], y: 31, face: -Math.PI / 2, from: [98.4, -148.4],
    note: 'Jesus taught in the Temple courts, and walked in Solomon’s porch on the east side (John 10:23).',
    words: [
      ['My sheep hear my voice, I know them, and they follow me. I give them eternal life, and they will never perish. No one will snatch them out of my hand.', 'John 10:27-28, in Solomon’s porch'],
      ['The most important is Listen, Israel! The Lord our God, the Lord is one. Love the Lord your God with all your heart, with all your soul, with all your mind, and with all your strength. The second is, Love your neighbor as yourself. There is no other command greater than these.', 'Mark 12:29-31'],
      ['What do you think? A man had two sons. He went to the first and said, ‘My son, go work in the vineyard today.’ He answered, ‘I don’t want to,’ but later he changed his mind and went. Then the man went to the other and said the same thing. ‘I will, sir,’ he answered, but he didn’t go. Which of the two did his father’s will?', 'Matt 21:28-31'],
      ['I am the light of the world. Anyone who follows me will never walk in the darkness but will have the light of life.', 'John 8:12, by the Temple treasury'],
      ['Truly I tell you, this poor widow has put more into the treasury than all the others. For they all gave out of their surplus, but she out of her poverty has put in everything she had—all she had to live on.', 'Mark 12:43-44, by the Temple treasury'],
    ],
    with: [
      { name: 'Simon Peter', at: [105.6, -146.4], look: PETER, words: [['You are the Messiah.', 'Mark 8:29, spoken earlier near Caesarea Philippi']] },
      { name: 'John, son of Zebedee', at: [105.6, -153.4], look: JOHN, words: [['Tell us, when will these things happen? And what will be the sign when all these things are about to be accomplished?', 'Mark 13:4, asked with Peter, James and Andrew on the Mount of Olives']] },
      { name: 'Disciple', at: [103, -144.2], look: ANDREW, words: [['Teacher, look! What massive stones! What impressive buildings!', 'Mark 13:1, said on leaving the Temple']] },
      { name: 'Scribe', at: [99, -153.6], look: man('#efe8d6', '#3e5b7a', { head: 'turban', hairColor: '#8d867c', beardLength: 0.06 }), words: [['Which command is the most important of all?', 'Mark 12:28']] },
    ],
    also: [ // not Gospel quotations: lines written for this page from what the sources say each group taught (see src/sources.js)
      { name: 'Pharisee', at: [80, -119], toward: [81.6, -116.4], look: man('#efe8d6', '#3e5b7a', { head: 'turban', tassels: 0.13, beardLength: 0.05 }), lines: ['The dead will rise. Daniel wrote that many who sleep in the dust will awake, some to everlasting life.', 'God rules over everything, and still each of us must choose to do right.'], notes: ['Dan 12:2; Acts 23:6-8; Josephus, Antiquities 18.14: Pharisees believed in life after death and the resurrection.', 'Josephus, Jewish War 2.162-163: Pharisees held that God governs all things, yet people act freely.'] },
      { name: 'Sadducee', at: [81.6, -116.4], toward: [80, -119], look: man('#f4f0e4', '#8e3b2e', { head: 'turban', headColor: '#f4f0e4', hairColor: '#8d867c', beardLength: 0.03, long: true }), lines: ['Show me the resurrection in the books of Moses. When a man dies, his soul dies with him.', 'Suppose seven brothers each married the same widow, one after another. If the dead rise, whose wife will she be?'], notes: ['Acts 23:8; Josephus, Antiquities 18.16. Jesus answers the Sadducees from the book of Moses in Mark 12:26-27.', 'Mark 12:18-23: the question the Sadducees brought to Jesus.'] },
      { name: 'Pharisee', at: [88.5, -131], toward: [95, -140], look: man('#d9ccb2', '#5f6f7d', { head: 'scarf', tassels: 0.13 }), lines: ['We keep the written Law, and the traditions our fathers handed down to us. Wash your hands before you eat.', 'Give a tenth of everything, even the mint and the cumin from your garden.', 'Some of us have shared a table with the teacher from Galilee. Others say he breaks the Sabbath. We do not agree about him.'], notes: ['Mark 7:3-5; Josephus, Antiquities 13.297: Pharisees passed on rules from earlier generations.', 'Matt 23:23. Jesus says they kept this and neglected justice, mercy and faithfulness.', 'Luke 7:36; John 9:16: Pharisees were divided over Jesus.'] },
      { name: 'Sadducee', at: [66, -128], toward: [70, -120], look: man('#f4f0e4', '#7a3f6d', { head: 'turban', headColor: '#f4f0e4', long: true }), lines: ['Only what is written is law. The customs the Pharisees have added do not bind us.', 'Do not blame fate when you do wrong. The choice is yours, and so is the guilt.'], notes: ['Josephus, Antiquities 13.297: Sadducees rejected the Pharisees\' traditions.', 'Josephus, Jewish War 2.164-165: Sadducees denied fate and stressed free choice.'] },
      { name: 'Sadducee of a chief priest\'s family', at: [58, -104], toward: [62, -96], look: man('#f4f0e4', '#d2a24a', { head: 'turban', headColor: '#f4f0e4', hairColor: '#8d867c', beardLength: 0.05, long: true }), lines: ['Keep the offerings going and keep the crowds calm. If there is a riot, the Romans will punish us all.'], notes: ['Acts 5:17; John 11:47-48: the high priest\'s circle were Sadducees, and the leaders feared what Rome might do.'] },
      { name: 'Nicodemus, a Pharisee', at: [93, -128], toward: [88.5, -131], look: man('#cbbfa8', '#22344a', { head: 'turban', hairColor: '#8d867c', beardLength: 0.06, tassels: 0.1 }), lines: ['Our law doesn’t judge a man before it hears from him and knows what he’s doing, does it?'], refs: ['John 7:51, spoken in the council'] },
    ],
    crowd: [[97.6, -152], [96.4, -154.6], [99.6, -156.2], [95.6, -147], [97, -144.6], [100, -143.4]],
  },
  gethsemane: {
    at: [-3, 0], face: -2.1, pose: 'pray', fixed: true, flow: true, from: [0.6, 4.2],
    note: 'John places the long prayer just before they crossed the valley to this garden (John 18:1). The last two prayers are the ones Matthew records here.',
    words: [
      ['Father, the hour has come. Glorify your Son so that the Son may glorify you, since you gave him authority over all people, so that he may give eternal life to everyone you have given him. This is eternal life: that they may know you, the only true God, and the one you have sent—Jesus Christ. I have glorified you on the earth by completing the work you gave me to do. Now, Father, glorify me in your presence with that glory I had with you before the world existed.', 'John 17:1-5'],
      ['I have revealed your name to the people you gave me from the world. They were yours, you gave them to me, and they have kept your word. Now they know that everything you have given me is from you, because I have given them the words you gave me. They have received them and have known for certain that I came from you. They have believed that you sent me. I pray for them. I am not praying for the world but for those you have given me, because they are yours. Everything I have is yours, and everything you have is mine, and I am glorified in them.', 'John 17:6-10'],
      ['I am no longer in the world, but they are in the world, and I am coming to you. Holy Father, protect them by your name that you have given me, so that they may be one as we are one. While I was with them, I was protecting them by your name that you have given me. I guarded them and not one of them is lost, except the son of destruction, so that the Scripture may be fulfilled. Now I am coming to you, and I speak these things in the world so that they may have my joy completed in them.', 'John 17:11-13'],
      ['I have given them your word. The world hated them because they are not of the world, just as I am not of the world. I am not praying that you take them out of the world but that you protect them from the evil one. They are not of the world, just as I am not of the world. Sanctify them by the truth; your word is truth. As you sent me into the world, I also have sent them into the world. I sanctify myself for them, so that they also may be sanctified by the truth.', 'John 17:14-19'],
      ['I pray not only for these, but also for those who believe in me through their word. May they all be one, as you, Father, are in me and I am in you. May they also be in us, so that the world may believe you sent me. I have given them the glory you have given me, so that they may be one as we are one. I am in them and you are in me, so that they may be made completely one, that the world may know you have sent me and have loved them as you have loved me.', 'John 17:20-23'],
      ['Father, I want those you have given me to be with me where I am, so that they will see my glory, which you have given me because you loved me before the world’s foundation. Righteous Father, the world has not known you. However, I have known you, and they have known that you sent me. I made your name known to them and will continue to make it known, so that the love you have loved me with may be in them and I may be in them.', 'John 17:24-26'],
      ['My Father, if it is possible, let this cup pass from me. Yet not as I will, but as you will.', 'Matt 26:39, in the garden'],
      ['My Father, if this cannot pass unless I drink it, your will be done.', 'Matt 26:42, the second time'],
    ],
    with: [], crowd: [],
    // who is asleep: place, direction, looks, and how they rest. Peter, James and John are nearest; the others wait farther back.
    asleep: [[6.75, 8.35, -2.5, PETER, 'slump'], [7.4, 4, 0.9, JAMES, 'lie'], [10, 6.6, 2.6, JOHN, 'lie'],
      [11.4, 33.4, 0.4, ANDREW, 'lie'], [13.6, 35, 2.2, man('#8e3b2e', '#c9b79a'), 'lie'], [8.6, 36.4, -1, man('#3e5b7a', null), 'lie'], [15.6, 32.2, 1.2, man('#d9ccb2', '#7b6a57'), 'lie'], [6, 33.6, 2.9, man('#a68d6c', '#5f6f7d'), 'lie'], [11, 38.6, -2, man('#c9b79a', null), 'lie'], [17.4, 35.6, 0.2, man('#7b6a57', '#d9ccb2'), 'lie'], [5.9, 27.9, 0.6, man('#cbbfa8', '#8e3b2e'), 'slump']],
  },
  golgotha: {
    at: [0, -7.83], face: 0, pose: 'cross', raise: 0.42, fixed: true, flow: true, from: [1.9, -1.7],
    view: [0.3, -0.12], // camera turn and tilt, lower than usual because he is raised up
    note: 'His last words are spread over the four Gospels. This order is the traditional one.',
    words: [
      ['Father, forgive them, because they do not know what they are doing.', 'Luke 23:34, missing from some early manuscripts'],
      ['Truly I tell you, today you will be with me in paradise.', 'Luke 23:43, to the man crucified beside him'],
      ['Woman, here is your son.', 'John 19:26, to his mother'],
      ['Here is your mother.', 'John 19:27, to the disciple he loved'],
      ['My God, my God, why have you abandoned me?', 'Mark 15:34, from Psalm 22:1'],
      ['I’m thirsty.', 'John 19:28'],
      ['It is finished.', 'John 19:30'],
      ['Father, into your hands I entrust my spirit.', 'Luke 23:46, from Psalm 31:5'],
    ],
    with: [
      { name: 'A man crucified beside him', at: [-4.55, -7.04], face: 0.3, raise: 0.42, pose: 'cross', look: man('#8c5e3c', null, { skin: '#8c5e3c', hairColor: '#1d140e', beardLength: 0.04 }), words: [['Aren’t you the Messiah? Save yourself and us!', 'Luke 23:39']] },
      { name: 'The other man crucified with him', at: [4.55, -7.04], face: -0.3, raise: 0.42, pose: 'cross', look: man('#a9774f', null, { skin: '#a9774f', hairColor: '#3a281a' }), words: [['Don’t you even fear God, since you are undergoing the same punishment? We are punished justly, because we’re getting back what we deserve for the things we did, but this man has done nothing wrong.', 'Luke 23:40-41'], ['Jesus, remember me when you come into your kingdom.', 'Luke 23:42']] },
      { name: 'The centurion', at: [4.4, -1.2], look: { robe: '#a8352a', head: 'helmet', crest: true, skin: '#b8865c', beard: false, cloak: null }, words: [['Truly this man was the Son of God!', 'Mark 15:39'], ['This man really was righteous!', 'Luke 23:47']] },
      { name: 'Soldier', at: [9.4, -3.6], sit: true, face: 0.6, look: { robe: '#b23a2a', head: 'helmet', skin: '#b8865c', beard: false }, words: [['Let’s not tear it, but cast lots for it, to see who gets it.', 'John 19:24, over his seamless tunic'], ['If you are the king of the Jews, save yourself!', 'Luke 23:37']] },
      { name: 'Chief priest', at: [7.6, 6.4], look: man('#f4f0e4', '#3e5b7a', { head: 'turban', headColor: '#f0eadb', hairColor: '#8d867c', beardLength: 0.06, long: true }), words: [['He saved others, but he cannot save himself! Let the Messiah, the King of Israel, come down now from the cross, so that we may see and believe.', 'Mark 15:31-32']] },
      { name: 'Passerby', at: [-3.4, 11], look: man('#8e3b2e', '#c9b79a', { head: 'scarf' }), words: [['Ha! The one who would destroy the temple and rebuild it in three days, save yourself by coming down from the cross!', 'Mark 15:29-30']] },
      { name: 'Bystander', at: [3.2, 8.6], look: man('#a68d6c', null, { head: 'cap' }), words: [['See, he’s calling for Elijah.', 'Mark 15:35']] },
    ],
    crowd: [[11.6, 8], [-7, 13], [6, 12]],
    asleep: [], // the women and John, by name in the note beside them; nobody invents words for them
    standing: [[-5.6, -1.6, { female: true, robe: '#3e5b7a', head: 'veil', headColor: '#d9ccb2', skin: '#a9774f', belt: '#22344a' }], [-4.6, -1, JOHN], [-7.2, -1.4, { female: true, robe: '#8e3b2e', head: 'veil', headColor: '#cbbfa8', skin: '#9b6a45' }, 'pray'], [-8.4, -0.4, { female: true, robe: '#a68d6c', head: 'veil', headColor: '#7a3b34', skin: '#a9774f' }], [-9.3, -1.6, { female: true, robe: '#7b6a57', head: 'veil', headColor: '#c9b79a', skin: '#b8865c' }], [8, -4.6, { robe: '#b23a2a', head: 'helmet', skin: '#a9774f', beard: false, sit: true }, 'sit'], [6.4, -0.2, { robe: '#b23a2a', head: 'helmet', skin: '#b8865c', beard: false, carry: 'spear' }]],
  },
};

// Houses and trees are scattered differently in each town, so slide the whole group to the nearest spot with nothing in the way.
// The other stops of his life. The exact spot is not known at any of them, so each stands on open ground in or by the town.
const MARTHA = { female: true, robe: '#8f6a34', headColor: '#e2d7bd', skin: '#a9774f', carry: 'basket' }, MARYB = { female: true, robe: '#5f7a4f', headColor: '#cbbfa8', skin: '#a9774f', young: true }, PHILIP = man('#9d8e75', '#5f6f7d', { skin: '#a9774f', beardLength: 0.02 });
Object.assign(PLACES, {
  bethanyjd: { at: [12, 30], face: 0.6, from: [14.8, 35], note: 'Jesus came from Galilee to be baptized by John (Matt 3:13). John’s place on the Jordan is usually looked for on the east bank, near Jericho.',
    words: [['Allow it for now, because this is the way for us to fulfill all righteousness.', 'Matt 3:15']],
    with: [{ name: 'John the Baptist', at: [15.4, 31], look: { robe: '#7a5c3c', belt: '#3a2416', head: 'bare', hairColor: '#2c1e14', beardLength: 0.08, skin: '#8c5e3c', barefoot: true }, words: [['I need to be baptized by you, and yet you come to me?', 'Matt 3:14'], ['Look, the Lamb of God, who takes away the sin of the world!', 'John 1:29']] }], crowd: [[9, 35], [10.6, 36.4], [17.8, 35.2], [19, 33]] },
  cana: { at: [17, 72], face: 0.3, fixed: true, from: [18.4, 77], note: 'Jesus, his mother and his disciples were guests at a wedding in Cana (John 2:1-11).',
    words: [['What has this concern of yours to do with me, woman? My hour has not yet come.', 'John 2:4'], ['Fill the jars with water', 'John 2:7'], ['Now draw some out and take it to the headwaiter.', 'John 2:8']],
    with: [{ name: 'Mary, his mother', at: [14.4, 73.4], look: { female: true, robe: '#5b7a96', headColor: '#e2d7bd', skin: '#a9774f' }, words: [['They don’t have any wine.', 'John 2:3'], ['Do whatever he tells you', 'John 2:5']] }, { name: 'The headwaiter', at: [20.6, 73.2], look: { robe: '#8e3b2e', cloak: '#d2a24a', head: 'turban', girth: 1.12 }, words: [['Everyone sets out the fine wine first, then, after people are drunk, the inferior. But you have kept the fine wine until now.', 'John 2:10']] }], crowd: [[13, 76.4], [22, 76], [23.4, 74.4], [12, 74.6]], jars: [16, 69.4] },
  bethsaida: { at: [14, 39], face: Math.PI, from: [15.5, 33.2], note: 'Philip, Andrew and Peter came from Bethsaida (John 1:44). Its site is debated: et-Tell or el-Araj.',
    words: [['Do you see anything?', 'Mark 8:23, to a blind man he led out of this village'], ['Woe to you, Chorazin! Woe to you, Bethsaida! For if the miracles that were done in you had been done in Tyre and Sidon, they would have repented in sackcloth and ashes long ago.', 'Matt 11:21']],
    with: [{ name: 'The blind man', at: [12.2, 37.4], look: man('#9d8e75', null, { hairColor: '#2c1e14' }), words: [['I see people—they look like trees walking.', 'Mark 8:24, before Jesus touched his eyes again and he saw everything clearly']] }, { name: 'Philip', at: [17.2, 37.6], look: PHILIP, words: [['Lord, show us the Father, and that’s enough for us.', 'John 14:8, said later in Jerusalem']] }], crowd: [[10.6, 34], [19, 34.4]] },
  caesareaph: { at: [14, 60], face: 0, from: [15.6, 65], note: 'Jesus asked this on the road among the villages near Caesarea Philippi (Mark 8:27), a city with temples to Caesar and to the god Pan.',
    words: [['Who do people say that the Son of Man is?', 'Matt 16:13'], ['But you, who do you say that I am?', 'Matt 16:15'], ['Blessed are you, Simon son of Jonah, because flesh and blood did not reveal this to you, but my Father in heaven. And I also say to you that you are Peter, and on this rock I will build my church, and the gates of Hades will not overpower it.', 'Matt 16:17-18']],
    with: [{ name: 'Simon Peter', at: [17, 61.4], look: PETER, words: [['You are the Messiah, the Son of the living God.', 'Matt 16:16']] }, { name: 'The disciples', at: [10.8, 61.6], look: ANDREW, words: [['Some say John the Baptist; others, Elijah; still others, Jeremiah or one of the prophets.', 'Matt 16:14']] }], crowd: [[9.6, 63.6], [18.6, 63.8], [20, 61.6]] },
  jerichont: { at: [14, 60], face: 0, from: [15.6, 65], tree: [18.4, 57], note: 'Jesus passed through Jericho on his last journey to Jerusalem (Luke 18:35-19:10).',
    words: [['Zacchaeus, hurry and come down because today it is necessary for me to stay at your house.', 'Luke 19:5'], ['Today salvation has come to this house, because he too is a son of Abraham. For the Son of Man has come to seek and to save the lost.', 'Luke 19:9-10'], ['What do you want me to do for you?', 'Luke 18:41'], ['Receive your sight. Your faith has saved you.', 'Luke 18:42']],
    with: [{ name: 'Zacchaeus', at: [17, 61], look: { robe: '#7a3f6d', cloak: '#d2a24a', head: 'turban', scale: 0.91, beardLength: 0.03 }, words: [['Look, I’ll give half of my possessions to the poor, Lord. And if I have extorted anything from anyone, I’ll pay back four times as much.', 'Luke 19:8']] }, { name: 'The blind man', at: [10.8, 62], sit: true, look: man('#9d8e75', null), words: [['Jesus, Son of David, have mercy on me!', 'Luke 18:38'], ['Lord, I want to see.', 'Luke 18:41']] }], crowd: [[9.6, 64.6], [19.4, 64], [20.6, 62.4], [12.4, 66]] },
  bethany: { at: [17, 72], face: 0.3, from: [18.4, 77], note: 'Martha, Mary and their brother Lazarus lived here, and Jesus often stayed with them (John 11:1-44; Luke 10:38-42).',
    words: [['I am the resurrection and the life. The one who believes in me, even if he dies, will live. Everyone who lives and believes in me will never die. Do you believe this?', 'John 11:25-26'], ['Martha, Martha, you are worried and upset about many things, but one thing is necessary. Mary has made the right choice, and it will not be taken away from her.', 'Luke 10:41-42'], ['Father, I thank you that you heard me. I know that you always hear me, but because of the crowd standing here I said this, so that they may believe you sent me.', 'John 11:41-42'], ['Lazarus, come out!', 'John 11:43']],
    with: [{ name: 'Martha', at: [14.2, 73.6], look: MARTHA, words: [['Lord, don’t you care that my sister has left me to serve alone? So tell her to give me a hand.', 'Luke 10:40'], ['Yes, Lord, I believe you are the Messiah, the Son of God, who comes into the world.', 'John 11:27']] }, { name: 'Mary of Bethany', at: [18.8, 73.8], sit: true, look: MARYB, words: [['Lord, if you had been here, my brother wouldn’t have died!', 'John 11:32']] }], crowd: [[12.6, 76.6], [22, 76], [23, 73.6]] },
  emmaus: { at: [17, 72], face: 0.3, from: [18.4, 77], note: 'On the day he rose, Jesus walked with two disciples to Emmaus, and they did not recognize him until he broke the bread (Luke 24:13-35). Which village was Emmaus is debated.',
    words: [['What is this dispute that you’re having with each other as you are walking?', 'Luke 24:17'], ['How foolish you are, and how slow to believe all that the prophets have spoken! Wasn’t it necessary for the Messiah to suffer these things and enter into his glory?', 'Luke 24:25-26']],
    with: [{ name: 'Cleopas', at: [14.4, 73.6], look: man('#8f7d63', '#4f5f4a', { carry: 'staff', hairColor: '#6b625a' }), words: [['Are you the only visitor in Jerusalem who doesn’t know the things that happened there in these days?', 'Luke 24:18'], ['Stay with us, because it’s almost evening, and now the day is almost over.', 'Luke 24:29, both of them together']] }, { name: 'The other disciple', at: [20.2, 73.8], look: man('#cbbfa8', null, { head: 'scarf' }), words: [['Weren’t our hearts burning within us while he was talking with us on the road and explaining the Scriptures to us?', 'Luke 24:32, said by both']] }], crowd: [] },
});
// More that he said at places already built: title of the place -> what he said there
const MOMENTS = { capernaum: {
  'The synagogue': [['Be silent, and come out of him!', 'Mark 1:25, to an unclean spirit in this synagogue'], ['I am the bread of life. No one who comes to me will ever be hungry, and no one who believes in me will ever be thirsty again.', 'John 6:35']],
  "Peter's house": [['Son, your sins are forgiven.', 'Mark 2:5, to a man let down through the roof'], ['I tell you: get up, take your mat, and go home.', 'Mark 2:11']],
  'The harbor': [['Put out into deep water and let down your nets for a catch.', 'Luke 5:4'], ['Don’t be afraid. From now on you will be catching people.', 'Luke 5:10']],
  'The toll booth': [['Follow me', 'Mark 2:14, to Levi at the tax office'], ['It is not those who are well who need a doctor, but those who are sick. I didn’t come to call the righteous, but sinners.', 'Mark 2:17']],
} };
// the great stone jars of Cana, turned from one block of chalk
const stoneJar = (W, x, z) => { const g = new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.22, 0.08], [0.16, 0.14], [0.27, 0.3], [0.31, 0.62], [0.29, 0.78], [0.33, 0.8], [0.33, 0.86], [0.26, 0.86], [0.25, 0.6], [0, 0.6]].map(p => new THREE.Vector2(...p)), 24); W.add(g, W.mat('#d3c9ae', { kind: 'plaster', side: THREE.DoubleSide }), x, W.gy(x, z), z); W.colliders.push({ x, z, r: 0.35 }); };
function addMoments(W, site) {
  for (const q of W.pois) { const say = q.say || (MOMENTS[site] || {})[q.title]; if (!say) continue; q.say = say; if (q.him) continue;
    for (const d of [3, 4.5, 6, 8]) { for (let i = 0; i < 12 && !q.him; i++) { const a = i / 12 * 6.283, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d, s = { x, z }; W.collide(s, 0.8, W.heightAt(x, z, 200)); if (Math.hypot(s.x - x, s.z - z) < 0.05 && W.gy(x, z) > (W.waterY ?? -1e9) + 0.3) q.him = [x, z]; } if (q.him) break; } }
}

function clearSpot(W, p) {
  if (!p || p.fixed) return p || null;
  const all = [p.at, p.from, ...p.with.map(d => d.at), ...p.crowd];
  const hit = (x, z) => W.colliders.some(c => { if (p.y && c.top <= p.y) return false; const dx = x - c.x, dz = z - c.z, r = c.r ?? Math.hypot(c.hw, c.hd); return Math.hypot(dx, dz) < r + 1; });
  const tries = []; for (let dx = -40; dx <= 40; dx += 2) for (let dz = -30; dz <= 0; dz += 2) tries.push([dx, dz, Math.abs(dx) + 2 * Math.abs(dz)]);
  tries.sort((a, b) => a[2] - b[2]);
  const t = tries.find(([dx, dz]) => !all.some(([x, z]) => hit(x + dx, z + dz))) || [0, 0], mv = ([x, z]) => [x + t[0], z + t[1]];
  return { ...p, at: mv(p.at), from: mv(p.from), well: p.well && mv(p.well), tree: p.tree && mv(p.tree), jars: p.jars && mv(p.jars), with: p.with.map(d => ({ ...d, at: mv(d.at) })), crowd: p.crowd.map(mv) };
}

export function addJesus(W, site) {
  const p = clearSpot(W, PLACES[site]); if (!p) return;
  const r = rng(site.length * 7 + site.charCodeAt(1)), pick = a => a[Math.floor(r() * a.length)], [jx, jz] = p.at;
  const put = (x, z, s) => { const n = W.npc(x, z, { y: p.y, ...s }); n.phase = r() * 10; if (s.raise) n.mesh.position.y += s.raise; return n; };
  const spoken = w => ({ lines: w.map(a => a[0]), refs: w.map(a => a[1]) });
  if (p.well) W.well(...p.well);
  if (p.tree) bigTree(W, ...p.tree, 1.25, '#5f7f46'); // a sycamore fig to climb
  if (p.jars) for (let i = 0; i < 6; i++) stoneJar(W, p.jars[0] - 2 + i * 0.95, p.jars[1] + (i % 2) * 0.3);
  addMoments(W, site);
  W.jesus = { from: p.from, view: p.view, y: p.y, npc: put(jx, jz, { name: 'Jesus', him: true, kv: J, raise: p.raise, flow: p.flow, behavior: p.pose || (p.sit ? 'sit' : 'teach'), face: p.face, look: { ...HIM, carry: p.carry, pose: p.pose }, note: p.note, ...spoken(p.words) }) };
  const toHim = (x, z) => Math.atan2(jx - x, jz - z);
  for (const d of p.with) put(d.at[0], d.at[1], { name: d.name, gospel: true, raise: d.raise, behavior: d.pose || (d.sit ? 'sit' : 'stand'), face: d.face ?? toHim(...d.at), look: { ...d.look, pose: d.pose }, ...spoken(d.words) });
  for (const [x, z, face, look, pose] of p.asleep || []) {
    const m = put(x, z, { behavior: pose, face, look: { ...look, pose } }).mesh;
    if (pose === 'slump') m.position.y -= 0.3; // sitting right down on the grass, not on a bench
    if (pose === 'lie') { // rest flat along the slope, head and feet both on the ground
      const s = Math.sin(face), c = Math.cos(face), h = (a, b) => W.gy(x + a * c - b * s, z - a * s - b * c); // a: across, b: toward the head
      m.rotation.set(Math.atan2(h(0, 1.7) - h(0, 0), 1.7), face, -Math.atan2(h(-0.3, 0.85) - h(0.3, 0.85), 0.6), 'YXZ');
    }
  }
  for (const [x, z, look, pose] of p.standing || []) put(x, z, { behavior: pose || 'stand', face: toHim(x, z), look: { ...look, pose } });
  for (const a of p.also || []) put(...a.at, { ...a, behavior: 'talk', face: Math.atan2(a.toward[0] - a.at[0], a.toward[1] - a.at[1]) });
  for (const [x, z] of p.crowd) { // listeners: nobody to talk to, they are listening
    const f = r() < 0.4, robe = pick(['#d9ccb2', '#a68d6c', '#7b6a57', '#c9b79a', '#8e3b2e', '#3e5b7a', '#cbbfa8']);
    put(x, z, { behavior: r() < 0.6 ? 'sit' : 'stand', face: toHim(x, z), look: { robe, female: f, beard: !f && r() < 0.85, head: f ? 'veil' : pick(['scarf', 'cap', 'bare', 'turban']), headColor: pick(['#cbbfa8', '#e6dcc6', '#a68d6c', '#7a3b34']), cloak: !f && r() < 0.5 ? pick(['#c9b79a', '#7b6a57', '#d9ccb2', '#5f6f7d']) : null, skin: pick(['#a9774f', '#9b6a45', '#b8865c']), scale: r() < 0.15 ? 0.68 : undefined } });
  }
}
