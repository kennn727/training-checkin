// 训练 · 打卡 — Scriptable 交互式主屏幕小组件
//
// 需要：iOS / iPadOS 17 或更新版本、Scriptable 1.8.5 或更新版本。
// 用法：把本文件粘到 Scriptable 里的一个新脚本，命名为「训练打卡」，
//       然后在主屏幕添加 Scriptable 小组件，编辑小组件并选择这个脚本。
//       推荐用「大号」小组件；「中号」也有完整打卡功能；「小号」只显示当天进度。
//
// 交互方式：直接在小组件里点动作行（或中号的胶囊按钮）即可打卡/取消；
//           大号有 Day 1–7 切换；中号用顶部 ‹ Day 1/7 › 切换。
// 数据：保存在 Scriptable 本地容器的 libraryDirectory 中，仅本机有效。

const C = {
    bg: new Color("F4F7FC"),
    white: new Color("FFFFFF"),
    ink: new Color("17253F"),
    sub: new Color("4E6188"),
    blue: new Color("1E3A6B"),
    blueSoft: new Color("E7EDFF"),
    green: new Color("1F8B4C"),
    greenSoft: new Color("E9F7EF"),
    greenLine: new Color("A8E0BD"),
    checkOff: new Color("A8BDE0"),
    line: new Color("E8EEFA")
};

const EXERCISES = {
    pushup: { name: "俯卧撑 (标准/跪姿)", short: "俯卧撑", sets: "4 组", reps: "接近力竭前2～3次" },
    tableRow: { name: "桌面斜身划船", short: "斜身划船", sets: "4 组", reps: "12～15 次" },
    reverseLunge: { name: "反向弓步蹲", short: "反向弓步", sets: "4 组", reps: "12 次/腿" },
    gluteBridge: { name: "臀桥", short: "臀桥", sets: "4 组", reps: "15～20 次" },
    deadBug: { name: "死虫", short: "死虫", sets: "3 组", reps: "12 次/侧" },
    plank: { name: "平板支撑", short: "平板支撑", sets: "3 组", reps: "45～60 秒" },
    widePushup: { name: "宽距俯卧撑", short: "宽距俯卧撑", sets: "4 组", reps: "力竭前2～3次" },
    lowRow: { name: "低角度斜身划船", short: "低角度划船", sets: "4 组", reps: "10～14 次" },
    slowSquat: { name: "慢速自重深蹲", short: "慢速深蹲", sets: "4 组", reps: "15 次 (下放3秒)" },
    singleGlute: { name: "单腿臀桥", short: "单腿臀桥", sets: "3 组", reps: "10～12 次/腿" },
    sidePlank: { name: "侧平板", short: "侧平板", sets: "3 组", reps: "30 秒/侧" },
    legRaise: { name: "仰卧举腿", short: "仰卧举腿", sets: "3 组", reps: "12 次" },
    jog: { name: "慢跑有氧", short: "慢跑有氧", sets: "1 次", reps: "25～35 分钟" },
    coreSimple: { name: "简短核心 (任选)", short: "简短核心", sets: "2～3 组", reps: "平板/死虫 选一" }
};

const WORKOUTS = {
    1: {
        type: "A 训练日",
        subtitle: "全身力量 · 推拉下肢核心",
        exercises: ["pushup", "tableRow", "reverseLunge", "gluteBridge", "deadBug", "plank"],
        note: "俯卧撑做不动可换跪姿；划船保证背部发力"
    },
    2: {
        type: "B 训练日",
        subtitle: "换角度/难度 · 避免适应",
        exercises: ["widePushup", "lowRow", "slowSquat", "singleGlute", "sidePlank", "legRaise"],
        note: "低角度划船身体更平，难度更高；深蹲下放3秒"
    },
    3: {
        type: "A 训练日",
        subtitle: "全身力量 · 推拉下肢核心",
        exercises: ["pushup", "tableRow", "reverseLunge", "gluteBridge", "deadBug", "plank"],
        note: "慢慢加难度：增加次数/放慢动作/抬高脚"
    },
    4: {
        type: "有氧 + 核心",
        subtitle: "慢跑减脂 · 简短核心",
        exercises: ["jog", "coreSimple"],
        note: "慢跑25～35分钟，核心任选平板或死虫"
    },
    5: {
        type: "B 训练日",
        subtitle: "换角度/难度 · 避免适应",
        exercises: ["widePushup", "lowRow", "slowSquat", "singleGlute", "sidePlank", "legRaise"],
        note: "单腿臀桥每侧10～12次，侧平板每侧30秒"
    },
    6: {
        type: "A 训练日",
        subtitle: "全身力量 · 推拉下肢核心",
        exercises: ["pushup", "tableRow", "reverseLunge", "gluteBridge", "deadBug", "plank"],
        note: "本周最后一个力量日，注意动作质量"
    },
    7: {
        type: "休息日",
        subtitle: "散步 · 拉伸 · 恢复",
        exercises: [],
        note: "休息也是训练的一部分，放松身心"
    }
};

