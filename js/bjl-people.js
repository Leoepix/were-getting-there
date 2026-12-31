/* bjl-people.js: who is on Bad Jawn Locater, where they like to go, and everything they say (bjl.js runs it).
   Everybody here is an adult and invented; never base one on a real person. A profile's bio, job and favorite place hold the clues to the right answers.
   q: [what they say, [best answer, reply], [fine answer, reply], [bad answer, reply]]. The game shuffles the answers. */
'use strict';
const JAWNS = {
  tasha: {
    name: 'Tasha', age: 29, sex: 'f', job: 'Bus mechanic, second shift', hood: 'Point Breeze', fav: 'fountain',
    bio: 'I fix the bus you’re complaining about. Looking for somebody who shows up when they say. Coffee black, music loud, phone away at dinner.',
    fig: { h: .99, w: { b: 'f', skin: '#7d5138', shirt: '#27508a', pants: '#24262c', hair: '#120e0d', shoe: '#5a3a26', acc: '#f74902', long: true, top: 'braids', x: [] } },
    hey: 'You match fast. Do you show up fast?',
    q: [
      ['My shift runs till one in the morning. Last guy said that was “a lot.” Is it?', ['I’ll save you a plate', 'A plate. With foil on it? …Okay. OKAY.'], ['I’m up late anyway', 'Doing what? Actually, don’t tell me yet.'], ['Can’t you get a normal job?', 'Buses don’t fix themselves at noon, sweetheart.']],
      ['Be honest. What do you say when the bus is late?', ['Somebody’s working on it', 'Somebody is! It’s ME! I’m under it!'], ['Nothing, I just sigh', 'The sigh. I hear the sigh in my sleep.'], ['Whoever fixes these is asleep', 'Whoever fixes these is sitting right here with a torque wrench in her bag.']],
      ['Your phone’s been buzzing since you got here.', ['*turn it off*', 'All the way off. Look at that. I forgot what that looks like.'], ['It’s just the group chat', 'It’s always just the group chat.'], ['Hold on, let me get this', 'Mm-hm. Read my profile again when you’re done.']],
      ['How do you take your coffee?', ['Black. Same as you', 'You READ it. Nobody reads it.'], ['Lots of cream', 'That’s a milkshake, but I respect it.'], ['Why, are you getting up?', 'Wow. No. I am not getting up.']]
    ]
  },
  rafi: {
    name: 'Rafi', age: 31, sex: 'm', job: 'Coffee roaster', hood: 'Fishtown', fav: 'fishtown',
    bio: 'I smell like a campfire and I’m told it’s nice. Two cats, one opinion about oat milk. I grew up here before the murals. Ask me what used to be on any corner.',
    fig: { h: 1.03, w: { b: 'm', skin: '#c68a60', shirt: '#8a4a2a', pants: '#2b3340', hair: '#1a1210', shoe: '#e8e6e0', acc: '#2b2d33', long: true, top: 'side', x: ['beard', 'glasses'] } },
    hey: 'Hi. I have to warn you, I smell like a campfire.',
    q: [
      ['See that wine bar? Guess what it was when I was a kid.', ['Tell me. I want the whole story', 'It was a tire shop. The guy had a goat. The goat’s name was Firestone. God, thank you for asking.'], ['A garage?', 'Close! Tire shop. With a goat.'], ['Who cares, it’s nicer now', 'The goat cared.']],
      ['You can’t come over unless the cats approve. That’s not a joke.', ['I’ll sit on the floor and wait', 'That’s exactly how you do it. Who taught you that?'], ['What if they don’t?', 'Then we meet outside forever. Like now.'], ['I’m more of a dog person', 'I’ll let them know. They’ll be thrilled.']],
      ['I roast coffee eleven hours a day. What do you want to know?', ['What’s your favorite part?', 'First crack. The beans pop, like tiny applause. Nobody’s ever asked me that.'], ['Do you drink it all day?', 'I stopped at nine cups. My eye was doing a thing.'], ['Instant’s the same, right?', 'I’m going to look at that lamppost for a minute.']],
      ['Everybody says the neighborhood changed. Did it?', ['You’d know. You’re still here', 'Still here. Yeah. That’s the thing I’m proudest of, actually.'], ['Everything changes', 'You sound like a landlord. A nice one.'], ['It’s finally cool', 'It was cool when it was a goat.']]
    ]
  },
  colleen: {
    name: 'Colleen', age: 34, sex: 'f', job: 'ER nurse, nights', hood: 'Drexel Hill, Delco', fav: 'tower',
    bio: 'Yes, I say wooder. No, I won’t say it again for you. Twelve-hour shifts, big family, bigger laugh. I need calm, snacks, and somebody who can hang at a loud table.',
    fig: { h: .97, w: { b: 'f', skin: '#f6d3b8', shirt: '#2f7f86', pants: '#2f7f86', hair: '#b5532a', shoe: '#e8e6e0', acc: '#3f6b52', long: false, top: 'pony', x: [] } },
    hey: 'If you make me say “water” I’m leaving.',
    q: [
      ['I just came off twelve hours. What’s the plan?', ['You sit. I brought snacks', 'Marry m— I mean. Thank you. Are those the good pretzels?'], ['Whatever you want', 'I made forty decisions tonight. I wanted zero more. But sweet.'], ['Dancing till four!', 'My feet just filed a complaint.']],
      ['My family’s nineteen people at a table built for eight. All yelling. Scared?', ['Where do I sit?', 'Next to Nan. She’ll feed you till you can’t stand. You passed.'], ['A little', 'Good, that means you’re paying attention.'], ['Can we skip that part?', 'That’s not a part. That’s the whole thing, hon.']],
      ['Go ahead. You’ve been waiting to ask me to say it.', ['I like how you say everything', '…That’s a good answer. That’s an annoyingly good answer.'], ['I wasn’t gonna', 'Your face was gonna.'], ['Say wooder! Say wooder!', 'Goodnight, everybody!']],
      ['Somebody cried on me for an hour tonight. I can’t shake it.', ['Tell me, or don’t. I’m here', '…Can we just sit a minute? Yeah. This is good.'], ['That sounds rough', 'It was. Thanks.'], ['Anyway, my day was wild too', 'Was it. Was it, though.']]
    ]
  },
  bigant: {
    name: 'Big Anthony', age: 36, sex: 'm', job: 'Baker, third generation', hood: 'South Philly', fav: 'market',
    bio: 'I’m a big guy and I’m a catch. Up at 3 a.m. filling cannoli. I call my mother every day. If you order a cannoli pre-filled we’ll talk about it, gently.',
    fig: { h: 1.04, w: { b: 'm', skin: '#e0ac84', shirt: '#f2f0ea', pants: '#3a3b40', hair: '#17130f', shoe: '#1c1c1c', acc: '#c8202a', long: false, top: 'crop', x: ['beard'], girth: 1 } },
    hey: 'You eat yet? You didn’t eat. I can tell.',
    q: [
      ['When do you fill a cannoli?', ['Right before you eat it', 'RIGHT before! The shell stays crisp! Where have you BEEN?'], ['In the morning?', 'We can fix that. You’re young. There’s time.'], ['I buy them frozen', '*he puts his hand on his heart and looks toward 9th Street*']],
      ['My phone. That’s my mother. I gotta take it.', ['Tell her I said hi', 'Ma! Ma, they said HI! …She wants to know if you ate.'], ['Go ahead', 'Two minutes. It’s never two minutes.'], ['Call her tomorrow', 'I’ll call her tomorrow too. And today. That’s how it works.']],
      ['I’m asleep by eight most nights. That kill the romance?', ['Then we’ll do breakfast', 'Breakfast! At four! I’ll have rolls! They’ll be HOT!'], ['We’ll figure it out', 'Yeah? People say that. You said it nice, though.'], ['That’s for old people', 'Old people have bread, pal.']],
      ['People see me and figure I’m a bouncer. What’d you figure?', ['You read like the sweet one', '…Don’t say it so loud, I got a reputation. No I don’t. Say it again.'], ['Bouncer, a little', 'Ha! Honest. I did it one night. I let everybody in.'], ['You ever try a diet?', 'You ever try being kind? It’s delicious.']]
    ]
  },
  imani: {
    name: 'Imani', age: 27, sex: 'f', job: 'Muralist', hood: 'West Philly', fav: 'clark',
    bio: 'I paint walls bigger than your house. Afraid of nothing except pigeons. I want somebody who looks UP. Tell me about a color, not about your car.',
    fig: { h: 1, w: { b: 'f', skin: '#8a5a3c', shirt: '#d9b04a', pants: '#3a4a68', hair: '#17100e', shoe: '#8d1f22', acc: '#8a3b9c', long: true, top: 'fro', x: ['tote'] } },
    hey: 'Quick. What color was the sky when you woke up?',
    q: [
      ['What’s the best color in this city?', ['Brick, right after rain', 'Oh. OH. That’s the exact one. I’ve been trying to mix that for two years.'], ['Eagles green?', 'Safe. Correct, even. But safe.'], ['My car’s metallic gray', 'It was one line in my profile. One.']],
      ['*a pigeon lands* …Is it looking at me?', ['*step between them*', 'You took a side. Against a pigeon. For me.'], ['It’s harmless', 'That’s what it WANTS.'], ['Here, birdie birdie!', 'WHY would you INVITE it?']],
      ['My wall on 52nd gets painted over next month. Developers.', ['Can we go see it first?', 'Yeah. Yeah, let’s do that. I’ll tell you who everybody in it is.'], ['That’s terrible', 'It is. It’s okay. It’s not, but it is.'], ['It’s only paint', 'And you’re only a match.']],
      ['When did you last look up?', ['Just now. At you, on a ladder', 'I’m not even ON a ladder. …In your mind I’m on a ladder?'], ['On the El, I guess', 'The El’s good for it. Rooftops. Lot of my friends are up there.'], ['Down’s where the money is', 'Did you find any?']]
    ]
  },
  kofi: {
    name: 'Kofi', age: 33, sex: 'm', job: 'Teaches high school physics, plays trumpet', hood: 'Germantown', fav: 'chestnut',
    bio: 'By day I explain gravity. By night I play a horn in rooms with no sign. I grade papers on Sundays and I will read you the good ones. Curious people only.',
    fig: { h: 1.02, w: { b: 'm', skin: '#5f3a26', shirt: '#3f6b52', pants: '#4a4238', hair: '#120e0d', shoe: '#5a3a26', acc: '#d9b04a', long: true, top: 'short', x: ['glasses', 'scarf'] } },
    hey: 'Did you know you and I are currently falling around the sun? Hi.',
    q: [
      ['A student asked me why trains lean on curves. What would you say?', ['I don’t know. Why do they?', '“I don’t know” is my favorite sentence! Okay. Get comfortable. It’s about banking.'], ['So nobody falls over', 'Honestly? I’d give that a B plus.'], ['School’s boring', 'So is gravity, until you drop something.']],
      ['I’m playing tonight. There’ll be maybe nine people.', ['Then I’ll be the tenth', 'Ten! That’s a whole new row!'], ['Any good?', 'The drummer is. I’m hiding behind the drummer.'], ['Nine? Yikes', 'They’re a very good nine.']],
      ['Sunday I’ve got sixty papers to grade.', ['Read me the best one', 'There’s a kid who wrote that inertia is “the couch force.” I almost framed it.'], ['I’ll leave you alone', 'You could be alone in the same room. That’s allowed.'], ['Just give them all a C', 'I’m going to pretend that was the wind.']],
      ['What are you curious about lately?', ['What you hear when you play', '…Trains, mostly. Don’t tell the drummer.'], ['What’s for dinner', 'A classic open question. We’ll run the experiment.'], ['Nothing, I know enough', 'Fascinating. In the clinical sense.']]
    ]
  },
  jules: {
    name: 'Jules', age: 30, sex: 'n', job: 'Bike mechanic, they/them', hood: 'Kensington', fav: 'boathouse',
    bio: 'They/them. I can true a wheel by ear. I’ve been doored four times and I’m still in love with this city. Say what you mean and we’ll get along.',
    fig: { h: .99, w: { b: 'h', skin: '#e8b890', shirt: '#2b2d33', pants: '#5a5f4a', hair: '#3f86c8', shoe: '#e8e6e0', acc: '#f74902', long: false, top: 'crop', x: ['pack'] } },
    hey: 'I’ll be straight with you, which is the only time I’ll be that.',
    q: [
      ['Someone parks in the bike lane. You’re with me. Go.', ['Ring your bell. I’ll wave', 'A TEAM. We’re a team. I’ve got an air horn at home for special occasions.'], ['Go around', 'Practical. Alive. Fine.'], ['I park there sometimes', 'I’ve met your mirror. We didn’t get along.']],
      ['Do you say what you mean, or do I have to guess?', ['I’m nervous and I like you', 'See? Took four seconds. Nobody died. I like you too.'], ['I try to', 'Trying’s most of it.'], ['Guess', 'No.']],
      ['My mom’s still learning “they.” She practices on the dog.', ['That’s kind of beautiful', 'It is! The dog has never felt so respected.'], ['How’s it going?', 'Great for the dog. Getting there for me.'], ['Isn’t it hard, though?', 'You just said a whole sentence without needing it. You’ll live.']],
      ['Want to learn to true a wheel?', ['Show me. Slowly', 'Okay. Close your eyes. Hear that tick? That’s the wheel telling you where it hurts.'], ['Is it hard?', 'It’s patient. That’s different from hard.'], ['I’d just buy a new one', 'You say that about a lot of things?']]
    ]
  },
  mei: {
    name: 'Mei', age: 28, sex: 'f', job: 'Runs her family’s noodle shop', hood: 'Chinatown', fav: 'chinatown',
    bio: 'Third generation on 10th Street. I pull noodles and win arguments. We’ve fought off a stadium, a highway and a casino, so I’m not scared of your ex.',
    fig: { h: .93, w: { b: 'f', skin: '#f1cda8', shirt: '#c8302a', pants: '#24262c', hair: '#14100f', shoe: '#1c1c1c', acc: '#ffd23f', long: true, top: 'bun', x: [] } },
    hey: 'I have forty minutes between lunch and dinner. Impress me.',
    q: [
      ['Bowl of noodles, very hot. First thing you do?', ['Taste the broth first', 'Correct. My grandmother just nodded, and she’s six blocks away.'], ['Blow on it', 'Sensible. Boring. Sensible.'], ['Ask for a fork and ketchup', 'I need you to look me in the eye and say you’re kidding.']],
      ['They wanted to put an arena at the end of my street. What would you have done?', ['Shown up and carried a sign', 'It rained the whole march. Everybody stayed. You’d have stayed. I can tell.'], ['Signed something', 'Every name counted.'], ['An arena sounds fun', 'So does my restaurant, which would be under it.']],
      ['I win every argument. Fair warning.', ['No you don’t', '…Yes I d— oh, you’re GOOD.'], ['I believe you', 'You gave up. Smart, but I was warmed up.'], ['Women always say that', 'Forty minutes just became four.']],
      ['My grandmother asks what your intentions are.', ['To come back hungry', 'She’s laughing. She never laughs. She’s getting you a bigger bowl.'], ['Good ones?', 'She says that’s what the last one said.'], ['We’ll see how it goes', 'She understood that in both languages.']]
    ]
  },
  nick: {
    name: 'Nick', age: 26, sex: 'm', job: 'Zookeeper', hood: 'Manayunk', fav: 'yunk',
    bio: 'Trans guy. Yes, I’ve heard the “trains” joke. I made the “trains” joke. I look after otters for a living and I run the Wall for fun. Be patient, be silly.',
    fig: { h: .98, w: { b: 'm', skin: '#f1c9a5', shirt: '#6b7a4a', pants: '#8a7a5c', hair: '#c98d50', shoe: '#5a3a26', acc: '#3f6b52', long: false, top: 'capb', x: ['beard'] } },
    hey: 'An otter stole my keys today, so I’m free all evening.',
    q: [
      ['The otter still has my keys. Ideas?', ['Trade him something shinier', 'That’s LITERALLY the protocol. You could work there!'], ['Call a locksmith?', 'For the otter? He’d love that.'], ['Yell at it', 'You don’t yell at Gerald. Gerald remembers.']],
      ['Race you up the Wall?', ['You’ll win, but yes', 'I’ll wait at the top and pretend I’m also tired.'], ['Can we walk it?', 'Walking counts. The Wall doesn’t care.'], ['I don’t do hills', 'You’re dating in Manayunk. It’s hills and brunch.']],
      ['So. You read my profile. Any questions?', ['What’s Gerald’s favorite food?', '*long pause* …Crayfish. Everybody asks me the other thing. You asked about Gerald.'], ['Nope. You’re cute', 'Ha! Okay. Good talk.'], ['So what was your old name?', 'That’s not a first-date question. It’s not a question at all, really.']],
      ['Would you rather be a penguin or a giraffe?', ['Penguin. They bring pebbles', 'They find the best pebble on the whole beach and they GIVE IT TO YOU. Yes. Yes!'], ['Giraffe. Good view', 'Tall answer. I’ll allow it.'], ['That’s a dumb question', 'It’s my best one.']]
    ]
  },
  rosa: {
    name: 'Rosa', age: 41, sex: 'f', job: 'Divorce lawyer', hood: 'The Northeast', fav: 'rittenhouse',
    bio: 'I do divorces, so I know exactly what not to do. Two espressos, one good coat, zero games. I dance salsa Thursdays. Tell me the truth, I’ll find out anyway.',
    fig: { h: .98, w: { b: 'f', skin: '#c68a60', shirt: '#1c1d24', pants: '#1c1d24', hair: '#2a1a12', shoe: '#8d1f22', acc: '#c8202a', long: true, top: 'long', x: ['coat'] } },
    hey: 'Before we begin: anything I should hear from you and not from the internet?',
    q: [
      ['What ends most marriages? I’ve seen nine hundred.', ['People stop asking questions', 'And stop listening to the answers. Did you go to law school?'], ['Money?', 'That’s what they SAY it is.'], ['Marriage, ha ha', 'Nine hundred and one people have made that joke to me.']],
      ['Have you ever been wrong in an argument?', ['Yes. This morning', 'Under oath? Beautiful. I’d put you on the stand any day.'], ['Probably', '“Probably.” The witness is hedging. It’s allowed.'], ['Not that I recall', '“Not that I recall.” I bill for that sentence.']],
      ['Thursday. Salsa. You’ll be terrible.', ['Terrible, and on time', 'On the beat matters less than on the floor. Wear shoes that slide.'], ['Can I watch first?', 'One song. Then I’m coming to get you.'], ['Dancing’s embarrassing', 'So is dying having never danced, cariño.']],
      ['Is there anything you haven’t told me?', ['I’ve hit a few traffic cones', 'The cones aren’t my clients. YET. Thank you for the disclosure.'], ['Nothing big', 'We’ll define “big” at a later date.'], ['Why, who told you?', 'Nobody. You just did.']]
    ]
  },
  dora: {
    name: 'Dora', age: 32, sex: 'f', job: 'Librarian, Mt. Airy', hood: 'Mount Airy', fav: 'chestnut',
    bio: 'Librarian, plant hoarder, trans woman, undefeated at Scrabble. I’m quiet for ten minutes and then I’m never quiet again. Bring a book and we can ignore each other nicely.',
    fig: { h: 1.02, w: { b: 'f', skin: '#d9a07a', shirt: '#6a3a8c', pants: '#2a2d38', hair: '#5a4030', shoe: '#5a3a26', acc: '#5bcefa', long: true, top: 'bob', x: ['skirt', 'glasses'] } },
    hey: 'Hello. I drafted this message four times. This is the short one.',
    q: [
      ['*she hasn’t said anything for a while*', ['*enjoy the quiet with her*', '…You didn’t fill it. Everybody fills it. Okay. So. I have a LOT to say about ferns.'], ['Everything okay?', 'Yes! I’m just loading.'], ['You’re boring me', 'I’d shush you, but I’m off the clock.']],
      ['What are you reading right now?', ['I brought it with me', 'You BROUGHT it. Show me. Oh, you dog-ear. We’ll work on that.'], ['Signs on the train', 'Short form. Strong verbs. Underrated genre.'], ['Reading’s for people with time', 'It’s how you get more of it.']],
      ['I have fifty-one plants. I’m told that’s “a sign.”', ['Which one’s in charge?', 'Beatrice. The monstera. She’s on the good windowsill and she knows it.'], ['A sign of what?', 'Sunlight, I hope.'], ['Yeah, of cats next', 'I’m allergic. And offended. Mostly allergic.']],
      ['QI is a word. Seventeen people have fought me over it.', ['I’d never challenge you', 'Fear. Good. That’s a strong foundation.'], ['What’s it mean?', 'Life force! Also eleven points.'], ['No it isn’t', 'Eighteen.']]
    ]
  },
  omar: {
    name: 'Omar', age: 38, sex: 'm', job: 'Runs a community garden', hood: 'Strawberry Mansion', fav: 'love',
    bio: 'I turned a lot full of tires into tomatoes. Slow talker. I cook for the whole block on Fridays. Looking for something that grows. No rush, tomatoes take eighty days.',
    fig: { h: 1.03, w: { b: 'm', skin: '#8d5a3c', shirt: '#4c7a3f', pants: '#5a4a38', hair: '#2b2320', shoe: '#5a3a26', acc: '#c8302a', long: true, top: 'none', x: ['beard'] } },
    hey: 'No hurry. I just think you have a kind face.',
    q: [
      ['What would you plant, if you had a corner?', ['Something the block can eat', 'That’s it. That’s the whole idea. You’d be surprised who says roses.'], ['Roses', 'They’re pretty. They’re a lot of work for pretty.'], ['A parking spot', 'We’ve got plenty of those coming up on their own.']],
      ['I move slow. Some people don’t like that.', ['Eighty days, right?', 'You read that far. *he smiles for about eleven seconds*'], ['Slow’s okay', 'It is. It’s real okay.'], ['Can you speed it up?', 'I could. The tomato can’t.']],
      ['Friday I cook for forty. I could use hands.', ['I’ll chop onions', 'The ONIONS. Nobody volunteers for the onions. You serious?'], ['I can carry stuff', 'Tables need carrying. Good.'], ['I’ll come when it’s ready', 'Everybody does. There’ll be a plate.']],
      ['Kids on the block pulled up all my carrots to see if they were done.', ['Were they?', 'Ha! Not even close. We ate ’em anyway. Little orange toothpicks.'], ['Kids, huh', 'Yeah. They come back every day, though.'], ['I’d put up a fence', 'I took down the fence. That’s when it became a garden.']]
    ]
  },
  /* the jawns that make it Bad */
  prince: { name: 'Captain Prince William', age: 45, sex: 'm', job: 'Oil rig captain, surgeon, general', hood: 'Offshore', bio: 'Hello dear. I am honest man with yacht. I see your photo and my heart is stop. We talk outside of app, yes?', bad: 'scam', fig: { h: 1.04, w: { b: 'm', skin: '#e8b890', shirt: '#f4f4f0', pants: '#1f2a44', hair: '#8b8b8b', shoe: '#1c1c1c', acc: '#1d4f91', long: true, top: 'capb', x: ['coat'] } } },
  cone: { name: 'Coney', age: 0, sex: 'n', job: 'Holds a parking spot', hood: 'In front of your house', bio: 'Orange. Dependable. I have never moved for anyone. DO NOT MOVE ME.', bad: 'cone' }
};
/* where a date can be: name, map point, what it costs, and the line they open with */
const JSPOT = {
  rittenhouse: { n: 'Rittenhouse Square', ll: [39.9489, -75.1722], cost: 18, say: 'I got us a bench. I had to stare down a man with a cello.' },
  love: { n: 'LOVE Park', ll: [39.9541, -75.1654], cost: 0, say: 'There’s a line for the statue. There’s always a line for the statue.' },
  clark: { n: 'Clark Park', ll: [39.9489, -75.2096], cost: 8, say: 'Somebody’s juggling, somebody’s selling zines, somebody’s asleep. It’s perfect.' },
  chinatown: { n: 'Noodles on 10th Street', ll: [39.9545, -75.1560], cost: 16, say: 'Get in line behind me. Don’t make eye contact with the other line.' },
  boathouse: { n: 'Boathouse Row', ll: [39.9691, -75.1868], cost: 0, say: 'The lights come on at dusk. Every single time, I act surprised.' },
  market: { n: 'The Italian Market', ll: [39.9390, -75.1577], cost: 14, say: 'Smell that? Cheese, fish, a barrel on fire. Romance.' },
  yunk: { n: 'Main Street, Manayunk', ll: [40.0257, -75.2238], cost: 20, say: 'You made it! Your calves hate me already, I bet.' },
  fishtown: { n: 'Frankford & Girard', ll: [39.9699, -75.1341], cost: 15, say: 'You can hear the El from here. That’s the band.' },
  fountain: { n: 'The Singing Fountain', ll: [39.9287, -75.1641], cost: 6, say: 'It plays Sinatra. Sometimes it plays nothing. You take what you get.' },
  tower: { n: '69th Street, by the Tower', ll: [39.9622, -75.2590], cost: 10, say: 'Best people-watching in the county, and it’s free with a transfer.' },
  chestnut: { n: 'Germantown Avenue, Chestnut Hill', ll: [40.0765, -75.2075], cost: 18, say: 'Cobblestones and a bakery. If you trip, trip toward the bakery.' }
};
/* once you know each other, anybody can say these */
const JTALK = [
  ['You were on my mind all day. Is that weird?', ['You were on mine too', 'Okay. Good. Then we’re both weird.'], ['A little, but I like it', 'I’ll take it.'], ['Kind of, yeah', 'Oh. Noted.']],
  ['We’re going to miss the train.', ['Let it go. There’s another', 'And you’re not even mad. Who ARE you?'], ['Run!', '*you both run* …We missed it. That was fun, though.'], ['Because you’re slow', 'I’ll be slow by myself, then.']],
  ['I had a bad day and I don’t want advice.', ['Come here', '*long hug* …That was the whole order. Thank you.'], ['Want food instead?', 'Food is a kind of advice I accept.'], ['Here’s what you should do', 'I had ONE rule.']],
  ['What do you think we’ll be like in ten years?', ['Still arguing about hoagies', 'And still splitting them. Yeah. I can see it.'], ['Older', 'Technically correct.'], ['Ten years? Slow down', 'Right. Sure. Forget it.']],
  ['You’re laughing. What?', ['You’ve got mustard on your nose', 'How LONG? How long have I had— you let me talk to the waiter!'], ['Nothing', 'It’s never nothing. I’ll find it.'], ['Someone texted me something', 'Oh. Cool.']],
  ['Last bite. You want it?', ['Split it', 'You cut it exactly in half. I’m keeping you.'], ['You have it', 'I was hoping you’d say that.'], ['*eat it*', '…Wow. You didn’t even blink.']],
  ['I told my friends about you.', ['What’d you tell them?', 'That you listen. They didn’t believe me. You just proved it.'], ['Good things?', 'Mostly. I told them about the cones.'], ['Why would you do that?', 'Because I was happy. A minute ago.']],
  ['Do you remember what we did the first time we met up?', ['You talked, I fell for it', 'Smooth. True, but smooth.'], ['Sort of', 'You remember my coat. That counts.'], ['Was that you?', 'Try again. Quickly.']],
  ['I snore. I should have said that sooner.', ['I live by the El', 'So I’m the QUIET one? This is the best news I’ve had all year.'], ['I’ll live', 'You say that now.'], ['That’s a dealbreaker', 'Then so is your parking.']],
  ['It’s raining. No umbrella.', ['*hold your jacket over both of you*', 'We’re both getting soaked. This is so stupid. Don’t move.'], ['Wait it out in a doorway', 'Best doorway in Philadelphia.'], ['You should’ve checked', 'And you should’ve been nice. Here we are.']]
];
/* what kids say at each size: baby, toddler, kid */
const JKID = [
  ['*grabs your finger and will not give it back*', '*looks at the ceiling fan like it’s the moon*', '*burps, is delighted*', '*asleep on your shoulder; you can never move again*'],
  ['BUS! BUS! BUS! …Truck.', 'I do it. NO. I do it. …You do it.', 'Why is the pigeon walking? Why? Why?', '*has put a soft pretzel on like a bracelet*'],
  ['If I stand on the front seat I can see the WHOLE tunnel.', 'Did you know the B used to be called the Broad Street Line? My teacher didn’t. I told my teacher.', 'Can we get water ice? It’s for my throat. My throat says cherry.', 'When I grow up I’m going to be the voice that says “doors are closing.”']
];
const JNAMES = ['Penny', 'Girard', 'Willa', 'Frankie', 'Passy', 'Allegra', 'Tacony', 'Logan', 'Walnut', 'Juniper', 'Wister', 'Ridge', 'Olney', 'Mifflin'];
const JRINGS = [['Estate-sale band', 250, 'Somebody loved somebody in this. You can tell.'], ['A small, honest diamond', 900, 'Good light. Good price. Good story.'], ['The one in the window', 4000, 'You can see it from the Walt Whitman Bridge.']];
const JWED = {
  hall: { n: 'City Hall', ll: [39.9529, -75.1652], cost: 120, d: 'A clerk, two chairs, and the tallest witness in town up on the tower.' },
  fountain: { n: 'The Singing Fountain', ll: JSPOT.fountain.ll, cost: 350, d: 'Folding chairs and string lights. The neighbors bring trays whether you ask or not.' },
  boathouse: { n: 'Boathouse Row', ll: JSPOT.boathouse.ll, cost: 900, d: 'The river, the lights, and a cake that had to be carried by three people.' }
};
