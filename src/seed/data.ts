// Sample content. Tidewire, its writers and every company named here are fictional.
export const categories = [
  { name: 'Tech', slug: 'tech', color: '#0ea5e9', order: 1, description: 'Startups, code and the infrastructure under island life.' },
  { name: 'Culture', slug: 'culture', color: '#f43f5e', order: 2, description: 'Art, film, food and the scenes shaping how we see ourselves.' },
  { name: 'Business', slug: 'business', color: '#f59e0b', order: 3, description: 'Money, markets and the people taking big swings.' },
  { name: 'Climate', slug: 'climate', color: '#10b981', order: 4, description: 'Storms, sea level and the builders adapting to both.' },
  { name: 'Music', slug: 'music', color: '#8b5cf6', order: 5, description: 'Riddims, sound systems and the business of the beat.' },
]

export const authors = [
  { name: 'Anya Coleridge', slug: 'anya-coleridge', role: 'Editor-in-chief', location: 'Kingston', tone: '#0ea5e9', bio: 'Anya has covered Caribbean technology for a decade and still answers every reader email.' },
  { name: 'Marcus Bellamy', slug: 'marcus-bellamy', role: 'Business editor', location: 'Port of Spain', tone: '#f59e0b', bio: 'Marcus follows the money, from fintech seed rounds to the family firms that run the region.' },
  { name: 'Odette Faure', slug: 'odette-faure', role: 'Culture writer', location: 'Fort-de-France', tone: '#f43f5e', bio: 'Odette writes about film, food and festival, in English and French.' },
  { name: 'Kwame Ashby', slug: 'kwame-ashby', role: 'Climate reporter', location: 'Bridgetown', tone: '#10b981', bio: 'Kwame reports from the coastline, where adaptation is already a daily job.' },
]

type Seed = {
  title: string; slug: string; dek: string; category: string; author: string; style: 'tide' | 'circuit' | 'sun' | 'bloom'
  featured?: boolean; daysAgo: number; tags: string[]; views: number; body: string[]
}