const STORE_FILE = "training-checkin-v1.json";

function filePath() {
    const fm = FileManager.local();
    return fm.joinPath(fm.libraryDirectory(), STORE_FILE);
}

function defaultState() {
    const checkins = {};
    for (let d = 1; d <= 7; d++) {
        checkins[d] = {};
        WORKOUTS[d].exercises.forEach((key) => { checkins[d][key] = false; });
    }
    return { day: 1, checkins };
}

function sanitizeState(raw) {
    const state = defaultState();
    if (!raw || typeof raw !== "object") return state;
    if (Number.isInteger(raw.day) && WORKOUTS[raw.day]) state.day = raw.day;
    if (raw.checkins && typeof raw.checkins === "object") {
        for (let d = 1; d <= 7; d++) {
            const saved = raw.checkins[d];
            if (!saved || typeof saved !== "object") continue;
            WORKOUTS[d].exercises.forEach((key) => { state.checkins[d][key] = saved[key] === true; });
        }
    }
    return state;
}

function loadState() {
    try {
        const fm = FileManager.local(), p = filePath();
        if (fm.fileExists(p)) return sanitizeState(JSON.parse(fm.readString(p)));
    } catch (e) { /* 损坏或首次运行：从默认值开始 */ }
    return defaultState();
}

function saveState(state) {
    const fm = FileManager.local();
    fm.writeString(filePath(), JSON.stringify(state));
}

function isDayComplete(state, day) {
    const list = WORKOUTS[day].exercises;
    return list.length > 0 && list.every((key) => state.checkins[day][key] === true);
}

function completedDays(state) {
    let n = 0;
    for (let d = 1; d <= 6; d++) if (isDayComplete(state, d)) n++;
    return n;
}

function doneCount(state, day) {
    return WORKOUTS[day].exercises.filter((key) => state.checkins[day][key] === true).length;
}

// widgetAction.id: "toggle:1:pushup"、"day:3"、"prev-day"、"next-day"
function applyAction(state, id) {
    const parts = String(id || "").split(":");
    if (parts[0] === "toggle" && parts.length === 3) {
        const day = Number(parts[1]), key = parts[2];
        if (!WORKOUTS[day] || WORKOUTS[day].exercises.indexOf(key) < 0) return false;
        state.checkins[day][key] = state.checkins[day][key] !== true;
        state.day = day;
        return true;
    }
    if (parts[0] === "day" && parts.length === 2) {
        const day = Number(parts[1]);
        if (!WORKOUTS[day]) return false;
        state.day = day;
        return true;
    }
    if (parts[0] === "prev-day") { state.day = state.day === 1 ? 7 : state.day - 1; return true; }
    if (parts[0] === "next-day") { state.day = state.day === 7 ? 1 : state.day + 1; return true; }
    return false;
}

/* ---------- 小组件绘制工具 ---------- */

function addText(parent, value, opts) {
    opts = opts || {};
    const t = parent.addText(String(value));
    t.font = opts.font || Font.regularSystemFont(12);
    t.textColor = opts.color || C.ink;
    t.lineLimit = opts.lineLimit === undefined ? 1 : opts.lineLimit;
    if (opts.minScale !== undefined) t.minimumScaleFactor = opts.minScale;
    if (opts.align === "center") t.centerAlignText();
    else if (opts.align === "right") t.rightAlignText();
    return t;
}

function addCenteredRow(parent, value, opts) {
    const row = parent.addStack();
    row.centerAlignContent();
    row.addSpacer();
    const t = addText(row, value, opts);
    row.addSpacer();
    return t;
}

function addBadge(parent, value, bg, fg, size) {
    const b = parent.addStack();
    b.centerAlignContent();
    b.backgroundColor = bg;
    b.cornerRadius = 9;
    b.setPadding(3, 8, 3, 8);
    addText(b, value, { font: Font.semiboldSystemFont(size || 10), color: fg });
    return b;
}

