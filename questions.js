// =========================================================
// 1. 題庫與老師 NPC 資料（5 間教室基礎題 + 2F 圖書館 5 大秘典）
// =========================================================
export const CLASSROOMS = [
  {
    id: 'chinese', name: '國文教室', short: '國', floor: 1, diff: '會考基礎題',
    colorHex: 0xc0392b, cssColor: '#c0392b', wallTint: 0xfdf2f2,
    chalkText: '國文會考基礎複習\n「讀懂字音與語氣，答案就在文字裡」',
    x: -14, z: -9.5,
    teacher: {
      name: '林文華老師', role: '國文科教師', avatarChar: '林',
      skinColor: 0xffd7ba, hairColor: 0x1f1d24, hairStyle: 'bun',
      outfitColor: 0xb91c1c, accentColor: 0xfef08a, pantsColor: 0x3b1f2b,
      glasses: true, prop: 'scroll',
      dialogue: [
        '歡迎來到青春學園的國文教室！我是林文華老師。',
        '文言文與成語其實不可怕，只要抓住關鍵字音、詞義與前後語氣，就能輕鬆破題！',
        '準備好挑戰這 5 道國中會考基礎題了嗎？'
      ],
      finishGood: '文采飛揚！你對字音與修辭掌握得很穩，快去其他教室逛逛吧！',
      finishTry: '別氣餒，多看一次詳解累積語感，下次一定會更棒！'
    },
    questions: [
      { q: '下列「」中的字，何者讀音與其他三者不同？', opts: ['「供」不應求', '「供」品擺放', '提「供」協助', '「供」電正常'], ans: 1, exp: '「供品」的「供」讀 ㄍㄨㄥˋ；其餘皆讀 ㄍㄨㄥ。' },
      { q: '「他這番話說得□□□□，聽得大家點頭稱是。」缺空處最適合填入下列哪一個成語？', opts: ['畫蛇添足', '言簡意賅', '口蜜腹劍', '杞人憂天'], ans: 1, exp: '「言簡意賅」形容說話簡短而內容完備。' },
      { q: '「月光如流水一般，靜靜地瀉在這一片葉子和花上。」主要運用了哪一種修辭法？', opts: ['譬喻', '排比', '誇飾', '反詰'], ans: 0, exp: '以「如」將月光比喻為流水，屬於明喻。' },
      { q: '「微斯人，吾誰與歸？」句中的「微」字，意思最接近下列何者？', opts: ['微小', '如果沒有', '暗中', '稍微'], ans: 1, exp: '出自〈岳陽樓記〉，「微」在此意為「如果沒有」。' },
      { q: '下列詩句所描寫的季節，何者屬於「秋季」？', opts: ['碧玉妝成一樹高，萬條垂下綠絲絛', '接天蓮葉無窮碧，映日荷花別樣紅', '停車坐愛楓林晚，霜葉紅於二月花', '千山鳥飛絕，萬徑人蹤滅'], ans: 2, exp: '「楓林」、「霜葉」為典型秋季意象。' }
    ]
  },
  {
    id: 'english', name: '英文教室', short: '英', floor: 1, diff: '會考基礎題',
    colorHex: 0x2563eb, cssColor: '#2563eb', wallTint: 0xeff6ff,
    chalkText: 'English Basic Review\n"Tense + Subject + Verb = Success!"',
    x: -7, z: -9.5,
    teacher: {
      name: '張傑森老師', role: '英文科教師 (Mr. Jason)', avatarChar: 'J',
      skinColor: 0xf4c29f, hairColor: 0x5c3a21, hairStyle: 'short',
      outfitColor: 0x1d4ed8, accentColor: 0xfacc15, pantsColor: 0x1e293b,
      glasses: true, prop: 'tie',
      dialogue: [
        'Hey there! Welcome to English class! 我是張傑森老師。',
        '破解會考英文的訣竅：先找「時間副詞」判斷時態，再確認主詞與動詞一致性。',
        'Are you ready for 5 quick questions?'
      ],
      finishGood: 'Awesome job! 有空記得上 2F 圖書館翻閱《英文秘典》喔！',
      finishTry: 'Nice try! 再複習一次時態與關係代名詞，一定會更順！'
    },
    questions: [
      { q: 'Kevin ______ in Taipei since he was ten years old.', opts: ['lives', 'lived', 'has lived', 'is living'], ans: 2, exp: 'since + 過去時間點搭配現在完成式 has lived。' },
      { q: 'The classroom ______ by the students every afternoon.', opts: ['cleans', 'is cleaned', 'cleaned', 'is cleaning'], ans: 1, exp: '主詞為被清掃對象，使用被動語態 is cleaned。' },
      { q: 'The girl ______ is wearing a red jacket is my sister.', opts: ['who', 'which', 'what', 'where'], ans: 0, exp: '先行詞為人，關係代名詞應選 who。' },
      { q: 'Although it rained heavily yesterday, we still ______ to the park.', opts: ['go', 'went', 'will go', 'have gone'], ans: 1, exp: 'yesterday 提示過去式，選 went。' },
      { q: 'I saw a little boy ______ happily with his dog in the yard.', opts: ['to play', 'played', 'playing', 'plays'], ans: 2, exp: '感官動詞強調正在進行的動作，用現在分詞 playing。' }
    ]
  },
  {
    id: 'math', name: '數學教室', short: '數', floor: 1, diff: '會考基礎題',
    colorHex: 0x059669, cssColor: '#059669', wallTint: 0xecfdf5,
    chalkText: '數學會考基礎複習\n a² + b² = c²  |  畫圖列式最安心',
    x: 0, z: -9.5,
    teacher: {
      name: '陳柏宏老師', role: '數學科教師', avatarChar: '陳',
      skinColor: 0xfad3b3, hairColor: 0x111827, hairStyle: 'flat',
      outfitColor: 0x047857, accentColor: 0xd1fae5, pantsColor: 0x334155,
      glasses: true, prop: 'ruler',
      dialogue: [
        '哈囉！我是數學科陳柏宏老師，放輕鬆，數學只是很講道理而已。',
        '看到方程式或三角形題目，先把已知條件寫下來、畫個草圖，答案就清楚了。',
        '準備好一起解開這 5 道會考基礎題嗎？'
      ],
      finishGood: '算得又快又準！2F 圖書館的《數學秘典》等著你去攻克！',
      finishTry: '沒關係，看懂詳解步驟後再算一次就上手了！'
    },
    questions: [
      { q: '解一元一次方程式：3(x − 2) = 12，則 x = ？', opts: ['2', '4', '6', '8'], ans: 2, exp: '兩邊同除 3 得 x − 2 = 4，故 x = 6。' },
      { q: '計算 √49 + √16 − √9 的值為何？', opts: ['6', '8', '10', '14'], ans: 1, exp: '7 + 4 − 3 = 8。' },
      { q: '一直角三角形兩股長為 6 與 8 公分，則斜邊長為多少公分？', opts: ['9', '10', '12', '14'], ans: 1, exp: '√(6² + 8²) = √100 = 10 公分。' },
      { q: '資料 3, 5, 5, 7, 10 的「中位數」與「眾數」分別為何？', opts: ['5 與 5', '6 與 5', '5 與 6', '7 與 5'], ans: 0, exp: '中間值為 5，出現最多也是 5。' },
      { q: '兩圓半徑比為 2 : 3，則兩圓「面積」比為何？', opts: ['2 : 3', '4 : 6', '4 : 9', '8 : 27'], ans: 2, exp: '面積比等於半徑平方比 2² : 3² = 4 : 9。' }
    ]
  },
  {
    id: 'science', name: '自然教室', short: '自', floor: 1, diff: '會考基礎題',
    colorHex: 0xd97706, cssColor: '#d97706', wallTint: 0xfffbeb,
    chalkText: '自然實驗與會考複習\n F = m·a  |  V = I·R  |  觀察現象找規律',
    x: 7, z: -9.5,
    teacher: {
      name: '蘇詠欣老師', role: '自然科教師', avatarChar: '蘇',
      skinColor: 0xffdfc4, hairColor: 0x78350f, hairStyle: 'ponytail',
      outfitColor: 0xf8fafc, accentColor: 0xf97316, pantsColor: 0x475569,
      glasses: false, goggles: true, prop: 'flask',
      dialogue: [
        '哇，新實驗員報到！我是蘇詠欣老師，歡迎來到自然實驗教室！',
        '今天我們會碰到牛頓定律、酸鹼指示劑、光合作用、板塊運動與歐姆定律。',
        '別擔心燒杯爆炸，一起來挑戰這 5 題基礎題吧！'
      ],
      finishGood: '實驗大成功！有機會一定要去挑戰 2F 的《自然秘典》！',
      finishTry: '實驗本來就是邊試邊學，記住觀念很快就會進步！'
    },
    questions: [
      { q: '質量 2 kg 物體受 10 N 定力作用，加速度量值為何？', opts: ['2 m/s²', '5 m/s²', '8 m/s²', '20 m/s²'], ans: 1, exp: 'F = ma → a = 10 / 2 = 5 m/s²。' },
      { q: '哪一種水溶液滴入廣用指示劑後呈偏紅色（酸性）？', opts: ['石灰水', '食鹽水', '檸檬汁', '氨水'], ans: 2, exp: '檸檬汁呈酸性（pH < 7）。' },
      { q: '植物行「光合作用」的主要反應物與產物為何？', opts: ['消耗氧氣，產生二氧化碳', '消耗二氧化碳與水，產生葡萄糖與氧氣', '消耗葡萄糖，產生澱粉與水', '消耗氮氣，產生蛋白質與氧氣'], ans: 1, exp: '水與二氧化碳經光能合成葡萄糖並釋放氧氣。' },
      { q: '台灣位於哪兩個板塊的交界帶上？', opts: ['歐亞板塊與太平洋板塊', '歐亞板塊與菲律賓海板塊', '印澳板塊與太平洋板塊', '北美板塊與歐亞板塊'], ans: 1, exp: '台灣位於歐亞與菲律賓海板塊聚合交界。' },
      { q: '電阻 5 Ω 接 15 V 電源，通過電流為何？', opts: ['0.3 A', '3 A', '10 A', '75 A'], ans: 1, exp: 'I = V / R = 15 / 5 = 3 A。' }
    ]
  },
  {
    id: 'social', name: '社會教室', short: '社', floor: 1, diff: '會考基礎題',
    colorHex: 0x7c3aed, cssColor: '#7c3aed', wallTint: 0xf5f3ff,
    chalkText: '社會科會考基礎複習\n地理・歷史・公民＝生活的故事',
    x: 14, z: -9.5,
    teacher: {
      name: '周書妤老師', role: '社會科教師', avatarChar: '周',
      skinColor: 0xfde2c8, hairColor: 0x451a03, hairStyle: 'long',
      outfitColor: 0x6d28d9, accentColor: 0xfde68a, pantsColor: 0x1e1b4b,
      glasses: false, hat: true, prop: 'globe',
      dialogue: [
        '歡迎環遊世界！我是周書妤老師。社會科其實就是生活裡的故事。',
        '從季風與歷史建設，到五權分立與機會成本，全都息息相關。',
        '準備好跟我一起完成這 5 題基礎題了嗎？'
      ],
      finishGood: '太精彩了！2F 圖書館的《社會秘典》等著你去翻閱喔！',
      finishTry: '把時間軸與因果關係串起來，就會記得又久又清楚！'
    },
    questions: [
      { q: '台灣冬季盛行哪一種風向，使基隆、宜蘭常降雨？', opts: ['東南季風', '西南季風', '東北季風', '西北季風'], ans: 2, exp: '冬季盛行東北季風，迎風面易降雨。' },
      { q: '「派遣劉銘傳推動鐵路與電報等現代化建設」屬於哪個時期？', opts: ['荷蘭統治時期', '鄭氏時期', '清領時期', '日本統治時期'], ans: 2, exp: '劉銘傳為清領後期首任臺灣巡撫。' },
      { q: '負責「審判民刑事訴訟案件」的機關隸屬於哪一院？', opts: ['行政院', '立法院', '司法院', '監察院'], ans: 2, exp: '司法院掌理審判權。' },
      { q: '選擇打工賺 400 元而放棄看電影或打球，打工的「機會成本」為何？', opts: ['打工賺到的 400 元', '看電影與打球總和', '未選擇選項中價值最高的那一項', '電影票現金'], ans: 2, exp: '機會成本是所有放棄選項中價值最高者。' },
      { q: '具有「夏乾冬雨」特徵的氣候類型為何？', opts: ['熱帶雨林氣候', '溫帶海洋性氣候', '地中海型氣候', '溫帶季風氣候'], ans: 2, exp: '地中海型氣候夏季受副高籠罩乾燥，冬季西風帶來降雨。' }
    ]
  }
];

