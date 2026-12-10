/* ============================================================
   아르카나 사가 — 게임 데이터 사전 (1)
   던전 · 스테이지 · 소재 · 상점 · 공지 등
   형식 { "한국어": ["English", "日本語", "中文"] }
   ============================================================ */
window.TXT_DATA = Object.assign({}, window.TXT_DATA, {
  /* ---------- 스킬 분류 ---------- */
  "브레스": ["Breath", "ブレス", "吐息"],
  "더블 변환": ["Double Convert", "ダブル変換", "双重转换"],
  "인핸스": ["Enhance", "エンハンス", "强化"],
  "수호": ["Guard", "守護", "守护"],
  "위압": ["Intimidate", "威圧", "威压"],

  /* ---------- 던전 ---------- */
  "화염 신전": ["Fire Temple", "火炎神殿", "火焰神殿"],
  "고목의 성소": ["Sanctuary of the Old Tree", "古木の聖所", "古木圣所"],
  "빙결 심연": ["Frozen Abyss", "氷結の深淵", "冰结深渊"],
  "망각의 왕좌": ["Throne of Oblivion", "忘却の玉座", "遗忘王座"],
  "천공의 성역": ["Sky Sanctuary", "天空の聖域", "天空圣域"],
  "용암 회랑": ["Lava Corridor", "溶岩回廊", "熔岩回廊"],
  "수정 궁전": ["Crystal Palace", "水晶宮殿", "水晶宫殿"],
  "고대 수림": ["Ancient Forest", "古代樹林", "古代森林"],
  "성화 대성당": ["Cathedral of Sacred Flame", "聖火大聖堂", "圣火大教堂"],
  "그림자 성채": ["Shadow Citadel", "影の城塞", "暗影城堡"],
  "화룡의 둥지": ["Fire Dragon's Nest", "火竜の巣", "火龙之巢"],
  "빙해 왕국": ["Frozen Sea Kingdom", "氷海王国", "冰海王国"],
  "세계수 정원": ["World Tree Garden", "世界樹の庭園", "世界树庭院"],
  "천상 회랑": ["Celestial Corridor", "天上回廊", "天上回廊"],
  "종말의 탑": ["Tower of the End", "終末の塔", "终末之塔"],
  "강림의 시련": ["Trial of Descent", "降臨の試練", "降临试炼"],
  "극한의 시련": ["Trial of Extremes", "極限の試練", "极限试炼"],
  "초지옥": ["Beyond Hell", "超地獄", "超地狱"],
  "무한 회랑": ["Infinite Corridor", "無限回廊", "无限回廊"],
  "강화 소재 던전": ["Enhance Material Dungeon", "強化素材ダンジョン", "强化素材副本"],
  "진화 소재 던전": ["Evolution Material Dungeon", "進化素材ダンジョン", "进化素材副本"],
  "리틀 드래곤 대량 발생": ["Little Dragon Outbreak", "リトルドラゴン大量発生", "幼龙大量出现"],

  "무너진 화염 신전. 용암이 흐르는 제단에서 폭룡이 깨어난다.": [
    "A ruined fire temple. The raging dragon wakes on an altar of flowing lava.",
    "崩れた火炎神殿。溶岩の流れる祭壇で暴竜が目を覚ます。",
    "崩塌的火焰神殿。暴龙在熔岩流淌的祭坛上苏醒。"
  ],
  "세계수의 뿌리가 뻗은 옛 성소. 이끼와 룬이 잠든 제단이 열린다.": [
    "An old sanctuary where the World Tree's roots spread. A moss-covered altar of sleeping runes opens.",
    "世界樹の根が伸びる古の聖所。苔とルーンが眠る祭壇が開く。",
    "世界树之根蔓延的古老圣所。长满苔藓与符文的祭坛开启。"
  ],
  "수정으로 굳은 성당 아래. 얼음 바다에서 거대한 그림자가 솟는다.": [
    "Beneath a cathedral frozen into crystal, a vast shadow rises from the ice sea.",
    "水晶に固まった聖堂の下。氷の海から巨大な影が浮かび上がる。",
    "在水晶凝固的教堂之下，巨大的身影从冰海升起。"
  ],
  "보랏빛 성당의 끝, 흑요석 왕좌에 앉은 마왕이 검을 뽑아 든다.": [
    "At the end of a violet cathedral, the demon king on an obsidian throne draws his sword.",
    "紫の聖堂の果て、黒曜の玉座に座す魔王が剣を抜く。",
    "在紫色教堂的尽头，坐在黑曜王座上的魔王拔出了剑。"
  ],
  "구름 위 부서진 성역. 빛의 심판자가 창을 겨눈다.": [
    "A shattered sanctuary above the clouds. The judge of light levels a spear.",
    "雲の上の砕けた聖域。光の審判者が槍を構える。",
    "云端破碎的圣域。光之审判者举起了长枪。"
  ],
  "식어 가는 화산 아래, 용암이 흐르는 군용 회랑. 붉은 갑주가 길을 막는다.": [
    "Beneath a cooling volcano, a military corridor of flowing lava. Crimson armor blocks the way.",
    "冷えゆく火山の下、溶岩が流れる軍用回廊。赤い甲冑が道を阻む。",
    "在渐冷的火山之下，熔岩流淌的军用回廊。赤红甲胄拦住了去路。"
  ],
  "바다 밑에서 솟은 수정 궁전. 모든 소리가 얼어붙은 복도가 이어진다.": [
    "A crystal palace risen from the seabed. Hallways where every sound has frozen over.",
    "海底から浮かんだ水晶宮殿。すべての音が凍りついた廊下が続く。",
    "从海底升起的水晶宫殿。一切声音都被冻结的走廊延续着。"
  ],
  "천 년을 자란 수림의 심장. 뿌리가 성벽처럼 솟아 있다.": [
    "The heart of a forest grown for a thousand years, its roots rising like ramparts.",
    "千年を生きた樹林の心臓。根が城壁のようにそびえる。",
    "生长千年的森林之心，树根如城墙般耸立。"
  ],
  "꺼지지 않는 성화가 타는 대성당. 성가 소리가 적의 심장을 벼린다.": [
    "A cathedral where an undying sacred flame burns. Hymns sharpen the enemies' hearts.",
    "消えない聖火が燃える大聖堂。聖歌が敵の心を研ぎ澄ます。",
    "不灭圣火燃烧的大教堂。圣歌磨砺着敌人的心。"
  ],
  "빛이 닿지 않는 성채. 이름을 잃은 자들이 복도에 늘어서 있다.": [
    "A citadel untouched by light. The nameless line the halls.",
    "光の届かない城塞。名を失った者が廊下に並ぶ。",
    "光无法触及的城堡。失去名字的人们排满走廊。"
  ],
  "두 개의 목을 가진 화룡이 잠든 둥지. 알 껍질이 산처럼 쌓여 있다.": [
    "The nest where a two-necked fire dragon sleeps, eggshells piled like mountains.",
    "二つの首を持つ火竜が眠る巣。卵の殻が山のように積もっている。",
    "双头火龙沉睡的巢穴。蛋壳堆积如山。"
  ],
  "얼어붙은 바다 위에 세워진 왕국. 파도가 유리처럼 서 있다.": [
    "A kingdom built on a frozen sea, its waves standing like glass.",
    "凍てつく海の上に建つ王国。波がガラスのように立っている。",
    "建在冰海之上的王国。波涛如玻璃般凝固。"
  ],
  "세계수의 가지가 하늘을 덮는 정원. 잎 하나마다 생명이 깃들어 있다.": [
    "A garden where the World Tree's branches cover the sky, life dwelling in every leaf.",
    "世界樹の枝が空を覆う庭園。一枚一枚の葉に命が宿る。",
    "世界树枝叶遮蔽天空的庭院。每一片叶子都寄宿着生命。"
  ],
  "구름 위로 뻗은 백금 회랑. 심판의 빛이 그림자 하나도 남기지 않는다.": [
    "A platinum corridor reaching above the clouds, where the light of judgment leaves no shadow.",
    "雲の上へ伸びる白金の回廊。審判の光が影を一つも残さない。",
    "延伸至云端之上的白金回廊。审判之光不留下任何阴影。"
  ],
  "끝을 세는 탑. 층마다 세계의 마지막 장면이 걸려 있다.": [
    "A tower that counts the end. Each floor holds a final scene of a world.",
    "終わりを数える塔。階ごとに世界の最後の場面が掛かっている。",
    "计算终结的高塔。每层都悬挂着世界的最后场景。"
  ],
  "하늘에서 내려온 시련. 적 DEF 3배 · 보스 선제공격 · 매 턴 광폭화와 자가 회복.": [
    "A trial sent from the heavens. Enemies 3× DEF · bosses strike first · enrage and self-heal each turn.",
    "空から下された試練。敵DEF3倍・ボス先制攻撃・毎ターン狂暴化と自己回復。",
    "从天而降的试炼。敌人防御 3 倍 · 首领先制攻击 · 每回合狂暴与自我恢复。"
  ],
  "얼음과 불이 함께 타오르는 시련. 적 DEF 3.2배 · 3웨이브 · 광폭화 15%.": [
    "A trial where ice and fire burn together. Enemies 3.2× DEF · 3 waves · 15% enrage.",
    "氷と火がともに燃える試練。敵DEF3.2倍・3ウェーブ・狂暴化15%。",
    "冰与火同燃的试炼。敌人防御 3.2 倍 · 3 波 · 狂暴 15%。"
  ],
  "불꽃이 세계를 태우는 지옥. 적 DEF 3.6배 · 광폭화 18% · 보스 HP 회복.": [
    "A hell where flame consumes the world. Enemies 3.6× DEF · 18% enrage · boss HP recovery.",
    "炎が世界を焦がす地獄。敵DEF3.6倍・狂暴化18%・ボスHP回復。",
    "火焰焚尽世界的地狱。敌人防御 3.6 倍 · 狂暴 18% · 首领 HP 恢复。"
  ],
  "끝나지 않는 회랑. 적 DEF 4배 · 광폭화 20% · 최고 등급 보상.": [
    "An endless corridor. Enemies 4× DEF · 20% enrage · top-tier rewards.",
    "終わらない回廊。敵DEF4倍・狂暴化20%・最高級報酬。",
    "无尽的回廊。敌人防御 4 倍 · 狂暴 20% · 最高级奖励。"
  ],
  "성광 무리가 몰려오는 강화 전용 던전. 파워업 합성 재료를 대량으로 얻습니다.": [
    "An enhance-only dungeon swarming with holy light. Earn power-up materials in bulk.",
    "聖光の群れが押し寄せる強化専用ダンジョン。パワーアップ素材を大量に獲得できます。",
    "圣光群涌的强化专用副本。可大量获得强化素材。"
  ],
  "진화 룬·정령석·드래곤 시드가 순환 드랍되는 진화 전용 던전.": [
    "An evolution-only dungeon where runes, spirit stones and dragon seeds rotate as drops.",
    "進化ルーン・精霊石・ドラゴンシードが順にドロップする進化専用ダンジョン。",
    "进化符文、精灵石、龙之种轮换掉落的进化专用副本。"
  ],
  "리틀 드래곤 5속성이 높은 확률로 등장하는 진화 재료 캐릭터 던전.": [
    "A dungeon where all five Little Dragons appear at high rates — evolution fodder.",
    "5属性のリトルドラゴンが高確率で登場する進化素材キャラのダンジョン。",
    "五属性幼龙高概率出现的进化素材角色副本。"
  ],

  /* ---------- 보스 ---------- */
  "이그니스": ["Ignis", "イグニス", "伊格尼斯"],
  "아르젠타": ["Argentha", "アルジェンタ", "阿真塔"],
  "레비아탄": ["Leviathan", "リヴァイアサン", "利维坦"],
  "발자로크": ["Valzarok", "ヴァルザロク", "瓦尔扎洛克"],
  "아우렐": ["Aurel", "アウレル", "奥雷尔"],
  "카르곤": ["Kargon", "カルゴン", "卡尔贡"],
  "셀레스트": ["Celest", "セレスト", "塞莱斯特"],
  "실바누스": ["Silvanus", "シルヴァヌス", "希尔瓦努斯"],
  "루미나엘": ["Luminiel", "ルミナエル", "露米娜艾尔"],
  "자하르크": ["Zahark", "ザハルク", "扎哈克"],
  "베르미온": ["Vermion", "ヴェルミオン", "维尔米昂"],
  "글라시엘": ["Glaciel", "グラシエル", "格拉希尔"],
  "유그드라": ["Yggdra", "ユグドラ", "尤格德拉"],
  "세라피엘": ["Seraphiel", "セラフィエル", "塞拉菲尔"],
  "아포칼": ["Apocal", "アポカル", "阿波卡尔"],
  "아르케": ["Arche", "アルケー", "阿尔凯"],
  "제르가": ["Zerga", "ゼルガ", "泽尔加"],
  "벨제론": ["Belzeron", "ベルゼロン", "贝尔泽隆"],
  "아이온": ["Aion", "アイオン", "艾翁"],
  "리틀 드래곤 대장": ["Little Dragon Captain", "リトルドラゴン隊長", "幼龙队长"],

  "타오르는 폭룡": ["Raging Flame Dragon", "燃え盛る暴竜", "燃烧的暴龙"],
  "고목의 여왕": ["Queen of the Old Tree", "古木の女王", "古木女王"],
  "얼어붙은 바다뱀": ["Frozen Sea Serpent", "凍てつく海蛇", "冰封海蛇"],
  "심연의 마왕": ["Demon King of the Abyss", "深淵の魔王", "深渊魔王"],
  "심판의 대천사": ["Archangel of Judgment", "審判の大天使", "审判大天使"],
  "용암의 폭군": ["Lava Tyrant", "溶岩の暴君", "熔岩暴君"],
  "수정의 여왕": ["Crystal Queen", "水晶の女王", "水晶女王"],
  "고대수의 군주": ["Lord of the Ancient Tree", "古代樹の君主", "古树君主"],
  "성화의 대주교": ["High Priest of Sacred Flame", "聖火の大司教", "圣火大主教"],
  "성채의 지배자": ["Ruler of the Citadel", "城塞の支配者", "城堡统治者"],
  "홍염의 화룡": ["Crimson Flame Dragon", "紅炎の火竜", "红炎火龙"],
  "빙해의 군왕": ["Frozen Sea Sovereign", "氷海の君王", "冰海君王"],
  "세계수의 수호자": ["Guardian of the World Tree", "世界樹の守護者", "世界树守护者"],
  "천상의 집행관": ["Celestial Executor", "天上の執行官", "天上执行官"],
  "종말의 군주": ["Lord of the End", "終末の君主", "终末君主"],
  "강림자": ["The Descended", "降臨者", "降临者"],
  "극한룡": ["Dragon of Extremes", "極限竜", "极限龙"],
  "초지옥왕": ["King of Beyond Hell", "超地獄王", "超地狱王"],
  "무한의 주시자": ["Watcher of Infinity", "無限の監視者", "无限注视者"],
  "무리의 대장": ["Pack Leader", "群れの隊長", "群体首领"],

  /* ---------- 스테이지 ---------- */
  "불꽃 회랑": ["Corridor of Flames", "炎の回廊", "火焰回廊"],
  "용암 제단": ["Lava Altar", "溶岩の祭壇", "熔岩祭坛"],
  "홍련의 성화당": ["Hall of Crimson Flame", "紅蓮の聖火堂", "红莲圣火堂"],
  "정염의 심부": ["Heart of Pure Flame", "浄炎の深部", "净炎深处"],
  "이그니스의 옥좌": ["Ignis's Throne", "イグニスの玉座", "伊格尼斯王座"],
  "이끼 낀 수로": ["Mossy Channel", "苔むす水路", "生苔水道"],
  "고목의 성전": ["Temple of the Old Tree", "古木の聖殿", "古木圣殿"],
  "가시덤불 미궁": ["Thorn Maze", "茨の迷宮", "荆棘迷宫"],
  "세계수의 뿌리": ["Roots of the World Tree", "世界樹の根", "世界树之根"],
  "아르젠타의 제단": ["Argentha's Altar", "アルジェンタの祭壇", "阿真塔祭坛"],
  "얼어붙은 회랑": ["Frozen Corridor", "凍てつく回廊", "冰封回廊"],
  "수정 성당": ["Crystal Chapel", "水晶聖堂", "水晶教堂"],
  "심해의 제단": ["Altar of the Deep", "深海の祭壇", "深海祭坛"],
  "빙하의 균열": ["Glacier Rift", "氷河の亀裂", "冰川裂隙"],
  "레비아탄의 수몰궁": ["Leviathan's Sunken Palace", "レヴィアタンの水没宮", "利维坦沉宫"],
  "잊힌 회랑": ["Forgotten Corridor", "忘れられた回廊", "遗忘回廊"],
  "흑요석 예배당": ["Obsidian Chapel", "黒曜の礼拝堂", "黑曜礼拜堂"],
  "그림자 서고": ["Shadow Archive", "影の書庫", "暗影书库"],
  "망각의 계단": ["Stairs of Oblivion", "忘却の階段", "遗忘阶梯"],
  "발자로크의 왕좌": ["Valzarok's Throne", "ヴァルザロクの玉座", "瓦尔扎洛克王座"],
  "구름다리": ["Cloud Bridge", "雲の橋", "云桥"],
  "부서진 성가대": ["Broken Choir", "砕けた聖歌隊", "破碎唱诗班"],
  "천공의 성문": ["Sky Gate", "天空の城門", "天空城门"],
  "심판의 광휘": ["Radiance of Judgment", "審判の光輝", "审判光辉"],
  "아우렐의 옥좌": ["Aurel's Throne", "アウレルの玉座", "奥雷尔王座"],
  "잿불 통로": ["Ember Passage", "燻ぶる火の通路", "余烬通道"],
  "용암 낙수": ["Lava Falls", "溶岩の滝", "熔岩瀑布"],
  "홍련 검문소": ["Crimson Checkpoint", "紅蓮の関所", "红莲关卡"],
  "심열의 다리": ["Bridge of Deep Heat", "深熱の橋", "深热之桥"],
  "카르곤의 화덕": ["Kargon's Furnace", "カルゴンの炉", "卡尔贡熔炉"],
  "수정 현관": ["Crystal Foyer", "水晶の玄関", "水晶前厅"],
  "푸른 예배당": ["Azure Chapel", "蒼の礼拝堂", "苍蓝礼拜堂"],
  "빙벽 회랑": ["Ice Wall Corridor", "氷壁の回廊", "冰壁回廊"],
  "파도의 옥좌": ["Throne of Waves", "波濤の玉座", "波涛王座"],
  "셀레스트의 수정궁": ["Celest's Crystal Palace", "セレストの水晶宮", "塞莱斯特水晶宫"],
  "이끼 성문": ["Mossy Gate", "苔の城門", "苔藓城门"],
  "고목의 다리": ["Old Tree Bridge", "古木の橋", "古木之桥"],
  "가시 덩굴길": ["Thornvine Path", "茨の道", "荆棘之路"],
  "정령의 샘": ["Spirit Spring", "精霊の泉", "精灵之泉"],
  "실바누스의 근원": ["Silvanus's Source", "シルヴァヌスの源", "希尔瓦努斯之源"],
  "성화의 문": ["Gate of Sacred Flame", "聖火の門", "圣火之门"],
  "백은 회랑": ["Silver Corridor", "白銀の回廊", "白银回廊"],
  "찬가의 성전": ["Temple of Hymns", "讃歌の聖殿", "赞美圣殿"],
  "심판의 제단": ["Altar of Judgment", "審判の祭壇", "审判祭坛"],
  "루미나엘의 성좌": ["Luminiel's Constellation", "ルミナエルの星座", "露米娜艾尔星座"],
  "그림자 성문": ["Shadow Gate", "影の城門", "暗影城门"],
  "흑철 회랑": ["Black Iron Corridor", "黒鉄の回廊", "黑铁回廊"],
  "망각의 감옥": ["Prison of Oblivion", "忘却の監獄", "遗忘牢狱"],
  "무명의 계단": ["Nameless Stairs", "無名の階段", "无名阶梯"],
  "자하르크의 옥좌": ["Zahark's Throne", "ザハルクの玉座", "扎哈克王座"],
  "알의 회랑": ["Corridor of Eggs", "卵の回廊", "龙蛋回廊"],
  "불의 계곡": ["Valley of Fire", "火の谷", "火之谷"],
  "용의 뼈마당": ["Dragon Bone Yard", "竜の骨場", "龙骨之地"],
  "심홍의 둥지": ["Crimson Nest", "深紅の巣", "深红之巢"],
  "베르미온의 보금자리": ["Vermion's Roost", "ヴェルミオンの巣", "维尔米昂巢穴"],
  "빙해 항구": ["Frozen Harbor", "氷海の港", "冰海港口"],
  "결빙된 왕좌": ["Frozen Throne", "凍結した玉座", "冰封王座"],
  "서리 법정": ["Frost Tribunal", "霜の法廷", "霜之法庭"],
  "심빙의 회랑": ["Deep Ice Corridor", "深氷の回廊", "深冰回廊"],
  "글라시엘의 빙궁": ["Glaciel's Ice Palace", "グラシエルの氷宮", "格拉希尔冰宫"],
  "새싹 정원": ["Sprout Garden", "若葉の庭", "新芽庭院"],
  "뿌리 미로": ["Root Labyrinth", "根の迷路", "根之迷宫"],
  "정령의 뜰": ["Spirit Courtyard", "精霊の中庭", "精灵庭院"],
  "천년의 가지": ["Millennial Branch", "千年の枝", "千年之枝"],
  "유그드라의 수관": ["Yggdra's Crown", "ユグドラの樹冠", "尤格德拉树冠"],
  "구름 계단": ["Cloud Stairs", "雲の階段", "云之阶梯"],
  "성광의 회랑": ["Corridor of Holy Light", "聖光の回廊", "圣光回廊"],
  "집행의 문": ["Gate of Execution", "執行の門", "执行之门"],
  "백금의 성좌": ["Platinum Constellation", "白金の星座", "白金星座"],
  "세라피엘의 옥좌": ["Seraphiel's Throne", "セラフィエルの玉座", "塞拉菲尔王座"],
  "종말의 문": ["Gate of the End", "終末の門", "终末之门"],
  "공허의 회랑": ["Corridor of Void", "虚無の回廊", "虚空回廊"],
  "별이 꺼진 방": ["Room of Dead Stars", "星の消えた部屋", "星灭之室"],
  "시계 없는 층": ["Floor Without Clocks", "時計のない階", "无钟之层"],
  "아포칼의 정점": ["Apocal's Summit", "アポカルの頂点", "阿波卡尔之巅"],
  "첫 시련": ["First Trial", "最初の試練", "首次试炼"],
  "심판의 계단": ["Stairs of Judgment", "審判の階段", "审判阶梯"],
  "광휘의 시련": ["Trial of Radiance", "光輝の試練", "光辉试炼"],
  "대천사의 문": ["Gate of the Archangel", "大天使の門", "大天使之门"],
  "강림의 정점": ["Summit of Descent", "降臨の頂点", "降临之巅"],
  "극한의 문": ["Gate of Extremes", "極限の門", "极限之门"],
  "이중 속성의 방": ["Chamber of Twin Attributes", "二重属性の間", "双属性之间"],
  "용의 시련": ["Trial of the Dragon", "竜の試練", "龙之试炼"],
  "제르가의 결계": ["Zerga's Barrier", "ゼルガの結界", "泽尔加结界"],
  "극한의 정점": ["Summit of Extremes", "極限の頂点", "极限之巅"],
  "지옥의 입": ["Mouth of Hell", "地獄の入口", "地狱之门"],
  "업화의 다리": ["Bridge of Inferno", "業火の橋", "业火之桥"],
  "초월의 제단": ["Altar of Transcendence", "超越の祭壇", "超越祭坛"],
  "군주의 옥좌": ["Sovereign's Throne", "君主の玉座", "君主王座"],
  "초지옥의 심부": ["Depths of Beyond Hell", "超地獄の深部", "超地狱深处"],
  "무한의 문": ["Gate of Infinity", "無限の門", "无限之门"],
  "거울의 복도": ["Mirror Hallway", "鏡の廊下", "镜之走廊"],
  "시계의 방": ["Room of Clocks", "時計の間", "钟之室"],
  "끝나지 않는 계단": ["Endless Stairs", "終わらない階段", "无尽阶梯"],
  "주시자의 방": ["Watcher's Chamber", "監視者の間", "注视者之室"],
  "은빛 문": ["Silver Gate", "銀の門", "银之门"],
  "강철 회랑": ["Steel Corridor", "鋼の回廊", "钢铁回廊"],
  "황금 제단": ["Golden Altar", "黄金の祭壇", "黄金祭坛"],
  "룬의 문": ["Gate of Runes", "ルーンの門", "符文之门"],
  "정령의 제단": ["Altar of Spirits", "精霊の祭壇", "精灵祭坛"],
  "진화의 성소": ["Sanctuary of Evolution", "進化の聖所", "进化圣所"],
  "부화장": ["Hatchery", "孵化場", "孵化场"],
  "드래곤 둥지": ["Dragon Nest", "ドラゴンの巣", "龙巢"],
  "무리의 알": ["Pack Eggs", "群れの卵", "群体之卵"],

  /* ---------- 소재 ---------- */
  "불 메탈 드래곤": ["Fire Metal Dragon", "火メタルドラゴン", "火金属龙"],
  "물 메탈 드래곤": ["Water Metal Dragon", "水メタルドラゴン", "水金属龙"],
  "나무 메탈 드래곤": ["Wood Metal Dragon", "木メタルドラゴン", "木金属龙"],
  "빛 메탈 드래곤": ["Light Metal Dragon", "光メタルドラゴン", "光金属龙"],
  "어둠 메탈 드래곤": ["Dark Metal Dragon", "闇メタルドラゴン", "暗金属龙"],
  "불 킹 메탈 드래곤": ["Fire King Metal Dragon", "火キングメタルドラゴン", "火金属龙王"],
  "물 킹 메탈 드래곤": ["Water King Metal Dragon", "水キングメタルドラゴン", "水金属龙王"],
  "나무 킹 메탈 드래곤": ["Wood King Metal Dragon", "木キングメタルドラゴン", "木金属龙王"],
  "빛 킹 메탈 드래곤": ["Light King Metal Dragon", "光キングメタルドラゴン", "光金属龙王"],
  "어둠 킹 메탈 드래곤": ["Dark King Metal Dragon", "闇キングメタルドラゴン", "暗金属龙王"],
  "불 진화 룬": ["Fire Evolution Rune", "火の進化ルーン", "火进化符文"],
  "물 진화 룬": ["Water Evolution Rune", "水の進化ルーン", "水进化符文"],
  "나무 진화 룬": ["Wood Evolution Rune", "木の進化ルーン", "木进化符文"],
  "빛 진화 룬": ["Light Evolution Rune", "光の進化ルーン", "光进化符文"],
  "어둠 진화 룬": ["Dark Evolution Rune", "闇の進化ルーン", "暗进化符文"],
  "불 정령석": ["Fire Spirit Stone", "火の精霊石", "火精灵石"],
  "물 정령석": ["Water Spirit Stone", "水の精霊石", "水精灵石"],
  "나무 정령석": ["Wood Spirit Stone", "木の精霊石", "木精灵石"],
  "빛 정령석": ["Light Spirit Stone", "光の精霊石", "光精灵石"],
  "어둠 정령석": ["Dark Spirit Stone", "闇の精霊石", "暗精灵石"],
  "불 드래곤 시드": ["Fire Dragon Seed", "火のドラゴンシード", "火龙之种"],
  "물 드래곤 시드": ["Water Dragon Seed", "水のドラゴンシード", "水龙之种"],
  "나무 드래곤 시드": ["Wood Dragon Seed", "木のドラゴンシード", "木龙之种"],
  "빛 드래곤 시드": ["Light Dragon Seed", "光のドラゴンシード", "光龙之种"],
  "어둠 드래곤 시드": ["Dark Dragon Seed", "闇のドラゴンシード", "暗龙之种"],
  "불 드래곤 플라워": ["Fire Dragon Flower", "火のドラゴンフラワー", "火龙之花"],
  "물 드래곤 플라워": ["Water Dragon Flower", "水のドラゴンフラワー", "水龙之花"],
  "나무 드래곤 플라워": ["Wood Dragon Flower", "木のドラゴンフラワー", "木龙之花"],
  "빛 드래곤 플라워": ["Light Dragon Flower", "光のドラゴンフラワー", "光龙之花"],
  "어둠 드래곤 플라워": ["Dark Dragon Flower", "闇のドラゴンフラワー", "暗龙之花"],
  "드래곤 계열 강화 소재": ["Dragon-type enhance material", "ドラゴン系強化素材", "龙系强化素材"],
  "대량 경험치 강화 소재": ["High-EXP enhance material", "大量経験値の強化素材", "大量经验强化素材"],
  "진화에 쓰이는 룬": ["Rune used for evolution", "進化に使うルーン", "用于进化的符文"],
  "진화에 쓰이는 정령석": ["Spirit stone used for evolution", "進化に使う精霊石", "用于进化的精灵石"],
  "상위 진화 재료": ["High-tier evolution material", "上位進化素材", "高级进化素材"],

  /* ---------- 상점 아이템 ---------- */
  "스태미너를 최대치까지 회복합니다.": ["Restores stamina to maximum.", "スタミナを最大まで回復します。", "将体力恢复至上限。"],
  "보유 슬롯을 5칸 늘립니다.": ["Adds 5 slots.", "所持枠を5つ増やします。", "增加 5 个格子。"],
  "선택한 속성의 진화 룬 2개.": ["2 evolution runes of the chosen attribute.", "選択した属性の進化ルーン2個。", "所选属性的进化符文 2 个。"],
  "선택한 속성의 정령석 1개.": ["1 spirit stone of the chosen attribute.", "選択した属性の精霊石1個。", "所选属性的精灵石 1 个。"],
  "진화 룬 3 · 정령석 2 · 드래곤 시드 1 (선택 속성)": [
    "3 runes · 2 spirit stones · 1 dragon seed (chosen attribute)",
    "進化ルーン3・精霊石2・ドラゴンシード1（選択属性）",
    "进化符文 3 · 精灵石 2 · 龙之种 1（所选属性）"
  ],
  "킹 메탈 드래곤 2마리 (선택 속성)": ["2 King Metal Dragons (chosen attribute)", "キングメタルドラゴン2体（選択属性）", "金属龙王 2 只（所选属性）"],
  "골드 5,000을 받습니다.": ["Receive 5,000 gold.", "ゴールド5,000を受け取ります。", "获得金币 5,000。"],
  "진화 룬 ×2": ["Evolution Rune ×2", "進化ルーン×2", "进化符文 ×2"],
  "정령석 ×1": ["Spirit Stone ×1", "精霊石×1", "精灵石 ×1"],
  "진화 스타터 팩": ["Evolution Starter Pack", "進化スターターパック", "进化新手礼包"],
  "강화 소재 팩": ["Enhance Material Pack", "強化素材パック", "强化素材礼包"],
  "골드 교환": ["Gold exchange", "ゴールド交換", "金币兑换"],

  /* ---------- 마법석 패키지 ---------- */
  "마법석 1개": ["1 Gem", "魔法石1個", "魔法石 1 颗"],
  "마법석 6개": ["6 Gems", "魔法石6個", "魔法石 6 颗"],
  "마법석 12개": ["12 Gems", "魔法石12個", "魔法石 12 颗"],
  "마법석 30개": ["30 Gems", "魔法石30個", "魔法石 30 颗"],
  "마법석 60개": ["60 Gems", "魔法石60個", "魔法石 60 颗"],
  "마법석 85개": ["85 Gems", "魔法石85個", "魔法石 85 颗"],
  "2개 지급": ["2 granted", "2個付与", "发放 2 个"],
  "9개 지급": ["9 granted", "9個付与", "发放 9 个"],
  "추가 +1 · 18개 지급": ["Bonus +1 · 18 granted", "追加+1・18個付与", "额外 +1 · 发放 18 个"],
  "추가 +4 · 45개 지급": ["Bonus +4 · 45 granted", "追加+4・45個付与", "额外 +4 · 发放 45 个"],
  "추가 +10 · 90개 지급": ["Bonus +10 · 90 granted", "追加+10・90個付与", "额外 +10 · 发放 90 个"],
  "추가 +20 · 127개 지급": ["Bonus +20 · 127 granted", "追加+20・127個付与", "额外 +20 · 发放 127 个"],
  "초회 +1": ["First +1", "初回+1", "首购 +1"],
  "초회 +3": ["First +3", "初回+3", "首购 +3"],
  "초회 +6": ["First +6", "初回+6", "首购 +6"],
  "초회 +15": ["First +15", "初回+15", "首购 +15"],
  "초회 +30": ["First +30", "初回+30", "首购 +30"],
  "초회 +42": ["First +42", "初回+42", "首购 +42"],
  "1,200원": ["₩1,200", "1,200ウォン", "1,200 韩元"],
  "6,000원": ["₩6,000", "6,000ウォン", "6,000 韩元"],
  "11,000원": ["₩11,000", "11,000ウォン", "11,000 韩元"],
  "25,000원": ["₩25,000", "25,000ウォン", "25,000 韩元"],
  "49,000원": ["₩49,000", "49,000ウォン", "49,000 韩元"],
  "69,000원": ["₩69,000", "69,000ウォン", "69,000 韩元"],

  /* ---------- 소환 배너 ---------- */
  "상시": ["Always on", "常設", "常驻"],
  "각성 · 회복 강화": ["Awakening · stronger heals", "覚醒・回復強化", "觉醒 · 恢复强化"],
  "기본 수호자와 진화체가 모두 등장하는 상시 소환.": [
    "A permanent summon featuring both base guardians and their evolved forms.",
    "基本守護者と進化体がすべて登場する常設召喚。",
    "基础守护者与进化体全部登场的常驻召唤。"
  ],
  "진화체 50종만 등장하는 각성 전용 소환. UR 14종이 여기서만 나옵니다.": [
    "An awakening-only summon with 50 evolved forms. All 14 URs appear only here.",
    "進化体50種だけが登場する覚醒専用召喚。UR14種はここでのみ排出されます。",
    "仅出现 50 种进化体的觉醒专用召唤。14 种 UR 只在这里出现。"
  ],
  "허무의 마녀 셀레네": ["Selene, Witch of Nihility", "虚無の魔女セレネ", "虚无魔女 塞莱涅"],
  "극빙의 검성 카이엔": ["Kaien, Sword Saint of Absolute Ice", "極氷の剣聖カイエン", "极冰剑圣 凯恩"],
  "어둠 속성 · UR 진화 개방": ["Dark · UR evolution unlocked", "闇属性・UR進化解放", "暗属性 · UR 进化开放"],
  "물 속성 · UR 확정 라인업": ["Water · UR lineup", "水属性・UR確定ラインナップ", "水属性 · UR 阵容"],

  /* ---------- 공지 ---------- */
  "대확장 — 도감 250종 · 던전 15개 · 챌린지 4종 · 계정": [
    "Major update — 250 codex entries · 15 dungeons · 4 challenges · accounts",
    "大拡張 — 図鑑250種・ダンジョン15個・チャレンジ4種・アカウント",
    "大扩展 — 图鉴 250 种 · 副本 15 个 · 挑战 4 种 · 账号"
  ],
  "캐릭터 도감이 250종으로 확장되었습니다. 5속성 × 30종의 신규 계보와 한정 UR 2종(아르카나 · 니힐)이 추가되었습니다.": [
    "The codex has expanded to 250 characters, adding 5 attributes × 30 new lines and two limited URs (Arcana and Nihil).",
    "キャラ図鑑が250種に拡張されました。5属性×30種の新規系統と限定UR2種（アルカナ・ニヒル）が追加されました。",
    "角色图鉴扩充至 250 种，新增 5 属性 × 30 种新谱系与 2 个限定 UR（阿卡纳 · 尼希尔）。"
  ],
  "노멀 던전이 15개(75스테이지)로 늘었고, 이전 던전의 마지막 층을 클리어하면 다음 던전이 열립니다.": [
    "Normal dungeons grew to 15 (75 stages). Clear a dungeon's last floor to open the next.",
    "ノーマルダンジョンが15個（75ステージ）に増え、前のダンジョンの最終フロアをクリアすると次が開きます。",
    "普通副本增至 15 个（75 关）。通关上一个副本的最后一层即可开启下一个。"
  ],
  "고난도 챌린지 던전 4종(강림 · 극한 · 초지옥 · 무한)이 열렸습니다. 적 DEF 3~4배 · 보스 선제공격 · 매 턴 광폭화 · 자가 회복 패턴을 가집니다.": [
    "Four high-difficulty challenge dungeons (Descent · Extreme · Beyond Hell · Infinite) are open. Enemies have 3–4× DEF, bosses strike first, and there is per-turn enrage and self-heal.",
    "高難度チャレンジ4種（降臨・極限・超地獄・無限）が開放されました。敵DEF3〜4倍・ボス先制攻撃・毎ターン狂暴化・自己回復のパターンを持ちます。",
    "开放 4 个高难度挑战副本（降临 · 极限 · 超地狱 · 无限）。敌人防御 3~4 倍 · 首领先制攻击 · 每回合狂暴 · 自我恢复。"
  ],
  "한계돌파 +4를 넘는 중복 획득은 마법석·골드로 환급됩니다. (SSR 마법석 2 + 골드 2,000 / UR 마법석 5 + 골드 5,000)": [
    "Duplicates beyond limit break +4 are refunded as gems and gold. (SSR 2 gems + 2,000 gold / UR 5 gems + 5,000 gold)",
    "限界突破+4を超える重複獲得は魔法石・ゴールドで返還されます。（SSR魔法石2+ゴールド2,000／UR魔法石5+ゴールド5,000）",
    "超过极限突破 +4 的重复角色将以魔法石、金币返还。（SSR 魔法石 2 + 金币 2,000 / UR 魔法石 5 + 金币 5,000）"
  ],
  "기타 → 시스템 설정에서 회원가입·로그인으로 각자 계정을 쓸 수 있습니다. 이 기기의 기존 세이브는 로그인하지 않는 한 그대로 유지되고, 가입할 때 「이 기기 세이브 이어받기」를 고르면 그대로 옮겨집니다.": [
    "Use your own account by signing up or in from More → Settings. This device's save stays as is unless you sign in; choosing \"carry over this device's save\" at sign-up moves it over.",
    "その他 → システム設定で会員登録・ログインすると各自のアカウントを使えます。この端末の既存セーブはログインしない限りそのまま残り、登録時に「この端末のセーブを引き継ぐ」を選ぶとそのまま移ります。",
    "在 其他 → 系统设置 中注册/登录即可使用各自账号。本机现有存档在未登录时保持不变，注册时选择「继承本机存档」即可原样转移。"
  ],
  "한계돌파 단계별 연출 안내": ["Limit break visuals by level", "限界突破の段階演出案内", "极限突破分级特效说明"],
  "+1 속성 오라 · +2 회전 마법진 · +3 상승 빛 입자 · +4 황금 테두리 광채가 캐릭터 상세·카드·전투에 적용됩니다.": [
    "+1 attribute aura · +2 spinning sigil · +3 rising light particles · +4 golden rim glow appear in character detail, cards and battle.",
    "+1属性オーラ・+2回転魔法陣・+3上昇する光の粒・+4黄金の縁の輝きがキャラ詳細・カード・戦闘に適用されます。",
    "+1 属性光环 · +2 旋转法阵 · +3 上升光粒 · +4 金色边框光辉，将应用于角色详情、卡片与战斗。"
  ],
  "중복 소환·드랍으로 +1씩 오르며 최대 +4까지 공격력·HP·회복력이 10%씩 상승합니다.": [
    "Each duplicate summon or drop adds +1, up to +4, raising ATK, HP and REC by 10% per step.",
    "重複召喚・ドロップで+1ずつ上がり、最大+4まで攻撃力・HP・回復力が10%ずつ上昇します。",
    "通过重复召唤或掉落每次 +1，最多 +4，每级使攻击、HP、恢复提升 10%。"
  ],
  "캐릭터 도감 · 일러스트 감상 모드": ["Codex · art viewing mode", "キャラ図鑑・イラスト鑑賞モード", "角色图鉴 · 立绘欣赏模式"],
  "캐릭터 상세 화면 상단 44%가 전신 일러스트 영역이고, 스탯·리더스킬·액티브 스킬·진화 정보는 아래 패널에 있습니다.": [
    "The top 44% of the character detail screen is full-body art; stats, leader skill, active skill and evolution info sit in the panel below.",
    "キャラ詳細画面の上部44%が全身イラストで、ステータス・リーダースキル・アクティブスキル・進化情報は下のパネルにあります。",
    "角色详情界面上方 44% 为全身立绘，属性、队长技能、主动技能与进化信息位于下方面板。"
  ],
  "일러스트를 탭하면 화면 가득 감상 모드가 열립니다. 두 번 탭하면 확대, 오른쪽 위 × 로 닫습니다.": [
    "Tap the art to open full-screen viewing. Double-tap to zoom; close with × at the top right.",
    "イラストをタップすると全画面鑑賞モードが開きます。ダブルタップで拡大、右上の×で閉じます。",
    "点击立绘可开启全屏欣赏模式。双击放大，点右上角 × 关闭。"
  ],
  "캐릭터 탭의 「캐릭터 도감」에서 250종을 도감 번호순으로 볼 수 있고, 미보유 캐릭터는 실루엣으로 표시됩니다.": [
    "In Characters → Codex you can browse all 250 by codex number; characters you don't own appear as silhouettes.",
    "キャラタブの「キャラ図鑑」で250種を図鑑番号順に見られ、未所持キャラはシルエットで表示されます。",
    "在角色页的「角色图鉴」中可按图鉴编号浏览全部 250 种，未拥有角色显示为剪影。"
  ],
  "소환 확률 정보 공개 (확률형 아이템 제공 비율)": ["Summon odds disclosure (random item rates)", "召喚確率情報の公開（確率型アイテム提供割合）", "召唤概率公开（概率道具提供比例）"],
  "게임산업진흥에 관한 법률에 따라 소환(확률형 아이템)의 등급별·캐릭터별 제공 확률을 공개합니다.": [
    "In accordance with the Game Industry Promotion Act, we disclose summon rates by rarity and by character.",
    "ゲーム産業振興に関する法律に基づき、召喚（確率型アイテム）のレア度別・キャラ別提供確率を公開します。",
    "依据游戏产业振兴相关法律，公开召唤（概率道具）按稀有度与按角色的提供概率。"
  ],
  "등급 확률 합계: SSR 6.00% · SR 24.00% · R 70.00% = 100.00%": [
    "Rarity totals: SSR 6.00% · SR 24.00% · R 70.00% = 100.00%",
    "レア度確率合計：SSR 6.00%・SR 24.00%・R 70.00% = 100.00%",
    "稀有度概率合计：SSR 6.00% · SR 24.00% · R 70.00% = 100.00%"
  ],
  "같은 등급 안에서는 모든 캐릭터가 균등하게 지급됩니다. 등급별 캐릭터 수와 캐릭터별 확률은 소환 화면의 「확률 정보」에 실시간으로 표시됩니다.": [
    "Within a rarity every character is equally likely. Character counts and per-character odds show live in the summon screen's Rate Info.",
    "同じレア度内では全キャラが均等に排出されます。レア度別のキャラ数とキャラ別確率は召喚画面の「確率情報」にリアルタイム表示されます。",
    "同稀有度内所有角色概率相同。各稀有度角色数量与角色概率会在召唤界面的「概率信息」实时显示。"
  ],
  "10회 소환은 앞 9회가 모두 R일 때 10번째 소환이 SR 이상 1장으로 보정됩니다. 픽업·가중치 보정은 없습니다.": [
    "In a 10-pull, if the first nine are all R, the tenth is corrected to at least SR. There is no pickup or weighted boost.",
    "10連召喚は最初の9回がすべてRのとき、10回目がSR以上1枚に補正されます。ピックアップ・重み補正はありません。",
    "十连召唤中若前 9 次全为 R，第 10 次将修正为至少 SR 1 个。没有概率提升或加权。"
  ],
  "캐릭터별 정확한 확률표는 소환 화면의 「확률 정보」 버튼에서 언제든 확인할 수 있습니다.": [
    "The exact per-character rate table is always available from the Rate Info button on the summon screen.",
    "キャラ別の正確な確率表は召喚画面の「確率情報」ボタンでいつでも確認できます。",
    "具体角色概率表可随时在召唤界面的「概率信息」按钮查看。"
  ],
  "7일 출석 · 일일/주간 미션 보상 안내": ["7-day check-in · daily/weekly mission rewards", "7日出席・デイリー/ウィークリーミッション報酬案内", "7 天签到 · 每日/每周任务奖励说明"],
  "매일 첫 접속 시 7일 출석 보상을 받을 수 있습니다. 7일째에는 마법석 10개와 골드 2,000을 함께 지급합니다.": [
    "Claim a 7-day check-in reward on your first visit each day. Day 7 grants 10 gems and 2,000 gold together.",
    "毎日初回接続時に7日出席報酬を受け取れます。7日目は魔法石10個とゴールド2,000を同時に付与します。",
    "每天首次登录可领取 7 天签到奖励。第 7 天同时发放魔法石 10 颗与金币 2,000。"
  ],
  "일일 미션은 매일 00:00(KST), 주간 미션은 매주 월요일 00:00에 갱신됩니다.": [
    "Daily missions reset at 00:00 KST each day; weekly missions reset Monday 00:00 KST.",
    "デイリーミッションは毎日00:00（KST）、ウィークリーは毎週月曜00:00に更新されます。",
    "每日任务每天 00:00（KST）重置，每周任务每周一 00:00 重置。"
  ],
  "보상은 기타 → 미션 · 출석에서 수령하세요.": ["Claim rewards in More → Missions · Check-in.", "報酬はその他 → ミッション・出席で受け取ってください。", "请在 其他 → 任务 · 签到 领取奖励。"],
  "진화 합성 재료 · 리틀 드래곤 획득처": ["Evolution materials · where to find Little Dragons", "進化合体素材・リトルドラゴンの入手場所", "进化合成素材 · 幼龙获取处"],
  "진화에는 같은 속성의 진화 룬·정령석과 골드가 필요하고, SSR 이상은 리틀 드래곤 1마리가 추가로 필요합니다.": [
    "Evolution needs same-attribute runes, spirit stones and gold; SSR and above also need one Little Dragon.",
    "進化には同属性の進化ルーン・精霊石とゴールドが必要で、SSR以上はリトルドラゴン1体が追加で必要です。",
    "进化需要同属性进化符文、精灵石与金币；SSR 以上还需 1 只幼龙。"
  ],
  "리틀 드래곤 5종(불·물·나무·빛·어둠)은 각 속성 던전 스테이지에서 드랍됩니다.": [
    "The five Little Dragons (fire, water, wood, light, dark) drop in each attribute's dungeon stages.",
    "リトルドラゴン5種（火・水・木・光・闇）は各属性ダンジョンのステージでドロップします。",
    "五种幼龙（火、水、木、光、暗）在各属性副本关卡掉落。"
  ],
  "재료는 상점 → 진화 · 강화 소재에서 속성을 골라 구매할 수도 있습니다.": [
    "You can also buy materials by attribute in Shop → Evolution & Enhance materials.",
    "素材はショップ → 進化・強化素材で属性を選んで購入することもできます。",
    "也可在商店 → 进化 · 强化素材中选择属性购买。"
  ],
  "안내": ["Info", "案内", "说明"],
  "업데이트": ["Update", "アップデート", "更新"],
  "이벤트": ["Event", "イベント", "活动"],
  "확률": ["Rates", "確率", "概率"]
});
