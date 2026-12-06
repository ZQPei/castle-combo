// 《城堡嘉年华 · Castle Combo》 原版 78 张基础卡 + 12 张地牢扩展（Out of the Oubliette）完整数据
// 规则数据参考 Game Park (ISC)，原版素材仅供个人学习与非盈利本地娱乐使用。

export const SHIELDS = {
  1: { id: 1, key: "nobility", name: "贵族", color: "#8b5cf6", icon: "./assets/icons/shield-1.png", emoji: "👑" },
  2: { id: 2, key: "faith", name: "宗教", color: "#ec4899", icon: "./assets/icons/shield-2.png", emoji: "⚜️" },
  3: { id: 3, key: "scholarship", name: "学识", color: "#22c55e", icon: "./assets/icons/shield-3.png", emoji: "📜" },
  4: { id: 4, key: "military", name: "军队", color: "#ef4444", icon: "./assets/icons/shield-4.png", emoji: "⚔️" },
  5: { id: 5, key: "craft", name: "工匠", color: "#f97316", icon: "./assets/icons/shield-5.png", emoji: "⚒️" },
  6: { id: 6, key: "peasantry", name: "农民", color: "#eab308", icon: "./assets/icons/shield-6.png", emoji: "🌾" },
};

export const SHIELD_IDS = [1, 2, 3, 4, 5, 6];

export const DECK_BACKS = {
  castle: "./assets/backs/back-1.jpg",
  village: "./assets/backs/back-2.jpg",
};

