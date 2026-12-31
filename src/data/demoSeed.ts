import type { JournalEntry, PublicProfile } from '../types';

export const DEMO_CURRENT_USER_ID = 'demo-user-marji';

export const DEMO_PROFILES: PublicProfile[] = [
  {
    id: 'demo-user-marji',
    display_name: 'Marji',
    avatar_sprite: 'cat',
    bio: 'Collecting quiet balconies, late chai runs, and weekend playlists.',
  },
  {
    id: 'demo-user-priya',
    display_name: 'Priya',
    avatar_sprite: 'fox',
    bio: 'Always chasing good pastry crumbs and window seats.',
  },
  {
    id: 'demo-user-noah',
    display_name: 'Noah',
    avatar_sprite: 'frog',
    bio: 'Co-op boss fights, noodle stalls, and questionable shortcuts.',
  },
  {
    id: 'demo-user-tessa',
    display_name: 'Tessa',
    avatar_sprite: 'owl',
    bio: 'Sketchbooks, hilltop thermoses, and disposable film rolls.',
  },
];

export const DEMO_ENTRIES: JournalEntry[] = [
  {
    id: 'demo-entry-1',
    user_id: 'demo-user-marji',
    place_name: 'Westside balcony nook',
    title: 'Chapter four and spiced chai',
    story:
      'Stayed in all Sunday afternoon while the whole block slowed down to a hush. Put a pot of cardamom chai on, pulled the striped blanket over my knees, and finally finished the novel I started three weeks ago.\n\nAround six the sky turned soft apricot behind the water tower and the string lights flickered on by themselves. Nobody texted about plans because everyone was recharging after a loud week — honestly one of the best weekends in a while.',
    lat: 45.5262,
    lng: -122.6874,
    entry_date: '2026-12-27',
    entry_time: '17:40',
    weather: 'Golden Hour',
    category: 'At Home',
    photo_urls: ['/src/assets/images/demo_balcony_reading_1798732674357.jpg'],
    created_at: '2026-12-27T17:45:00Z',
  },
  {
    id: 'demo-entry-2',
    user_id: 'demo-user-priya',
    place_name: 'Corner window table at Alder Roast',
    title: 'Two iced lattes and a stolen croissant',
    story:
      'Managed to grab the sunny bench right before the Saturday rush hit. Tessa brought her old film camera and spent ten minutes trying to get the light bouncing off the brass spoons just right.\n\nWe split a warm croissant and mapped out three bakeries we want to hit next month. The matcha cookie ended up disappearing before anyone took a proper second photo.',
    lat: 45.5194,
    lng: -122.6712,
    entry_date: '2026-12-26',
    entry_time: '11:15',
    weather: 'Sunny',
    category: 'Cafe',
    photo_urls: ['/src/assets/images/demo_cafe_hangout_1798732674051.jpg'],
    created_at: '2026-12-26T11:30:00Z',
  },
  {
    id: 'demo-entry-3',
    user_id: 'demo-user-noah',
    place_name: 'Living room rug headquarters',
    title: 'Rematch night on the floor',
    story:
      'Turned the living room lamp down low, popped a ridiculous bowl of salty popcorn, and broke the five-week losing streak on our favorite co-op game.\n\nHalfway through, we switched to a chaotic round of card games while vinyl records spun in the corner. Left three mugs on the wooden coffee table until morning and had zero regrets.',
    lat: 45.5108,
    lng: -122.6625,
    entry_date: '2026-12-20',
    entry_time: '21:10',
    weather: 'Cozy Indoor',
    category: 'At Home',
    photo_urls: ['/src/assets/images/demo_livingroom_gaming_1798732675750.jpg'],
    created_at: '2026-12-20T21:40:00Z',
  },
  {
    id: 'demo-entry-4',
    user_id: 'demo-user-noah',
    place_name: 'Lantern Alley dumpling stall',
    title: 'Rainy street noodles',
    story:
      'It started drizzling right as we locked up our bikes, so we ducked under the tiny wooden awning at the dumpling stall and ordered two giant steaming bowls.\n\nThe broth woke everyone up immediately. Sitting elbow-to-elbow under glowing paper lanterns watching umbrellas drift past made the wet sidewalk feel like a movie set.',
    lat: 45.5228,
    lng: -122.6778,
    entry_date: '2026-12-19',
    entry_time: '19:35',
    weather: 'Rainy',
    category: 'Food',
    photo_urls: ['/src/assets/images/demo_street_food_1798732674814.jpg'],
    created_at: '2026-12-19T20:00:00Z',
  },
  {
    id: 'demo-entry-5',
    user_id: 'demo-user-tessa',
    place_name: 'Cedar Hill grassy overlook',
    title: 'Thermos picnic above the rooftops',
    story:
      'Hiked up the quiet side trail before dusk with a plaid blanket, sliced oranges, and two thermoses of mint tea.\n\nNo speaker, no hurry — just watching tiny porch lights click on across the valley while I scribbled a crooked sketch of the treeline.',
    lat: 45.5142,
    lng: -122.6992,
    entry_date: '2026-12-13',
    entry_time: '16:25',
    weather: 'Breezy',
    category: 'Viewpoint',
    photo_urls: ['/src/assets/images/demo_viewpoint_sunset_1798732676614.jpg'],
    created_at: '2026-12-13T17:10:00Z',
  },
];
