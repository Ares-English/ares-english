// Ares 的英文老師 — 離線情境對話庫與 i+1 單字花園
// 採用 window 全域掛載，確保 HTTPS PWA 與本機 file:// 雙擊皆可零 CORS 錯誤執行

window.ARES_WORD_BANK = [
  // Level A1+ (基礎生存擴充)
  {
    word: 'available',
    simple: 'free to meet or ready to use',
    zh: '有空的／可用的',
    tip: '重音在第二個音節 vail：uh-VAIL-uh-bul，嘴型打開像「ㄟ」',
    level: 'A1+'
  },
  {
    word: 'actually',
    simple: 'really, or to say something true',
    zh: '其實／老實說',
    tip: '唸起來像「AK-shu-lee」，不用硬把中間每個字母分開唸',
    level: 'A1+'
  },
  {
    word: 'maybe',
    simple: 'not 100% sure, maybe yes or no',
    zh: '也許／可能',
    tip: '前後拉長像「MAY-bee」，尾音 bee 稍微輕一點',
    level: 'A1+'
  },
  {
    word: 'tired',
    simple: 'you need to rest or sleep',
    zh: '累的',
    tip: '記得把尾音的 d 輕輕收起來：TIE-erd，別唸成「太爾」漏掉 d',
    level: 'A1+'
  },
  {
    word: 'almost',
    simple: 'very close to, not 100% yet',
    zh: '快要／幾乎',
    tip: '尾音 st 輕輕氣音收尾：ALL-most，注意不要唸成「歐摸司特」',
    level: 'A1+'
  },
  {
    word: 'order',
    simple: 'ask for food or drinks',
    zh: '點餐／訂購',
    tip: '捲舌輕一點就好：OR-der，台灣人容易太重，自然放鬆即可',
    level: 'A1+'
  },
  {
    word: 'borrow',
    simple: 'take something for a short time and give it back',
    zh: '借入（跟別人借）',
    tip: '開頭像「BAH-row」，嘴唇最後自然收圓',
    level: 'A1+'
  },
  {
    word: 'explain',
    simple: 'tell someone more clearly so they understand',
    zh: '解釋／說明',
    tip: '重音在後段 PLAIN：ex-PLAIN，像「伊克斯・普雷恩」',
    level: 'A1+'
  },
  {
    word: 'repeat',
    simple: 'say it one more time',
    zh: '再說一次',
    tip: '重音在 PEAT：ri-PEAT，長音「ee」嘴巴微笑拉開',
    level: 'A1+'
  },
  {
    word: 'prefer',
    simple: 'like this one more than the other one',
    zh: '比較喜歡／偏好',
    tip: '重音在 FER：pri-FER，第一個音節輕輕滑過去',
    level: 'A1+'
  },

  // Level A2 (自然日常口語)
  {
    word: 'schedule',
    simple: 'your plan for time and meetings',
    zh: '行程表／排程',
    tip: '美式唸「SKEH-jool」，開頭像 sk 不是 sh，慢慢練習很道地',
    level: 'A2'
  },
  {
    word: 'confirm',
    simple: 'check and make sure it is true or OK',
    zh: '確認',
    tip: '重音在 FIRM：con-FIRM，尾音 m 記得閉嘴收音',
    level: 'A2'
  },
  {
    word: 'recommend',
    simple: 'tell someone a good choice to try',
    zh: '推薦',
    tip: '重音在後段 MEND：rek-uh-MEND，尾音 d 輕收',
    level: 'A2'
  },
  {
    word: 'usually',
    simple: 'most of the time, like a normal habit',
    zh: '通常／平常',
    tip: '像「YOU-zhuh-lee」，中間是溫柔的「日」摩擦音',
    level: 'A2'
  },
  {
    word: 'change my mind',
    simple: 'decide to do something different',
    zh: '改變心意',
    tip: 'mind 尾音 d 輕輕點一下上顎，不用太用力',
    level: 'A2'
  },
  {
    word: 'on my way',
    simple: 'I am going there right now',
    zh: '我在路上了',
    tip: '自然連起來唸：on-my-WAY，重點字落在 WAY',
    level: 'A2'
  },
  {
    word: 'no rush',
    simple: 'you do not need to hurry, take your time',
    zh: '不急／慢慢來',
    tip: 'rush 的 u 是短促放鬆的「啊」，不是拉長的「魯」',
    level: 'A2'
  },
  {
    word: 'delay',
    simple: 'something is late and happens later than planned',
    zh: '延誤／延期',
    tip: '重音在 LAY：di-LAY，開頭 di 唸輕一點',
    level: 'A2'
  },
  {
    word: 'comfortable',
    simple: 'feels good, easy, and not stressful',
    zh: '舒服的／自在的',
    tip: '口語常唸 3 個音節：CUMF-ter-bul，不要唸 4 音節會比較順',
    level: 'A2'
  },
  {
    word: 'figure out',
    simple: 'think and find the answer',
    zh: '搞懂／想出辦法',
    tip: '連音唸起來像：FIG-yer out，日常對話超好用！',
    level: 'A2'
  },

  // Level A2+ (實用進階)
  {
    word: 'make sense',
    simple: 'it is easy to understand and feels right',
    zh: '有道理／聽得懂',
    tip: 'sense 尾音有氣音 s，輕輕吐出來像「sens」',
    level: 'A2+'
  },
  {
    word: 'double check',
    simple: 'check one more time to be safe',
    zh: '再確認一次',
    tip: 'double 的 ou 是短音「啊」：DUH-bul check',
    level: 'A2+'
  },
  {
    word: 'keep in touch',
    simple: 'talk or message each other again later',
    zh: '保持聯絡',
    tip: 'touch 也是短音「啊」，尾音 ch 像輕輕打噴嚏「奇」',
    level: 'A2+'
  },
  {
    word: 'worth it',
    simple: 'good enough for the money or time',
    zh: '值得',
    tip: 'th 舌尖輕碰上下牙齒中間吐氣，再連到 it：WOR-thit',
    level: 'A2+'
  },
  {
    word: 'by the way',
    simple: 'I want to talk about a new small topic',
    zh: '順便一提',
    tip: 'the 舌尖輕咬吐氣，整句像輕快的音樂：by-the-WAY',
    level: 'A2+'
  },
  {
    word: 'take your time',
    simple: 'do it slowly, it is totally OK',
    zh: '慢慢來沒關係',
    tip: 'time 結尾雙唇要閉起來收 m 音，不要停在「太」',
    level: 'A2+'
  },
  {
    word: 'postpone',
    simple: 'move a plan to a later day',
    zh: '延期／延後',
    tip: '重音在 PONE：post-PONE，中間 t 很輕幾乎可以略過',
    level: 'A2+'
  },
  {
    word: 'budget',
    simple: 'the money plan you have for something',
    zh: '預算',
    tip: '唸起來像「BUH-jit」，重音在前面',
    level: 'A2+'
  },
  {
    word: 'smoothly',
    simple: 'going well with no problems',
    zh: '順利地',
    tip: 'th 帶一點震動音（聲帶嗡嗡響），再接 lee：SMOOTH-lee',
    level: 'A2+'
  },
  {
    word: 'catch up',
    simple: 'talk with a friend after not talking for a while',
    zh: '敘舊／跟上進度',
    tip: '兩字連起來像：KATCH-up，超級常出現在職場與朋友聊天',
    level: 'A2+'
  }
];