export const ALL_CARDS = [
  {
    "id": 1,
    "deck": "castle",
    "expansion": "base",
    "name": "总管",
    "image": "./assets/cards/card-1.jpg",
    "cost": 0,
    "shields": [
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 5,
        "cardsLimit": 2
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 3
      }
    },
    "instantText": "从供应堆填满最多 2 个钱袋",
    "scoringText": "此卡钱袋内每枚金币（上限 3） +2 分"
  },
  {
    "id": 2,
    "deck": "castle",
    "expansion": "base",
    "name": "教宗",
    "image": "./assets/cards/card-2.jpg",
    "cost": 7,
    "shields": [
      2
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 3,
        "opponentsGain": 1
      }
    ],
    "scoring": {
      "score": 6,
      "condition": {
        "type": 3
      }
    },
    "instantText": "获得 3 钥匙；所有对手获得 1 钥匙",
    "scoringText": "六种徽章中每缺少一种 +6 分"
  },
  {
    "id": 3,
    "deck": "castle",
    "expansion": "base",
    "name": "随军牧师",
    "image": "./assets/cards/card-3.jpg",
    "cost": 5,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 10,
          "count": 1
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 8,
        "banner": 2
      }
    },
    "instantText": "每张恰有 1 个徽章的明牌，获得 1 金币",
    "scoringText": "每张村庄明牌 +2 分"
  },
  {
    "id": 4,
    "deck": "castle",
    "expansion": "base",
    "name": "红衣主教",
    "image": "./assets/cards/card-4.jpg",
    "cost": 4,
    "shields": [
      2
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 1
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 2,
        "line": true
      }
    },
    "instantText": "每张城堡明牌，获得 1 钥匙",
    "scoringText": "同行中每个宗教徽章 +3 分"
  },
  {
    "id": 5,
    "deck": "castle",
    "expansion": "base",
    "name": "圣殿骑士",
    "image": "./assets/cards/card-5.jpg",
    "cost": 5,
    "shields": [
      2,
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 20,
          "condition": {
            "type": 1,
            "shield": 2
          }
        }
      },
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 4
        }
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 7
      }
    },
    "instantText": "按相邻对手最高值：九宫格内每个宗教徽章，获得 1 金币；九宫格内每个军队徽章，获得 1 钥匙",
    "scoringText": "每把剩余钥匙 +1 分"
  },
  {
    "id": 6,
    "deck": "castle",
    "expansion": "base",
    "name": "掘墓人",
    "image": "./assets/cards/card-6.jpg",
    "cost": 4,
    "shields": [
      2,
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 3,
        "river": 2,
        "token": 3
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 8
      }
    },
    "instantText": "弃置村庄区 1 张牌，获得其原价等量金币",
    "scoringText": "此卡钱袋内每枚金币（上限 8） +2 分"
  },
  {
    "id": 7,
    "deck": "castle",
    "expansion": "base",
    "name": "炼金术士",
    "image": "./assets/cards/card-7.jpg",
    "cost": 6,
    "shields": [
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1,
        "village": 1
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 12
      }
    },
    "instantText": "城堡费用 -1，村庄费用 -1",
    "scoringText": "每张永久减费卡 +4 分"
  },
  {
    "id": 8,
    "deck": "castle",
    "expansion": "base",
    "name": "天文学家",
    "image": "./assets/cards/card-8.jpg",
    "cost": 5,
    "shields": [
      3,
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 8,
      "condition": {
        "type": 19,
        "position": [
          [
            true,
            false,
            false
          ],
          [
            true,
            false,
            false
          ],
          [
            true,
            false,
            false
          ]
        ]
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "若位于 左上/左中/左下 +8 分"
  },
  {
    "id": 9,
    "deck": "castle",
    "expansion": "base",
    "name": "朝圣者",
    "image": "./assets/cards/card-9.jpg",
    "cost": 6,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "village": 1
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 2,
        "line": true
      }
    },
    "instantText": "村庄费用 -1",
    "scoringText": "同行中每种不同徽章 +4 分"
  },
  {
    "id": 10,
    "deck": "castle",
    "expansion": "base",
    "name": "信徒",
    "image": "./assets/cards/card-10.jpg",
    "cost": 4,
    "shields": [
      2
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 18
        }
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 4,
        "shield": 5
      }
    },
    "instantText": "每个空位，获得 1 金币",
    "scoringText": "若没有工匠徽章 +10 分"
  },
  {
    "id": 11,
    "deck": "castle",
    "expansion": "base",
    "name": "修女",
    "image": "./assets/cards/card-11.jpg",
    "cost": 3,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 1
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 2,
        "column": true
      }
    },
    "instantText": "每张城堡明牌，获得 1 金币",
    "scoringText": "同列中每个宗教徽章 +3 分"
  },
  {
    "id": 12,
    "deck": "castle",
    "expansion": "base",
    "name": "建筑师",
    "image": "./assets/cards/card-12.jpg",
    "cost": 4,
    "shields": [
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "village": 1
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 2
      }
    },
    "instantText": "村庄费用 -1",
    "scoringText": "九宫格内每种不同徽章 +2 分"
  },
  {
    "id": 13,
    "deck": "castle",
    "expansion": "base",
    "name": "金匠",
    "image": "./assets/cards/card-13.jpg",
    "cost": 4,
    "shields": [
      3,
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 10,
          "count": 2
        }
      }
    ],
    "scoring": {
      "score": 6,
      "condition": {
        "type": 19,
        "position": [
          [
            true,
            false,
            false
          ],
          [
            true,
            false,
            false
          ],
          [
            true,
            false,
            false
          ]
        ]
      }
    },
    "instantText": "每张恰有 2 个徽章的明牌，获得 1 钥匙",
    "scoringText": "若位于 左上/左中/左下 +6 分"
  },
  {
    "id": 14,
    "deck": "castle",
    "expansion": "base",
    "name": "药剂师",
    "image": "./assets/cards/card-14.jpg",
    "cost": 3,
    "shields": [
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 3,
        "column": true
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "同列中每个学识徽章 +3 分"
  },
  {
    "id": 15,
    "deck": "castle",
    "expansion": "base",
    "name": "教授",
    "image": "./assets/cards/card-15.jpg",
    "cost": 4,
    "shields": [
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 2
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 3,
        "line": true
      }
    },
    "instantText": "九宫格内每种不同徽章，获得 1 金币",
    "scoringText": "同行中每个学识徽章 +3 分"
  },
  {
    "id": 16,
    "deck": "castle",
    "expansion": "base",
    "name": "军官",
    "image": "./assets/cards/card-16.jpg",
    "cost": 5,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 1
        }
      },
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 4
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 5,
        "shields": [
          1,
          4
        ]
      }
    },
    "instantText": "九宫格内每个贵族徽章，获得 1 金币；九宫格内每个军队徽章，获得 1 金币",
    "scoringText": "每对贵族＋军队徽章 +4 分"
  },
  {
    "id": 17,
    "deck": "castle",
    "expansion": "base",
    "name": "队长",
    "image": "./assets/cards/card-17.jpg",
    "cost": 5,
    "shields": [
      4,
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "village": 1
      }
    ],
    "scoring": {
      "score": 8,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            false,
            true
          ],
          [
            false,
            false,
            true
          ],
          [
            false,
            false,
            true
          ]
        ]
      }
    },
    "instantText": "村庄费用 -1",
    "scoringText": "若位于 右上/右中/右下 +8 分"
  },
  {
    "id": 18,
    "deck": "castle",
    "expansion": "base",
    "name": "法官",
    "image": "./assets/cards/card-18.jpg",
    "cost": 4,
    "shields": [
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 2
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 9,
        "banners": [
          1,
          2
        ]
      }
    },
    "instantText": "获得 2 钥匙",
    "scoringText": "每组城堡＋村庄明牌 +3 分"
  },
  {
    "id": 19,
    "deck": "castle",
    "expansion": "base",
    "name": "赞助人",
    "image": "./assets/cards/card-19.jpg",
    "cost": 7,
    "shields": [
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 0,
        "opponentsGain": 2
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 11,
        "cost": 5,
        "orGreater": true
      }
    },
    "instantText": "所有对手获得 2 金币",
    "scoringText": "每张原价 ≥5 的明牌 +5 分"
  },
  {
    "id": 20,
    "deck": "castle",
    "expansion": "base",
    "name": "行会会长",
    "image": "./assets/cards/card-20.jpg",
    "cost": 5,
    "shields": [
      5,
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 3,
        "river": 2,
        "token": 4
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            false,
            false
          ],
          [
            false,
            false,
            false
          ],
          [
            true,
            true,
            true
          ]
        ]
      }
    },
    "instantText": "弃置村庄区 1 张牌，获得其原价等量钥匙",
    "scoringText": "若位于 左下/下中/右下 +5 分"
  },
  {
    "id": 21,
    "deck": "castle",
    "expansion": "base",
    "name": "将军",
    "image": "./assets/cards/card-21.jpg",
    "cost": 7,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 2
        }
      }
    ],
    "scoring": {
      "score": 6,
      "condition": {
        "type": 6,
        "count": 3
      }
    },
    "instantText": "九宫格内每种不同徽章，获得 1 钥匙",
    "scoringText": "每凑齐 3 个同类徽章 +6 分"
  },
  {
    "id": 22,
    "deck": "castle",
    "expansion": "base",
    "name": "骑士",
    "image": "./assets/cards/card-22.jpg",
    "cost": 5,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 1
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 1,
        "line": true,
        "column": true
      }
    },
    "instantText": "每张城堡明牌，获得 1 金币",
    "scoringText": "同行或同列中每个贵族徽章 +3 分"
  },
  {
    "id": 23,
    "deck": "castle",
    "expansion": "base",
    "name": "哨兵",
    "image": "./assets/cards/card-23.jpg",
    "cost": 6,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 4
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 2,
        "column": true
      }
    },
    "instantText": "九宫格内每个军队徽章，获得 1 钥匙",
    "scoringText": "同列中每种不同徽章 +4 分"
  },
  {
    "id": 24,
    "deck": "castle",
    "expansion": "base",
    "name": "皇家卫兵",
    "image": "./assets/cards/card-24.jpg",
    "cost": 4,
    "shields": [
      1,
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "opponentsGain": 1
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 1,
        "column": true
      }
    },
    "instantText": "获得 1 钥匙；所有对手获得 1 钥匙",
    "scoringText": "同列中每个贵族徽章 +3 分"
  },
  {
    "id": 25,
    "deck": "castle",
    "expansion": "base",
    "name": "银行家",
    "image": "./assets/cards/card-25.jpg",
    "cost": 7,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 4,
        "effect1": {
          "type": 5,
          "gold": 2
        },
        "effect2": {
          "type": 2,
          "gain": 3
        }
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 16
      }
    },
    "instantText": "二选一：① 向所有钱袋各放入 2 枚金币；② 获得 3 钥匙",
    "scoringText": "所有钱袋内每枚金币 +1 分"
  },
  {
    "id": 26,
    "deck": "castle",
    "expansion": "base",
    "name": "典当商",
    "image": "./assets/cards/card-26.jpg",
    "cost": 4,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 11,
          "cost": 4
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 11,
        "cost": 4
      }
    },
    "instantText": "每张原价 =4 的明牌，获得 1 金币",
    "scoringText": "每张原价 =4 的明牌 +3 分"
  },
  {
    "id": 27,
    "deck": "castle",
    "expansion": "base",
    "name": "城堡女主人",
    "image": "./assets/cards/card-27.jpg",
    "cost": 2,
    "shields": [
      1,
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 2,
        "line": true
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "同行中每种不同徽章 +2 分"
  },
  {
    "id": 28,
    "deck": "castle",
    "expansion": "base",
    "name": "玻璃工匠",
    "image": "./assets/cards/card-28.jpg",
    "cost": 5,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 2
        }
      },
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 5
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 5,
        "shields": [
          2,
          5
        ]
      }
    },
    "instantText": "九宫格内每个宗教徽章，获得 1 金币；九宫格内每个工匠徽章，获得 1 金币",
    "scoringText": "每对宗教＋工匠徽章 +4 分"
  },
  {
    "id": 29,
    "deck": "castle",
    "expansion": "base",
    "name": "公主",
    "image": "./assets/cards/card-29.jpg",
    "cost": 3,
    "shields": [
      1
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 1,
        "line": true
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "同行中每个贵族徽章 +3 分"
  },
  {
    "id": 30,
    "deck": "castle",
    "expansion": "base",
    "name": "王子",
    "image": "./assets/cards/card-30.jpg",
    "cost": 6,
    "shields": [
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 1
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 1,
        "shield": 1,
        "line": true
      }
    },
    "instantText": "九宫格内每个贵族徽章，获得 1 金币",
    "scoringText": "同行中每个贵族徽章 +4 分"
  },
  {
    "id": 31,
    "deck": "castle",
    "expansion": "base",
    "name": "国王",
    "image": "./assets/cards/card-31.jpg",
    "cost": 6,
    "shields": [
      1,
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 0,
        "opponentsGain": 1
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 1,
        "shield": 1,
        "column": true
      }
    },
    "instantText": "所有对手获得 1 金币",
    "scoringText": "同列中每个贵族徽章 +4 分"
  },
  {
    "id": 32,
    "deck": "castle",
    "expansion": "base",
    "name": "王太后",
    "image": "./assets/cards/card-32.jpg",
    "cost": 3,
    "shields": [
      1,
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 5,
        "gold": 2
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 5
      }
    },
    "instantText": "向所有钱袋各放入 2 枚金币",
    "scoringText": "此卡钱袋内每枚金币（上限 5） +2 分"
  },
  {
    "id": 33,
    "deck": "castle",
    "expansion": "base",
    "name": "弄臣",
    "image": "./assets/cards/card-33.jpg",
    "cost": 3,
    "shields": [
      1
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 2,
        "condition": {
          "type": 1,
          "shield": 1
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 1,
        "shield": 1,
        "line": true,
        "column": true
      }
    },
    "instantText": "九宫格内每个贵族徽章，获得 2 金币",
    "scoringText": "同行或同列中每个贵族徽章 +2 分"
  },
  {
    "id": 34,
    "deck": "castle",
    "expansion": "base",
    "name": "宰相",
    "image": "./assets/cards/card-34.jpg",
    "cost": 6,
    "shields": [
      1,
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 3
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 8,
        "banner": 1
      }
    },
    "instantText": "九宫格内每个学识徽章，获得 1 钥匙",
    "scoringText": "每张城堡明牌 +2 分"
  },
  {
    "id": 35,
    "deck": "castle",
    "expansion": "base",
    "name": "男爵",
    "image": "./assets/cards/card-35.jpg",
    "cost": 3,
    "shields": [
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1,
        "village": 1
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 4,
        "shield": 6
      }
    },
    "instantText": "城堡费用 -1，村庄费用 -1",
    "scoringText": "若没有农民徽章 +10 分"
  },
  {
    "id": 36,
    "deck": "castle",
    "expansion": "base",
    "name": "王后",
    "image": "./assets/cards/card-36.jpg",
    "cost": 7,
    "shields": [
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 1
        }
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 5,
        "shields": [
          1,
          3,
          5
        ]
      }
    },
    "instantText": "九宫格内每个贵族徽章，获得 1 钥匙",
    "scoringText": "每对贵族＋学识＋工匠徽章 +10 分"
  },
  {
    "id": 37,
    "deck": "castle",
    "expansion": "base",
    "name": "公爵夫人",
    "image": "./assets/cards/card-37.jpg",
    "cost": 5,
    "shields": [
      1,
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 2
      }
    ],
    "scoring": {
      "score": 8,
      "condition": {
        "type": 19,
        "position": [
          [
            true,
            true,
            true
          ],
          [
            false,
            false,
            false
          ],
          [
            false,
            false,
            false
          ]
        ]
      }
    },
    "instantText": "获得 2 钥匙",
    "scoringText": "若位于 左上/上中/右上 +8 分"
  },
  {
    "id": 38,
    "deck": "castle",
    "expansion": "base",
    "name": "抄写员",
    "image": "./assets/cards/card-38.jpg",
    "cost": 4,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 2
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 3,
        "line": true,
        "column": true
      }
    },
    "instantText": "九宫格内每个宗教徽章，获得 1 金币",
    "scoringText": "同行或同列中每个学识徽章 +3 分"
  },
  {
    "id": 39,
    "deck": "castle",
    "expansion": "base",
    "name": "修道院长",
    "image": "./assets/cards/card-39.jpg",
    "cost": 5,
    "shields": [
      2,
      2
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 4
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 19,
        "position": [
          [
            true,
            true,
            true
          ],
          [
            false,
            false,
            false
          ],
          [
            false,
            false,
            false
          ]
        ]
      }
    },
    "instantText": "获得 4 钥匙",
    "scoringText": "若位于 左上/上中/右上 +5 分"
  },
  {
    "id": 50,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "铁面夫人",
    "image": "./assets/cards/card-50.jpg",
    "cost": 8,
    "shields": [
      1,
      2,
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 6,
        "bonus": {
          "type": 2,
          "gain": 2,
          "condition": {
            "type": 1,
            "shield": 5
          }
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 21
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列（弃牌中每个工匠 +2钥匙）",
    "scoringText": "明牌中每种不同原价 +3 分"
  },
  {
    "id": 51,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "谄媚者",
    "image": "./assets/cards/card-51.jpg",
    "cost": 7,
    "shields": [
      1
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 6
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 22
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列",
    "scoringText": "同行明牌原价总和 +1 分"
  },
  {
    "id": 52,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "密谋者",
    "image": "./assets/cards/card-52.jpg",
    "cost": 1,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 2,
        "condition": {
          "type": 1,
          "shield": 4
        }
      }
    ],
    "scoring": {
      "score": 8,
      "condition": {
        "type": 24
      }
    },
    "instantText": "九宫格内每个军队徽章，获得 2 金币",
    "scoringText": "若没有永久减费卡 +8 分"
  },
  {
    "id": 53,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "剧作家",
    "image": "./assets/cards/card-53.jpg",
    "cost": 3,
    "shields": [
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 1
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 10,
        "count": 1
      }
    },
    "instantText": "每张城堡明牌，获得 1 金币",
    "scoringText": "每张恰有 1 个徽章的明牌 +2 分"
  },
  {
    "id": 54,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "枢机助手",
    "image": "./assets/cards/card-54.jpg",
    "cost": 0,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 2,
        "condition": {
          "type": 1,
          "shield": 2
        }
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 27,
        "shield": 2
      }
    },
    "instantText": "九宫格内每个宗教徽章，获得 2 金币",
    "scoringText": "若同行至少有 1 个宗教 +5 分"
  },
  {
    "id": 55,
    "deck": "castle",
    "expansion": "oubliette",
    "name": "印刷匠",
    "image": "./assets/cards/card-55.jpg",
    "cost": 0,
    "shields": [
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 6,
        "bonus": {
          "type": 2,
          "gain": 3,
          "condition": {
            "type": 12
          }
        }
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 28,
        "shield": 3
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列（弃牌中每张减费卡 +3钥匙）",
    "scoringText": "若同列至少有 1 个学识 +5 分"
  },
  {
    "id": 100,
    "deck": "village",
    "expansion": "base",
    "name": "发明家",
    "image": "./assets/cards/card-100.jpg",
    "cost": 2,
    "shields": [
      3,
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 3
        }
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 8,
        "banner": 2
      }
    },
    "instantText": "九宫格内每个学识徽章，获得 1 金币",
    "scoringText": "每张村庄明牌 +1 分"
  },
  {
    "id": 101,
    "deck": "village",
    "expansion": "base",
    "name": "间谍",
    "image": "./assets/cards/card-101.jpg",
    "cost": 4,
    "shields": [
      3,
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 3
        }
      },
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 20,
          "condition": {
            "type": 1,
            "shield": 4
          }
        }
      }
    ],
    "scoring": {
      "score": 6,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            true,
            false
          ],
          [
            false,
            true,
            false
          ],
          [
            false,
            true,
            false
          ]
        ]
      }
    },
    "instantText": "九宫格内每个学识徽章，获得 1 金币；按相邻对手最高值：九宫格内每个军队徽章，获得 1 钥匙",
    "scoringText": "若位于 上中/正中/下中 +6 分"
  },
  {
    "id": 102,
    "deck": "village",
    "expansion": "base",
    "name": "教区牧师",
    "image": "./assets/cards/card-102.jpg",
    "cost": 0,
    "shields": [
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 2
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 5
      }
    },
    "instantText": "每张村庄明牌，获得 1 金币",
    "scoringText": "此卡钱袋内每枚金币（上限 5） +2 分"
  },
  {
    "id": 103,
    "deck": "village",
    "expansion": "base",
    "name": "奇迹康复者",
    "image": "./assets/cards/card-103.jpg",
    "cost": 2,
    "shields": [
      2,
      2
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 14
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 4
      }
    },
    "instantText": "每张钱袋卡，获得 1 钥匙",
    "scoringText": "此卡钱袋内每枚金币（上限 4） +2 分"
  },
  {
    "id": 104,
    "deck": "village",
    "expansion": "base",
    "name": "侍从",
    "image": "./assets/cards/card-104.jpg",
    "cost": 0,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1,
        "village": 1
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 1,
        "shield": 5,
        "line": true,
        "column": true
      }
    },
    "instantText": "城堡费用 -1，村庄费用 -1",
    "scoringText": "同行或同列中每个工匠徽章 +2 分"
  },
  {
    "id": 105,
    "deck": "village",
    "expansion": "base",
    "name": "哲学家",
    "image": "./assets/cards/card-105.jpg",
    "cost": 2,
    "shields": [
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 4,
        "shield": 4
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "若没有军队徽章 +10 分"
  },
  {
    "id": 106,
    "deck": "village",
    "expansion": "base",
    "name": "医生",
    "image": "./assets/cards/card-106.jpg",
    "cost": 5,
    "shields": [
      3
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 3
        }
      },
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 6
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 5,
        "shields": [
          3,
          6
        ]
      }
    },
    "instantText": "九宫格内每个学识徽章，获得 1 金币；九宫格内每个农民徽章，获得 1 金币",
    "scoringText": "每对学识＋农民徽章 +4 分"
  },
  {
    "id": 107,
    "deck": "village",
    "expansion": "base",
    "name": "刽子手",
    "image": "./assets/cards/card-107.jpg",
    "cost": 0,
    "shields": [
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 3,
        "river": 1,
        "token": 3
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 8,
        "banner": 1
      }
    },
    "instantText": "弃置城堡区 1 张牌，获得其原价等量金币",
    "scoringText": "每张城堡明牌 +1 分"
  },
  {
    "id": 108,
    "deck": "village",
    "expansion": "base",
    "name": "野蛮人",
    "image": "./assets/cards/card-108.jpg",
    "cost": 2,
    "shields": [
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 4,
        "effect1": {
          "type": 1,
          "gain": 1,
          "condition": {
            "type": 20,
            "condition": {
              "type": 1,
              "shield": 3
            }
          }
        },
        "effect2": {
          "type": 2,
          "gain": 2
        }
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 4,
        "shield": 3
      }
    },
    "instantText": "二选一：① 按相邻对手最高值：九宫格内每个学识徽章，获得 1 金币；② 获得 2 钥匙",
    "scoringText": "若没有学识徽章 +10 分"
  },
  {
    "id": 109,
    "deck": "village",
    "expansion": "base",
    "name": "民兵",
    "image": "./assets/cards/card-109.jpg",
    "cost": 2,
    "shields": [
      4
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 4,
        "effect1": {
          "type": 1,
          "gain": 1,
          "condition": {
            "type": 20,
            "condition": {
              "type": 1,
              "shield": 6
            }
          }
        },
        "effect2": {
          "type": 2,
          "gain": 2
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 4,
        "line": true
      }
    },
    "instantText": "二选一：① 按相邻对手最高值：九宫格内每个农民徽章，获得 1 金币；② 获得 2 钥匙",
    "scoringText": "同行中每个军队徽章 +3 分"
  },
  {
    "id": 110,
    "deck": "village",
    "expansion": "base",
    "name": "炮手",
    "image": "./assets/cards/card-110.jpg",
    "cost": 2,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 4,
        "effect1": {
          "type": 1,
          "gain": 1,
          "condition": {
            "type": 20,
            "condition": {
              "type": 1,
              "shield": 5
            }
          }
        },
        "effect2": {
          "type": 2,
          "gain": 2
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 4,
        "column": true
      }
    },
    "instantText": "二选一：① 按相邻对手最高值：九宫格内每个工匠徽章，获得 1 金币；② 获得 2 钥匙",
    "scoringText": "同列中每个军队徽章 +3 分"
  },
  {
    "id": 111,
    "deck": "village",
    "expansion": "base",
    "name": "石匠",
    "image": "./assets/cards/card-111.jpg",
    "cost": 3,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "village": 1
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 5,
        "column": true
      }
    },
    "instantText": "村庄费用 -1",
    "scoringText": "同列中每个工匠徽章 +3 分"
  },
  {
    "id": 112,
    "deck": "village",
    "expansion": "base",
    "name": "铁匠",
    "image": "./assets/cards/card-112.jpg",
    "cost": 5,
    "shields": [
      4,
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 4,
        "effect1": {
          "type": 1,
          "gain": 1,
          "condition": {
            "type": 20,
            "condition": {
              "type": 1,
              "shield": 1
            }
          }
        },
        "effect2": {
          "type": 2,
          "gain": 2
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 10,
        "count": 2
      }
    },
    "instantText": "二选一：① 按相邻对手最高值：九宫格内每个贵族徽章，获得 1 金币；② 获得 2 钥匙",
    "scoringText": "每张恰有 2 个徽章的明牌 +2 分"
  },
  {
    "id": 113,
    "deck": "village",
    "expansion": "base",
    "name": "武器大师",
    "image": "./assets/cards/card-113.jpg",
    "cost": 2,
    "shields": [
      4,
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 4
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 4
      }
    },
    "instantText": "九宫格内每个军队徽章，获得 1 金币",
    "scoringText": "此卡钱袋内每枚金币（上限 4） +2 分"
  },
  {
    "id": 114,
    "deck": "village",
    "expansion": "base",
    "name": "佣兵",
    "image": "./assets/cards/card-114.jpg",
    "cost": 6,
    "shields": [
      4,
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 2
        }
      }
    ],
    "scoring": {
      "score": 7,
      "condition": {
        "type": 5,
        "shields": [
          2,
          4,
          6
        ]
      }
    },
    "instantText": "九宫格内每种不同徽章，获得 1 金币",
    "scoringText": "每对宗教＋军队＋农民徽章 +7 分"
  },
  {
    "id": 115,
    "deck": "village",
    "expansion": "base",
    "name": "旅店老板",
    "image": "./assets/cards/card-115.jpg",
    "cost": 0,
    "shields": [
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 5,
        "gold": 2
      },
      {
        "type": 1,
        "gain": 0,
        "opponentsGain": 2
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 6
      }
    },
    "instantText": "向所有钱袋各放入 2 枚金币；所有对手获得 2 金币",
    "scoringText": "此卡钱袋内每枚金币（上限 6） +2 分"
  },
  {
    "id": 116,
    "deck": "village",
    "expansion": "base",
    "name": "雕刻家",
    "image": "./assets/cards/card-116.jpg",
    "cost": 3,
    "shields": [
      2,
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 2
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 7
      }
    },
    "instantText": "九宫格内每个宗教徽章，获得 1 钥匙",
    "scoringText": "此卡钱袋内每枚金币（上限 7） +2 分"
  },
  {
    "id": 117,
    "deck": "village",
    "expansion": "base",
    "name": "钟表匠",
    "image": "./assets/cards/card-117.jpg",
    "cost": 3,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 5
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 5,
        "line": true
      }
    },
    "instantText": "九宫格内每个工匠徽章，获得 1 金币",
    "scoringText": "同行中每个工匠徽章 +3 分"
  },
  {
    "id": 118,
    "deck": "village",
    "expansion": "base",
    "name": "香料商人",
    "image": "./assets/cards/card-118.jpg",
    "cost": 0,
    "shields": [
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 2,
        "condition": {
          "type": 1,
          "shield": 5
        }
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            false,
            false
          ],
          [
            true,
            true,
            true
          ],
          [
            false,
            false,
            false
          ]
        ]
      }
    },
    "instantText": "九宫格内每个工匠徽章，获得 2 金币",
    "scoringText": "若位于 左中/正中/右中 +5 分"
  },
  {
    "id": 119,
    "deck": "village",
    "expansion": "base",
    "name": "铠甲匠",
    "image": "./assets/cards/card-119.jpg",
    "cost": 3,
    "shields": [
      5
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1,
        "village": 1
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 4,
        "line": true,
        "column": true
      }
    },
    "instantText": "城堡费用 -1，村庄费用 -1",
    "scoringText": "同行或同列中每个军队徽章 +3 分"
  },
  {
    "id": 120,
    "deck": "village",
    "expansion": "base",
    "name": "陶工",
    "image": "./assets/cards/card-120.jpg",
    "cost": 2,
    "shields": [
      5,
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 5,
        "gold": 2
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 4
      }
    },
    "instantText": "向所有钱袋各放入 2 枚金币",
    "scoringText": "此卡钱袋内每枚金币（上限 4） +2 分"
  },
  {
    "id": 121,
    "deck": "village",
    "expansion": "base",
    "name": "农夫",
    "image": "./assets/cards/card-121.jpg",
    "cost": 5,
    "shields": [
      6,
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 6
        }
      }
    ],
    "scoring": {
      "score": 7,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            false,
            false
          ],
          [
            false,
            false,
            false
          ],
          [
            true,
            true,
            true
          ]
        ]
      }
    },
    "instantText": "九宫格内每个农民徽章，获得 1 钥匙",
    "scoringText": "若位于 左下/下中/右下 +7 分"
  },
  {
    "id": 122,
    "deck": "village",
    "expansion": "base",
    "name": "锁匠",
    "image": "./assets/cards/card-122.jpg",
    "cost": 4,
    "shields": [
      5,
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 5
        }
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 7
      }
    },
    "instantText": "九宫格内每个工匠徽章，获得 1 钥匙",
    "scoringText": "每把剩余钥匙 +1 分"
  },
  {
    "id": 123,
    "deck": "village",
    "expansion": "base",
    "name": "木匠",
    "image": "./assets/cards/card-123.jpg",
    "cost": 0,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 3
        }
      }
    ],
    "scoring": {
      "score": 8,
      "condition": {
        "type": 13
      }
    },
    "instantText": "六种徽章中每缺少一种，获得 1 钥匙",
    "scoringText": "若至少有 1 张暗置牌 +8 分"
  },
  {
    "id": 124,
    "deck": "village",
    "expansion": "base",
    "name": "女巫",
    "image": "./assets/cards/card-124.jpg",
    "cost": 4,
    "shields": [
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 6
        }
      },
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 20,
          "condition": {
            "type": 1,
            "shield": 2
          }
        }
      }
    ],
    "scoring": {
      "score": 9,
      "condition": {
        "type": 4,
        "shield": 2
      }
    },
    "instantText": "九宫格内每个农民徽章，获得 1 金币；按相邻对手最高值：九宫格内每个宗教徽章，获得 1 钥匙",
    "scoringText": "若没有宗教徽章 +9 分"
  },
  {
    "id": 125,
    "deck": "village",
    "expansion": "base",
    "name": "强盗",
    "image": "./assets/cards/card-125.jpg",
    "cost": 7,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 20,
          "condition": {
            "type": 8,
            "banner": 1
          }
        }
      }
    ],
    "scoring": {
      "score": 7,
      "condition": {
        "type": 9,
        "banners": [
          2,
          2,
          2
        ]
      }
    },
    "instantText": "按相邻对手最高值：每张城堡明牌，获得 1 钥匙",
    "scoringText": "每 3 张村庄明牌 +7 分"
  },
  {
    "id": 126,
    "deck": "village",
    "expansion": "base",
    "name": "伐木工",
    "image": "./assets/cards/card-126.jpg",
    "cost": 0,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 17
        }
      }
    ],
    "scoring": {
      "score": 5,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            false,
            true
          ],
          [
            false,
            false,
            true
          ],
          [
            false,
            false,
            true
          ]
        ]
      }
    },
    "instantText": "每个已放牌位置，获得 1 金币",
    "scoringText": "若位于 右上/右中/右下 +5 分"
  },
  {
    "id": 127,
    "deck": "village",
    "expansion": "base",
    "name": "僧侣",
    "image": "./assets/cards/card-127.jpg",
    "cost": 4,
    "shields": [
      2,
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 2
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 1,
        "shield": 6,
        "line": true,
        "column": true
      }
    },
    "instantText": "九宫格内每个宗教徽章，获得 1 钥匙",
    "scoringText": "同行或同列中每个农民徽章 +2 分"
  },
  {
    "id": 128,
    "deck": "village",
    "expansion": "base",
    "name": "乞丐",
    "image": "./assets/cards/card-128.jpg",
    "cost": 0,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 17
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 1,
        "shield": 2,
        "line": true,
        "column": true
      }
    },
    "instantText": "每个已放牌位置，获得 1 金币",
    "scoringText": "同行或同列中每个宗教徽章 +2 分"
  },
  {
    "id": 129,
    "deck": "village",
    "expansion": "base",
    "name": "马童",
    "image": "./assets/cards/card-129.jpg",
    "cost": 4,
    "shields": [
      6,
      1
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 1
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 6,
        "column": true
      }
    },
    "instantText": "九宫格内每个贵族徽章，获得 1 钥匙",
    "scoringText": "同列中每个农民徽章 +3 分"
  },
  {
    "id": 130,
    "deck": "village",
    "expansion": "base",
    "name": "酿酒师",
    "image": "./assets/cards/card-130.jpg",
    "cost": 2,
    "shields": [
      3,
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 2
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 2,
        "column": true
      }
    },
    "instantText": "每张村庄明牌，获得 1 金币",
    "scoringText": "同列中每种不同徽章 +2 分"
  },
  {
    "id": 131,
    "deck": "village",
    "expansion": "base",
    "name": "牧羊人",
    "image": "./assets/cards/card-131.jpg",
    "cost": 5,
    "shields": [
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 18
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 1,
        "shield": 6,
        "line": true
      }
    },
    "instantText": "每个空位，获得 1 金币",
    "scoringText": "同行中每个农民徽章 +3 分"
  },
  {
    "id": 132,
    "deck": "village",
    "expansion": "base",
    "name": "篡位者",
    "image": "./assets/cards/card-132.jpg",
    "cost": 5,
    "shields": [
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 10,
          "count": 1
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 8,
        "banner": 1
      }
    },
    "instantText": "每张恰有 1 个徽章的明牌，获得 1 钥匙",
    "scoringText": "每张城堡明牌 +2 分"
  },
  {
    "id": 133,
    "deck": "village",
    "expansion": "base",
    "name": "旅人",
    "image": "./assets/cards/card-133.jpg",
    "cost": 0,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 3,
        "condition": {
          "type": 11,
          "cost": 0
        }
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 11,
        "cost": 0
      }
    },
    "instantText": "每张原价 =0 的明牌，获得 3 金币",
    "scoringText": "每张原价 =0 的明牌 +2 分"
  },
  {
    "id": 134,
    "deck": "village",
    "expansion": "base",
    "name": "农场工人",
    "image": "./assets/cards/card-134.jpg",
    "cost": 0,
    "shields": [
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 0,
        "village": 1
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 5
      }
    },
    "instantText": "村庄费用 -1",
    "scoringText": "此卡钱袋内每枚金币（上限 5） +2 分"
  },
  {
    "id": 135,
    "deck": "village",
    "expansion": "base",
    "name": "革命者",
    "image": "./assets/cards/card-135.jpg",
    "cost": 4,
    "shields": [
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 2
        }
      }
    ],
    "scoring": {
      "score": 9,
      "condition": {
        "type": 4,
        "shield": 1
      }
    },
    "instantText": "每张村庄明牌，获得 1 钥匙",
    "scoringText": "若没有贵族徽章 +9 分"
  },
  {
    "id": 136,
    "deck": "village",
    "expansion": "base",
    "name": "渔夫",
    "image": "./assets/cards/card-136.jpg",
    "cost": 2,
    "shields": [
      6,
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 0,
        "castle": 1
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 19,
        "position": [
          [
            true,
            false,
            true
          ],
          [
            false,
            false,
            false
          ],
          [
            true,
            false,
            true
          ]
        ]
      }
    },
    "instantText": "城堡费用 -1",
    "scoringText": "若位于 左上/右上/左下/右下 +4 分"
  },
  {
    "id": 137,
    "deck": "village",
    "expansion": "base",
    "name": "面包师",
    "image": "./assets/cards/card-137.jpg",
    "cost": 0,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 1,
          "shield": 6
        }
      },
      {
        "type": 2,
        "gain": 1,
        "condition": {
          "type": 8,
          "banner": 2
        }
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 19,
        "position": [
          [
            false,
            true,
            false
          ],
          [
            true,
            false,
            true
          ],
          [
            false,
            true,
            false
          ]
        ]
      }
    },
    "instantText": "九宫格内每个农民徽章，获得 1 金币；每张村庄明牌，获得 1 钥匙",
    "scoringText": "若位于 上中/左中/右中/下中 +3 分"
  },
  {
    "id": 138,
    "deck": "village",
    "expansion": "base",
    "name": "养蜂人",
    "image": "./assets/cards/card-138.jpg",
    "cost": 2,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 5,
        "gold": 2
      }
    ],
    "scoring": {
      "score": 2,
      "condition": {
        "type": 15,
        "limit": 9
      }
    },
    "instantText": "向所有钱袋各放入 2 枚金币",
    "scoringText": "此卡钱袋内每枚金币（上限 9） +2 分"
  },
  {
    "id": 150,
    "deck": "village",
    "expansion": "oubliette",
    "name": "乞丐王",
    "image": "./assets/cards/card-150.jpg",
    "cost": 5,
    "shields": [
      4,
      5,
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 6,
        "bonus": {
          "type": 2,
          "gain": 2,
          "condition": {
            "type": 1,
            "shield": 3
          }
        }
      }
    ],
    "scoring": {
      "score": 12,
      "condition": {
        "type": 26
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列（弃牌中每个学识 +2钥匙）",
    "scoringText": "若没有暗置牌 +12 分"
  },
  {
    "id": 151,
    "deck": "village",
    "expansion": "oubliette",
    "name": "赝品画师",
    "image": "./assets/cards/card-151.jpg",
    "cost": 4,
    "shields": [
      3
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 7
      }
    ],
    "scoring": {
      "score": 7,
      "condition": {
        "type": 27,
        "shield": 4
      }
    },
    "instantText": "【地牢锁】重用相邻 1 张明牌的即时能力",
    "scoringText": "若同行至少有 1 个军队 +7 分"
  },
  {
    "id": 152,
    "deck": "village",
    "expansion": "oubliette",
    "name": "扒手",
    "image": "./assets/cards/card-152.jpg",
    "cost": 3,
    "shields": [
      4
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 6,
        "bonus": {
          "type": 2,
          "gain": 3,
          "condition": {
            "type": 14
          }
        }
      }
    ],
    "scoring": {
      "score": 10,
      "condition": {
        "type": 25
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列（弃牌中每张钱袋卡 +3钥匙）",
    "scoringText": "若没有钱袋卡 +10 分"
  },
  {
    "id": 153,
    "deck": "village",
    "expansion": "oubliette",
    "name": "小贩",
    "image": "./assets/cards/card-153.jpg",
    "cost": 7,
    "shields": [
      5
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 6
      }
    ],
    "scoring": {
      "score": 1,
      "condition": {
        "type": 23
      }
    },
    "instantText": "【地牢锁】弃置并刷新任一展示列",
    "scoringText": "同列明牌原价总和 +1 分"
  },
  {
    "id": 154,
    "deck": "village",
    "expansion": "oubliette",
    "name": "盗贼王子",
    "image": "./assets/cards/card-154.jpg",
    "cost": 4,
    "shields": [
      6
    ],
    "moveMessenger": false,
    "effects": [
      {
        "type": 1,
        "gain": 1,
        "condition": {
          "type": 20,
          "condition": {
            "type": 8,
            "banner": 1
          }
        }
      }
    ],
    "scoring": {
      "score": 4,
      "condition": {
        "type": 29
      }
    },
    "instantText": "按相邻对手最高值：每张城堡明牌，获得 1 金币",
    "scoringText": "每张地牢扩展锁牌 +4 分"
  },
  {
    "id": 155,
    "deck": "village",
    "expansion": "oubliette",
    "name": "占卜师",
    "image": "./assets/cards/card-155.jpg",
    "cost": 1,
    "shields": [
      6,
      6
    ],
    "moveMessenger": true,
    "effects": [
      {
        "type": 7
      }
    ],
    "scoring": {
      "score": 3,
      "condition": {
        "type": 28,
        "shield": 1
      }
    },
    "instantText": "【地牢锁】重用相邻 1 张明牌的即时能力",
    "scoringText": "若同列至少有 1 个贵族 +3 分"
  }
];

export const BASE_CASTLE_CARDS = ALL_CARDS.filter((c) => c.deck === "castle" && c.expansion === "base");
export const BASE_VILLAGE_CARDS = ALL_CARDS.filter((c) => c.deck === "village" && c.expansion === "base");
export const OUBLIETTE_CASTLE_CARDS = ALL_CARDS.filter((c) => c.deck === "castle" && c.expansion === "oubliette");
export const OUBLIETTE_VILLAGE_CARDS = ALL_CARDS.filter((c) => c.deck === "village" && c.expansion === "oubliette");
export const CARD_BY_ID = Object.fromEntries(ALL_CARDS.map((c) => [c.id, c]));
