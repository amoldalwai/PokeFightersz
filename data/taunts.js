// 10 lines a type says about itself, and 10 lines anyone can use against that type. Short, fight-neutral, usable at any moment.
const TAUNTS = {
  own: {
    normal: ['Plain and proud!', 'Nothing fancy. Still winning.', 'Average? Watch me!', 'Just a normal day.', 'No tricks. Just me.', 'Basic? Basically unbeatable.', 'Normal is the new cool.', 'Keep it simple!', 'Vanilla power!', 'Everyone starts somewhere.'],
    fire: ['Feel the heat!', 'Too hot to handle!', "I'm on fire!", "Light 'em up!", 'Burn bright!', 'Spicy one, huh?', 'Who brought marshmallows?', 'Hot stuff coming through!', 'Turn up the heat!', 'Flame on!'],
    water: ['Go with the flow!', 'Make a splash!', 'Time to dive in!', 'Wave goodbye!', 'Under pressure? Not me.', 'Stay hydrated!', 'Rain check, buddy!', "I'm in my element!", 'Wet floor!', "Tide's turning!"],
    electric: ['Shocking, right?', 'Zap zap!', 'Fully charged!', 'Watt a fight!', "I'm so current!", "Static? I'm electric!", 'Light speed!', 'Spark of genius!', 'Volt-age rising!', "Don't touch me!"],
    grass: ['Grow up!', 'Leaf me alone!', 'Rooting for me!', 'Photosynthesis, baby!', 'Turning over a new leaf!', 'Stay green!', 'Bloom time!', "Nature's calling!", 'Pollen power!', 'Branching out!'],
    ice: ['Chill out!', 'Stay frosty!', 'Ice to meet you!', 'Cold as ice!', 'Let it go... down!', 'Cool story, bro.', 'Brr-utal!', 'Snow problem!', 'Keep your cool!', 'Freeze! Just kidding. Maybe.'],
    fighting: ['Hiyah!', 'Train harder!', 'No pain, no gain!', 'Fists up!', 'Leg day never skipped!', "Let's spar!", 'Feel the burn!', 'Punch first!', 'Knuckle up!', 'Eat your protein!'],
    poison: ['Toxic vibes!', 'Sssick moves!', 'A little venom?', "Don't lick that.", 'Smells like victory!', 'Bad to the bone!', 'Feeling queasy?', 'Stay toxic!', 'Antidote? Never heard of it.', 'Poison pen, poison fang.'],
    ground: ['Solid as rock!', 'Shake it up!', "Dirt don't hurt!", 'Dig this!', 'Stand your ground!', 'Earth to you!', 'Feeling grounded?', 'Mud in your eye!', 'Down to earth!', 'Rumble time!'],
    flying: ['Too slow!', "Sky's the limit!", 'Catch me if you can!', 'Head in the clouds!', 'Winging it!', 'Fly high!', 'Air time!', 'Feather-weight? Nope!', "Wind's with me!", 'Up and away!'],
    psychic: ['I saw that.', 'Mind over matter.', 'Reading your mind!', 'Predictable!', 'Think about it.', 'Big brain energy!', 'I knew you would say that.', 'Spoon-bending time!', 'Focus, grasshopper.', 'I see you losing.'],
    bug: ['Buzz off!', 'Bug me again!', 'Swarm time!', 'Tiny but mighty!', "Don't squash me!", 'Antennae up!', 'Creepy-crawly power!', 'Silk and style!', 'Wing it, buddy!', 'Six legs, zero fear!'],
    rock: ['Unbreakable!', 'Rock on!', 'Hard as stone!', 'Rock solid!', 'Boulder dash!', "You can't scratch me!", 'Pebble pride!', 'Gneiss try!', 'Stone cold!', "I'm a big deal. Literally."],
    ghost: ['Boo...', 'Behind you.', 'Spooky time!', 'Did you feel that?', "Can't catch a ghost!", 'Casper who?', 'Haunting you now!', 'Pass-through power!', 'Fear the unseen!', 'Spirit up!'],
    dragon: ['Roar!', 'Bow down!', 'Respect the scales!', 'Fire and fury!', "Dragon's honor!", "Treasure's mine!", 'Wings spread!', 'Legend incoming!', 'Tremble!', 'Rise of the dragon!'],
    dark: ['Too easy.', 'Lights out.', 'Shadows rise.', 'Night falls.', "Don't fear the dark.", 'I am the dark.', 'Sneaky!', 'Edgy? Yes.', 'Midnight is my element.', 'Trust no one.'],
    steel: ['Iron will!', 'Stand firm!', 'Metal to the pedal!', 'Shiny and strong!', 'Dent me, I dare you.', 'Clang!', 'Forged for this!', 'Heavy metal!', 'Rust? Never!', 'Steel yourself!'],
    fairy: ['Sparkle!', 'Aww, cute!', 'Spread the magic!', 'Glitter bomb!', 'Pixie power!', 'Wish upon a win!', 'Too cute to lose!', 'Fairy tale ending!', 'Believe!', 'Sweet dreams!']
  },
  about: {
    normal: ['Mr. Average!', 'Plain old you!', 'Is that all?', 'Vanilla!', 'Nothing special!', 'Ordinary much?', 'Beige energy!', 'Basic!', 'How very standard.', 'No type, no problem!'],
    fire: ['Mr. Hothead!', 'Cool off!', 'Hot air!', 'Smoke much?', "Don't burn out!", 'Campfire boy!', 'Match-stick!', 'Hot take!', 'Toasty!', 'Need an extinguisher?'],
    water: ['Soggy!', 'Drip drip!', 'Wet blanket!', 'Fish out of luck!', 'Pruny already?', 'Lost at sea?', 'Puddle brain!', 'Bath time!', 'Splash zone!', 'Bubble boy!'],
    electric: ['Shocker!', 'Static cling!', 'Lightbulb brain!', 'Mind the wires!', 'Battery low?', 'Zappy!', 'Spark plug!', 'Short circuit!', 'Fuzzy socks!', 'Unplug yourself!'],
    grass: ['Lawn ornament!', 'Salad bar!', 'Weed whacker time!', 'Leafy boy!', 'Mulch ado!', 'Mow the grass!', 'Pollen brain!', 'Herbivore!', 'Topiary!', 'Photosynthesize this!'],
    ice: ['Ice cube!', 'Frosty!', 'Cold feet?', 'Chill pill!', 'Melt down!', 'Snowflake!', 'Brain freeze!', 'Slippery!', 'Popsicle!', 'Defrost, buddy!'],
    fighting: ['Meathead!', 'Gym rat!', 'All brawn, no brain!', 'Leg day again?', 'Protein shake!', 'Karate kid!', 'Flex much?', 'Punch-drunk!', 'Muscles for brains!', 'Sweaty!'],
    poison: ['Stinky!', 'Venom drama!', 'Gross!', 'Bad breath!', 'Toxic ex!', 'Drink the antidote!', 'Smells off!', 'Slimy!', 'Sick much?', 'Eww!'],
    ground: ['Dirty!', 'Mud pie!', 'Bury yourself!', 'Down in the dirt!', 'Earthworm!', 'Sandy socks!', 'Rolling in mud?', 'Dusty!', 'Grounded!', 'Sandbox!'],
    flying: ['Birdbrain!', 'Come down!', 'Feather duster!', 'Wing-nut!', 'Cluck cluck!', 'Fly away!', 'Plane dumb!', 'Lost your way?', 'Head in the clouds!', 'Land already!'],
    psychic: ['Spoon-bender!', 'Stop reading my mind!', 'Smarty-pants!', 'Fortune faker!', 'Big forehead!', 'Headache incoming!', 'Mind games?', 'Crystal-ball clown!', 'Think fast!', 'Overthinker!'],
    bug: ['Creepy-crawly!', 'Squish!', 'Bug spray time!', 'Itty-bitty!', 'Six legs, zero chance!', 'Pest!', 'Web-slinger!', 'Wing-flapper!', 'Ew, crawl away!', 'Bug off!'],
    rock: ['Pet rock!', 'Rock-head!', 'Stone-faced!', 'Pebble brain!', 'Boulder boy!', 'Heavy sleeper!', 'Gravel gertie!', 'Dense!', 'Hard-headed!', 'You rock? Nope.'],
    ghost: ['Boo-hoo!', 'Spooky-poo!', 'Cover yourself, sheet!', 'Casper!', 'Fade away!', 'Scaredy-ghost!', 'Wooo, scary!', 'See-through!', 'Haunted house!', 'Vanish already!'],
    dragon: ['Lizard!', 'Overgrown gecko!', 'Fire-breathing pet!', 'Scaly!', 'Big lizard energy!', 'Dragon down!', 'Hoarder!', 'Show-off wings!', 'Dino-might?', 'Wings or not?'],
    dark: ['Emo!', 'Edge-lord!', 'Afraid of light?', 'Night owl!', 'Goth phase!', 'Too cool for school!', 'Shady!', 'Turn on a light!', 'Sneaky-pants!', 'Dark side drama!'],
    steel: ['Tin can!', 'Rusty!', 'Metal-head!', 'Robo-brain!', 'Iron-ic!', 'Magnet bait!', 'Heavy hitter? Heavy!', 'Can opener time!', 'Clunky!', 'Squeaky joints!'],
    fairy: ['Glitter-brain!', 'Tooth fairy!', 'Pixie dust!', 'Sparkles!', 'Too sweet!', 'Wand-waver!', 'Cutesy!', 'Tinkerbell!', 'Fluffy!', 'Sugar rush!']
  }
};