function addDayTabs(widget, state) {
    const row = widget.addStack();
    row.centerAlignContent();
    row.addSpacer();
    for (let d = 1; d <= 7; d++) {
        const active = state.day === d;
        const tab = row.addStack();
        tab.size = new Size(32, 25);
        tab.centerAlignContent();
        tab.cornerRadius = 8;
        tab.backgroundColor = active ? C.blue : C.blueSoft;
        tab.addSpacer();
        addText(tab, String(d), { font: Font.semiboldSystemFont(12), color: active ? C.white : C.blue });
        tab.addSpacer();
        tab.setAction("切换到 Day " + d, { id: "day:" + d });
        row.addSpacer();
    }
}

function addLargeRow(widget, state, key) {
    const ex = EXERCISES[key];
    const done = state.checkins[state.day][key] === true;
    const row = widget.addStack();
    row.centerAlignContent();
    row.backgroundColor = done ? C.greenSoft : C.white;
    row.cornerRadius = 9;
    row.setPadding(4, 9, 4, 9);
    row.setAction((done ? "取消打卡：" : "打卡：") + ex.name, { id: "toggle:" + state.day + ":" + key });

    const icon = row.addImage(SFSymbol.named(done ? "checkmark.circle.fill" : "circle").image);
    icon.imageSize = new Size(15, 15);
    icon.tintColor = done ? C.green : C.checkOff;
    row.addSpacer(6);
    addText(row, ex.name, { font: Font.mediumSystemFont(13.5), color: done ? C.green : C.ink, minScale: 0.78 });
    row.addSpacer();
    addText(row, ex.sets + " · " + ex.reps, {
        font: Font.regularSystemFont(9.5), color: done ? C.green : C.sub,
        align: "right", minScale: 0.68
    });
}

function buildLarge(widget, state) {
    widget.backgroundColor = C.bg;
    widget.setPadding(12, 16, 10, 16);
    widget.spacing = 0;
    const w = WORKOUTS[state.day];
    const done = doneCount(state, state.day), total = w.exercises.length;

    const top = widget.addStack();
    top.centerAlignContent();
    addText(top, "训练 · 打卡", { font: Font.boldSystemFont(19), color: C.ink });
    top.addSpacer();
    addBadge(top, "Day " + state.day + " · " + w.type, C.blueSoft, C.blue, 10);
    widget.addSpacer(4);

    const sub = widget.addStack();
    sub.centerAlignContent();
    addText(sub, w.subtitle, { font: Font.mediumSystemFont(11), color: C.sub, minScale: 0.8 });
    widget.addSpacer(6);
    addDayTabs(widget, state);
    widget.addSpacer(7);

    if (total === 0) {
        widget.addSpacer();
        addCenteredRow(widget, "休息日", { font: Font.boldSystemFont(25), color: C.blue });
        widget.addSpacer(4);
        addCenteredRow(widget, w.subtitle, { font: Font.mediumSystemFont(13), color: C.sub });
        widget.addSpacer(4);
        addCenteredRow(widget, w.note, { font: Font.regularSystemFont(10), color: C.sub });
        widget.addSpacer();
    } else {
        w.exercises.forEach((key, i) => {
            if (i > 0) widget.addSpacer(4);
            addLargeRow(widget, state, key);
        });
        widget.addSpacer(5);
        addText(widget, w.note, { font: Font.regularSystemFont(9.5), color: C.sub, minScale: 0.75 });
        widget.addSpacer();
    }

    const foot = widget.addStack();
    foot.centerAlignContent();
    addText(foot, "本周完成 " + completedDays(state) + "/6", { font: Font.semiboldSystemFont(10), color: C.blue });
    foot.addSpacer();
    addText(foot, total === 0 ? "今日：休息日" : "今日进度 " + done + "/" + total, {
        font: Font.mediumSystemFont(10), color: C.sub
    });
}

function addStepButton(parent, symbol, actionId, label) {
    const b = parent.addStack();
    b.size = new Size(23, 22);
    b.centerAlignContent();
    b.cornerRadius = 6;
    b.backgroundColor = C.blueSoft;
    b.addSpacer();
    addText(b, symbol, { font: Font.semiboldSystemFont(15), color: C.blue });
    b.addSpacer();
    b.setAction(label, { id: actionId });
    return b;
}

