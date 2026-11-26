export const roles = ['Top', 'Jungle', 'Mid', 'Bot', 'Support'];

export const scenario = {
  title: 'The Game 5 reserve',
  home: 'Northstar',
  opponent: 'Redshift',
  format: 'Full Fearless · Best of five',
  source: 'Fictional practice scenario',
  currentGame: 3,
  score: '1–1',
  picks: ['Ashwarden', 'Dawnweaver', 'Emberfox'],
  firstReply: 'Stoneguard',
  // This response is fixed before a plan is chosen. It replaces the first
  // opponent reply at the same decision point in the pressure test.
  pressureReplies: ['Emberfox', 'Nightbow'],
  played: [
    ['Starshaper', 'Ironfang', 'Frostweaver', 'Blazehawk', 'Moonshield',
      'Wildspike', 'Firehorn', 'Ironwind', 'Stonebow', 'Glimmercap'],
    ['Runeclaw', 'Moongrove', 'Crystaleye', 'Frostbow', 'Cloudshield',
      'Nightlynx', 'Dawnfang', 'Starseer', 'Emberwing', 'Mistkeeper']
  ],
  remainingGame3Picks: [
    'Thornbearer', 'Shadehart', 'Icesong', 'Riverwing', 'Glowguard',
    'Sablefang', 'Moonarrow', 'Duskforge'
  ],
  game4Picks: [
    'Bramblehide', 'Stardancer', 'Rimecaller', 'Sunwing', 'Dewkeeper',
    'Hazelheart', 'Evenfang', 'Farscribe', 'Glacierbow', 'Lightcrest'
  ],
  pool: {
    Top: ['Ironbloom', 'Stoneguard'],
    Jungle: ['Emberfox'],
    Mid: ['Ironbloom', 'Ashwarden'],
    Bot: ['Sunspike', 'Nightbow'],
    Support: ['Brightshield', 'Dawnshield']
  },
  reserves: {
    Top: 'Slatehorn',
    Jungle: 'Wildstride',
    Mid: 'Dawnweaver',
    Bot: 'Windspark',
    Support: 'Oathkeeper'
  }
};
