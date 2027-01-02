// Why each reconstruction looks the way it does: the evidence behind it.
// Every town style lists its main choices, how sure we are of each, and the works that support it.
// basis: 'dug' = found by excavation, 'text' = from ancient texts, 'debated' = scholars disagree, 'guess' = informed guess.
// Rule: any new reconstruction must add its sources here. Cite only works you have confirmed exist.
(function () {
  var R = {
    neaehl: { a: 'Ephraim Stern, ed.', t: 'The New Encyclopedia of Archaeological Excavations in the Holy Land', p: 'Israel Exploration Society and Carta, Jerusalem', y: '1993', u: 'https://library.biblicalarchaeology.org/book/the-new-encyclopedia-of-archaeological-excavations-in-the-holy-land/jerusalem/' },
    josephusWar: { a: 'Josephus', t: 'The Jewish War 5.184–247 (the Temple and its courts)', p: 'trans. William Whiston', y: 'c. AD 75', u: 'https://lexundria.com/j_bj/5.184-5.247/wst', ancient: true },
    josephusAnt: { a: 'Josephus', t: 'Jewish Antiquities 15.380–425 (Herod rebuilds the Temple; the Royal Stoa)', p: '', y: 'c. AD 94', ancient: true },
    middot: { a: 'Mishnah', t: 'Tractate Middot (the measurements of the Temple)', p: 'Sefaria', y: 'c. AD 200', u: 'https://sefaria.org.il/Mishnah_Middot', ancient: true },
    ritmeyer: { a: 'Leen Ritmeyer', t: 'The Quest: Revealing the Temple Mount in Jerusalem', p: 'Carta, Jerusalem', y: '2006', u: 'https://library.biblicalarchaeology.org/?p=132927', note: 'link is a review in Biblical Archaeology Review' },
    netzer: { a: 'Ehud Netzer', t: 'The Architecture of Herod, the Great Builder', p: 'Mohr Siebeck, Tübingen', y: '2006', u: 'https://www.mohrsiebeck.com/en/book/the-architecture-of-herod-the-great-builder-9783161587559' },
    wallStreet: { a: 'Israel Ministry of Foreign Affairs', t: 'Jerusalem: The Herodian Street along the Western Wall (excavations of B. Mazar, and of R. Reich and Y. Billig for the Israel Antiquities Authority)', p: 'Jewish Virtual Library', y: '', u: 'https://www.jewishvirtuallibrary.org/ancient-herodian-street-along-the-western-wall' },
    szanton: { a: 'Nahshon Szanton, Moran Hagbi, Joe Uziel and Donald T. Ariel', t: 'Pontius Pilate in Jerusalem: The Monumental Street from the Siloam Pool to the Temple Mount', p: 'Tel Aviv 46, no. 2 (doi 10.1080/03344355.2019.1650491)', y: '2019', u: 'https://www.sciencedaily.com/releases/2019/10/191021082748.htm', note: 'link is the news release' },
    siloam: { a: 'Biblical Archaeology Society', t: 'The Siloam Pool: Where Jesus Healed the Blind Man (the 2004 discovery by Ronny Reich and Eli Shukron)', p: 'Bible History Daily', y: '2011', u: 'https://www.biblicalarchaeology.org/daily/biblical-sites-places/biblical-archaeology-sites/the-siloam-pool-where-jesus-healed-the-blind-man/' },
    warning: { a: 'Loyola University Chicago', t: 'The Temple Warning Inscription (complete stone found by Charles Clermont-Ganneau in 1871, now in the Istanbul Archaeology Museums; a fragment is in the Israel Museum)', p: '', y: '', u: 'https://avande1.sites.luc.edu/jerusalem/sources/temple-warning.htm' },
    bethesda: { a: 'Urban C. von Wahlde', t: 'The Puzzling Pool of Bethesda', p: 'Biblical Archaeology Review, September/October', y: '2011', u: 'https://library.biblicalarchaeology.org/article/the-puzzling-pool-of-bethesda/' },
    taylorJ: { a: 'Joan E. Taylor', t: 'What Did Jesus Look Like?', p: 'Bloomsbury T&T Clark, London', y: '2018', u: 'https://search.worldcat.org/title/What-did-Jesus-look-like/oclc/1012838369' },
    yadinCave: { a: 'Yigael Yadin', t: 'The Finds from the Bar Kokhba Period in the Cave of Letters', p: 'Israel Exploration Society, Jerusalem', y: '1963', u: 'https://ociana.osu.edu/citations/5482', note: 'link is a catalog entry for one chapter' },
    gospels: { a: 'The Gospels', t: 'Matthew, Mark, Luke and John', p: '', y: '1st century AD', ancient: true },
    gethBath: { a: 'Friends of the Israel Antiquities Authority', t: "Second Temple Period Remains Unearthed at Jerusalem's Gethsemane (excavation directed by Amit Re'em and David Yeger, with the Studium Biblicum Franciscanum)", p: '', y: '2020', u: 'https://friendsofiaa.org/news/2020/12/29/second-temple-period-remains-unearthed-at-jerusalems-gethsemane-the-first-remains-from-the-era-that-jesus-visited-the-site-according-to-christian-belief' },
    taylorG: { a: 'Joan E. Taylor', t: "The Garden of Gethsemane: Not the Place of Jesus' Arrest", p: 'Biblical Archaeology Review 21:4, July/August', y: '1995', u: 'https://library.biblicalarchaeology.org/article/the-garden-of-gethsemane-not-the-place-of-jesus-arrest' },
    bernabei: { a: 'Mauro Bernabei', t: 'The age of the olive trees in the Garden of Gethsemane', p: 'Journal of Archaeological Science', y: '2015', u: 'https://agris.fao.org/search/en/records/65de2b6c4c5aef494fda8a7d' },
    zias: { a: "Biblical Archaeology Society, reporting Joseph Zias and Eliezer Sekeles", t: "Scholars' Corner: New Analysis of the Crucified Man", p: 'Biblical Archaeology Review', y: '1985', u: 'https://library.biblicalarchaeology.org/department/scholars-corner-new-analysis-of-the-crucified-man' },
    josSects: { a: 'Josephus', t: 'Jewish Antiquities 13.171–173, 13.297–298 and 18.11–17; The Jewish War 2.162–166 (Pharisees and Sadducees)', p: '', y: 'late 1st century AD', ancient: true },
    blomberg: { a: 'Craig L. Blomberg', t: 'Jesus and the Gospels: An Introduction and Survey, 3rd edition', p: 'B&H Academic, Nashville', y: '2022', u: 'https://bhacademic.bhpublishinggroup.com/product/jesus-and-the-gospels-3rd-edition/' },
    sievers: { a: 'Joseph Sievers and Amy-Jill Levine, eds.', t: 'The Pharisees', p: 'Eerdmans, Grand Rapids', y: '2021', u: 'https://search.worldcat.org/oclc/1237694143' },
    bahat: { a: 'Dan Bahat', t: 'Does the Holy Sepulchre Church Mark the Burial of Jesus?', p: 'Biblical Archaeology Review 12:3, May/June', y: '1986', u: 'https://library.biblicalarchaeology.org/article/does-the-holy-sepulchre-church-mark-the-burial-of-jesus/' },
    gibson: { a: 'Shimon Gibson', t: 'The Final Days of Jesus: The Archaeological Evidence', p: 'HarperOne, New York', y: '2009', u: 'https://bibleinterp.arizona.edu/node/2531', note: 'link is his essay summarizing the book' },
    herodPalace: { a: 'Biblical Archaeology Society', t: "Herod's Jerusalem palace and the trial of Jesus", p: 'Bible History Daily', y: '', u: 'https://www.biblicalarchaeology.org/daily/news/herods-jerusalem-palace-trial-of-jesus/' },
    ussishkin: { a: 'David Ussishkin', t: 'Biblical Lachish: A Tale of Construction, Destruction, Excavation and Restoration', p: 'Israel Exploration Society, Jerusalem', y: '2014', u: 'https://zenon.dainst.org/Record/001430781' },
    lachishBM: { a: 'The British Museum', t: "The Lachish reliefs from Sennacherib's palace at Nineveh (Room 10b)", p: '', y: 'c. 700 BC', u: 'https://www.britishmuseum.org/collection/object/W_1856-0909-14_1' },
    garfinkel: { a: 'Yosef Garfinkel, Madeleine Mumcuoglu, Jon W. Carroll and Michael Pytlik', t: 'Siege ramps and breached walls: ancient warfare and the Assyrian conquest of Lachish (Oxford Journal of Archaeology)', p: 'Hebrew University of Jerusalem news', y: '2021', u: 'https://en.huji.ac.il/news/siege-ramps-and-breached-walls-ancient-warfare-and-assyrian-conquest-lachish' },
    grey: { a: 'Matthew J. Grey', t: 'Simon Peter in Capernaum: An Archaeological Survey of the First-Century Village', p: 'in The Ministry of Peter, the Chief Apostle, BYU Religious Studies Center', y: '2014', u: 'https://rsc.byu.edu/ministry-peter-chief-apostle/simon-peter-capernaum-archaeological-survey-first-century-village' },
    corbo: { a: 'Virgilio C. Corbo', t: 'Cafarnao I: Gli edifici della città', p: 'Franciscan Printing Press, Jerusalem', y: '1975' },
    loffreda: { a: 'Stanislao Loffreda', t: 'Recovering Capharnaum, 2nd ed.', p: 'Edizioni Custodia Terra Santa, Jerusalem', y: '1993' },
    wachsmann: { a: 'Shelley Wachsmann', t: 'The Galilee Boat: 2,000-Year-Old Hull Recovered Intact', p: 'Biblical Archaeology Review 14:5, September/October', y: '1988', u: 'https://library.biblicalarchaeology.org/article/the-galilee-boat-2000-year-old-hull-recovered-intact/' },
    dark: { a: 'Ken Dark', t: 'Roman-Period and Byzantine Nazareth and its Hinterland', p: 'Routledge, London', y: '2020', u: 'https://www.routledge.com/Roman-Period-and-Byzantine-Nazareth-and-its-Hinterland/Dark/p/book/9780367408237' },
    nazarethHouse: { a: 'Israel Ministry of Foreign Affairs', t: 'Residential building from the time of Jesus exposed in Nazareth (excavation by Yardenna Alexandre, Israel Antiquities Authority)', p: '', y: '2009', u: 'https://embassies.gov.il/MFA/IsraelExperience/history/Pages/Residential_building_time_Jesus_Nazareth_21-Dec-2009.aspx' },
    kingStager: { a: 'Philip J. King and Lawrence E. Stager', t: 'Life in Biblical Israel', p: 'Westminster John Knox, Louisville', y: '2001', u: 'https://denverjournal.denverseminary.edu/the-denver-journal-article/life-in-biblical-israel-library-of-ancient-israel/', note: 'link is a review in the Denver Journal' },
    mazar: { a: 'Amihai Mazar', t: 'Archaeology of the Land of the Bible, 10,000–586 B.C.E.', p: 'Doubleday (Anchor Bible Reference Library), New York', y: '1990', u: 'https://cris.huji.ac.il/en/publications/archaeology-of-the-land-of-the-bible-10-000-586-bce/' },
    yadin: { a: 'Yigael Yadin', t: "Solomon's City Wall and Gate at Gezer", p: 'Israel Exploration Journal', y: '1958' },
    woodShechem: { a: 'Bryant G. Wood', t: 'Abimelech at Shechem', p: 'Bible and Spade 18:2', y: '2005', u: 'https://biblearchaeology.org/research/judges-united-monarchy/4042-abimelech-at-shechem' },
    wright: { a: 'G. Ernest Wright', t: 'Shechem: The Biography of a Biblical City', p: 'McGraw-Hill, New York', y: '1965', u: 'https://libcat.library.tamu.edu/Record/in00000551143' },
    ephesus: { a: 'Austrian Archaeological Institute (ÖAI)', t: 'Ephesos: research history of the excavations', p: 'Austrian Academy of Sciences', y: '', u: 'https://www.oeaw.ac.at/en/oeai/institute/branches/ephesos/research-history' },
    weiss: { a: 'Zeev Weiss', t: 'The Sepphoris Excavations', p: 'Hebrew University of Jerusalem', y: '', u: 'https://zeevweiss.huji.ac.il/sepphoris-excavations' },
    holum: { a: 'Kenneth G. Holum, Robert L. Hohlfelder, Robert J. Bull and Avner Raban', t: "King Herod's Dream: Caesarea on the Sea", p: 'W. W. Norton, New York', y: '1988', u: 'https://zenon.dainst.org/Record/000208597' },
    woolley: { a: 'Leonard Woolley', t: 'Ur of the Chaldees', p: 'Penn Museum Bulletin', y: '', u: 'https://www.penn.museum/sites/bulletin/2567/' },
    ishtar: { a: 'Staatliche Museen zu Berlin', t: 'From Fragment to Monument: The Ishtar Gate in Berlin (Robert Koldewey\'s excavations at Babylon)', p: 'Pergamonmuseum', y: '', u: 'https://www.smb.museum/en/exhibitions/detail/from-fragment-to-monument/' },
    egMemphis: { a: 'Egyptian Ministry of Tourism and Antiquities', t: 'Memphis and its Necropolis', p: '', y: '', u: 'https://egymonuments.gov.eg/en/world-heritage/memphis-and-its-necropolis/' },
    obsomer: { a: 'Claude Obsomer', t: 'Memphis (Kôm Tuman)', p: "in Ceci n'est pas une pyramide… Un siècle de recherche archéologique belge en Égypte, Peeters, Leuven and Paris", y: '2012', u: 'https://researchportal.unamur.be/files/93110077/23_Memphis.pdf' },
    bietak: { a: "Tell el-Dab'a excavations", t: 'History of Avaris', p: '', y: '', u: 'https://auaris.at/html/history_en.html' },
    hoffIsrael: { a: 'James K. Hoffmeier', t: 'Israel in Egypt: The Evidence for the Authenticity of the Exodus Tradition', p: 'Oxford University Press', y: '1999', u: 'https://academic.oup.com/book/25374' },
    qantirStables: { a: 'Artefacts Berlin', t: 'Stables at Qantir (Pi-Ramesses), reconstruction project', p: '', y: '', u: 'https://www.artefacts-berlin.de/portfolio/tag/stables' },
    chasing: { a: 'André J. Veldmeijer and Salima Ikram (eds.)', t: 'Chasing Chariots: Proceedings of the First International Chariot Conference (Cairo 2012)', p: 'Sidestone Press, Leiden', y: '2013', u: 'https://www.sidestone.com/openaccess/9789088902093.pdf' },
    hayes: { a: 'William C. Hayes', t: 'Glazed Tiles from a Palace of Ramesses II at Kantir', p: 'Metropolitan Museum of Art Papers 3, New York', y: '1937', u: 'https://library.arce.org/portal/Record/3184' },
    retaba: { a: 'Polish Centre of Mediterranean Archaeology, University of Warsaw', t: 'Tell el-Retaba', p: '', y: '', u: 'https://pcma.uw.edu.pl/en/2019/01/12/tell-el-retaba-2' },
    kemp: { a: 'Barry J. Kemp', t: 'Ancient Egypt: Anatomy of a Civilization, 3rd ed.', p: 'Routledge, London', y: '2018', u: 'https://www.routledge.com/Ancient-Egypt-Anatomy-of-a-Civilization/Kemp/p/book/9780415827263' },
    amarna: { a: 'The Amarna Project', t: "The Workmen's Village at Amarna", p: '', y: '', u: 'https://www.amarnaproject.com/amarna-the-place/workmens-village/' },
    exodus: { a: 'The Bible', t: 'Exodus 25–27 and 35–40 (the tabernacle and its court)', p: 'ESV', y: '', u: 'https://www.biblegateway.com/passage/?search=Exodus+25-27&version=ESV', ancient: true },
  };
  var JER = [
    { c: 'The platform and its walls', b: 'dug', n: 'Herod\'s retaining walls still stand to great height, built of huge ashlars with drafted margins. Their line on all four sides is known. The pilasters on the upper walls follow Herod\'s enclosure at Hebron and fragments found at the foot of the walls.', r: ['neaehl', 'ritmeyer', 'netzer'] },
    { c: 'The Royal Stoa', b: 'text', n: 'Josephus describes 162 columns in four rows along the south side, with a taller central hall. Column and cornice pieces were found below the south wall. The exact look of the roof is a guess.', r: ['josephusAnt', 'ritmeyer'] },
    { c: 'The inner courts, gates and steps', b: 'text', n: 'The Court of the Women, the fifteen steps up to the Nicanor Gate, the Court of Israel and the court of the priests follow the Mishnah and Josephus. Nothing of the inner courts survives above ground, so the exact plan is reconstructed from these texts.', r: ['middot', 'josephusWar', 'ritmeyer'] },
    { c: 'Where the sanctuary stood', b: 'debated', n: 'Most scholars place the sanctuary where the Dome of the Rock stands today. Others have argued for spots further north or south. This scene follows the majority view.', r: ['ritmeyer', 'neaehl'] },
    { c: 'The sanctuary porch and golden vine', b: 'text', n: 'The porch 100 cubits wide and high, the open doorway and the golden vine over it come from Josephus and the Mishnah. The Mishnah says the sanctuary stood on a foundation six cubits high, and that the porch reached 15 cubits further out on each side (Middot 4:6-7); carrying the same base out under the porch is our reading. The columns on the front are a guess.', r: ['josephusWar', 'middot'] },
    { c: 'The warning on the barrier', b: 'dug', n: 'A complete warning stone in Greek and a fragment of another have been found, forbidding foreigners to enter the inner area.', r: ['warning', 'josephusWar'] },
    { c: "Robinson's Arch and the street below", b: 'dug', n: 'The arch\'s spring stones still jut from the wall. Excavations uncovered the paved street along the Western Wall, the row of shops against it, and the piers that carried the stairway. The exact course of the stair is reconstructed.', r: ['wallStreet', 'ritmeyer'] },
    { c: 'The southern steps, Huldah Gates and ritual baths', b: 'dug', n: 'The broad steps, the blocked double and triple gates, and many stepped pools beside them were exposed in the excavations south of the Temple Mount.', r: ['neaehl', 'ritmeyer', 'wallStreet'] },
    { c: "The Pool of Siloam and the pilgrims' road", b: 'dug', n: 'A large stepped pool was found in 2004. A paved, stepped street about 600 meters long climbed from it toward the Temple. Coins under its paving date it to about AD 30, under Pilate.', r: ['siloam', 'szanton'] },
    { c: 'The Pool of Bethesda', b: 'debated', n: 'Two large pools with a dividing wall were excavated north of the Temple, which fits John\'s "five porticoes". Whether they served healing, ritual washing or the Temple\'s water supply is debated.', r: ['bethesda'] },
    { c: 'The Antonia Fortress', b: 'debated', n: 'Josephus places it at the northwest corner of the Temple courts. Its size and shape are debated, so the fortress here is a simple reconstruction.', r: ['josephusWar', 'ritmeyer'] },
    { c: "Herod's palace and Pilate's praetorium", b: 'debated', n: "Herod's palace on the western hill and its three towers are known from Josephus and excavation. Many scholars think Pilate judged Jesus here; others prefer the Antonia.", r: ['gibson', 'herodPalace', 'netzer'] },
    { c: 'Golgotha and the tomb', b: 'debated', n: 'Under the Church of the Holy Sepulchre lie an old quarry and rock-cut tombs of the period, outside the wall of Jesus\' day. Most archaeologists accept the traditional site; some favor others.', r: ['bahat', 'gibson'] },
    { c: 'Houses, people and clothing', b: 'guess', n: 'Houses follow excavated courtyard houses of the period. Tunics with two woven stripes and wool mantles follow cloth found in the Judean Desert, a century later than this scene. The faces, colors, words and daily tasks are informed guesses.', r: ['kingStager', 'neaehl', 'yadinCave'] },
  ];
  var S = {
    jerusalem: { title: "Herod's Temple Mount and Jerusalem, about AD 30", items: JER },
    galilee: { title: 'A Galilean lakeside village, like Capernaum', items: [
      { c: 'Basalt courtyard houses', b: 'dug', n: 'First-century houses at Capernaum had single-story rooms of unplastered basalt fieldstones around a shared courtyard, with roofs of beams, reeds and mud.', r: ['grey', 'corbo', 'loffreda'] },
      { c: "The house of Peter", b: 'debated', n: 'A first-century house under the later octagonal church became a place of Christian gathering. Many think it was Peter\'s house; it cannot be proved.', r: ['grey', 'corbo'] },
      { c: 'The synagogue', b: 'debated', n: 'The white synagogue seen at Capernaum today is from the 4th or 5th century. Basalt foundations under it may belong to the synagogue of Jesus\' day.', r: ['grey', 'loffreda'] },
      { c: 'The fishing boats', b: 'dug', n: 'A wooden fishing boat of the period was recovered from the mud of the Sea of Galilee in 1986; the boats here follow its size and shape.', r: ['wachsmann'] },
      { c: 'People and daily life', b: 'guess', n: 'Fishermen, nets, grinding grain and the people\'s words are informed guesses drawn from the finds and the Gospels.', r: ['grey'] },
    ] },
    golgotha: { title: 'Golgotha, outside the wall of Jerusalem', items: [
      { c: 'The place', b: 'debated', n: 'John says it was near the city and beside a garden; Hebrews 13:12 says outside the gate. Most archaeologists accept the Church of the Holy Sepulchre, built over an old quarry with tombs of the period. Others prefer the Garden Tomb.', r: ['gospels', 'bahat', 'gibson'] },
      { c: 'The shape and height of the crosses', b: 'debated', n: 'No cross has been found, and the Gospels do not describe one. Romans used more than one shape. The sign above his head (Matt 27:37) fits a beam rising over the crossbar. The low height is a guess.', r: ['gospels', 'zias'] },
      { c: 'How people were crucified', b: 'dug', n: 'The heel bone of a crucified man named Yehohanan, with the nail still in it, was found in Jerusalem in 1968. A later study corrected the first report and suggested his arms were tied. John 20:25 speaks of nails in the hands of Jesus. The scene leaves out wounds on purpose.', r: ['zias', 'gospels'] },
      { c: 'The sign', b: 'text', n: "John says the charge was written in Aramaic, Latin and Greek (John 19:19-20). The Greek shown is John's wording. The Latin and the Hebrew-letter lines are modern reconstructions.", r: ['gospels'] },
      { c: 'The dark sky', b: 'text', n: 'The Gospels report darkness over the land from noon until three (Mark 15:33).', r: ['gospels'] },
      { c: 'The knoll, road, gate and tomb', b: 'guess', n: 'Their exact places and looks are informed guesses. The round stone is one of two kinds of tomb door known from this time.', r: ['gibson', 'bahat'] },
    ] },
    gethsemane: { title: 'The Garden of Gethsemane, on the night of the arrest', items: [
      { c: 'Where the garden was', b: 'debated', n: "John puts the garden across the Kidron valley, and Luke on the Mount of Olives. The Church of All Nations marks the traditional garden. Joan Taylor argues the arrest happened at the cave just north of it. This scene shows both.", r: ['gospels', 'taylorG'] },
      { c: 'The olive-press cave', b: 'dug', n: 'Digging in the 1950s found signs of an olive press in the cave. In 2020 a ritual bath from about the time of Jesus was found beside the modern church; the excavators linked it to oil or wine making. The press shown outside the cave is simplified.', r: ['taylorG', 'gethBath'] },
      { c: 'The old olive trees', b: 'guess', n: 'The famous trees there today have been studied with radiocarbon dating, but nothing shows that any tree standing now was there that night. The number and places of the trees here are guesses.', r: ['bernabei'] },
      { c: 'The full moon', b: 'text', n: 'Passover falls in the middle of a lunar month, when the moon is full or nearly so. Clear weather is a guess.', r: ['gospels'] },
      { c: 'The Temple across the valley', b: 'text', n: "The Temple is a simplified copy of the one in the Jerusalem scene, drawn closer than it really was so you can see it well.", r: ['josephusWar', 'middot', 'ritmeyer'] },
      { c: 'The walls, path, flowers and lamps', b: 'guess', n: 'These are informed guesses for a farmed hillside in spring.', r: [] },
    ] },
    nazareth: { title: 'Nazareth, a small village', items: [
      { c: 'A small hillside village', b: 'dug', n: 'Nazareth was a small Jewish village. A house of Jesus\' day with rock-cut rooms was excavated in 2009, and surveys show farmed terraces around it.', r: ['dark', 'nazarethHouse'] },
      { c: 'Layout and people', b: 'guess', n: 'The lanes, the number of houses and the people are informed guesses.', r: ['dark', 'kingStager'] },
    ] },
    lachish: { title: 'Lachish under Assyrian siege, 701 BC', items: [
      { c: 'The siege ramp and counter-ramp', b: 'dug', n: 'The Assyrian siege ramp of stones survives at the southwest corner, with the defenders\' counter-ramp inside the wall.', r: ['ussishkin', 'garfinkel'] },
      { c: 'Rams, archers, fire and captives', b: 'dug', n: "Sennacherib's palace reliefs show the battering rams on the ramp, archers behind shields, the burning gate and the captives leaving the city.", r: ['lachishBM', 'ussishkin'] },
      { c: 'The city gate and walls', b: 'dug', n: 'The double wall and the large gate complex were excavated; their upper parts are reconstructed.', r: ['ussishkin'] },
    ] },
    ephesus: { title: "Ephesus in Paul's day", items: [
      { c: 'The theater, streets and harbor', b: 'dug', n: 'The great theater, the marble streets and the harbor road have been excavated for more than a century by the Austrian Archaeological Institute. The riot of Acts 19 took place in the theater.', r: ['ephesus'] },
      { c: 'Buildings of the first century', b: 'guess', n: 'Many buildings visible at Ephesus today are later than Paul. This scene leaves most of them out and fills the city with guessed houses and shops.', r: ['ephesus'] },
    ] },
    iron: { title: 'An Israelite walled town', items: [
      { c: 'Gate with chambers', b: 'dug', n: 'Six-chambered gates of the Iron Age were found at Hazor, Megiddo and Gezer; their exact date is debated. Elders sat in gates like these.', r: ['yadin', 'mazar'] },
      { c: 'Four-room houses and casemate walls', b: 'dug', n: 'Israelite houses commonly had four rooms around a central space, and many towns had houses built into a double (casemate) wall.', r: ['kingStager', 'mazar'] },
      { c: 'People and daily life', b: 'guess', n: 'Potters, weavers, grinding and the words of the people are informed guesses.', r: ['kingStager'] },
    ] },
    bronze: { title: 'A Canaanite city', items: [
      { c: 'Ramparts and gates', b: 'dug', n: 'Middle Bronze Age cities were ringed by steep earthen ramparts with towered gates.', r: ['mazar'] },
      { c: 'Tower temple: size, towers, columns, altar and standing stone', b: 'dug', n: 'This follows the temple dug up at Shechem: about 21 by 26 m, with walls about 5 m thick of stone and mudbrick, stairs in two entrance towers, two rows of three columns, and an altar and a large standing stone in the court. Scholars debate its phases and how long it stood; Lawrence Stager linked it with the tower of Shechem in Judges 9.', r: ['wright', 'woodShechem', 'mazar'] },
      { c: 'A tower temple in this city', b: 'guess', n: 'Every Canaanite city here uses the same temple to show the type. At Jericho no tower temple like this has been securely identified.', r: ['mazar'] },
      { c: 'Height, door, timber bands, roof and furnishings', b: 'guess', n: 'Only the lower parts of such temples survive. The height, the tops of the towers, the wooden door, the lamps and the offering stands are informed guesses.', r: ['mazar'] },
    ] },
    judean: { title: 'A Jewish hill village', items: [
      { c: 'Houses and courtyards', b: 'guess', n: 'Village houses follow excavated rural houses of the period: stone rooms around a courtyard, with animals kept below or in caves.', r: ['kingStager', 'dark'] },
    ] },
    roman: { title: 'A Greco-Roman city', items: [
      { c: 'Theater, colonnaded streets and villas', b: 'dug', n: 'Cities like Sepphoris and Caesarea had theaters, paved colonnaded streets and fine houses; the layout here is a composite.', r: ['weiss', 'holum', 'netzer'] },
    ] },
    mesopotamia: { title: 'A Mesopotamian city', items: [
      { c: 'Ziggurat, mudbrick houses and gates', b: 'dug', n: "Woolley's excavations at Ur exposed the ziggurat and courtyard houses; Babylon's Ishtar Gate was excavated by Koldewey and rebuilt in Berlin.", r: ['woolley', 'ishtar'] },
    ] },
    memphis: { title: 'Memphis, the old capital', items: [
      { c: 'The name White Wall', b: 'text', n: "The oldest known name of Memphis means the White Wall. Scholars are not agreed on whether it was the city's wall or the palace's that was white. This scene shows one whitewashed enclosure around both.", r: ['egMemphis', 'kemp'] },
      { c: 'Early houses at Memphis', b: 'dug', n: 'Most of the city of this age lies deep under later ground and fields. A Middle Kingdom settlement and cemetery were found at Kom el-Fakhry, near the later temple of Ptah.', r: ['obsomer'] },
      { c: 'The temple of Ptah at this date', b: 'guess', n: 'The great temple whose ruins are seen today is later. The earlier temple has not been uncovered, so this smaller one follows the general pattern of Egyptian temples.', r: ['obsomer', 'kemp'] },
      { c: 'Pyramids on the skyline', b: 'dug', n: 'The step pyramid at Saqqara and the pyramids near it still stand, and were already centuries old. They are drawn nearer and larger here than they would look in life.', r: ['egMemphis'] },
      { c: 'Granaries, harbor, palace and town', b: 'guess', n: 'Modeled on grain silos, houses and boats known from other Egyptian sites, tomb paintings and tomb models.', r: ['kemp', 'amarna'] },
    ] },
    goshen: { title: 'Goshen, in the eastern delta', items: [
      { c: 'Settlers from Canaan and Syria', b: 'dug', n: "Excavations at Tell el-Dab'a (ancient Avaris) found a town of people from the Syria-Palestine region who settled from the late 12th Dynasty on. Their houses include a type with a long middle room, and donkeys were buried with some of the dead. Many scholars place Goshen in this area. Whether any of these people were Israelites is debated.", r: ['bietak', 'hoffIsrael'] },
      { c: 'Small brick tombs beside houses', b: 'dug', n: "Vaulted mudbrick tombs were found among the houses at Tell el-Dab'a. Their look above ground is a guess.", r: ['bietak'] },
      { c: "The tents of Jacob's family", b: 'text', n: 'Genesis says they came as shepherds with flocks and herds and settled in Goshen. The tents themselves are an informed guess.', r: ['hoffIsrael'] },
      { c: 'River, marsh and pasture', b: 'guess', n: 'The eastern branch of the Nile once ran here and has since silted up. The exact banks, gardens and trees are guesses.', r: ['bietak'] },
    ] },
    rameses: { title: 'Rameses, the royal city', items: [
      { c: 'Where Rameses stood', b: 'dug', n: "Most scholars identify it with Pi-Ramesses at Qantir, the delta capital of Ramesses the Second, next to the older town at Tell el-Dab'a.", r: ['hoffIsrael', 'bietak'] },
      { c: 'The royal stables and chariots', b: 'dug', n: 'Stables for several hundred horses were excavated at Qantir, with stones for tethering the horses. Chariot workshops were found as well. The roof and the height of the walls are guesses.', r: ['qantirStables', 'chasing'] },
      { c: 'The palace with glazed tiles', b: 'dug', n: 'Many glazed tiles from a palace of Ramesses the Second were found at Qantir. The plan of this palace and the pattern around its door are guesses.', r: ['hayes'] },
      { c: 'The great temple', b: 'guess', n: "Little of the city's temples survives in place, because its stones were carried off to build Tanis. This temple, with its painted gate, flagpoles, obelisks and seated kings, follows better preserved temples of the same age, such as Luxor.", r: ['kemp', 'hoffIsrael'] },
      { c: 'When the Exodus happened', b: 'debated', n: 'Some scholars date the Exodus to about 1446 BC, counting back from 1 Kings 6:1. They take the name Rameses in Exodus 1:11 as a later name for the place. Others date it to the 1200s BC, in the time of Ramesses the Second. This scene shows the city of the later date, because its remains are the best known.', r: ['hoffIsrael'] },
    ] },
    pithom: { title: 'Pithom, a store city', items: [
      { c: 'Where Pithom stood', b: 'debated', n: 'Tell el-Retabeh and Tell el-Maskhuta, both in the Wadi Tumilat, have each been proposed. Inscriptions naming the temple of Atum come from both.', r: ['hoffIsrael', 'retaba'] },
      { c: 'The fortress wall and gates', b: 'dug', n: 'A New Kingdom fortress stood at Tell el-Retabeh, and excavators have traced its northern wall with two gates. The plan here is simplified, and the height is a guess.', r: ['retaba'] },
      { c: 'Long vaulted storehouses', b: 'guess', n: 'Exodus calls Pithom a store city. These storerooms follow the mudbrick ones still standing behind the temple of Ramesses the Second at Thebes.', r: ['kemp'] },
      { c: 'Brickmaking by forced labor', b: 'text', n: 'Exodus 5 describes the work. Egyptian tomb paintings show men making bricks the same way, with mud, straw and wooden molds.', r: ['hoffIsrael', 'kemp'] },
      { c: 'The temple of Atum, houses and unfinished wall', b: 'guess', n: 'The name Pithom means house of Atum. The look of the temple, the houses and the building work are informed guesses.', r: ['hoffIsrael'] },
    ] },
    tabernacle: { title: 'The wilderness camp and tabernacle', items: [
      { c: 'The tabernacle and its court', b: 'text', n: 'The tent, its court of hangings and the altar follow the measurements in Exodus. No remains of it have been found.', r: ['exodus'] },
      { c: 'The camp', b: 'guess', n: 'The tents, flocks and people are informed guesses.', r: ['kingStager'] },
    ] },
    camp: { title: "A herdsmen's tent camp", items: [
      { c: 'Tents, flocks and wells', b: 'guess', n: 'Based on what Genesis describes and on later herding life in the region.', r: ['kingStager'] },
    ] },
    desert: { title: 'Open country', items: [
      { c: 'The landscape', b: 'guess', n: 'A general landscape for places with no reconstruction yet.', r: [] },
    ] },
  };
  var BADGE = { dug: 'Found by excavation', text: 'From ancient texts', debated: 'Debated', guess: 'Informed guess' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cite(id, n) {
    var x = R[id]; if (!x) return '';
    var t = x.u && /^https:\/\//.test(x.u) ? '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>' : esc(x.t);
    return '<li id="src-' + id + '"><span class="srcn">' + n + '</span> ' + esc(x.a) + ', <i>' + t + '</i>' + (x.p ? ', ' + esc(x.p) : '') + (x.y ? ', ' + esc(x.y) : '') + '.' + (x.note ? ' <small>(' + esc(x.note) + ')</small>' : '') + '</li>';
  }
  // extra entries for the towns where you can meet Jesus (src/jesus.js)
  var WHERE = {
    capernaum: ['text', 'Matthew says Jesus sat by the sea and taught the crowd in parables (Matt 13:1-3). Matthew then has him speak from a boat; here he stays on the shore so you can come near.'],
    chorazin: ['debated', 'Matthew names no hill for the Sermon on the Mount (Matt 5:1). Tradition places it on the slopes above the lake between Capernaum and Tabgha. This scene shows it on a hillside near Chorazin as a stand-in.'],
    nazareth: ['text', 'Luke places these words in the synagogue of Nazareth (Luke 4:16-30). No synagogue of that time has been found there, so the scene shows him outdoors.'],
    sychar: ['text', "John places this talk at Jacob's well near Sychar (John 4:5-6). The well's surroundings here are guessed."],
    jerusalem: ['text', "John says Jesus walked in Solomon's porch on the Temple's east side (John 10:23). The other sayings belong to the Temple courts but not to this exact spot; each one lists its passage."]
  };
  WHERE.gethsemane = ['debated', "Matthew, Mark and Luke tell of the short prayers in the garden. John instead records a long prayer (John 17) and says Jesus then crossed the Kidron to the garden, so it was spoken just before this scene. Both are heard here. Kneeling follows Luke 22:41."];
  WHERE.golgotha = ['text', 'His words on the cross come from Luke, John and Mark. No single Gospel has them all, and the order here is the traditional one. Luke 23:34 is missing from some early manuscripts.'];
  function jesusItems(site) {
    var w = WHERE[site]; if (!w) return [];
    return (site === 'jerusalem' ? [
      { c: 'What the Pharisees and Sadducees say', b: 'text', n: 'Except for Nicodemus, who is quoted from John 7:51, their lines are written for this page and are not quotations. They follow what the New Testament and Josephus say each group taught. Many teachers kept to these views sincerely, and Pharisees disagreed about Jesus. Scholars still debate how far Josephus and the Gospels give a full picture.', r: ['josSects', 'gospels', 'blomberg', 'sievers'] }
    ] : []).concat([
      { c: 'Where Jesus is teaching', b: w[0], n: w[1], r: ['gospels'] },
      { c: 'What Jesus and the others say', b: 'text', n: 'Their words are quoted from the Gospels in the Christian Standard Bible, with the passage shown each time. Sayings from different days are gathered in one place, and the voices are computer-made.', r: ['gospels'] },
      { c: 'What Jesus and the disciples look like', b: 'guess', n: 'The Gospels never describe his face. Joan Taylor argues from texts, art and clothing finds for a plain tunic, an undyed mantle with tassels, and fairly short hair and beard, and this figure follows her. Later art often shows long hair instead.', r: ['taylorJ', 'yadinCave'] }
    ]);
  }
  function html(style, site) {
    var base = S[style] || S.desert, s = { title: base.title, items: jesusItems(site).concat(base.items) }, order = [], num = {};
    s.items.forEach(function (it) { it.r.forEach(function (id) { if (!(id in num)) { order.push(id); num[id] = order.length; } }); });
    var h = '<div class="srcs"><h3>Why it looks this way</h3><p class="srch">' + esc(s.title) + '</p><ul class="srcl">';
    s.items.forEach(function (it) {
      h += '<li><div class="srct"><b>' + esc(it.c) + '</b><span class="badge b-' + it.b + '">' + BADGE[it.b] + '</span></div><p>' + esc(it.n) + (it.r.length ? ' <span class="srcr">[' + it.r.map(function (id) { return num[id]; }).sort(function (a, b) { return a - b; }).join(', ') + ']</span>' : '') + '</p></li>';
    });
    h += '</ul>';
    if (order.length) { h += '<h4>Sources</h4><ol class="srcref">'; order.forEach(function (id) { h += cite(id, num[id]); }); h += '</ol>'; }
    if (WHERE[site]) h += '<p class="fine">Scripture quotations marked CSB have been taken from the Christian Standard Bible®, Copyright © 2017 by Holman Bible Publishers. Used by permission. Christian Standard Bible® and CSB® are federally registered trademarks of Holman Bible Publishers.</p>';
    h += '<p class="fine">Found by excavation: remains have been dug up and published. From ancient texts: described by writers of the time but not found. Debated: scholars disagree, and the scene follows one view. Informed guess: no direct evidence, built from similar sites.</p></div>';
    return h;
  }
  window.BLE = window.BLE || {};
  window.BLE.sources = { refs: R, styles: S, html: html, esc: esc };
})();
