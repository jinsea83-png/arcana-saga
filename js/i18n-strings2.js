/* ============================================================
   아르카나 사가 — UI 사전 (2) 화면 · 버튼 · 안내 · 오류 메시지
   형식 { "한국어": ["English", "日本語", "中文"] }
   ============================================================ */
window.TXT_UI = {
  /* ---------- 속성 · 역할 · 등급 ---------- */
  "불": ["Fire", "火", "火"],
  "물": ["Water", "水", "水"],
  "나무": ["Wood", "木", "木"],
  "빛": ["Light", "光", "光"],
  "어둠": ["Dark", "闇", "暗"],
  "회복": ["Heal", "回復", "恢复"],
  "빛 속성": ["Light attribute", "光属性", "光属性"],
  "전체 속성": ["All attributes", "全属性", "全部属性"],
  "속성": ["Attribute", "属性", "属性"],
  "어태커": ["Attacker", "アタッカー", "攻击型"],
  "밸런스": ["Balancer", "バランサー", "均衡型"],
  "서포트": ["Support", "サポーター", "辅助型"],
  "서포트 역할": ["Support role", "サポート役", "辅助定位"],
  "미보유": ["Not owned", "未所持", "未拥有"],

  /* ---------- HUD · 공통 ---------- */
  "스태미너": ["Stamina", "スタミナ", "体力"],
  "골드": ["Gold", "ゴールド", "金币"],
  "마법석": ["Arcane Gem", "魔法石", "魔法石"],
  "공격력": ["ATK", "攻撃力", "攻击力"],
  "회복력": ["REC", "回復力", "恢复力"],
  "전투력": ["Power", "戦闘力", "战斗力"],
  "입장": ["Enter", "入場", "进入"],
  "잠금": ["Lock", "ロック", "锁定"],
  "잠금 해제": ["Unlock", "ロック解除", "解锁"],
  "잠김": ["Locked", "ロック中", "已锁定"],
  "확정": ["Confirm", "確定", "确定"],
  "후퇴": ["Retreat", "撤退", "撤退"],
  "전체": ["All", "すべて", "全部"],
  "기본": ["Basic", "基本", "基础"],
  "없음": ["None", "なし", "无"],
  "부족": ["Short", "不足", "不足"],
  "보유": ["Owned", "所持", "拥有"],
  "환급": ["Refund", "返還", "返还"],
  "돌파": ["Limit Break", "限界突破", "突破"],
  "확률": ["Rates", "確率", "概率"],
  "상자": ["Chest", "宝箱", "宝箱"],
  "리틀": ["Little", "リトル", "幼体"],
  "강화": ["Enhance", "強化", "强化"],
  "진화": ["Evolve", "進化", "进化"],
  "진화체": ["Evolved", "進化体", "进化体"],
  "소재": ["Material", "素材", "素材"],
  "진화 재료": ["Evolution material", "進化素材", "进化素材"],
  "진화 룬": ["Evolution Rune", "進化ルーン", "进化符文"],
  "정령석": ["Spirit Stone", "精霊石", "精灵石"],
  "드래곤 시드": ["Dragon Seed", "ドラゴンシード", "龙之种"],
  "드래곤 플라워": ["Dragon Flower", "ドラゴンフラワー", "龙之花"],
  "메탈 드래곤": ["Metal Dragon", "メタルドラゴン", "金属龙"],
  "킹 메탈 드래곤": ["King Metal Dragon", "キングメタルドラゴン", "金属龙王"],
  "리틀 드래곤": ["Little Dragon", "リトルドラゴン", "幼龙"],
  "오늘 사용 완료": ["Used today", "本日分は使用済み", "今日已使用"],
  "하루 1회": ["Once a day", "1日1回", "每天1次"],
  "최대 확장 완료": ["Fully expanded", "最大まで拡張済み", "已扩至最大"],
  "가득 참": ["Full", "満タン", "已满"],
  "다음 회복": ["Next recovery", "次の回復", "下次恢复"],
  "자연 회복": ["Natural recovery", "自然回復", "自然恢复"],
  "3분당 1": ["1 per 3 min", "3分ごとに1", "每3分钟1点"],
  "3분마다 1": ["1 every 3 min", "3分ごとに1", "每3分钟1点"],
  "이미 가득 찼습니다": ["Already full", "すでに満タンです", "已经满了"],
  "매각": ["Sell", "売却", "出售"],
  "⌕ 탭하여 크게": ["⌕ Tap to enlarge", "⌕ タップで拡大", "⌕ 点击放大"],
  "일러스트 화면 가득 보기": ["View art full screen", "イラストを全画面表示", "全屏查看立绘"],
  "이 기기의 세이브 이어받기": ["Carry over this device's save", "この端末のセーブを引き継ぐ", "继承本机存档"],

  /* ---------- 탭 · 화면 제목 ---------- */
  "원정 컨셉을 고르세요": ["Choose an expedition", "遠征コンセプトを選択", "选择远征主题"],
  "팀 편성": ["Team", "チーム編成", "队伍编成"],
  "컨셉마다 5개 하위 스테이지가 있습니다. 입장할 때 스태미너를 소모하고, 클리어하면 EXP·골드와 강화/진화 소재를 얻습니다.": [
    "Each theme has five stages. Entering costs stamina; clearing grants EXP, gold and enhance/evolution materials.",
    "各コンセプトには5つのステージがあります。入場時にスタミナを消費し、クリアするとEXP・ゴールド・強化/進化素材を獲得します。",
    "每个主题有 5 个关卡。进入消耗体力，通关可获得经验、金币和强化/进化素材。"
  ],
  "스페셜 던전은 소재 파밍 전용입니다. 층이 3개이며 스태미너 소모가 적고 드랍이 많습니다.": [
    "Special dungeons are for farming materials. Three floors, low stamina cost, generous drops.",
    "スペシャルダンジョンは素材集め専用です。3フロアでスタミナ消費が少なく、ドロップが多いです。",
    "特殊副本专用于刷素材。共 3 层，体力消耗少、掉落多。"
  ],
  "챌린지 던전은 노멀 15개를 모두 진행한 뒤 열립니다. 적 DEF 3~4배 · 보스 선제공격 · 매 턴 광폭화 · 자가 회복에 주의하세요.": [
    "Challenge dungeons open after all 15 normal dungeons. Beware: enemies have 3–4× DEF, bosses strike first, enrage each turn and heal themselves.",
    "チャレンジダンジョンはノーマル15個をすべて進めると開放されます。敵DEF3〜4倍・ボスの先制攻撃・毎ターン狂暴化・自己回復に注意してください。",
    "挑战副本需通关全部 15 个普通副本后开启。注意敌人防御 3~4 倍、首领先制攻击、每回合狂暴与自我恢复。"
  ],
  "이전 던전 마지막 스테이지": ["Previous dungeon's final stage", "前ダンジョンの最終ステージ", "上一个副本的最后一关"],
  "이전 스테이지": ["Previous stage", "前のステージ", "上一关"],
  "이전 스테이지 클리어 시 해금": ["Unlocked by clearing the previous stage", "前のステージをクリアすると解放", "通关上一关后解锁"],
  "화염 신전 첫 스테이지": ["First stage of the Fire Temple", "火炎神殿の最初のステージ", "火焰神殿的第一关"],
  "던전 적": ["Dungeon foes", "ダンジョンの敵", "副本敌人"],
  "던전 배경": ["Dungeon background", "ダンジョン背景", "副本背景"],
  "획득": ["Rewards", "獲得", "获得"],
  "보상": ["Reward", "報酬", "奖励"],
  "EXP": ["EXP", "EXP", "EXP"],
  "노멀 던전": ["Normal", "ノーマル", "普通"],
  "스페셜 던전": ["Special", "スペシャル", "特殊"],
  "스페셜": ["Special", "スペシャル", "特殊"],
  "챌린지": ["Challenge", "チャレンジ", "挑战"],
  "챌린지 4종": ["4 challenge dungeons", "チャレンジ4種", "4 个挑战副本"],
  "소모 스태미너": ["Stamina cost", "消費スタミナ", "消耗体力"],

  /* ---------- 전투 화면 ---------- */
  "공격까지": ["Attacks in", "攻撃まで", "攻击倒计时"],
  "팀 HP": ["Team HP", "チームHP", "队伍 HP"],
  "전체공격": ["All Attack", "全体攻撃", "全体攻击"],
  "전체 공격!": ["ALL ATTACK!", "全体攻撃！", "全体攻击！"],
  "적 선택": ["Select target", "敵を選択", "选择目标"],
  "선제공격": ["First strike", "先制攻撃", "先制攻击"],
  "선제공격!": ["FIRST STRIKE!", "先制攻撃！", "先制攻击！"],
  "광폭화": ["Enrage", "狂暴化", "狂暴"],
  "자가 회복": ["Self-heal", "自己回復", "自我恢复"],
  "매치 실패": ["No match", "マッチ失敗", "未消除"],
  "드롭 재배치!": ["Shuffling drops!", "ドロップ再配置！", "重新排列！"],
  "지연시킬 적이 없습니다": ["No enemy to delay", "遅延できる敵がいません", "没有可延迟的敌人"],
  "변화 없음": ["No change", "変化なし", "无变化"],
  "🎯 표식": ["🎯 Mark", "🎯 マーク", "🎯 标记"],
  "오브를 끌어 3개 이상 · 적을 탭하면 타겟": [
    "Drag orbs to line up 3+ · tap an enemy to target",
    "オーブを3個以上そろえる・敵をタップでターゲット",
    "拖动宝珠连成 3 个以上 · 点击敌人锁定目标"
  ],
  "리더가 없습니다": ["No leader", "リーダーがいません", "没有队长"],
  "1번 슬롯에 캐릭터를 배치하면 리더스킬이 적용됩니다.": [
    "Place a character in slot 1 to activate its leader skill.",
    "1番スロットにキャラを配置するとリーダースキルが発動します。",
    "将角色放在 1 号位即可生效队长技能。"
  ],
  "팀이 비어 있습니다": ["Your team is empty", "チームが空です", "队伍是空的"],
  "캐릭터 → 팀 편성에서 1번 슬롯에 리더를 지정하세요": [
    "Characters → Team: set a leader in slot 1.",
    "キャラクター → チーム編成で1番スロットにリーダーを設定してください。",
    "角色 → 队伍编成，在 1 号位设置队长。"
  ],
  "팀을 편성하세요.": ["Set up your team.", "チームを編成してください。", "请编成队伍。"],
  "원정을 포기할까요?": ["Abandon the expedition?", "遠征をあきらめますか？", "要放弃远征吗？"],
  "지금까지의 기록은 저장되지 않습니다.": ["Progress so far will not be saved.", "これまでの記録は保存されません。", "目前的记录不会被保存。"],
  "계속 전투": ["Keep fighting", "戦闘を続ける", "继续战斗"],
  "포기하고 나가기": ["Give up and leave", "あきらめて退出", "放弃并离开"],
  "목록으로": ["To list", "一覧へ", "返回列表"],
  "다시 도전": ["Retry", "再挑戦", "再次挑战"],
  "웨이브": ["Wave", "ウェーブ", "波次"],

  /* ---------- 캐릭터 · 도감 · 편성 ---------- */
  "보유 캐릭터": ["Characters", "所持キャラ", "拥有角色"],
  "보유 캐릭터가 없습니다": ["No characters yet", "所持キャラがいません", "还没有角色"],
  "보유 캐릭터가 없습니다.": ["No characters yet.", "所持キャラがいません。", "还没有角色。"],
  "조건에 맞는 캐릭터가 없습니다.": ["No characters match the filter.", "条件に合うキャラがいません。", "没有符合条件的角色。"],
  "캐릭터 도감": ["Codex", "キャラ図鑑", "角色图鉴"],
  "캐릭터 박스": ["Character Box", "キャラボックス", "角色仓库"],
  "캐릭터 일람": ["Character list", "キャラ一覧", "角色一览"],
  "파워업 강화": ["Power Up", "パワーアップ強化", "强化升级"],
  "파워업 합성": ["Power Up", "パワーアップ合成", "强化合成"],
  "강화하기": ["Enhance", "強化する", "强化"],
  "베이스 변경": ["Change base", "ベース変更", "更换本体"],
  "진화 합성": ["Evolve", "進化合体", "进化合成"],
  "진화 가능": ["Evolvable", "進化可能", "可进化"],
  "진화한다": ["Evolve", "進化する", "进化"],
  "진화 화면": ["Evolution screen", "進化画面", "进化界面"],
  "진화 전 일러스트": ["Before evolution", "進化前イラスト", "进化前立绘"],
  "진화 후 일러스트": ["After evolution", "進化後イラスト", "进化后立绘"],
  "슬롯 확장": ["Expand slots", "スロット拡張", "扩充格子"],
  "박스 확장": ["Expand box", "ボックス拡張", "扩充仓库"],
  "슬롯 선택 → 캐릭터 탭": ["Pick a slot → tap a character", "スロット選択 → キャラをタップ", "选择槽位 → 点击角色"],
  "슬롯 탭으로 재료 선택 → 레벨업": ["Tap a slot to pick fodder → level up", "スロットをタップして素材選択 → レベルアップ", "点击槽位选择素材 → 升级"],
  "등급순": ["By rarity", "レア度順", "按稀有度"],
  "레벨순": ["By level", "レベル順", "按等级"],
  "이름순": ["By name", "名前順", "按名称"],
  "미보유 · 소환 또는 진화로 획득": ["Not owned · obtain via summon or evolution", "未所持・召喚または進化で獲得", "未拥有 · 通过召唤或进化获得"],
  "부족 · 획득처": ["Short · where to find", "不足・入手場所", "不足 · 获取处"],
  "보유 유닛 · 정렬/필터 · 잠금/매각": ["Your units · sort/filter · lock/sell", "所持ユニット・並べ替え/絞り込み・ロック/売却", "拥有角色 · 排序/筛选 · 锁定/出售"],
  "소재는 캐릭터 슬롯을 차지하지 않습니다. 강화·진화 화면에서 선택해 사용합니다.": [
    "Materials don't take character slots. Use them in Enhance or Evolve.",
    "素材はキャラ枠を使いません。強化・進化画面で選択して使います。",
    "素材不占角色格子，可在强化/进化界面选择使用。"
  ],
  "재료 슬롯을 탭하면 소재·캐릭터 박스에서 선택합니다. 같은 속성 재료는 EXP 1.5배, 골드는 얻는 EXP의 절반만큼 소모됩니다.": [
    "Tap a material slot to pick from materials or your box. Same-attribute fodder gives 1.5× EXP; gold cost is half the EXP gained.",
    "素材スロットをタップすると素材・キャラボックスから選択します。同属性素材はEXP1.5倍、ゴールドは獲得EXPの半分を消費します。",
    "点击素材槽可从素材或角色仓库中选择。同属性素材经验 1.5 倍，金币消耗为获得经验的一半。"
  ],
  "재료는 최대 5개까지 넣을 수 있습니다.": ["You can add up to 5 materials.", "素材は最大5個まで入れられます。", "最多可放入 5 个素材。"],
  "보유 수량을 넘었습니다.": ["That exceeds the amount you own.", "所持数を超えています。", "超过持有数量。"],
  "이미 넣은 캐릭터입니다.": ["That character is already added.", "すでに入れたキャラです。", "该角色已放入。"],
  "이미 이 슬롯에 있습니다.": ["Already in this slot.", "すでにこのスロットにいます。", "已在该槽位。"],
  "베이스 캐릭터를 먼저 선택하세요.": ["Choose a base character first.", "先にベースキャラを選択してください。", "请先选择本体角色。"],
  "보유한 강화 소재가 없습니다.": ["You have no enhance materials.", "強化素材を持っていません。", "没有强化素材。"],
  "보유 캐릭터를 탭하면 일러스트 감상 모드가 바로 열립니다. 미보유 캐릭터는 실루엣으로 표시되며, 탭하면 감상 모드에서 확인할 수 있습니다.": [
    "Tap an owned character to open the art viewer. Characters you don't own appear as silhouettes — tap to view them in the viewer.",
    "所持キャラをタップするとイラスト鑑賞モードが開きます。未所持キャラはシルエット表示で、タップすると鑑賞モードで確認できます。",
    "点击已拥有角色可直接打开立绘欣赏模式。未拥有角色显示为剪影，点击也能在欣赏模式中查看。"
  ],
  "썸네일을 탭하면 진화 팝업이 열립니다. 재료가 부족하거나 최종 진화 단계인 캐릭터도 탭해 확인할 수 있습니다.": [
    "Tap a thumbnail to open the evolution popup. You can also inspect characters with missing materials or at their final stage.",
    "サムネイルをタップすると進化ポップアップが開きます。素材が足りない、または最終進化段階のキャラもタップして確認できます。",
    "点击缩略图打开进化弹窗。素材不足或已达最终进化阶段的角色也可点击查看。"
  ],
  "캐릭터를 탭하면 상세 정보와 잠금·매각을 할 수 있습니다.": [
    "Tap a character for details, locking and selling.",
    "キャラをタップすると詳細情報・ロック・売却ができます。",
    "点击角色可查看详情、锁定和出售。"
  ],
  "수호단 메뉴는 팀 편성 · 파워업 · 진화 · 박스 · 도감으로 나뉩니다. 필요한 메뉴를 열어 쓰세요.": [
    "Guardian menu: Team, Power Up, Evolve, Box and Codex. Open what you need.",
    "守護団メニューはチーム編成・パワーアップ・進化・ボックス・図鑑に分かれます。必要なメニューを開いて使ってください。",
    "守护团菜单分为队伍、强化、进化、仓库、图鉴。按需打开使用。"
  ],
  "일러스트 갤러리 · 도감 번호순 · 속성 필터": ["Art gallery · codex order · attribute filter", "イラストギャラリー・図鑑番号順・属性フィルター", "立绘画廊 · 图鉴序号 · 属性筛选"],
  "전체 25종 일러스트 갤러리 · 풀스크린 감상": ["Full art gallery · full-screen viewing", "全種イラストギャラリー・全画面鑑賞", "全角色立绘画廊 · 全屏欣赏"],
  "수집": ["Collected", "収集", "收集"],
  "보유 슬롯 +5칸 (25 → 30)": ["Slots +5 (25 → 30)", "所持枠+5（25 → 30）", "格子 +5（25 → 30）"],
  "확장 시 +5칸": ["+5 slots when expanded", "拡張で+5枠", "扩充 +5 格"],
  "몬스터 박스 +5칸": ["Monster box +5 slots", "モンスターボックス+5枠", "怪物仓库 +5 格"],
  "몬스터 박스 슬롯을 확장합니다.": ["Expand your monster box slots.", "モンスターボックスの枠を拡張します。", "扩充怪物仓库格子。"],
  "몬스터 박스가 가득 찼습니다.던전에 입장하려면 슬롯을 확장하세요.": [
    "Your monster box is full. Expand slots to enter a dungeon.",
    "モンスターボックスがいっぱいです。ダンジョンに入るには枠を拡張してください。",
    "怪物仓库已满。要进入副本请先扩充格子。"
  ],
  "몬스터 박스가 가득 찼습니다.소환하려면 슬롯을 확장하세요.": [
    "Your monster box is full. Expand slots to summon.",
    "モンスターボックスがいっぱいです。召喚するには枠を拡張してください。",
    "怪物仓库已满。要召唤请先扩充格子。"
  ],
  "박스가 가득 차면 소환·던전 입장이 막힙니다. 슬롯은 최대 300칸까지 확장됩니다.": [
    "When the box is full you cannot summon or enter dungeons. Slots expand up to 300.",
    "ボックスがいっぱいになると召喚・ダンジョン入場ができません。枠は最大300まで拡張できます。",
    "仓库满后无法召唤或进入副本。格子最多可扩至 300。"
  ],
  "박스가 가득 차 골드로 전환": ["Box full — converted to gold", "ボックス満杯のためゴールドに変換", "仓库已满，转为金币"],
  "박스에 추가되었습니다": ["Added to your box", "ボックスに追加しました", "已加入仓库"],
  "박스에서 베이스 캐릭터 선택": ["Pick a base character from your box", "ボックスからベースキャラを選択", "从仓库选择本体角色"],
  "파워업: 소재·캐릭터를 최대 5개 먹여 EXP를 얻습니다. 같은 속성 재료는 1.5배. 골드는 얻는 EXP의 절반.": [
    "Power Up: feed up to 5 materials/characters for EXP. Same-attribute fodder gives 1.5×. Gold costs half the EXP gained.",
    "パワーアップ：素材・キャラを最大5個食べさせてEXPを獲得。同属性素材は1.5倍。ゴールドは獲得EXPの半分。",
    "强化：最多喂食 5 个素材/角色获得经验。同属性素材 1.5 倍，金币消耗为获得经验的一半。"
  ],
  "진화: 룬·정령석·시드·플라워 같은 소재와 리틀 드래곤 캐릭터를 모아 상위 등급으로 진화합니다.": [
    "Evolve: gather runes, spirit stones, seeds and flowers plus Little Dragon characters to reach a higher rarity.",
    "進化：ルーン・精霊石・シード・フラワーなどの素材とリトルドラゴンを集めて上位レア度に進化します。",
    "进化：收集符文、精灵石、种子、花等素材与幼龙角色，进化为更高稀有度。"
  ],
  "강화할 캐릭터를 탭하세요. 다음 화면에서 소재·캐릭터를 최대 5개까지 먹여 EXP를 얻습니다.": [
    "Tap the character to enhance. On the next screen, feed up to 5 materials/characters for EXP.",
    "強化するキャラをタップしてください。次の画面で素材・キャラを最大5個食べさせてEXPを獲得します。",
    "点击要强化的角色。下一界面最多喂食 5 个素材/角色获得经验。"
  ],

  /* ---------- 상점 ---------- */
  "성역 상점": ["Sanctuary Shop", "聖域ショップ", "圣域商店"],
  "마법석 · 스태미너 · 진화 재료": ["Gems · Stamina · Evolution materials", "魔法石・スタミナ・進化素材", "魔法石 · 体力 · 进化素材"],
  "마법석 구입": ["Buy gems", "魔法石購入", "购买魔法石"],
  "마법석 구매": ["Buy gems", "魔法石購入", "购买魔法石"],
  "스태미너 회복": ["Restore stamina", "スタミナ回復", "恢复体力"],
  "몬스터 박스 확장": ["Monster box expansion", "モンスターボックス拡張", "怪物仓库扩充"],
  "소재 교환소": ["Material exchange", "素材交換所", "素材兑换所"],
  "몬스터 교환소 · 룬 · 정령석 · 강화 소재 · 골드": [
    "Monster exchange · runes · spirit stones · enhance materials · gold",
    "モンスター交換所・ルーン・精霊石・強化素材・ゴールド",
    "怪物兑换 · 符文 · 精灵石 · 强化素材 · 金币"
  ],
  "진화 · 강화 소재": ["Evolution & enhance materials", "進化・強化素材", "进化 · 强化素材"],
  "속성을 고른 뒤 구매": ["Pick an attribute, then buy", "属性を選んで購入", "选择属性后购买"],
  "초회 구매 시 보너스 지급": ["First-purchase bonus", "初回購入ボーナス", "首次购买奖励"],
  "결제 고지": ["Payment notice", "決済表示", "支付说明"],
  "구매": ["Buy", "購入", "购买"],
  "마법석 1개로 최대치까지 회복": ["1 gem restores stamina to max", "魔法石1個で最大まで回復", "1 颗魔法石回复至上限"],
  "마법석 1개로 캐릭터 슬롯 +5칸": ["1 gem adds 5 character slots", "魔法石1個でキャラ枠+5", "1 颗魔法石增加 5 格"],
  "스태미너 전체 회복": ["Restore all stamina", "スタミナ全回復", "完全恢复体力"],
  "마법석 1개로 스태미너 전체 회복, 1개로 몬스터 박스 +5칸 확장이 가능합니다.": [
    "One gem fully restores stamina; one gem expands the monster box by 5 slots.",
    "魔法石1個でスタミナ全回復、1個でモンスターボックス+5枠の拡張ができます。",
    "1 颗魔法石可完全恢复体力，1 颗可扩充怪物仓库 5 格。"
  ],
  "스태미너는 3분마다 1씩 자동 회복됩니다. 마법석 1개로 즉시 최대치까지 회복할 수 있습니다.": [
    "Stamina recovers 1 every 3 minutes. One gem restores it to max instantly.",
    "スタミナは3分ごとに1ずつ自動回復します。魔法石1個で即座に最大まで回復できます。",
    "体力每 3 分钟恢复 1 点。1 颗魔法石可立即回复至上限。"
  ],
  "스테이지 입장에 스태미너를 씁니다. 3분마다 1 자연 회복되고, 클리어 EXP로 랭크업하면 최대 스태미너·팀 코스트가 오르고 스태미너가 전부 회복됩니다.": [
    "Entering a stage costs stamina. It recovers 1 every 3 minutes; ranking up with clear EXP raises max stamina and team cost and refills stamina.",
    "ステージ入場にスタミナを使います。3分ごとに1自然回復し、クリアEXPでランクアップすると最大スタミナ・チームコストが上がり、スタミナが全回復します。",
    "进入关卡消耗体力。每 3 分钟恢复 1 点；用通关经验升级时，体力上限与队伍费用提升并回满体力。"
  ],
  "마법석 1개로 스태미너 전체 회복, 1개로 몬스터 박스 +5칸 확장이 가능합니다.": [
    "One gem fully restores stamina; one gem expands the monster box by 5 slots.",
    "魔法石1個でスタミナ全回復、1個でモンスターボックス+5枠の拡張ができます。",
    "1 颗魔法石可完全恢复体力，1 颗可扩充怪物仓库 5 格。"
  ],
  "프로토타입에서는 결제가 모의로 처리되고 마법석이 바로 지급됩니다. 정식 출시 시 Google Play 인앱 결제 영수증 검증으로 교체됩니다.": [
    "In this prototype payments are simulated and gems are granted immediately. At launch this is replaced by Google Play receipt verification.",
    "プロトタイプでは決済は模擬で処理され、魔法石がすぐに付与されます。正式リリース時はGoogle Playのレシート検証に置き換わります。",
    "原型阶段支付为模拟处理，魔法石立即发放。正式上线后将改为 Google Play 收据验证。"
  ],
  "결제 버튼을 누르면 확인 창이 뜨고, 승인하면 서버 DB에 마법석이 적립됩니다. (모의 결제)": [
    "Pressing pay opens a confirmation; approving credits gems to the server DB. (simulated payment)",
    "決済ボタンを押すと確認画面が開き、承認するとサーバーDBに魔法石が加算されます。（模擬決済）",
    "点击支付会弹出确认框，确认后魔法石计入服务器数据库。（模拟支付）"
  ],
  "1개 1,200원 ~ 85개 69,000원 · 초회 보너스 · 결제 고지": [
    "1 gem ₩1,200 – 85 gems ₩69,000 · first bonus · payment notice",
    "1個1,200ウォン〜85個69,000ウォン・初回ボーナス・決済表示",
    "1 颗 1,200 韩元 ~ 85 颗 69,000 韩元 · 首购奖励 · 支付说明"
  ],
  "결제 금액": ["Total", "決済金額", "支付金额"],
  "프로토타입 모의 결제입니다. 실제 금액이 청구되지 않습니다.": [
    "This is a simulated payment; nothing is charged.",
    "プロトタイプの模擬決済です。実際の請求は発生しません。",
    "这是原型模拟支付，不会实际扣款。"
  ],
  "취소": ["Cancel", "キャンセル", "取消"],
  "결제하고 받기": ["Pay and receive", "決済して受け取る", "支付并领取"],
  "결제하고 구매": ["Pay and buy", "決済して購入", "支付并购买"],
  "원구매": ["Buy", "購入", "购买"],
  "스태미너가 부족합니다. 마법석 1개로 전체 회복할 수 있습니다.": [
    "Not enough stamina. One gem restores it fully.",
    "スタミナが足りません。魔法石1個で全回復できます。",
    "体力不足。1 颗魔法石可完全恢复。"
  ],
  "초회 +": ["First +", "初回+", "首购+"],

  /* ---------- 소환 ---------- */
  "성역 소환": ["Sanctuary Summon", "聖域召喚", "圣域召唤"],
  "각성 소환": ["Awakening Summon", "覚醒召喚", "觉醒召唤"],
  "상시": ["Always on", "常設", "常驻"],
  "1회 소환": ["Summon ×1", "1回召喚", "召唤 1 次"],
  "10회 소환": ["Summon ×10", "10回召喚", "召唤 10 次"],
  "오늘의 무료 소환": ["Today's free summon", "今日の無料召喚", "今日免费召唤"],
  "무료 · 하루 1회 · 성역 소환": ["Free · once a day · Sanctuary Summon", "無料・1日1回・聖域召喚", "免费 · 每天 1 次 · 圣域召唤"],
  "마법석 5": ["5 gems", "魔法石5", "魔法石 5"],
  "마법석 45 · SR 이상 1장 보장": ["45 gems · one SR or better guaranteed", "魔法石45・SR以上1枚確定", "魔法石 45 · 保底 1 个 SR 以上"],
  "확률 정보 · 제공 비율": ["Drop rates & odds", "確率情報・提供割合", "概率信息 · 提供比例"],
  "등급별 · 캐릭터별 출현 확률 (합계 100.00%)": ["Rarity and per-character odds (total 100.00%)", "レア度別・キャラ別の出現確率（合計100.00%）", "按稀有度 · 按角色的出现概率（合计 100.00%）"],
  "확률 정보 열기 ›": ["Open rates ›", "確率情報を開く ›", "查看概率 ›"],
  "① 등급별 확률": ["① By rarity", "① レア度別確率", "① 按稀有度"],
  "② 캐릭터별 확률": ["② By character", "② キャラ別確率", "② 按角色"],
  "같은 등급 안에서는 모든 캐릭터 균등": ["Every character within a rarity is equal", "同じレア度内では全キャラ均等", "同稀有度内所有角色概率相同"],
  "캐릭터별 확률 합계": ["Total by character", "キャラ別確率の合計", "角色概率合计"],
  "표시값은 소수점 둘째 자리에서 반올림 보정되어 합계가 100.00%에 맞춰집니다. 확률은 서버 소환 로직(app.py · BANNERS/roll_unit)에서 계산됩니다.": [
    "Displayed values are rounded to two decimals so the total reads 100.00%. Odds are calculated by the server summon logic (app.py · BANNERS/roll_unit).",
    "表示値は小数第2位で丸めて合計が100.00%になるよう調整されています。確率はサーバーの召喚ロジック（app.py・BANNERS/roll_unit）で計算されます。",
    "显示值四舍五入到两位小数，使合计为 100.00%。概率由服务器召唤逻辑（app.py · BANNERS/roll_unit）计算。"
  ],
  "등급 확률로 등급을 먼저 정한 뒤, 같은 등급 안의 캐릭터에게 균등하게 지급됩니다. 픽업 확률 보정은 없습니다. 리틀 드래곤과 미등장 등급은 소환 풀에 포함되지 않습니다.": [
    "Rarity is rolled first, then a character within that rarity is chosen evenly. There is no pickup rate-up. Little Dragons and rarities not listed are not in the pool.",
    "まずレア度を抽選し、その中からキャラを均等に選びます。ピックアップ補正はありません。リトルドラゴンと未登場レア度は排出対象外です。",
    "先抽取稀有度，再在同稀有度内均匀选取角色。没有概率提升。幼龙与未登场稀有度不在卡池内。"
  ],
  "픽업 확률 보정은 없으며, 자세한 캐릭터별 확률은 위 「확률 정보」에서 확인하세요.": [
    "There is no rate-up; see the odds above for per-character chances.",
    "ピックアップ補正はありません。詳細なキャラ別確率は上の「確率情報」で確認してください。",
    "没有概率提升，具体角色概率请查看上方「概率信息」。"
  ],
  "확률형 아이템(소환)의 제공 확률은 소환 화면의 「확률 정보」와 확률 안내 공지에서 상시 확인할 수 있습니다.": [
    "Summon odds are always visible in the summon screen's Rate Info and the rate notice.",
    "召喚の提供確率は召喚画面の「確率情報」と確率案内のお知らせで常時確認できます。",
    "召唤的提供概率可在召唤界面的「概率信息」和概率公告中随时查看。"
  ],
  "소환(확률형 아이템) · 최종 갱신": ["Summon (random item) · last updated", "召喚（確率型アイテム）・最終更新", "召唤（概率道具）· 最近更新"],
  "현재 프로토타입은 모의 결제로, 실제 금액이 청구되지 않습니다.": [
    "This prototype uses simulated payments; no real charge is made.",
    "現在のプロトタイプは模擬決済で、実際の請求は発生しません。",
    "当前原型为模拟支付，不会实际扣款。"
  ],
  "· 마법석은 게임 내 재화이며 현금으로 환급되지 않습니다.": [
    "· Gems are in-game currency and cannot be cashed out.",
    "・魔法石はゲーム内通貨であり、現金での払い戻しはありません。",
    "· 魔法石为游戏内货币，不可兑换现金。"
  ],
  "· 정식 출시 시 Google Play 결제 정책(청약철회·환불)이 적용됩니다.": [
    "· At launch, Google Play payment policies (withdrawal/refund) apply.",
    "・正式リリース時はGoogle Playの決済ポリシー（申込撤回・返金）が適用されます。",
    "· 正式上线时适用 Google Play 支付政策（撤回/退款）。"
  ],
  "· 초회 보너스는 패키지별 1회만 지급됩니다.": [
    "· The first-purchase bonus is granted once per package.",
    "・初回ボーナスはパッケージごとに1回のみ付与されます。",
    "· 首购奖励每个礼包仅发一次。"
  ],
  "· 확률형 아이템(소환)의 확률은 소환 화면 「확률 정보」에 상시 공개됩니다.": [
    "· Summon odds are always published in the summon screen's Rate Info.",
    "・確率型アイテム（召喚）の確率は召喚画面「確率情報」に常時公開されます。",
    "· 概率道具（召唤）概率始终在召唤界面「概率信息」公开。"
  ],
  "신규": ["NEW", "NEW", "NEW"],
  "＋4 초과 환급": ["Refund above +4", "＋4超過返還", "＋4 溢出返还"],
  "등장!": ["Obtained!", "登場！", "获得！"],
  "획득던전 출현 적 캐릭터 — 스테이지 클리어 시 낮은 확률로 획득": [
    "Obtainable foes — small chance to drop when clearing a stage",
    "獲得：ダンジョン出現の敵キャラ — ステージクリア時に低確率で獲得",
    "可获得：副本出现的敌方角色 — 通关时低概率获得"
  ],
  "👾 적 캐릭터": ["👾 Enemy characters", "👾 敵キャラ", "👾 敌方角色"],
  "대확장 —": ["Major update —", "大拡張 —", "大扩展 —"],

  /* ---------- 미션 · 출석 ---------- */
  "미션 · 출석": ["Missions · Check-in", "ミッション・出席", "任务 · 签到"],
  "미션 보상": ["Mission rewards", "ミッション報酬", "任务奖励"],
  "일일·주간 미션과 7일 출석 보상": ["Daily/weekly missions and 7-day check-in rewards", "デイリー・ウィークリーミッションと7日出席報酬", "每日/每周任务与 7 天签到奖励"],
  "7일 출석": ["7-day check-in", "7日出席", "7 天签到"],
  "출석하기": ["Check in", "出席する", "签到"],
  "출석 완료": ["Checked in", "出席済み", "已签到"],
  "일일 미션": ["Daily missions", "デイリーミッション", "每日任务"],
  "주간 미션": ["Weekly missions", "ウィークリーミッション", "每周任务"],
  "수령 완료": ["Claimed", "受取済み", "已领取"],
  "보상을 받았습니다": ["Reward claimed", "報酬を受け取りました", "已领取奖励"],
  "스테이지 3회 클리어": ["Clear 3 stages", "ステージ3回クリア", "通关 3 次关卡"],
  "최대 8콤보 달성": ["Reach an 8 combo", "最大8コンボ達成", "达成 8 连击"],
  "드롭 120개 해소": ["Clear 120 drops", "ドロップ120個消去", "消除 120 个宝珠"],
  "소환 1회": ["Summon once", "召喚1回", "召唤 1 次"],
  "파워업 1회": ["Power up once", "パワーアップ1回", "强化 1 次"],
  "스테이지 15회 클리어": ["Clear 15 stages", "ステージ15回クリア", "通关 15 次关卡"],
  "최대 12콤보 달성": ["Reach a 12 combo", "最大12コンボ達成", "达成 12 连击"],
  "한 판 30,000점 달성": ["Score 30,000 in one run", "1プレイで30,000点達成", "单局达成 30,000 分"],
  "진화 합성 1회": ["Evolve once", "進化合体1回", "进化 1 次"],

  /* ---------- 랭킹 · 기록 ---------- */
  "명예의 전당": ["Hall of Fame", "名誉の殿堂", "荣誉殿堂"],
  "던전별 최고 점수": ["Best score per dungeon", "ダンジョン別最高スコア", "各副本最高分"],
  "던전별 최고 점수 랭킹": ["Best score ranking per dungeon", "ダンジョン別最高スコアランキング", "各副本最高分排行"],
  "첫 기록을 세워보세요": ["Set the first record", "最初の記録を作りましょう", "来创造第一条记录吧"],
  "수호자 기록": ["Guardian record", "守護者の記録", "守护者记录"],
  "수호자 (나)": ["Guardian (you)", "守護者（あなた）", "守护者（你）"],

  /* ---------- 공지 · 설정 ---------- */
  "공지사항": ["Notices", "お知らせ", "公告"],
  "업데이트": ["Update", "アップデート", "更新"],
  "이벤트": ["Event", "イベント", "活动"],
  "업데이트 · 이벤트 · 확률 안내": ["Updates · events · rates", "アップデート・イベント・確率案内", "更新 · 活动 · 概率说明"],
  "등록된 공지사항이 없습니다.": ["No notices yet.", "お知らせはありません。", "暂无公告。"],
  "오늘 하루 표시하지 않기": ["Don't show again today", "今日は表示しない", "今天不再显示"],
  "닫기": ["Close", "閉じる", "关闭"],
  "공지사항 보기": ["View notices", "お知らせを見る", "查看公告"],
  "시스템 설정": ["Settings", "システム設定", "系统设置"],
  "연출 · 진동 · 상성표": ["Effects · vibration · affinity", "演出・振動・相性表", "特效 · 振动 · 相克表"],
  "연출 · 진동 · 속성 상성표 · 버전 정보": ["Effects · vibration · affinity · version", "演出・振動・属性相性表・バージョン情報", "特效 · 振动 · 属性相克表 · 版本信息"],
  "속성 상성표": ["Affinity chart", "属性相性表", "属性相克表"],
  "속성 상성 (사용자 지정 공식)": ["Attribute affinity (custom rules)", "属性相性（カスタム式）", "属性相克（自定义公式）"],
  "불·물·나무·빛·어둠 상성 배율 전체 보기": ["All fire/water/wood/light/dark multipliers", "火・水・木・光・闇の相性倍率をすべて表示", "查看火·水·木·光·暗全部倍率"],
  "공격 속성 ↓ / 방어 속성 →": ["Attacker ↓ / Defender →", "攻撃属性 ↓ / 防御属性 →", "攻击属性 ↓ / 防御属性 →"],
  "2x = 약점(상성 우위) · 1.2x = 빛↔불·물·나무 · 0.5x = 상성 열세. 회복(하트)은 상성 없음.": [
    "2x = weakness (advantage) · 1.2x = light vs fire/water/wood · 0.5x = resisted. Heal (heart) has no affinity.",
    "2x = 弱点（有利）・1.2x = 光↔火・水・木・0.5x = 不利。回復（ハート）は相性なし。",
    "2x = 弱点（克制）· 1.2x = 光↔火·水·木 · 0.5x = 被抵抗。恢复（心）无相克。"
  ],
  "도움말": ["Help", "ヘルプ", "帮助"],
  "퍼즐 · 상성 · 리더스킬": ["Puzzle · affinity · leader skills", "パズル・相性・リーダースキル", "消除 · 相克 · 队长技能"],
  "속성 상성 · 리더스킬 · 스킬 충전 규칙": ["Affinity · leader skills · skill charging", "属性相性・リーダースキル・スキル充填", "属性相克 · 队长技能 · 技能充能"],
  "도움말 · 전투 규칙": ["Help · battle rules", "ヘルプ・戦闘ルール", "帮助 · 战斗规则"],
  "부족 2": ["2 short", "2不足", "差 2"],
  "부족 5": ["5 short", "5不足", "差 5"],

  /* ---------- 도움말 본문 ---------- */
  "한 붓 드래그": ["One-stroke drag", "一筆ドラッグ", "一笔拖动"],
  "오브를 누른 채 끌면 지나가는 오브와 자리가 바뀝니다. 첫 이동부터 {0} 안에 손을 떼면 확정됩니다.": [
    "Press and drag an orb to swap it with the ones you pass. Release within {0} of your first move to lock it in.",
    "オーブを押したままドラッグすると、通過したオーブと位置が入れ替わります。最初の移動から{0}以内に指を離すと確定します。",
    "按住宝珠拖动，会与经过的宝珠交换位置。从第一次移动起在{0}内松手即确定。"
  ],
  "(리더스킬로 연장 가능)": [" (extendable with leader skills)", "（リーダースキルで延長可）", "（可用队长技能延长）"],
  "5.5초": ["5.5s", "5.5秒", "5.5 秒"],
  "같은 속성 3개 이상을 가로·세로로 맞추면 그 속성 캐릭터가 공격합니다. 맞추지 못하면 드롭은 원래 자리로 돌아갑니다.": [
    "Line up 3+ orbs of one attribute horizontally or vertically and that attribute's character attacks. If you cannot, the orbs return to their places.",
    "同じ属性を3個以上たて・よこにそろえると、その属性のキャラが攻撃します。そろえられないとドロップは元の位置に戻ります。",
    "将同属性 3 个以上横向或纵向连成一线，该属性角色就会攻击。未能连线则宝珠回到原位。"
  ],
  "연쇄 콤보": ["Chain combos", "連鎖コンボ", "连锁连击"],
  "드롭이 지워진 빈 자리로 위 드롭이 내려오고 새 드롭이 떨어집니다. 그 아래에서 또 3개가 맞으면 {0}로 이어지고, 더 맞출 것이 없을 때까지 계속 판정합니다.": [
    "Drops above fall into cleared spaces and new drops arrive. If another 3 match below, it chains to {0} and keeps resolving until nothing matches.",
    "消えたマスに上のドロップが落ち、新しいドロップが降ってきます。その下でさらに3個そろうと{0}につながり、そろわなくなるまで判定が続きます。",
    "上方宝珠落入消除的空位，新宝珠也会落下。若下方再次凑成 3 个，则连为{0}，持续判定直到无法再消除。"
  ],
  "1콤보당 +25%": ["+25% per combo", "1コンボにつき+25%", "每 1 连击 +25%"],
  "콤보가 오를수록 공격력이 {0} 늘어납니다. (1콤보 ×1.00 · 3콤보 ×1.50 · 5콤보 ×2.00) 지금 콤보와 배수는 보드 위에 표시됩니다.": [
    "Attack rises {0} as combos build. (1 combo ×1.00 · 3 combos ×1.50 · 5 combos ×2.00) The current combo and multiplier show above the board.",
    "コンボが増えるほど攻撃力が{0}上がります。（1コンボ×1.00・3コンボ×1.50・5コンボ×2.00）現在のコンボと倍率はボード上に表示されます。",
    "连击越高，攻击力{0}提升。（1 连击 ×1.00 · 3 连击 ×1.50 · 5 连击 ×2.00）当前连击与倍率显示在棋盘上方。"
  ],
  "전체공격": ["All Attack", "全体攻撃", "全体攻击"],
  "5개 이상": ["5 or more", "5個以上", "5 个以上"],
  "살아 있는 모든 적": ["every living enemy", "生きているすべての敵", "所有存活敌人"],
  "한 번에 같은 속성 드롭을 {0} 이어서 지우면 그 속성 공격이 {1}에게 들어갑니다. 화면에 ALL ATTACK 표시가 뜨고, 각 적 위에 피해가 따로 표시됩니다.": [
    "Clear {0} same-attribute drops at once and that attribute's attack hits {1}. ALL ATTACK shows on screen, with damage over each enemy.",
    "同じ属性のドロップを{0}一度につなげて消すと、その属性の攻撃が{1}に入ります。画面にALL ATTACK表示が出て、敵ごとにダメージが表示されます。",
    "一次消除{0}同属性宝珠，该属性攻击就会命中{1}。画面显示 ALL ATTACK，每个敌人分别显示伤害。"
  ],
  "일반 웨이브에는 적이 2~3체 나옵니다. 적 카드를 탭하면 {0}이 붙은 적에게 단일 공격이 몰립니다. 쓰러지면 남은 적으로 타겟이 자동 이동합니다.": [
    "Normal waves bring 2–3 enemies. Tap an enemy card to focus single attacks on the {0} target. When it falls, targeting moves to the next enemy.",
    "通常ウェーブでは敵が2〜3体出現します。敵カードをタップすると{0}が付いた敵に単体攻撃が集中します。倒すと残りの敵にターゲットが移ります。",
    "普通波次会出现 2~3 个敌人。点击敌人卡片后，单体攻击会集中到带{0}的敌人。击倒后自动转向剩余敌人。"
  ],
  "브레스·위압 같은 단일 대상 액티브 스킬도 지금 선택한 적에게 들어갑니다. 적이 모두 쓰러지면 다음 웨이브가 바로 시작됩니다.": [
    "Single-target active skills like Breath and Intimidate also hit the selected enemy. When all enemies fall, the next wave starts immediately.",
    "ブレス・威圧のような単体アクティブスキルも現在選択中の敵に入ります。敵が全滅すると次のウェーブがすぐ始まります。",
    "吐息、威压等单体主动技能也命中当前选中的敌人。敌人全部倒下后立即开始下一波。"
  ],
  "리더스킬": ["Leader skill", "リーダースキル", "队长技能"],
  "1번 슬롯(맨 앞)": ["slot 1 (front)", "1番スロット（先頭）", "1 号位（最前）"],
  "파티 {0} 캐릭터의 리더스킬만 전투에 적용됩니다. HP·공격력 배수는 물론, \"4콤보 이상\", \"3속성 이상 동시 공격\" 같은 조건부 배수와 드롭 조작시간 연장까지 실제 계산에 반영됩니다.": [
    "Only the leader skill of the character in {0} applies. HP/ATK multipliers, conditional bonuses like \"4+ combos\" or \"3+ attributes at once\", and drag-time extensions all feed into the real calculation.",
    "パーティ{0}のキャラのリーダースキルのみ戦闘に適用されます。HP・攻撃力倍率はもちろん、「4コンボ以上」「3属性以上同時攻撃」などの条件付き倍率やドロップ操作時間の延長まで実際の計算に反映されます。",
    "只有队伍{0}角色的队长技能生效。HP、攻击倍率以及「4 连击以上」「3 种属性同时攻击」等条件倍率和拖动时间延长都会计入实际计算。"
  ],
  "액티브 스킬 충전": ["Charging active skills", "アクティブスキル充填", "主动技能充能"],
  "퍼즐에서 해소한 드롭 수": ["drops cleared in the puzzle", "パズルで消したドロップ数", "消除的宝珠数量"],
  "턴이 지나도 자동으로 차지 않습니다. {0}만큼 같은 속성 캐릭터의 게이지가 찹니다. 예: 불 드롭 6개 해소 → 불 속성 캐릭터 게이지 +6.": [
    "Gauges do not refill over time. Same-attribute characters charge by {0}. Example: clearing 6 fire drops → fire characters gain +6 gauge.",
    "ターンが経っても自動では溜まりません。{0}だけ同属性キャラのゲージが溜まります。例：火ドロップ6個消去 → 火属性キャラのゲージ+6。",
    "不会随回合自动充能。同属性角色按{0}充能。例：消除 6 个火宝珠 → 火属性角色充能 +6。"
  ],
  "하트 드롭은 {0} 캐릭터와 {1} 캐릭터 게이지를 충전합니다.": [
    "Heart drops charge {0} characters and {1} characters.",
    "ハートドロップは{0}キャラと{1}キャラのゲージを充填します。",
    "心形宝珠为{0}角色和{1}角色充能。"
  ],
  "게이지가 가득 차면 초상화를 탭해 발동하세요. 더블 변환 · 인핸스 · 피해 경감 방패 · 위압 · 브레스 · 대량 회복이 있습니다.": [
    "When a gauge is full, tap the portrait to activate. Skills include double convert, enhance, damage-reduction shield, intimidate, breath and mass heal.",
    "ゲージが満タンになったら立ち絵をタップして発動します。ダブル変換・エンハンス・軽減シールド・威圧・ブレス・大量回復があります。",
    "充能满后点击头像发动。技能包括双重转换、强化、减伤护盾、威压、吐息、大量恢复。"
  ],
  "스태미너 · 랭크": ["Stamina · Rank", "スタミナ・ランク", "体力 · 等级"],
  "한계돌파 (+1~+4)": ["Limit break (+1 to +4)", "限界突破（+1〜+4）", "极限突破（+1~+4）"],
  "한계돌파 +1": ["Limit break +1", "限界突破+1", "极限突破 +1"],
  "같은 캐릭터를 다시 얻으면 {0}이 되고, 단계마다 HP·공격력·회복력이 {1}씩 오릅니다(최대 +4).": [
    "Getting the same character again grants {0}; each step raises HP, ATK and REC by {1} (up to +4).",
    "同じキャラを再度獲得すると{0}になり、段階ごとにHP・攻撃力・回復力が{1}ずつ上がります（最大+4）。",
    "再次获得同一角色会得到{0}，每级使 HP、攻击、恢复提升{1}（最多 +4）。"
  ],
  "+4까지 채운 뒤 또 중복을 얻으면 {0}됩니다. (R 골드 400 · SR 골드 1,500 · SSR 마법석 2 + 골드 2,000 · UR 마법석 5 + 골드 5,000)": [
    "Duplicates beyond +4 are {0}. (R gold 400 · SR gold 1,500 · SSR 2 gems + 2,000 gold · UR 5 gems + 5,000 gold)",
    "+4まで埋めた後にまた重複を獲得すると{0}されます。（Rゴールド400・SRゴールド1,500・SSR魔法石2+ゴールド2,000・UR魔法石5+ゴールド5,000）",
    "+4 后再获得重复会{0}。（R 金币 400 · SR 金币 1,500 · SSR 魔法石 2 + 金币 2,000 · UR 魔法石 5 + 金币 5,000）"
  ],
  "마법석·골드로 환급": ["refunded as gems/gold", "魔法石・ゴールドで返還", "以魔法石/金币返还"],
  "단계별 연출: +1 속성 오라 → +2 회전 마법진 → +3 상승 빛 입자 → +4 황금 테두리 광채.": [
    "Visuals per level: +1 attribute aura → +2 spinning sigil → +3 rising light particles → +4 golden rim glow.",
    "段階演出：+1属性オーラ → +2回転魔法陣 → +3上昇する光の粒 → +4黄金の縁の輝き。",
    "分级特效：+1 属性光环 → +2 旋转法阵 → +3 上升光粒 → +4 金色边框光辉。"
  ],
  "던전 진행 · 챌린지": ["Dungeon progress · Challenge", "ダンジョン進行・チャレンジ", "副本进度 · 挑战"],
  "노멀 던전 15개 × 5스테이지가 순서대로 이어집니다. 이전 던전의 마지막 층을 클리어해야 다음 던전이 열립니다.": [
    "15 normal dungeons × 5 stages follow in order. Clear the previous dungeon's last floor to open the next.",
    "ノーマルダンジョン15個×5ステージが順番に続きます。前のダンジョンの最終フロアをクリアすると次が開きます。",
    "15 个普通副本 × 5 关按顺序推进。通关上一个副本的最后一层才能开启下一个。"
  ],
  "노멀 던전 15개 × 5스테이지. 이전 던전의 마지막 층을 클리어하면 다음 던전이, 15번째 던전을 클리어하면 챌린지가 열립니다.": [
    "15 normal dungeons × 5 stages. Clearing a dungeon's last floor opens the next; clearing the 15th opens Challenge dungeons.",
    "ノーマル15個×5ステージ。前のダンジョンの最終フロアをクリアすると次が、15番目をクリアするとチャレンジが開きます。",
    "15 个普通副本 × 5 关。通关一个副本的最后一层开启下一个，通关第 15 个开启挑战。"
  ],
  "모든 노멀 던전을 마치면 {0}(강림·극한·초지옥·무한)이 열립니다. 적 {1}, 보스 {2}, 공격할 때마다 {3}, 매 턴 {4} 패턴이 있습니다.": [
    "After all normal dungeons, {0} (Descent · Extreme · Inferno · Infinite) open. Enemies have {1}, bosses {2}, {3} on each attack, and {4} every turn.",
    "すべてのノーマルダンジョンを終えると{0}（降臨・極限・超地獄・無限）が開きます。敵{1}、ボス{2}、攻撃するたびに{3}、毎ターン{4}のパターンがあります。",
    "通关全部普通副本后开启{0}（降临 · 极限 · 超地狱 · 无限）。敌人{1}、首领{2}、每次攻击{3}、每回合{4}。"
  ],
  "DEF 3~4배": ["3–4× DEF", "DEF3〜4倍", "防御 3~4 倍"],
  "챌린지는 첫 클리어 마법석과 최상위 소재·보스 캐릭터 드랍이 훨씬 많습니다.": [
    "Challenge dungeons give far more first-clear gems and top-tier material/boss drops.",
    "チャレンジは初回クリアの魔法石と最上位素材・ボスキャラのドロップがはるかに多いです。",
    "挑战副本的首次通关魔法石与顶级素材、首领角色掉落多得多。"
  ],
  "계정": ["Account", "アカウント", "账号"],
  "기타 → 시스템 설정에서 {0}을 하면 계정별로 세이브가 분리됩니다. 각자 아이디로 플레이하고 이어서 진행할 수 있습니다.": [
    "{0} in More → Settings keeps a separate save per account. Play and continue with your own ID.",
    "その他 → システム設定で{0}するとアカウントごとにセーブが分かれます。それぞれのIDでプレイし、続きから進められます。",
    "在 其他 → 系统设置 中{0}后，每个账号的存档独立。可用各自 ID 游玩并继续。"
  ],
  "로그인하지 않으면 이 기기의 세이브로 그대로 이어집니다. 가입할 때 {0}를 고르면 지금 기록이 계정으로 옮겨집니다.": [
    "Without signing in, this device's save continues as is. Choose {0} when signing up to move your progress to the account.",
    "ログインしない場合はこの端末のセーブがそのまま続きます。登録時に{0}を選ぶと現在の記録がアカウントに移ります。",
    "不登录则继续使用本机存档。注册时选择{0}即可把当前进度移到账号。"
  ],
  "회원가입·로그인": ["sign up / sign in", "会員登録・ログイン", "注册/登录"],
  "「이 기기 세이브 이어받기」": ["\"Carry over this device's save\"", "「この端末のセーブを引き継ぐ」", "「继承本机存档」"],
  "강화 · 진화": ["Enhance · Evolve", "強化・進化", "强化 · 进化"],

  /* ---------- 계정 모달 ---------- */
  "계정 ·": ["Account ·", "アカウント・", "账号 ·"],
  "모드": ["Mode", "モード", "模式"],
  "계정으로 플레이 중": ["Playing on this account", "このアカウントでプレイ中", "正在使用该账号游戏"],
  "다른 계정 만들기": ["Create another account", "別のアカウントを作成", "创建其他账号"],
  "계정 전환": ["Switch account", "アカウント切替", "切换账号"],
  "로그아웃": ["Sign out", "ログアウト", "退出登录"],
  "로그인": ["Sign in", "ログイン", "登录"],
  "회원가입": ["Sign up", "会員登録", "注册"],
  "가입하기": ["Create account", "登録する", "注册"],
  "로그아웃하면 이 기기의 게스트 세이브로 돌아갑니다. 계정 세이브는 서버에 그대로 남습니다.": [
    "Signing out returns to this device's guest save. Your account save stays on the server.",
    "ログアウトするとこの端末のゲストセーブに戻ります。アカウントのセーブはサーバーに残ります。",
    "退出后回到本机访客存档。账号存档仍保留在服务器。"
  ],
  "가입할 때 「이 기기 세이브 이어받기」를 고르면 지금 캐릭터·재화·던전 기록이 그대로 계정으로 옮겨집니다.": [
    "If you pick \"carry over this device's save\" at sign-up, your characters, currency and dungeon records move to the account as they are.",
    "登録時に「この端末のセーブを引き継ぐ」を選ぶと、現在のキャラ・通貨・ダンジョン記録がそのままアカウントに移ります。",
    "注册时选择「继承本机存档」，当前角色、货币与副本记录会原样转移到账号。"
  ],
  "아이디": ["ID", "ID", "账号名"],
  "비밀번호": ["Password", "パスワード", "密码"],
  "영문 소문자·숫자·밑줄 3~20자": ["lowercase letters, digits, underscore, 3–20", "英小文字・数字・アンダースコア3〜20字", "小写字母、数字、下划线 3~20 位"],
  "6자 이상": ["6+ characters", "6文字以上", "6 位以上"],
  "아이디와 비밀번호를 입력하세요.": ["Enter your ID and password.", "IDとパスワードを入力してください。", "请输入账号和密码。"],
  "아이디와 비밀번호만 있으면 됩니다": ["Just an ID and a password", "IDとパスワードだけでOK", "只需账号和密码"],
  "계정으로 로그인해 이어서 플레이": ["Sign in to continue your progress", "ログインして続きからプレイ", "登录后继续游戏"],
  "처리 중…": ["Working…", "処理中…", "处理中…"],
  "가입 완료": ["Signed up", "登録完了", "注册完成"],
  "로그인 완료": ["Signed in", "ログイン完了", "登录完成"],
  "세이브를 이어받았습니다": ["save carried over", "セーブを引き継ぎました", "已继承存档"],
  "로그아웃 · 이 기기의 게스트 세이브로 돌아왔습니다": [
    "Signed out · back to this device's guest save",
    "ログアウト・この端末のゲストセーブに戻りました",
    "已退出 · 回到本机的访客存档"
  ],
  "로그인됨 · 이 계정의 세이브로 플레이 중": ["Signed in · playing this account's save", "ログイン中・このアカウントのセーブでプレイ中", "已登录 · 正在使用该账号存档"],

  /* ---------- 상태 · 오류 ---------- */
  "불러오는 중…": ["Loading…", "読み込み中…", "加载中…"],
  "스테이지 정보를 불러오는 중…": ["Loading stage info…", "ステージ情報を読み込み中…", "正在加载关卡信息…"],
  "서버와 연결하지 못했습니다.": ["Could not reach the server.", "サーバーに接続できませんでした。", "无法连接服务器。"],
  "전투 처리 오류 — 한 번 더 시도해 주세요": ["Battle error — please try again", "戦闘処理エラー — もう一度お試しください", "战斗处理错误 — 请重试"],
  "스킬 처리 오류": ["Skill error", "スキル処理エラー", "技能处理错误"],
  "박스에 추가되었습니다": ["Added to your box", "ボックスに追加しました", "已加入仓库"],
  "보유 0 / 25": ["Owned 0 / 25", "所持 0 / 25", "拥有 0 / 25"],
  "코스트 0 / 100": ["Cost 0 / 100", "コスト 0 / 100", "费用 0 / 100"],
  "수집 0 / 25": ["Collected 0 / 25", "収集 0 / 25", "收集 0 / 25"],
  "마법석 0": ["0 gems", "魔法石0", "魔法石 0"],
  "5인 파티 · 코스트 · 리더스킬": ["5-member party · cost · leader skills", "5人パーティ・コスト・リーダースキル", "5 人队伍 · 费用 · 队长技能"],
  "이전 스테이지": ["Previous stage", "前のステージ", "上一关"]
};