export const articles: Seed[] = [
  {
    title: 'The island that runs on a mesh network', slug: 'island-mesh-network', category: 'tech', author: 'anya-coleridge', style: 'circuit', featured: true, daysAgo: 0, views: 4820,
    tags: ['connectivity', 'open source', 'community'],
    dek: 'When the fibre went down for nine days, a group of teenagers kept a whole parish online with rooftop radios and a lot of patience.',
    body: [
      'It started with a cut cable and a WhatsApp group. Within an hour of the outage, twelve students from a parish technical school had sketched a plan on a whiteboard: rooftop radios, bounced from house to house, until they reached the one building in town that still had a satellite uplink.',
      'Nine days later, the mesh carried school lessons, remittance payments and a running stream of cricket scores for more than 3,000 people.',
      '## Built from spare parts',
      'The kit cost less than a used phone per node. Most of it was salvaged: old routers flashed with open-source firmware, antennas bent from aluminium rail, solar panels borrowed from a church hall.',
      '> We didn’t ask permission. We asked who had a roof and a ladder.',
      'The network routed itself. When a node lost power, traffic found another path, and the students watched the map on a laptop like air-traffic controllers.',
      '## What happens next',
      'The fibre is back, but the mesh is staying. The group is turning it into a co-operative, and three other parishes have asked for the playbook. Their pitch is simple: when the big network fails, the small one shouldn’t.',
    ],
  },
  {
    title: 'Inside the riddim factory: how one studio feeds a hundred artists', slug: 'riddim-factory', category: 'music', author: 'odette-faure', style: 'sun', daysAgo: 1, views: 3910,
    tags: ['dancehall', 'production', 'studios'],
    dek: 'A two-room studio releases a new riddim every month and invites anyone to voice it. The business model is generosity at scale.',
    body: [
      'The studio has no sign on the door. Inside, a producer known only as Lowtide is looping a bassline that will, within a month, carry forty different songs.',
      '## One beat, many voices',
      'The juggling format is old: one instrumental, many artists. What is new is the speed. The studio publishes stems online, collects voicings through a shared folder and mixes the best into a single release.',
      '> A riddim is a conversation. I start it. The island finishes it.',
      'Streams are split by a simple rule written on the wall: half to the voice, half to the beat. Nobody signs anything longer than a page.',
      'It works because the audience comes for the riddim and stays for the surprises. Last month’s breakout was a seventeen-year-old who voiced her verse on a phone in a taxi.',
    ],
  },
  {
    title: 'The fintech that pays farmers before the harvest', slug: 'fintech-pays-farmers', category: 'business', author: 'marcus-bellamy', style: 'bloom', daysAgo: 2, views: 2760,
    tags: ['fintech', 'agriculture', 'credit'],
    dek: 'Credit scores don’t know what a good yam crop looks like. A new lender in Trinidad thinks satellite images do.',
    body: [
      'For small farmers, the hardest month is the one before the harvest. Seed and fertiliser are paid for; the crop isn’t sold yet; the bank wants a payslip nobody has.',
      'Fieldpay, a two-year-old lender, fills that gap with advances repaid at harvest. Its underwriting looks at the field, not the farmer’s paperwork.',
      '## Reading the land',
      'Satellite images show how green a plot is week by week. Combine that with rainfall data and past sales to a buyer, and the model can estimate a crop’s value surprisingly well.',
      '> The field has a credit history. We just had to learn how to read it.',
      'Default rates so far are lower than the company expected, though its founders admit two seasons is not a long record. The real test comes with the next bad hurricane year.',
    ],
  },
  {
    title: 'Sea walls that grow: the reef-block experiment', slug: 'reef-block-sea-walls', category: 'climate', author: 'kwame-ashby', style: 'tide', daysAgo: 3, views: 2210,
    tags: ['adaptation', 'coastline', 'engineering'],
    dek: 'Concrete stops waves and kills the shoreline. Engineers in Barbados are testing blocks that do the first job and undo the second.',
    body: [
      'A plain concrete sea wall works for about thirty years, and the beach in front of it is usually gone in ten. The reef-block project is trying a different trade.',
      '## Texture over thickness',
      'The blocks are cast with ridges and pockets that slow water and give coral larvae somewhere to hold on. After eighteen months, divers counted more than forty species living on the test section.',
      '> We want the wall to get stronger with age, not weaker.',
      'The blocks cost about a fifth more than standard units. The team argues the maths changes when you count the beach that stays.',
    ],
  },
  {
    title: 'Carnival goes cashless, and the vendors push back', slug: 'carnival-cashless', category: 'culture', author: 'odette-faure', style: 'bloom', daysAgo: 4, views: 1980,
    tags: ['carnival', 'payments', 'festivals'],
    dek: 'Wristband payments promised shorter lines. Street vendors say they mostly delivered longer waits for their money.',
    body: [
      'The organisers sold it as freedom: no wallets in the crowd, no change to count, just a tap of the wrist.',
      'For the people selling doubles and coconut water on the route, freedom came with a seven-day settlement window and a 4% fee.',
      '## Two kinds of speed',
      'Lines did move faster at official bars. But vendors outside the fence, who were never asked, watched customers walk past to the places that took wristbands.',
      '> The crowd got faster. My money got slower.',
      'Next year the organisers say vendors will be paid the same night. The vendors’ association says it will believe that when it sees it.',
    ],
  },
  {
    title: 'Why every Caribbean startup is suddenly hiring in Accra', slug: 'startups-hiring-accra', category: 'business', author: 'marcus-bellamy', style: 'circuit', daysAgo: 6, views: 1640,
    tags: ['hiring', 'remote work', 'diaspora'],
    dek: 'Shared time zones are out; shared culture is in. Remote teams are stretching across the Atlantic in both directions.',
    body: [
      'Five years ago, Caribbean founders looked north for engineers. Now a growing number look east.',
      '## The overlap that matters',
      'Accra is five hours ahead of Kingston, which leaves a solid afternoon of overlap. Founders say the shared references, music and humour matter as much as the hours.',
      '> It doesn’t feel like outsourcing. It feels like cousins.',
      'The flow runs both ways: West African startups are hiring Caribbean designers and support teams, often paid in US dollars.',
    ],
  },
  {
    title: 'The archivist saving 50 years of sound system tapes', slug: 'sound-system-archive', category: 'music', author: 'anya-coleridge', style: 'sun', daysAgo: 8, views: 1430,
    tags: ['archives', 'sound systems', 'history'],
    dek: 'Cassettes are melting in hot garages across the region. One retired engineer is racing to digitise them first.',
    body: [
      'The tapes arrive in shoeboxes and rice bags. Some have labels; most have a date and a place written in marker, and a smell of damp.',
      '## Bake, play, save',
      'Old tapes often have to be baked at low heat before they will play without shedding. Then each one is played once, captured at high resolution and catalogued.',
      '> Every tape is the only copy of a night that will never happen again.',
      'More than 2,000 hours are saved so far. The goal is a public archive where families can find the dance where their parents met.',
    ],
  },
  {
    title: 'Solar co-ops are quietly beating the grid on price', slug: 'solar-coops', category: 'climate', author: 'kwame-ashby', style: 'sun', daysAgo: 10, views: 1290,
    tags: ['energy', 'solar', 'co-operatives'],
    dek: 'Neighbourhoods are pooling roofs and batteries. Their bills are falling, and the utility has noticed.',
    body: [
      'The idea fits on a flyer: ten households share a battery bank and split the panels on whichever roofs face the sun best.',
      '## Splitting the sun',
      'A small app tracks who generates and who uses. Members settle up monthly, and surplus is sold back where the law allows.',
      '> We are not leaving the grid. We are just not waiting for it.',
      'Utilities are pushing for new fees on shared systems. The co-ops say that would punish the only people building capacity without a subsidy.',
    ],
  },
  {
    title: 'A film shot entirely on phones is heading to festivals', slug: 'phone-shot-film', category: 'culture', author: 'odette-faure', style: 'tide', daysAgo: 12, views: 1170,
    tags: ['film', 'independent', 'festivals'],
    dek: 'No crew bigger than five, no budget bigger than a used car. The result is the region’s most talked-about debut.',
    body: [
      'The director wrote the script around what she owned: two phones, one gimbal and a borrowed light.',
      '## Constraints as style',
      'The camera stays close and handheld. Scenes are lit by what is already there: street lamps, a fridge door, a phone screen.',
      '> If you can’t afford the shot, write a better scene.',
      'The film opens at two festivals next spring. A streaming deal, she says, is not the point. Proving it can be done is.',
    ],
  },
  {
    title: 'The coding bootcamp run from a bus', slug: 'coding-bus', category: 'tech', author: 'anya-coleridge', style: 'circuit', daysAgo: 14, views: 990,
    tags: ['education', 'coding', 'rural'],
    dek: 'Eighteen laptops, a generator and a route through six rural towns. Graduates are already shipping apps.',
    body: [
      'The bus used to carry tourists. Now it carries a classroom: desks along both sides, a projector on the back door, Wi-Fi from a roof dish.',
      '## Six towns, twelve weeks',
      'The bus spends two weeks in each town. Students keep a laptop between visits and work through lessons offline.',
      '> The first app one student built told her grandmother when the bus was coming.',
      'Funding comes from local companies who get first look at graduates. Twenty-two have found paid work so far.',
    ],
  },
  {
    title: 'What a hurricane taught one city about data', slug: 'hurricane-data', category: 'climate', author: 'kwame-ashby', style: 'tide', daysAgo: 17, views: 860,
    tags: ['open data', 'disaster', 'government'],
    dek: 'After the storm, nobody knew which roads were open. Now a volunteer map updates every ten minutes.',
    body: [
      'In the first 48 hours after the storm, the most valuable information in the city was which roads were passable. Nobody had it in one place.',
      '## A map anyone can edit',
      'Volunteers built a shared map that drivers update by text message. Officials now feed in their own reports.',
      '> The best sensor network we have is people with phones.',
      'The city has adopted the map officially, and the volunteers are writing the playbook for the next storm.',
    ],
  },
  {
    title: 'The rum brand that sells out without a single ad', slug: 'rum-no-ads', category: 'business', author: 'marcus-bellamy', style: 'bloom', daysAgo: 20, views: 740,
    tags: ['brands', 'marketing', 'spirits'],
    dek: 'Small batches, a waiting list and a founder who answers every message. Scarcity, it turns out, is a strategy.',
    body: [
      'The distillery makes 4,000 bottles a year and could sell four times as many. It doesn’t want to.',
      '## The waiting list is the ad',
      'Every batch is announced to a waiting list first. Most sell out before the public ever hears about them.',
      '> Growth is easy. Staying good is hard.',
      'Investors call every month. The founder says the answer will stay no until the next generation of the family decides otherwise.',
    ],
  },
]

export const ticker = [
  'Mesh network now covers three parishes',
  'Reef blocks pass their first hurricane season',
  'Applications open for the Tidewire Founders List 2027',
]