function addMediumTile(parent, state, key) {
    const ex = EXERCISES[key];
    const done = state.checkins[state.day][key] === true;
    const tile = parent.addStack();
    tile.centerAlignContent();
    tile.backgroundColor = done ? C.greenSoft : C.white;
    tile.cornerRadius = 8;
    tile.setPadding(3, 7, 3, 7);
    tile.setAction((done ? "取消打卡：" : "打卡：") + ex.name, { id: "toggle:" + state.day + ":" + key });
    const icon = tile.addImage(SFSymbol.named(done ? "checkmark.circle.fill" : "circle").image);
    icon.imageSize = new Size(13, 13);
    icon.tintColor = done ? C.green : C.checkOff;
    tile.addSpacer(4);
    addText(tile, ex.short, { font: Font.mediumSystemFont(12), color: done ? C.green : C.ink, minScale: 0.8 });
}

function buildMedium(widget, state) {
    widget.backgroundColor = C.bg;
    widget.setPadding(10, 12, 10, 12);
    widget.spacing = 0;
    const w = WORKOUTS[state.day];
    const done = doneCount(state, state.day), total = w.exercises.length;

    const top = widget.addStack();
    top.centerAlignContent();
    addText(top, "训练 · 打卡", { font: Font.boldSystemFont(15), color: C.ink });
    top.addSpacer();
    addStepButton(top, "‹", "prev-day", "上一天");
    top.addSpacer(4);
    addText(top, "Day " + state.day + "/7", { font: Font.semiboldSystemFont(11), color: C.blue });
    top.addSpacer(4);
    addStepButton(top, "›", "next-day", "下一天");

    widget.addSpacer(2);
    const meta = widget.addStack();
    meta.centerAlignContent();
    addText(meta, w.subtitle, { font: Font.mediumSystemFont(10), color: C.sub, minScale: 0.75 });
    meta.addSpacer();
    addText(meta, (total === 0 ? "今日休息" : "今日 " + done + "/" + total) + " · 本周 " + completedDays(state) + "/6", {
        font: Font.mediumSystemFont(10), color: C.sub
    });
    widget.addSpacer(4);

    if (total === 0) {
        widget.addSpacer();
        addCenteredRow(widget, "休息日", { font: Font.boldSystemFont(21), color: C.blue });
        addCenteredRow(widget, w.subtitle, { font: Font.mediumSystemFont(11), color: C.sub });
        widget.addSpacer();
        return;
    }

    for (let i = 0; i < w.exercises.length; i += 2) {
        const row = widget.addStack();
        row.centerAlignContent();
        addMediumTile(row, state, w.exercises[i]);
        row.addSpacer();
        if (w.exercises[i + 1]) addMediumTile(row, state, w.exercises[i + 1]);
        if (i + 2 < w.exercises.length) widget.addSpacer(4);
    }
    widget.addSpacer();
}

function buildSmall(widget, state) {
    widget.backgroundColor = C.bg;
    widget.setPadding(12, 12, 12, 12);
    widget.spacing = 0;
    const w = WORKOUTS[state.day];
    const total = w.exercises.length;
    const done = doneCount(state, state.day);

    const title = addText(widget, "训练 · 打卡", { font: Font.semiboldSystemFont(12), color: C.sub });
    title.centerAlignText();
    widget.addSpacer();
    const day = addText(widget, "Day " + state.day, { font: Font.boldSystemFont(27), color: C.ink });
    day.centerAlignText();
    const type = addText(widget, w.type, { font: Font.semiboldSystemFont(11), color: C.blue });
    type.centerAlignText();
    widget.addSpacer();
    const stat = addText(widget, total === 0 ? "休息日" : "今日 " + done + "/" + total + " · 本周 " + completedDays(state) + "/6", {
        font: Font.mediumSystemFont(11), color: C.sub
    });
    stat.centerAlignText();
    widget.addSpacer();
    const hint = addText(widget, "请用中号或大号\n小组件来点按打卡", { font: Font.regularSystemFont(9), color: C.sub, lineLimit: 2 });
    hint.centerAlignText();
}

async function main() {
    const state = loadState();
    const actionId = args.widgetAction && args.widgetAction.id;
    if (actionId) {
        if (applyAction(state, actionId)) saveState(state);
        Script.complete();
        return;
    }

    const family = config.widgetFamily || "large";
    const widget = new ListWidget();
    if (family === "small") buildSmall(widget, state);
    else if (family === "medium") buildMedium(widget, state);
    else buildLarge(widget, state);

    if (config.runsInWidget) {
        Script.setWidget(widget);
    } else {
        await widget.presentLarge();
    }
    Script.complete();
}

await main();