window.ARES_SURVIVAL_PHRASES = [
  {
    en: 'Sorry, can you say that in a simpler way?',
    zh: '抱歉，可以用更簡單的話說一次嗎？'
  },
  {
    en: 'Wait, what does that word mean?',
    zh: '等一下，那個字是什麼意思？'
  },
  {
    en: 'How do you say the thing for...',
    zh: '那個用來……的東西英文怎麼說？'
  },
  {
    en: 'Can you speak a little slower, please?',
    zh: '可以請你講慢一點點嗎？'
  },
  {
    en: 'Do you mean...?',
    zh: '你的意思是……嗎？'
  }
];

window.ARES_SCENARIOS = [
  {
    id: 'daily_chat',
    icon: '☕',
    title: '日常閒聊交朋友',
    subtitle: '像在菲律賓下課後跟外師聊生活',
    level: 'A1+',
    turns: [
      {
        reply: 'Hey! Good to see you again! How was your weekend? Did you do anything fun?',
        simpleExplain: 'Hi! Nice to talk to you. Tell me about Saturday and Sunday. Did you go out or stay home?',
        zhHint: '嗨！很高興又見到你！你週末過得怎樣？有做什麼好玩的嗎？',
        focusWords: ['usually'],
        pronounce: {
          word: 'weekend',
          tip: '重音在前面 WEEK-end，結尾 d 輕輕收音就好'
        },
        chips: [
          'It was good. I just stayed home and rested.',
          'I was actually a little tired, so I slept a lot.',
          'I went out to eat good food with my family!'
        ]
      },
      {
        reply: 'Oh nice! Sometimes staying home is the most comfortable way to rest. What do you usually do when you feel tired?',
        simpleExplain: 'That sounds good! Home is very nice and easy. On a tired day, what do you normally do?',
        zhHint: '哦太棒了！有時候待在家是最舒服的休息方式。你累的時候通常都做什麼？',
        focusWords: ['comfortable', 'tired'],
        pronounce: {
          word: 'comfortable',
          tip: '像老外一樣唸 3 音節「CUMF-ter-bul」更順口'
        },
        chips: [
          'I usually watch YouTube or sleep early.',
          'Maybe drink coffee and listen to music.',
          'I just take my time and do nothing.'
        ]
      },
      {
        reply: 'I totally agree! Actually, by the way, are you available to practice English for 10 minutes tomorrow too?',
        simpleExplain: 'Me too! Small new question: Do you have 10 free minutes tomorrow to talk with me?',
        zhHint: '我完全同意！其實順便問一下，你明天有空也練 10 分鐘英文嗎？',
        focusWords: ['actually', 'by the way', 'available'],
        pronounce: {
          word: 'available',
          tip: '重音在 VAIL：uh-VAIL-uh-bul，別把重心放在開頭 a'
        },
        chips: [
          'Yes! I am available after work.',
          'Maybe! Let me check my schedule first.',
          'No rush, I will try my best!'
        ]
      },
      {
        reply: 'Awesome! No rush at all. Just keep talking a little every day, and you will make great progress!',
        simpleExplain: 'Great! Do not hurry. If you speak a little every day, your English will get better and better!',
        zhHint: '太讚了！不用急。每天講一點點，你的英文就會越來越進步！',
        focusWords: ['no rush'],
        pronounce: {
          word: 'progress',
          tip: '重音在前面 PRO-gress，s 尾音輕輕吐氣'
        },
        chips: [
          'Thank you! That makes sense.',
          'Let us catch up again tomorrow!',
          'Can you repeat one new word from today?'
        ]
      }
    ]
  },
  {
    id: 'work_life',
    icon: '💼',
    title: '工作與專案日常',
    subtitle: '開會、排程、回報進度的實用英文',
    level: 'A2',
    turns: [
      {
        reply: 'Hi there! How is your project going this week? Is everything going smoothly?',
        simpleExplain: 'Hello! Tell me about your work this week. Is it going well, or do you have problems?',
        zhHint: '嗨！你這週的專案進行得怎麼樣？一切都還順利嗎？',
        focusWords: ['smoothly'],
        pronounce: {
          word: 'smoothly',
          tip: 'th 舌尖輕放上下牙齒中間並震動：SMOOTH-lee'
        },
        chips: [
          'Mostly good, we are almost finished.',
          'A little busy, there is a small delay.',
          'We need to double check the plan.'
        ]
      },
      {
        reply: 'I see. Do you need to change the schedule or postpone the meeting with your boss?',
        simpleExplain: 'OK, I understand. Do you need to move the meeting to a later day?',
        zhHint: '我了解了。你需要改行程，還是把跟主管的會議延期嗎？',
        focusWords: ['schedule', 'postpone'],
        pronounce: {
          word: 'schedule',
          tip: '美式唸「SKEH-jool」，開頭像 sk 很關鍵'
        },
        chips: [
          'Yes, I want to postpone it to next Monday.',
          'Let me confirm with my team first.',
          'No, I think we can figure out a way.'
        ]
      },
      {
        reply: 'Good thinking! It is always smart to double check before you confirm anything. Take your time to review the budget too.',
        simpleExplain: 'Nice idea! Checking one more time is very safe. Look at the money plan slowly.',
        zhHint: '想得很好！確認前再檢查一次總是比較安全。慢慢看清楚預算吧。',
        focusWords: ['double check', 'confirm', 'budget'],
        pronounce: {
          word: 'budget',
          tip: '唸起來像「BUH-jit」，重音放在第一個音節'
        },
        chips: [
          'Got it! That makes sense.',
          'Thanks, I will keep in touch with you.',
          'Actually, can you explain budget simply?'
        ]
      },
      {
        reply: 'Of course! Budget just means how much money you can spend. You did really well talking about work today!',
        simpleExplain: 'Sure! Budget = your money limit. Great job speaking English about your job!',
        zhHint: '當然可以！預算就是你能花多少錢。你今天用英文聊工作表現超棒！',
        focusWords: ['explain'],
        pronounce: {
          word: 'explain',
          tip: '重音在 PLAIN：ex-PLAIN，尾音 n 輕收'
        },
        chips: [
          'Now I understand! Thank you!',
          'Let us practice another topic.',
          'Can I try reading that word again?'
        ]
      }
    ]
  },
  {
    id: 'food_shop',
    icon: '🍜',
    title: '點餐與買東西',
    subtitle: '餐廳點餐、問推薦、不踩雷的說法',
    level: 'A1+',
    turns: [
      {
        reply: 'Welcome! Are you ready to order, or do you need a few more minutes?',
        simpleExplain: 'Hi! Do you know what food you want now? Or do you need more time?',
        zhHint: '歡迎光臨！請問準備好要點餐了嗎，還是需要再看幾分鐘？',
        focusWords: ['order'],
        pronounce: {
          word: 'order',
          tip: '放鬆唸 OR-der 就好，不用刻意用力捲舌'
        },
        chips: [
          'I need two more minutes, please.',
          'Yes, I am ready to order!',
          'What do you recommend here?'
        ]
      },
      {
        reply: 'I really recommend our iced coffee and chicken rice! Do you prefer hot or iced drinks?',
        simpleExplain: 'Our cold coffee and chicken rice are very good! Do you like hot drinks or cold drinks more?',
        zhHint: '我超推薦我們的冰咖啡和雞肉飯！你飲料比較喜歡熱的還是冰的？',
        focusWords: ['recommend', 'prefer'],
        pronounce: {
          word: 'recommend',
          tip: '重音放在最後 MEND：rek-uh-MEND'
        },
        chips: [
          'I prefer iced coffee, not too sweet.',
          'Actually, I want hot tea today.',
          'Sounds good, I will try the chicken rice!'
        ]
      },
      {
        reply: 'No problem! Wait, it is a little expensive, around 250 pesos. Is it worth it for you?',
        simpleExplain: 'OK! Just telling you: the price is 250. Do you think it is a good price?',
        zhHint: '沒問題！不過這大概 250 披索，你覺得這個價格值得嗎？',
        focusWords: ['worth it'],
        pronounce: {
          word: 'worth',
          tip: 'th 輕咬舌尖吐氣，不要唸成「worse」'
        },
        chips: [
          'Yes, if it tastes great, it is worth it!',
          'Oh, maybe I will change my mind and get water.',
          'Can I pay by card or cash only?'
        ]
      },
      {
        reply: 'Both card and cash are OK! Take your time and enjoy your meal.',
        simpleExplain: 'You can pay with money or a card. Eat slowly and have a nice time!',
        zhHint: '刷卡跟付現都可以喔！慢慢享用你的餐點。',
        focusWords: ['take your time'],
        pronounce: {
          word: 'cash',
          tip: 'a 嘴巴張開像「開」，結尾 sh 溫柔吐氣'
        },
        chips: [
          'Thank you so much!',
          'Wait, can I borrow a spoon too?',
          'That was easy! Next round!'
        ]
      }
    ]
  },
  {
    id: 'travel',
    icon: '✈️',
    title: '旅遊與機場問路',
    subtitle: '搭機、轉機、延誤與問路救急',
    level: 'A2',
    turns: [
      {
        reply: 'Excuse me, you look a bit lost. Are you looking for Gate 12?',
        simpleExplain: 'Hi, can I help you? Do you need to find Gate 12?',
        zhHint: '不好意思，你看起來有點迷路。你在找 12 號登機門嗎？',
        focusWords: [],
        pronounce: {
          word: 'excuse',
          tip: '尾音是微微震動的 z：ik-SKYOOZ，不是單純的 s'
        },
        chips: [
          'Yes! Where is Gate 12?',
          'Actually, I am looking for the MRT station.',
          'Sorry, can you speak slower please?'
        ]
      },
      {
        reply: 'No problem! Go straight and turn left. By the way, I heard there is a 20-minute delay on that flight.',
        simpleExplain: 'Walk straight, then go left. Also, the airplane will leave 20 minutes late.',
        zhHint: '沒問題！直走然後左轉。對了，我聽說那班飛機延誤 20 分鐘。',
        focusWords: ['delay', 'by the way'],
        pronounce: {
          word: 'delay',
          tip: '重音在後段 LAY：di-LAY，輕輕拉長一點'
        },
        chips: [
          'Oh no! Thanks for telling me.',
          'Twenty minutes? That is fine, no rush.',
          'What does delay mean again?'
        ]
      },
      {
        reply: 'You are welcome! If you have time, there is a nice cafe on your way to the gate.',
        simpleExplain: 'Happy to help! When you walk to the gate, you will see a good coffee shop.',
        zhHint: '不客氣！如果還有時間，往登機門路上有一間不錯的咖啡店。',
        focusWords: ['on my way'],
        pronounce: {
          word: 'straight',
          tip: 'ai 唸「ㄟ」，結尾 t 輕點一下就好：STRAYT'
        },
        chips: [
          'Great! I will grab a coffee on my way.',
          'I prefer to sit near the gate.',
          'Thank you so much for your help!'
        ]
      }
    ]
  },
  {
    id: 'survival',
    icon: '🆘',
    title: '卡住不斷線特訓',
    subtitle: '專門練「不會那個字，也要繼續講下去」',
    level: 'A1+',
    turns: [
      {
        reply: 'Let us practice a fun game! Pretend you forgot the word "umbrella." How do you ask me for it?',
        simpleExplain: 'Imagine you do not know the word "umbrella." Use easy words to tell me what it is!',
        zhHint: '來玩個小遊戲！假設你忘了「umbrella（雨傘）」這個字，你會怎麼用簡單英文跟我描述它？',
        focusWords: ['figure out'],
        pronounce: {
          word: 'umbrella',
          tip: '重音在中間 BREL：um-BREL-uh，輕鬆唸就好'
        },
        chips: [
          'How do you say the thing for rain?',
          'It is something you hold when it rains.',
          'Wait, can you help me? It keeps my head dry.'
        ]
      },
      {
        reply: 'YES! Perfect! Even without the word, I understood 100%! That is the real secret to speaking English.',
        simpleExplain: 'You did it! I understood you! You do not need hard words to talk with people.',
        zhHint: '對！超棒！就算沒講出那個字我也 100% 聽懂了！這就是講英文真正的秘訣。',
        focusWords: ['make sense'],
        pronounce: {
          word: 'secret',
          tip: '重音在前面 SEE-krit，長音 ee 微笑拉開'
        },
        chips: [
          'That makes sense! I feel more confident now.',
          'Let me try one more word!',
          'Actually, I used to freeze when I forgot a word.'
        ]
      },
      {
        reply: 'Do not worry about freezing! Next time, just say "Sorry, can you explain it simply?" and keep going. You got this!',
        simpleExplain: 'It is OK to stop and think. Just ask me to speak simply. You can do it!',
        zhHint: '別擔心會當機！下次只要說「抱歉，可以簡單解釋嗎？」然後繼續講下去就好，你可以的！',
        focusWords: ['explain'],
        pronounce: {
          word: 'simpler',
          tip: '重音在前面 SIM-pler，不要忘記結尾的 r 輕捲'
        },
        chips: [
          'Sorry, can you explain it simply?',
          'Thank you, Ares! Let us keep in touch!',
          'I want to try another scenario.'
        ]
      }
    ]
  }
];
