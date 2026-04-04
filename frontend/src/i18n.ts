import { computed, ref } from "vue";

export type Locale = "zh-CN" | "en-US";

const STORAGE_KEY = "major-locale";

const savedLocale = localStorage.getItem(STORAGE_KEY);

export const locale = ref<Locale>(
  savedLocale === "en-US" ? "en-US" : "zh-CN"
);

export const messages = {
  "zh-CN": {
    app: {
      eyebrow: "第一阶段原型",
      title: "雀魂类网页麻将",
      lobby: "大厅",
      room: "房间",
      game: "牌桌",
      testLab: "测试台",
      switchLabel: "切换到英文",
      online: "联机房间原型",
      logout: "退出登录"
    },
    login: {
      eyebrow: "欢迎回来",
      title: "登录到联机房间",
      description: "先用一个正式入口进入项目，然后再去创建房间、邀请朋友并开始对局。",
      badgeFast: "快速开房",
      badgeFriends: "好友联机",
      badgePrototype: "MVP 原型",
      featureRealtime: "实时同步的房间状态",
      featureRooms: "快速创建和加入四人房间",
      featureBilingual: "支持中英双语切换",
      showcaseRoom: "房间系统",
      showcaseRoomValue: "四人实时同步",
      showcaseMode: "当前模式",
      showcaseModeValue: "东风战房间",
      showcaseSync: "连接体验",
      showcaseSyncValue: "游客秒进大厅",
      nicknameLabel: "昵称",
      nicknamePlaceholder: "输入你的昵称，留空则自动生成游客名",
      guestButton: "游客进入",
      loggingIn: "进入中...",
      helper: "当前版本先支持游客登录，后续可以接入正式账号体系。",
      previewHint: "这是你进入大厅后展示给其他玩家的名字",
      defaultPreviewName: "游客",
      footnoteSecure: "当前版本为本地原型环境",
      footnoteFlow: "登录后将进入大厅并可创建或加入房间",
      defaultError: "登录失败，请稍后重试。",
      presets: ["雀士一号", "东风之主", "今晚胡牌"]
    },
    lobby: {
      title: "大厅",
      intro: "第一步先跑通游客登录、创建房间、加入房间和房间状态同步。",
      createTitle: "创建房间",
      createDesc: "这里下一步会接入 POST /api/rooms 或 room:create。",
      createButton: "创建东风战房间",
      joinTitle: "加入房间",
      joinDesc: "朋友拿到房间号后可以进入同一个房间。",
      roomCodePlaceholder: "输入房间号，例如 R12345",
      joinButton: "加入房间",
      loading: "正在连接房间...",
      roomCodeLabel: "房间号",
      currentUser: "当前玩家",
      errorPrefix: "错误"
    },
    room: {
      title: "房间",
      intro: "这里是“玩家创建房间并邀请朋友加入”的核心页面。",
      ready: "准备",
      start: "开始对局",
      roomIdLabel: "房间号",
      ownerLabel: "房主",
      shareHint: "把房间号发给朋友，让他们在大厅加入。",
      waitingRoom: "正在加载房间...",
      missingRoom: "还没有进入房间，请先从大厅创建或加入。",
      waitingStatus: "等待开始",
      playingStatus: "对局已开始",
      statusLabel: "房间状态",
      startHintOwner: "房主可在四人到齐且全部准备后开始对局。",
      startHintGuest: "等待房主在四人到齐且全部准备后开始对局。",
      readyHint: "先点击准备，再等待其他玩家准备。",
      allReadyHint: "四人已全部准备，可以开始对局。",
      you: "你",
      occupied: "已加入",
      canStart: "可以开始",
      cannotStart: "无法开始",
      seats: [
        { position: "东", player: "你", status: "未准备" },
        { position: "南", player: "等待加入", status: "空位" },
        { position: "西", player: "等待加入", status: "空位" },
        { position: "北", player: "等待加入", status: "空位" }
      ]
    },
    game: {
      title: "牌桌",
      intro: "对局已经开始，这是最小牌桌状态页，下一步会在这里继续接发牌和出牌流程。",
      missing: "还没有进入进行中的对局，请先从房间开始游戏。",
      handAreaTitle: "你的手牌",
      handHintActive: "现在轮到你出牌，点一张手牌即可打出。",
      handHintWaiting: "现在不是你的回合，先看看其他玩家的动作。",
      handHintResponse: "你可以对上一张弃牌进行响应。",
      responseTitle: "响应窗口",
      responseHint: "当前你有可执行的响应动作。",
      passButton: "跳过",
      roomIdLabel: "房间号",
      phaseLabel: "阶段",
      dealerLabel: "庄家",
      turnLabel: "当前行动",
      wallLabel: "牌山剩余",
      handLabel: "手牌数",
      discardsLabel: "河牌",
      meldsLabel: "副露",
      phaseTurnAction: "等待出牌",
      phaseResponseWindow: "响应窗口",
      phaseRoundEnd: "本局结束",
      dealerBadge: "庄家",
      playerBadge: "玩家",
      turnBadge: "当前行动"
    },
    testLab: {
      title: "单页测试台",
      intro: "这里专门拿来压规则，不用再开四个浏览器窗口。",
      bootstrap: "一键创建四人测试局",
      presetTsumo: "加载可自摸预设",
      presetRon: "加载可荣和预设",
      refresh: "刷新视图",
      roomIdLabel: "测试房间",
      tip: "每张卡片都是一名玩家的独立视角。",
      phaseLabel: "阶段",
      turnLabel: "当前行动",
      wallLabel: "牌山",
      handTitle: "这名玩家的手牌",
      responsesTitle: "这名玩家可执行的响应",
      winsTitle: "这名玩家可执行的和牌",
      tableTitle: "桌面信息",
      meldsLabel: "副露",
      tsumo: "自摸",
      resultTitle: "本局结果",
      pass: "跳过",
      defaultError: "测试动作执行失败。"
    }
  },
  "en-US": {
    app: {
      eyebrow: "Phase 1 Prototype",
      title: "Mahjong Web Prototype",
      lobby: "Lobby",
      room: "Room",
      game: "Table",
      testLab: "Test Lab",
      switchLabel: "Switch to Chinese",
      online: "Realtime Room Prototype",
      logout: "Log Out"
    },
    login: {
      eyebrow: "Welcome Back",
      title: "Sign In to the Realtime Room",
      description: "Enter through a proper login page first, then create rooms, invite friends, and start the match.",
      badgeFast: "Fast Rooms",
      badgeFriends: "Friends Online",
      badgePrototype: "MVP Prototype",
      featureRealtime: "Realtime room state sync",
      featureRooms: "Quick create and join for four-player rooms",
      featureBilingual: "Chinese and English language switch",
      showcaseRoom: "Room System",
      showcaseRoomValue: "Four-player realtime sync",
      showcaseMode: "Current Mode",
      showcaseModeValue: "Tonpuu room",
      showcaseSync: "Connection Flow",
      showcaseSyncValue: "Guest straight into lobby",
      nicknameLabel: "Nickname",
      nicknamePlaceholder: "Enter your nickname, or leave it blank for a guest name",
      guestButton: "Continue as Guest",
      loggingIn: "Signing in...",
      helper: "This version supports guest login first. A full account system can come next.",
      previewHint: "This is the name other players will see in the lobby",
      defaultPreviewName: "Guest",
      footnoteSecure: "This build currently runs as a local prototype",
      footnoteFlow: "After signing in, you will enter the lobby to create or join a room",
      defaultError: "Login failed. Please try again.",
      presets: ["TileRunner", "EastSeat", "LuckyRon"]
    },
    lobby: {
      title: "Lobby",
      intro: "First, we connect guest login, room creation, room joining, and room state sync.",
      createTitle: "Create Room",
      createDesc: "This area will connect to POST /api/rooms or room:create next.",
      createButton: "Create Tonpuu Room",
      joinTitle: "Join Room",
      joinDesc: "Friends can enter the same room with a room code.",
      roomCodePlaceholder: "Room code, e.g. R12345",
      joinButton: "Join Room",
      loading: "Connecting to room...",
      roomCodeLabel: "Room Code",
      currentUser: "Current Player",
      errorPrefix: "Error"
    },
    room: {
      title: "Room",
      intro: "This is the core page for creating a room and inviting friends.",
      ready: "Ready",
      start: "Start Game",
      roomIdLabel: "Room ID",
      ownerLabel: "Owner",
      shareHint: "Share the room code with friends so they can join from the lobby.",
      waitingRoom: "Loading room...",
      missingRoom: "No room joined yet. Create or join one from the lobby first.",
      waitingStatus: "Waiting",
      playingStatus: "Playing",
      statusLabel: "Room Status",
      startHintOwner: "The owner can start once four players have joined and everyone is ready.",
      startHintGuest: "Wait for the owner to start once four players have joined and everyone is ready.",
      readyHint: "Click Ready first, then wait for the other players.",
      allReadyHint: "All four players are ready. You can start now.",
      you: "You",
      occupied: "Joined",
      canStart: "Can Start",
      cannotStart: "Cannot Start",
      seats: [
        { position: "East", player: "You", status: "Not Ready" },
        { position: "South", player: "Waiting", status: "Empty" },
        { position: "West", player: "Waiting", status: "Empty" },
        { position: "North", player: "Waiting", status: "Empty" }
      ]
    },
    game: {
      title: "Table",
      intro: "The match has started. This is the minimal table state, and next we can hook real dealing and turn flow here.",
      missing: "No active game yet. Start one from the room first.",
      handAreaTitle: "Your Hand",
      handHintActive: "It is your turn. Click a tile to discard it.",
      handHintWaiting: "It is not your turn yet. Watch the table update first.",
      handHintResponse: "You may respond to the latest discard.",
      responseTitle: "Response Window",
      responseHint: "You currently have an available response action.",
      passButton: "Pass",
      roomIdLabel: "Room ID",
      phaseLabel: "Phase",
      dealerLabel: "Dealer",
      turnLabel: "Current Turn",
      wallLabel: "Wall Left",
      handLabel: "Hand Tiles",
      discardsLabel: "Discards",
      meldsLabel: "Melds",
      phaseTurnAction: "Waiting for Discard",
      phaseResponseWindow: "Response Window",
      phaseRoundEnd: "Round Ended",
      dealerBadge: "Dealer",
      playerBadge: "Player",
      turnBadge: "Active"
    },
    testLab: {
      title: "Single-Page Test Lab",
      intro: "Use this page to hammer the rules without opening four browser windows.",
      bootstrap: "Bootstrap Four-Player Test Game",
      presetTsumo: "Load Tsumo Preset",
      presetRon: "Load Ron Preset",
      refresh: "Refresh Views",
      roomIdLabel: "Test Room",
      tip: "Each card is one player's independent perspective.",
      phaseLabel: "Phase",
      turnLabel: "Current Turn",
      wallLabel: "Wall",
      handTitle: "This Player's Hand",
      responsesTitle: "Available Responses",
      winsTitle: "Available Wins",
      tableTitle: "Table State",
      meldsLabel: "Melds",
      tsumo: "Tsumo",
      resultTitle: "Round Result",
      pass: "Pass",
      defaultError: "Test action failed."
    }
  }
} as const;

export function setLocale(nextLocale: Locale) {
  locale.value = nextLocale;
  localStorage.setItem(STORAGE_KEY, nextLocale);
}

export function toggleLocale() {
  setLocale(locale.value === "zh-CN" ? "en-US" : "zh-CN");
}

export function useI18n() {
  const t = computed(() => messages[locale.value]);

  return {
    locale,
    t,
    setLocale,
    toggleLocale
  };
}