export const LIBRARY_PORTAL = { name: '2F 圖書館', x: 0, y: 4.8, z: -9.5 };

export const LIBRARY_BOOKS = [
  {
    id: 'book_chinese', name: '國文秘典', short: '國', diff: '會考較難考古題',
    colorHex: 0xb91c1c, cssColor: '#b91c1c', shelfX: -4.0,
    questions: [
      { q: '「夫學須靜也，才須學也，非學無以廣才，非志無以成學。」最能概括此句的主張為何？', opts: ['聰明才智全憑天生', '唯有先立志並靜心學習，才能廣才成學', '多結交朋友自然有才華', '學習不必安靜只在速度'], ans: 1, exp: '出自諸葛亮〈誡子書〉，強調「靜、學、志」缺一不可。' },
      { q: '「余之於書，無所不讀，然必擇其要而記之，不敢貪多務得。」作者讀書策略為何？', opts: ['死記硬背每一字句', '只讀單一領域書籍', '廣泛閱讀但精選重點記憶', '只翻閱目錄即可'], ans: 2, exp: '強調「廣讀」且「擇要消化」。' },
      { q: '下列「之」字用法，何者與「送孟浩然之廣陵」相同？', opts: ['水陸草木「之」花', '驅「之」別院', '昂首觀「之」', '吾欲「之」南海'], ans: 3, exp: '皆作動詞「往、去」。' }
    ]
  },
  {
    id: 'book_english', name: '英文秘典', short: '英', diff: '會考較難考古題',
    colorHex: 0x1d4ed8, cssColor: '#1d4ed8', shelfX: -2.0,
    questions: [
      { q: 'Not only ______ the math exam, but she also got the highest score in her class.', opts: ['she passed', 'did she pass', 'she has passed', 'was she passing'], ans: 1, exp: 'Not only 放句首須倒裝，搭配過去式 got 選 did she pass。' },
      { q: 'If I had known you were in the hospital, I ______ you right away.', opts: ['will visit', 'would visit', 'would have visited', 'visited'], ans: 2, exp: '與過去事實相反假設語氣：would have + p.p.。' },
      { q: 'The novel ______ by a famous writer last year has been translated into ten languages.', opts: ['writing', 'wrote', 'written', 'was written'], ans: 2, exp: '被動分詞片語修飾 novel，選 written。' }
    ]
  },
  {
    id: 'book_math', name: '數學秘典', short: '數', diff: '會考較難考古題',
    colorHex: 0x047857, cssColor: '#047857', shelfX: 0.0,
    questions: [
      { q: '二次函數 y = a(x − 2)² + k 通過 (0, 1) 且頂點在 x 軸上，則 a = ？', opts: ['1/4', '−1/4', '1/2', '2'], ans: 0, exp: 'k = 0，代入 (0, 1) 得 1 = 4a → a = 1/4。' },
      { q: '△ABC 中 DE ∥ BC，AD : DB = 2 : 3，若 △ADE 面積為 8，則四邊形 DBCE 面積為何？', opts: ['12', '18', '42', '50'], ans: 2, exp: '△ADE : △ABC = 4 : 25 → △ABC = 50 → DBCE = 42。' },
      { q: '若 x² − 6x + m = 0 有重根，則 m = ？', opts: ['3', '6', '9', '12'], ans: 2, exp: '判別式 (−6)² − 4m = 0 → m = 9。' }
    ]
  },
  {
    id: 'book_science', name: '自然秘典', short: '自', diff: '會考較難考古題',
    colorHex: 0xd97706, cssColor: '#d97706', shelfX: 2.0,
    questions: [
      { q: '物體空氣中重 10 N，沒入水中讀數 6 N，改沒入密度 0.8 g/cm³ 油中浮力為何？', opts: ['2.4 N', '3.2 N', '4.0 N', '4.8 N'], ans: 1, exp: '水中浮力 4 N，油中浮力 = 4 × 0.8 = 3.2 N。' },
      { q: '完全燃燒 1 莫耳 CH₄ 需消耗多少克 O₂？（O = 16）', opts: ['16 g', '32 g', '64 g', '128 g'], ans: 2, exp: '需 2 莫耳 O₂ = 2 × 32 = 64 g。' },
      { q: '電熱水壺標示「110 V、1100 W」，正常使用時的電流與電阻為何？', opts: ['10 A 與 11 Ω', '11 A 與 10 Ω', '5 A 與 22 Ω', '100 A 與 1.1 Ω'], ans: 0, exp: 'I = 1100/110 = 10 A，R = 110/10 = 11 Ω。' }
    ]
  },
  {
    id: 'book_social', name: '社會秘典', short: '社', diff: '會考較難考古題',
    colorHex: 0x6d28d9, cssColor: '#6d28d9', shelfX: 4.0,
    questions: [
      { q: '咖啡豆因霜害減產、需求不變時，均衡價格與數量如何變動？', opts: ['價格上升、數量減少', '價格下降、數量增加', '價格上升、數量增加', '價格下降、數量減少'], ans: 0, exp: '供給減少使曲線左移，價漲量縮。' },
      { q: '「東寧王室驅逐荷蘭人，推行寓兵於農」的政策重心為何？', opts: ['全面鎖國', '軍屯開墾並發展轉口貿易', '興建縱貫鐵路', '設立專賣局壟斷鴉片'], ans: 1, exp: '鄭氏時期採軍屯並透過海上轉口貿易維持財政。' },
      { q: '行政院認為立法院通過的法律窒礙難行，經總統核可後可採取何種機制？', opts: ['提出不信任案', '提出覆議', '聲請彈劾總統', '直接廢止法律'], ans: 1, exp: '得移請立法院「覆議」。' }
    ]
  }
];

export const ALL_ITEMS = [...CLASSROOMS, ...LIBRARY_BOOKS];
export const TOTAL_ALL_QUESTIONS = ALL_ITEMS.reduce((sum, item) => sum + item.questions.length, 0);
