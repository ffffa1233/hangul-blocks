// Sentence bank + US/UK trap words. Browser + Node.
(function (root) {
  'use strict';
  const CATEGORIES = [
    { id: 'review', name: '엔지니어링 리뷰' },
    { id: 'standup', name: '장애 보고·스탠드업' },
    { id: 'trap', name: 'US/UK 발음 함정' },
    { id: 'custom', name: '내 문장' }
  ];
  const SENTENCES = [
    // engineering review
    { id: 'r1', category: 'review', text: 'The firmware update reduces latency, but we still need to verify the watchdog timer under load.' },
    { id: 'r2', category: 'review', text: 'This middleware layer handles retries, so the application does not need to manage timeouts directly.' },
    { id: 'r3', category: 'review', text: 'We profiled the driver and found that the interrupt handler was blocking the scheduler.' },
    { id: 'r4', category: 'review', text: 'The new cache policy improves throughput, although memory usage increased slightly.' },
    { id: 'r5', category: 'review', text: 'Before merging, please check whether the buffer overflow can happen with malformed packets.' },
    { id: 'r6', category: 'review', text: 'Our prototype passed the thermal test, but the battery life is still below the target.' },
    { id: 'r7', category: 'review', text: 'The interface is stable, so other teams can start integrating their modules this week.' },
    // incident / standup
    { id: 's1', category: 'standup', text: 'Yesterday the service went down for twenty minutes because the database connection pool was exhausted.' },
    { id: 's2', category: 'standup', text: 'We rolled back the release, and the error rate returned to normal within five minutes.' },
    { id: 's3', category: 'standup', text: 'The root cause was a race condition between the two worker threads.' },
    { id: 's4', category: 'standup', text: 'Today I will add monitoring alerts so we can detect this failure earlier next time.' },
    { id: 's5', category: 'standup', text: 'The customer reported intermittent resets, so we are collecting logs from the field devices.' },
    { id: 's6', category: 'standup', text: 'No blockers on my side, but I need a review of the hotfix before the deployment window.' },
    { id: 's7', category: 'standup', text: 'Traffic spiked after the announcement, and the load balancer handled it without downtime.' },
    // US/UK traps
    { id: 't1', category: 'trap', text: 'Could I have a bottle of water and a better schedule for tomorrow?' },
    { id: 't2', category: 'trap', text: 'The tomato and herb salad is ready, so please take a photo of it.' },
    { id: 't3', category: 'trap', text: 'Privacy matters, and the data should stay in the laboratory.' },
    { id: 't4', category: 'trap', text: 'The advertisement said the mobile phone has a better battery.' },
    { id: 't5', category: 'trap', text: 'We will either visit the garage or order a vitamin from the pharmacy.' },
    { id: 't6', category: 'trap', text: 'The secretary wrote a schedule and put the aluminium foil in the drawer.' },
    { id: 't7', category: 'trap', text: 'It is a matter of thirty minutes, so do not worry about the letter.' }
  ];
  const TRAPS = [
    { word: 'water', us: '/ˈwɔːt̬ɚ/', uk: '/ˈwɔːtə/', note: 'US는 t가 혀끝 치는 소리(flap), UK는 또렷한 t' },
    { word: 'better', us: '/ˈbet̬ɚ/', uk: '/ˈbetə/', note: 'US flap t + r, UK는 t 또렷, 끝 r 없음' },
    { word: 'schedule', us: '/ˈskedʒuːl/', uk: '/ˈʃedjuːl/', note: 'US 스케줄, UK 셰줄' },
    { word: 'privacy', us: '/ˈpraɪvəsi/', uk: '/ˈprɪvəsi/', note: 'US 프라이버시, UK 프리버시' },
    { word: 'tomato', us: '/təˈmeɪtoʊ/', uk: '/təˈmɑːtəʊ/', note: 'US 터메이토, UK 터마토' },
    { word: 'herb', us: '/ɜːrb/', uk: '/hɜːb/', note: 'US는 h를 거의 안 냄, UK는 h 발음' },
    { word: 'data', us: '/ˈdeɪt̬ə/', uk: '/ˈdeɪtə/', note: 'US flap t' },
    { word: 'laboratory', us: '/ˈlæbrətɔːri/', uk: '/ləˈbɒrətri/', note: '강세 위치가 다름' },
    { word: 'advertisement', us: '/ˌædvərˈtaɪzmənt/', uk: '/ədˈvɜːtɪsmənt/', note: '강세 위치가 다름' },
    { word: 'mobile', us: '/ˈmoʊbl/', uk: '/ˈməʊbaɪl/', note: 'US 모블, UK 모바일' },
    { word: 'either', us: '/ˈiːðɚ/', uk: '/ˈaɪðə/', note: 'US 이더, UK 아이더' },
    { word: 'vitamin', us: '/ˈvaɪt̬əmɪn/', uk: '/ˈvɪtəmɪn/', note: 'US 바이타민, UK 비타민' },
    { word: 'garage', us: '/ɡəˈrɑːʒ/', uk: '/ˈɡærɑːʒ/', note: '강세 위치가 다름' },
    { word: 'aluminium', us: 'aluminum /əˈluːmɪnəm/', uk: '/ˌæljəˈmɪniəm/', note: '철자·발음 모두 다름' },
    { word: 'secretary', us: '/ˈsekrəteri/', uk: '/ˈsekrətri/', note: 'UK는 음절이 하나 줄어듦' },
    { word: 'matter', us: '/ˈmæt̬ɚ/', uk: '/ˈmætə/', note: 'US flap t' },
    { word: 'thirty', us: '/ˈθɜːrt̬i/', uk: '/ˈθɜːti/', note: 'US flap t + r' },
    { word: 'letter', us: '/ˈlet̬ɚ/', uk: '/ˈletə/', note: 'US flap t + r' },
    { word: 'bottle', us: '/ˈbɑːt̬l/', uk: '/ˈbɒtl/', note: 'US flap t' },
    { word: 'photo', us: '/ˈfoʊtoʊ/', uk: '/ˈfəʊtəʊ/', note: '모음 차이' }
  ];
  const api = { CATEGORIES, SENTENCES, TRAPS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PSData = api;
})(typeof window !== 'undefined' ? window : globalThis);