// Situation lines (visual only: chosen with the per-device visual random, never the shared one). "all" is the default pool; trait pools (cocky, calm, nervous, wise, grumpy) are mixed in for fighters with that trait.
const TAUNT_SIT = {
  open: { all: ["Let's dance.", 'You picked the wrong fight.', "I've seen tougher.", 'Bring it.', 'Try to keep up.', "This won't take long.", 'Hope you stretched.', 'Ready to lose?'], cocky: ['Ladies and gentlemen... me!', 'Pick a move. Any move.', "Don't blink."], calm: ['Breathe. Then lose.', 'No rush. I win anyway.', 'Quiet mind. Loud finish.'], nervous: ['Okay okay okay, fight!', 'Be gentle? No? Fine.'], wise: ['Patience beats power.', 'Every fight teaches something.'], grumpy: ['Make it quick.', 'I skipped my nap for this?'] },
  winning: { all: ["Is that all you've got?", "I'm just warming up.", "You're making this easy.", 'Taking notes?', 'This is a lesson.', "Keep trying, it's cute.", 'Check the scoreboard.', 'Not even close.'], cocky: ['Call it a highlight reel.', "I'd feel bad. I don't.", 'Somebody save the footage!'], calm: ['Steady wins.', 'No need to rush the win.', 'Stay calm. It is over.'], nervous: ["Wait, I'm winning?!", "Don't jinx it..."] },
  losing: { all: ["I'm not done yet!", "Lucky streak, that's all.", "Don't get comfy.", 'That tickled.', 'Still standing!', "Round isn't over.", "You'll pay for that.", "Hold on, I'm warming up."], cocky: ['Rookie mistake letting me live.', 'Now it gets fun.', 'I was being nice!'], calm: ['Breathe. Focus.', 'One opening is all I need.', 'Pain is information.'], nervous: ['Ow ow ow!', 'Please be done soon!', 'This is fine. Fine!'], grumpy: ['Seriously?!', "That's cheap."] },
  comeback: { all: ['Plot twist!', "Now it's a fight.", 'Miss me?', "Told you I wasn't done.", 'Tables, meet turn.', "Who's smiling now?", 'Welcome to round two.', "That's what I was waiting for!"], cocky: ['Never in doubt!', 'Planned it all along.'], calm: ['Patience pays.', 'The tide always turns.'] },
  koSoon: { all: ['One more hit.', 'Any last words?', 'Time to finish this.', 'Almost over.', 'Say goodnight.', "Don't go anywhere.", 'Here comes the end.', 'Last chance to run.'] },
  bigHit: { all: ['Feel that?', "That one's gonna leave a mark.", 'Boom!', 'Right on target!', 'Did that hurt?', 'Ouch. For you.', 'Straight through!', 'Direct hit!'], cocky: ['Textbook!', 'Frame that one.', 'Too clean.'], grumpy: ['Hold still next time.', 'Serves you right.'] },
  combo: { all: ['Keep count!', "Can't stop me now!", 'In a row!', 'Chain complete!', 'Look at that rhythm!', 'Who needs a break?', 'And again!', "Don't blink!"] },
  tired: { all: ['Out of breath already?', 'Spamming? Really?', 'Mix it up, buddy!', 'Running low on ideas?', "That move's worn out.", 'Same trick again?', 'Try something new!', 'Predictable.'] },
  parry: { all: ['Too slow!', 'Read you like a book.', 'Nice try.', 'Not today!', 'Saw that coming.', 'Blocked and noted.', 'Is that your best?', 'Thanks for the opening.'] },
  ult: { all: ['Hope you stretched!', "Here's the big one!", 'Brace yourself!', 'Full power!', 'You asked for it.', 'Lights out!', 'Say cheese!', 'Incoming!'] },
  clock: { all: ["Clock's ticking!", "Time's running out!", "Finish line's close.", 'Ten seconds, give or take.', 'No time for naps!', 'Last stretch!'] },
  ko: { all: ['Better luck next time.', 'Good game. For me.', 'Stay down.', "That's the match!", 'Told you so.', 'Easy.', 'Next!', 'GG.'], cocky: ['Was there ever doubt?', 'Sign my sprite on the way out.', 'Encore? No? Okay.'], calm: ['A fair fight, a clear result.', 'Rest well.', 'Thank you for the practice.'], wise: ['Learn from this.', 'Everyone falls once.'] }
};
const TAUNT_STATUS = {
  burn: ['Feeling the burn?', 'Too hot for you?', 'Smells like victory.', "Careful, it's spicy."],
  poison: ['Not feeling well?', "That'll sting.", 'Take your medicine.', "Antidote's not included."],
  sleep: ['Sweet dreams.', 'Nighty night.', 'Quiet now.', 'Nap time!'],
  freeze: ['Chill out.', 'Cool story. Stay put.', 'Frozen in awe?', 'Ice to see you stuck.'],
  para: ['Stuck? Shocking.', "Can't move, huh?", 'Slow down, champ.', 'Hold that pose.'],
  conf: ['Which way is up?', 'Dizzy yet?', 'Walk it off. Try.', 'Round and round!'],
  any: ["That's gotta hurt.", "Weakened, aren't you?", "Now you're in trouble.", 'Easy pickings.']
};
// answers from the other fighter: to a boast, and to a worried line
const TAUNT_REPLY = {
  brag: ['Big talk.', 'Say that again, quietly.', "We'll see about that.", 'Nice speech. Still standing?', 'Talk is cheap.', 'Bold for someone about to lose.', 'Cute.', 'Keep dreaming.'],
  worry: ['Scared yet?', "Don't run now.", "Too late to back out.", 'Hear that? That is fear.', "Should've stayed home.", 'You started it.', 'No take-backs.', "Look who's nervous."]
};
const TAUNT_MOOD = { open: 'boast', winning: 'boast', losing: 'worry', comeback: 'boast', koSoon: 'boast', bigHit: 'boast', combo: 'boast', tired: 'boast', parry: 'boast', ult: 'boast', ko: 'boast', status: 'boast' };
// a fighter's manner comes from its main type
const TAUNT_TRAIT = { fire: 'cocky', fighting: 'cocky', dragon: 'cocky', electric: 'cocky', ice: 'calm', psychic: 'calm', steel: 'calm', water: 'calm', fairy: 'nervous', bug: 'nervous', normal: 'nervous', grass: 'nervous', ghost: 'wise', rock: 'wise', ground: 'wise', dark: 'grumpy', poison: 'grumpy', flying: 'grumpy' };