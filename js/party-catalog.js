/* User-provided tracks, approved for bundling. Relative local MP3 files. */
'use strict';
const PARTY_CATALOG = [
  {
    "id": "party:291458-waterflame-time-machine-4f0fa6",
    "title": "291458_Waterflame___Time_machine",
    "kind": "rave",
    "url": "audio/parties/291458-waterflame-time-machine-4f0fa6.mp3"
  },
  {
    "id": "party:4-raws-2233d2",
    "title": "4 Raws",
    "kind": "house",
    "url": "audio/parties/4-raws-2233d2.mp3"
  },
  {
    "id": "party:68-1-shinyflvres-reflection-bf4553",
    "title": "68+1, shinyflvres - reflection",
    "kind": "both",
    "url": "audio/parties/68-1-shinyflvres-reflection-bf4553.mp3"
  },
  {
    "id": "party:a-candle-13bb1e",
    "title": "A Candle",
    "kind": "house",
    "url": "audio/parties/a-candle-13bb1e.mp3"
  },
  {
    "id": "party:acid-blood-aeaa4c",
    "title": "Acid Blood",
    "kind": "rave",
    "url": "audio/parties/acid-blood-aeaa4c.mp3"
  },
  {
    "id": "party:andrea-true-connection-more-more-more-audio-88d0e9",
    "title": "Andrea True Connection - More, More, More (Audio)",
    "kind": "house",
    "url": "audio/parties/andrea-true-connection-more-more-more-audio-88d0e9.mp3"
  },
  {
    "id": "party:ata-euphoria-813005",
    "title": "Ata - Euphoria",
    "kind": "rave",
    "url": "audio/parties/ata-euphoria-813005.mp3"
  },
  {
    "id": "party:ata-im-not-crazy-2a4b23",
    "title": "Ata - Im not Crazy",
    "kind": "rave",
    "url": "audio/parties/ata-im-not-crazy-2a4b23.mp3"
  },
  {
    "id": "party:ben-nicky-x-distorted-dreams-adagio-for-strings-official-visualizer-9da613",
    "title": "Ben Nicky x Distorted Dreams - Adagio For Strings (Official Visualizer)",
    "kind": "rave",
    "url": "audio/parties/ben-nicky-x-distorted-dreams-adagio-for-strings-official-visualizer-9da613.mp3"
  },
  {
    "id": "party:firelight-a036ec",
    "title": "FIRELIGHT",
    "kind": "both",
    "url": "audio/parties/firelight-a036ec.mp3"
  },
  {
    "id": "party:firestarter-35d37a",
    "title": "Firestarter",
    "kind": "rave",
    "url": "audio/parties/firestarter-35d37a.mp3"
  },
  {
    "id": "party:future-young-thug-no-cap-official-audio-ca0443",
    "title": "Future & Young Thug - No Cap [Official Audio]",
    "kind": "house",
    "url": "audio/parties/future-young-thug-no-cap-official-audio-ca0443.mp3"
  },
  {
    "id": "party:glitter-f076b9",
    "title": "Glitter",
    "kind": "house",
    "url": "audio/parties/glitter-f076b9.mp3"
  },
  {
    "id": "party:hilight-tribe-free-tibet-vini-vici-remix-0-cefb21",
    "title": "Hilight Tribe - Free Tibet (Vini Vici Remix) 0",
    "kind": "rave",
    "url": "audio/parties/hilight-tribe-free-tibet-vini-vici-remix-0-cefb21.mp3"
  },
  {
    "id": "party:iron-god-sakupen-hell-yes-rmx-d52d8c",
    "title": "Iron_God__Sakupen_Hell_Yes_RMX",
    "kind": "rave",
    "url": "audio/parties/iron-god-sakupen-hell-yes-rmx-d52d8c.mp3"
  },
  {
    "id": "party:juice-wrld-condone-it-og-e047cb",
    "title": "Juice WRLD - Condone It (OG)",
    "kind": "house",
    "url": "audio/parties/juice-wrld-condone-it-og-e047cb.mp3"
  },
  {
    "id": "party:juice-wrld-let-me-know-i-wonder-why-freestyle-official-audio-343e04",
    "title": "Juice WRLD _Let Me Know (I Wonder Why Freestyle)_ (Official Audio)",
    "kind": "house",
    "url": "audio/parties/juice-wrld-let-me-know-i-wonder-why-freestyle-official-audio-343e04.mp3"
  },
  {
    "id": "party:knock2-dashstar-2066f4",
    "title": "Knock2 - dashstar_",
    "kind": "both",
    "url": "audio/parties/knock2-dashstar-2066f4.mp3"
  },
  {
    "id": "party:kobaryo-bookmaker-3cfff4",
    "title": "Kobaryo - BOOKMAKER",
    "kind": "rave",
    "url": "audio/parties/kobaryo-bookmaker-3cfff4.mp3"
  },
  {
    "id": "party:laurel-all-i-want-is-u-ft-yax-caabf5",
    "title": "LAUREL ALL I WANT IS U FT YAX",
    "kind": "house",
    "url": "audio/parties/laurel-all-i-want-is-u-ft-yax-caabf5.mp3"
  },
  {
    "id": "party:like-this-210af8",
    "title": "LIKE THIS",
    "kind": "both",
    "url": "audio/parties/like-this-210af8.mp3"
  },
  {
    "id": "party:liquicity-yearmix-2016-ec3d09",
    "title": "Liquicity Yearmix 2016",
    "kind": "rave",
    "url": "audio/parties/liquicity-yearmix-2016-part-00.mp3",
    "parts": [
      "audio/parties/liquicity-yearmix-2016-part-00.mp3",
      "audio/parties/liquicity-yearmix-2016-part-01.mp3",
      "audio/parties/liquicity-yearmix-2016-part-02.mp3",
      "audio/parties/liquicity-yearmix-2016-part-03.mp3",
      "audio/parties/liquicity-yearmix-2016-part-04.mp3",
      "audio/parties/liquicity-yearmix-2016-part-05.mp3"
    ]
  },
  {
    "id": "party:lost-sky-fearless-pt-ii-feat-chris-linton-trap-ncs-copyright-free-music-859919",
    "title": "Lost Sky - Fearless pt.II (feat. Chris Linton) _ Trap _ NCS - Copyright Free Music",
    "kind": "both",
    "url": "audio/parties/lost-sky-fearless-pt-ii-feat-chris-linton-trap-ncs-copyright-free-music-859919.mp3"
  },
  {
    "id": "party:mage-the-words-i-never-said-020ac3",
    "title": "Mage - The Words I Never Said",
    "kind": "rave",
    "url": "audio/parties/mage-the-words-i-never-said-020ac3.mp3"
  },
  {
    "id": "party:mandragora-vs-dj-moon-no-mercy-7fd77f",
    "title": "Mandragora vs DJ Moon - No Mercy 👊",
    "kind": "rave",
    "url": "audio/parties/mandragora-vs-dj-moon-no-mercy-7fd77f.mp3"
  },
  {
    "id": "party:mood-857bd6",
    "title": "Mood",
    "kind": "house",
    "url": "audio/parties/mood-857bd6.mp3"
  },
  {
    "id": "party:mas-y-mas-trill-bans-official-lyric-visualizer-92ce3b",
    "title": "más y más - trill bans [official lyric visualizer]",
    "kind": "house",
    "url": "audio/parties/mas-y-mas-trill-bans-official-lyric-visualizer-92ce3b.mp3"
  },
  {
    "id": "party:nhelv-852b9f",
    "title": "Nhelv",
    "kind": "rave",
    "url": "audio/parties/nhelv-852b9f.mp3"
  },
  {
    "id": "party:nice-try-790d4c",
    "title": "Nice Try",
    "kind": "both",
    "url": "audio/parties/nice-try-790d4c.mp3"
  },
  {
    "id": "party:nightcore-where-is-the-love-1-f236a2",
    "title": "Nightcore - Where Is The Love_1",
    "kind": "house",
    "url": "audio/parties/nightcore-where-is-the-love-1-f236a2.mp3"
  },
  {
    "id": "party:ninajirachi-izzy-camina-ninacamina-official-audio-64d670",
    "title": "Ninajirachi & Izzy Camina - Ninacamina (Official Audio)",
    "kind": "both",
    "url": "audio/parties/ninajirachi-izzy-camina-ninacamina-official-audio-64d670.mp3"
  },
  {
    "id": "party:ninajirachi-delete-63abf6",
    "title": "Ninajirachi - Delete",
    "kind": "both",
    "url": "audio/parties/ninajirachi-delete-63abf6.mp3"
  },
  {
    "id": "party:ninajirachi-ipod-touch-508f91",
    "title": "Ninajirachi - iPod Touch",
    "kind": "both",
    "url": "audio/parties/ninajirachi-ipod-touch-508f91.mp3"
  },
  {
    "id": "party:ninajirachi-delete-75398e",
    "title": "Ninajirachi Delete",
    "kind": "both",
    "url": "audio/parties/ninajirachi-delete-75398e.mp3"
  },
  {
    "id": "party:nothing-like-uuu-0-e2abac",
    "title": "nothing like uuu 0",
    "kind": "house",
    "url": "audio/parties/nothing-like-uuu-0-e2abac.mp3"
  },
  {
    "id": "party:nova-teknologi-4c84e3",
    "title": "Nova_Teknologi",
    "kind": "both",
    "url": "audio/parties/nova-teknologi-4c84e3.mp3"
  },
  {
    "id": "party:rihanna-we-found-love-lyrics-ft-calvin-harris-4ea10d",
    "title": "Rihanna - We Found Love (Lyrics) ft. Calvin Harris",
    "kind": "house",
    "url": "audio/parties/rihanna-we-found-love-lyrics-ft-calvin-harris-4ea10d.mp3"
  },
  {
    "id": "party:sewerslvt-lexapro-delirium-2fd169",
    "title": "Sewerslvt - Lexapro Delirium",
    "kind": "rave",
    "url": "audio/parties/sewerslvt-lexapro-delirium-2fd169.mp3"
  },
  {
    "id": "party:sewerslvt-mr-kill-myself-0e05e7",
    "title": "Sewerslvt - Mr. Kill Myself",
    "kind": "rave",
    "url": "audio/parties/sewerslvt-mr-kill-myself-0e05e7.mp3"
  },
  {
    "id": "party:sexy-song-big-cce519",
    "title": "sexy song big",
    "kind": "house",
    "url": "audio/parties/sexy-song-big-cce519.mp3"
  },
  {
    "id": "party:smack-my-bitch-up-0-e7e968",
    "title": "Smack My Bitch Up 0",
    "kind": "rave",
    "url": "audio/parties/smack-my-bitch-up-0-e7e968.mp3"
  },
  {
    "id": "party:sonic-blaster-f9c75d",
    "title": "Sonic Blaster",
    "kind": "rave",
    "url": "audio/parties/sonic-blaster-f9c75d.mp3"
  },
  {
    "id": "party:this-must-be-love-hardstxle-25757b",
    "title": "this must be love hardstxle",
    "kind": "both",
    "url": "audio/parties/this-must-be-love-hardstxle-25757b.mp3"
  },
  {
    "id": "party:twerl-x-ekko-sidetrack-under-bright-lights-ft-indy-skies-ed5861",
    "title": "TWERL x Ekko & Sidetrack - Under Bright Lights (ft. Indy Skies)",
    "kind": "both",
    "url": "audio/parties/twerl-x-ekko-sidetrack-under-bright-lights-ft-indy-skies-ed5861.mp3"
  },
  {
    "id": "party:vigour-julian-muller-remix-f5e934",
    "title": "Vigour (Julian Muller Remix)",
    "kind": "rave",
    "url": "audio/parties/vigour-julian-muller-remix-f5e934.mp3"
  },
  {
    "id": "party:vini-vici-tristan-avalon-colors-10f25b",
    "title": "Vini Vici & Tristan & Avalon - Colors",
    "kind": "rave",
    "url": "audio/parties/vini-vici-tristan-avalon-colors-10f25b.mp3"
  },
  {
    "id": "party:yax-02-a7e103",
    "title": "YAX 02",
    "kind": "both",
    "url": "audio/parties/yax-02-a7e103.mp3"
  },
  {
    "id": "party:yax-03-d165d7",
    "title": "YAX 03",
    "kind": "both",
    "url": "audio/parties/yax-03-d165d7.mp3"
  },
  {
    "id": "party:yax-1-2deca4",
    "title": "YAX 1",
    "kind": "both",
    "url": "audio/parties/yax-1-2deca4.mp3"
  },
  {
    "id": "party:yax03-yaxzerothree-05-don-t-stop-the-music-110e53",
    "title": "yax03 - yaxzerothree - 05 DON'T STOP THE MUSIC",
    "kind": "both",
    "url": "audio/parties/yax03-yaxzerothree-05-don-t-stop-the-music-110e53.mp3"
  },
  {
    "id": "party:yax03-yaxzerothree-06-dancing-in-the-90-s-we-ain-t-stopping-till-the-world-ends-415025",
    "title": "yax03 - yaxzerothree - 06 DANCING IN THE 90'S- WE AIN'T STOPPING TILL THE WORLD ENDS",
    "kind": "both",
    "url": "audio/parties/yax03-yaxzerothree-06-dancing-in-the-90-s-we-ain-t-stopping-till-the-world-ends-415025.mp3"
  },
  {
    "id": "party:yax03-yaxzerothree-07-calling-all-the-monsters-1db767",
    "title": "yax03 - yaxzerothree - 07 CALLING ALL THE MONSTERS",
    "kind": "both",
    "url": "audio/parties/yax03-yaxzerothree-07-calling-all-the-monsters-1db767.mp3"
  },
  {
    "id": "party:blue-archive-ost-174-tok9-train-bf48c4",
    "title": "ブルーアーカイブ Blue Archive OST 174. Tok9 Train",
    "kind": "rave",
    "url": "audio/parties/blue-archive-ost-174-tok9-train-bf48c4.mp3"
  }
];
