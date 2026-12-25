(() => {
  const STORE_KEY = "toy-pendant-dispatch-demo-v3";
  const frame = document.getElementById("stageFrame");
  const viewSwitch = document.getElementById("viewSwitch");
  const resetBtn = document.getElementById("resetBtn");

  const seed = () => ({
    employees: [
      { id: "E001", name: "小林", badge: "BD-2008", cardCode: "EMP-2008", type: "外发工", process: "串扣" },
      { id: "E002", name: "阿芳", badge: "BD-2001", cardCode: "EMP-2001", type: "厂内工", process: "打钉" },
      { id: "E003", name: "阿强", badge: "BD-2003", cardCode: "EMP-2003", type: "厂内工", process: "打钉" },
    ],
    customers: [
      { id: "C01", name: "童趣礼品", style: "小鹿挂件", material: "半成品公仔 + 银色龙虾扣" },
      { id: "C02", name: "星海玩具", style: "小熊挂件", material: "半成品公仔 + 金色龙虾扣" },
    ],
    products: [
      {
        id: "P01",
        name: "小鹿挂件",
        route: "打钉 → 串扣",
        unitWeightG: 13,
        aux: "银色龙虾扣",
        auxUnitG: 2.4,
        steps: [
          { name: "来料入库", code: "BC-鹿-IN", qty: 1000, status: "done" },
          { name: "打钉", code: "BC-鹿-钉", qty: 650, status: "current" },
          { name: "串扣", code: "BC-鹿-串", qty: 350, status: "current" },
          { name: "成品出货", code: "BC-鹿-OUT", qty: 0, status: "wait" },
        ],
      },
      {
        id: "P02",
        name: "小熊挂件",
        route: "粘合 → 打钉 → 串扣",
        unitWeightG: 18,
        aux: "金色龙虾扣",
        auxUnitG: 2.6,
        steps: [
          { name: "来料入库", code: "BC-熊-IN", qty: 0, status: "wait" },
          { name: "粘合", code: "BC-熊-粘", qty: 0, status: "wait" },
          { name: "打钉", code: "BC-熊-钉", qty: 0, status: "wait" },
          { name: "串扣", code: "BC-熊-串", qty: 0, status: "wait" },
          { name: "成品出货", code: "BC-熊-OUT", qty: 0, status: "wait" },
        ],
      },
    ],
    settings: {
      weighTol: 2.0,
      lossTol: 5,
      station: "收发台-01",
      scannerModel: "扫码枪（可替换）",
      printerModel: "热敏小票机（可替换）",
      scales: [
        { id: "S1", name: "1号秤·公仔", preset: "小鹿公仔 13g", model: "CN计数秤A（可替换）" },
        { id: "S2", name: "2号秤·银扣", preset: "银色龙虾扣 2.4g", model: "CN计数秤B（可替换）" },
        { id: "S3", name: "3号秤·金扣", preset: "金色龙虾扣 2.6g", model: "CN计数秤C（可替换）" },
      ],
    },
    inventory: {
      main: [
        { name: "小鹿半成品公仔", qty: 650, unit: "个", grams: 8450 },
        { name: "银色龙虾扣", qty: 746, unit: "个", grams: 1790 },
      ],
      aux: [{ name: "包装袋", qty: 2000, unit: "个" }],
      finished: [{ name: "小鹿挂件成品", qty: 0, unit: "个" }],
    },
    tasks: [
      { id: "T-钉-01", product: "小鹿挂件", process: "打钉", customer: "童趣礼品", status: "员工持有", qty: 650, owed: 650, heldBy: "阿芳", piece: 0 },
      { id: "T-串-01", product: "小鹿挂件", process: "串扣", customer: "童趣礼品", status: "员工持有", qty: 350, owed: 150, heldBy: "小林", piece: 200 },
      { id: "T-钉-02", product: "小鹿挂件", process: "打钉", customer: "童趣礼品", status: "已完成", qty: 350, owed: 0, heldBy: "阿强", piece: 350 },
    ],
    txns: [
      { id: "X9001", type: "来货入库", who: "收发员", detail: "小鹿公仔打样 13g×1000 · 银扣 1100", time: "08:40", piece: 0 },
      { id: "X9002", type: "员工领料", who: "阿芳", detail: "打钉领公仔 650 个", time: "09:05", piece: 0 },
      { id: "X9003", type: "员工交货", who: "阿强", detail: "打钉交回 350 · 转串扣待发", time: "10:20", piece: 350 },
      { id: "X9004", type: "员工领料", who: "小林", detail: "串扣领 350 公仔 + 银扣 354", time: "10:35", piece: 0 },
      { id: "X9005", type: "员工交货", who: "小林", detail: "串扣第一次交 200 · 仍欠 150", time: "14:10", piece: 200 },
    ],
    alerts: [
      { text: "小林串扣单仍欠 150 个（可外发超期关注）", level: "warn" },
      { text: "打钉在制 650 个 · 卡在厂内", level: "warn" },
      { text: "银色龙虾扣库存 746 · 够本批收尾", level: "ok" },
    ],
    batch: {
      inbound: 1000,
      shipped: 0,
      loss: 0,
      style: "小鹿挂件",
      customer: "童趣礼品",
    },
  });

  let state = load();
  let view = "pc";
  let page = "dispatch";
  let op = null;
  let activeScale = "S1";
  let liveWeightG = 0;
  let stable = false;
  let scaleTimer = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return seed();
      return { ...seed(), ...JSON.parse(raw) };
    } catch {
      return seed();
    }
  }
  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  }
  function toast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2400);
  }
  function nowTime() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  function uid(prefix) {
    return `${prefix}${String(Math.floor(Math.random() * 9000) + 1000)}`;
  }
  function statusBadge(s) {
    if (s === "待领") return "badge-wait";
    if (s === "员工持有") return "badge-hold";
    if (s === "已完成") return "badge-done";
    return "badge-out";
  }
  function pieceSum() {
    return state.txns.reduce((n, t) => n + (t.piece || 0), 0);
  }
  function unitGForScale() {
    if (activeScale === "S1") return 13;
    if (activeScale === "S2") return 2.4;
    return 2.6;
  }
  function pcsFromWeight(g) {
    const u = unitGForScale();
    return u > 0 ? Math.round(g / u) : 0;
  }

  function stopScaleSim() {
    if (scaleTimer) {
      clearInterval(scaleTimer);
      scaleTimer = null;
    }
  }

  function startScaleSim(targetG) {
    stopScaleSim();
    liveWeightG = 0;
    stable = false;
    let tick = 0;
    scaleTimer = setInterval(() => {
      tick += 1;
      const noise = (Math.random() - 0.5) * (stable ? 0.3 : 4);
      const progress = Math.min(1, tick / 8);
      liveWeightG = Number((targetG * progress + noise).toFixed(1));
      if (tick >= 10) {
        liveWeightG = Number(targetG.toFixed(1));
        stable = true;
        stopScaleSim();
      }
      const wEl = frame.querySelector("#liveWeight");
      const pEl = frame.querySelector("#livePcs");
      const sEl = frame.querySelector("#stableTag");
      if (wEl) wEl.innerHTML = `${liveWeightG}<span class="unit">g</span>`;
      if (pEl) pEl.textContent = `自动换算 ≈ ${pcsFromWeight(liveWeightG)} 个`;
      if (sEl) {
        sEl.className = stable ? "stable-ok" : "stable-ok stable-wait";
        sEl.textContent = stable ? "已稳定 · 可确认" : "读数中…";
      }
      const mw = frame.querySelector("#matchWeight");
      if (mw) updateMatchUI();
    }, 180);
  }

  function updateMatchUI() {
    const box = frame.querySelector("#matchBox");
    const need = Number(frame.querySelector("#needAuxG")?.dataset.need || 0);
    if (!box || !need) return;
    const ok = Math.abs(liveWeightG - need) <= need * (state.settings.weighTol / 100) || (liveWeightG >= need * 0.98 && liveWeightG <= need * 1.05);
    box.classList.toggle("green", ok && stable);
    const status = frame.querySelector("#matchStatus");
    if (status) status.textContent = ok && stable ? "达标变绿 · 可确认发料" : "请继续加扣 / 等待稳定";
  }

  function render() {
    stopScaleSim();
    if (view === "boss") {
      frame.innerHTML = renderBoss();
      return;
    }
    frame.innerHTML = renderPc();
    bindPc();
  }

  function renderBoss() {
    const hold = state.tasks.filter((t) => t.status === "员工持有");
    const owed = hold.reduce((n, t) => n + (t.owed || 0), 0);
    const inProc = hold.reduce((n, t) => n + (t.qty || 0), 0);
    return `
      <div class="boss-shell">
        <div class="boss-notch"></div>
        <div class="boss-screen">
          <div class="boss-hd">
            <div class="sub">老板手机看板 · 本厂隔离账号</div>
            <h2>三笔账随时查清</h2>
          </div>
          <div class="boss-cards">
            <div class="boss-card"><div class="k">客户货在制</div><div class="v">${inProc}</div></div>
            <div class="boss-card"><div class="k">员工欠货</div><div class="v">${owed}</div></div>
            <div class="boss-card"><div class="k">已出货</div><div class="v">${state.batch.shipped}</div></div>
            <div class="boss-card"><div class="k">损耗</div><div class="v">${state.batch.loss}</div></div>
          </div>
          <div class="boss-list">
            <h3>在制 / 待出 / 外发超期</h3>
            ${state.alerts
              .map(
                (a) => `
              <div class="alert-row">
                <span>${a.text}</span>
                <span class="${a.level === "risk" ? "r" : "w"}">${a.level === "ok" ? "正常" : a.level === "risk" ? "缺料" : "催交"}</span>
              </div>`
              )
              .join("")}
            <div class="alert-row">
              <span>本月计件累计（点开可追原单）</span>
              <span class="w">${pieceSum()} 件</span>
            </div>
            <p class="empty" style="padding-top:14px">客户货还剩多少、卡在哪道工序；每人领交欠；月底每款每工序件数。</p>
          </div>
        </div>
      </div>`;
  }

  function navItem(id, label) {
    return `<button type="button" class="nav-item ${page === id ? "active" : ""}" data-page="${id}"><span class="dot"></span>${label}</button>`;
  }

  function renderPc() {
    return `
      <div class="pc-shell">
        <div class="titlebar">
          <div class="traffic"><span class="r"></span><span class="y"></span><span class="g"></span></div>
          <div class="titlebar-name">玩具挂件来料加工 · PC 收发台</div>
          <div class="titlebar-meta">${state.settings.station}</div>
        </div>
        <div class="pc-body">
          <nav class="nav">
            <div class="nav-group">现场核心</div>
            ${navItem("dispatch", "调度中心")}
            <div class="nav-group">档案与规则</div>
            ${navItem("employees", "员工管理")}
            ${navItem("customers", "客户管理")}
            ${navItem("products", "产品管理")}
            ${navItem("settings", "系统设置")}
            <div class="nav-group">进度与对账</div>
            ${navItem("production", "生产管理")}
            ${navItem("inventory", "库存管理")}
            ${navItem("reports", "数据报表")}
          </nav>
          <section class="main">${renderMain()}</section>
        </div>
      </div>`;
  }

  function renderMain() {
    const titles = {
      dispatch: ["调度中心", "一人收发台：称重发料 · 收货记账 · 打单（工人刷工牌即可）"],
      employees: ["员工管理", "每人一张工卡条码 · 刷卡领交 · 可补打工卡"],
      customers: ["客户管理", "客户 · 款式 · 物料分账（同款扣子不串客户）"],
      products: ["产品管理", "多工序流程可视化 · 每环节独立条码 · 单件克重"],
      settings: ["系统设置", "多秤切换 · 容差 · 硬件型号可替换 · 权限"],
      production: ["生产管理", "待领 / 持有 / 欠数 / 已完成 · 转工序"],
      inventory: ["库存管理", "公仔主料 · 龙虾扣辅料 · 成品余额"],
      reports: ["数据报表", "原单流水 · 计件 · 损耗 · 可导出 Excel"],
    };
    const [title, sub] = titles[page] || titles.dispatch;
    return `
      <div class="main-top">
        <div>
          <h2>${title}</h2>
          <p>${sub}</p>
        </div>
        <div class="hw-chip"><span class="pulse"></span>自动称重已开 · ${state.settings.scales.length} 台秤可切换</div>
      </div>
      <div class="main-scroll">${pageContent()}</div>`;
  }

  function pageContent() {
    if (page === "dispatch") return renderDispatch();
    if (page === "employees") return renderEmployees();
    if (page === "customers") return simpleTable(["客户", "款式", "关联物料"], state.customers.map((c) => [c.name, c.style, c.material]));
    if (page === "products") return renderProducts();
    if (page === "settings") return renderSettings();
    if (page === "production") return renderProduction();
    if (page === "inventory") return renderInventory();
    if (page === "reports") return renderReports();
    return "";
  }

  function renderFlow(product, highlight) {
    const steps = product.steps || [];
    return `
      <div class="flow">
        ${steps
          .map((s, i) => {
            let cls = s.status || "wait";
            if (highlight && s.name === highlight) cls = "current";
            return `<div class="flow-step ${cls}">
              <div class="n">工序 ${i + 1}</div>
              <h4>${s.name}</h4>
              <div class="bc">${s.code}</div>
              <div class="meta">${s.qty ? `在制/累计 ${s.qty}` : "待进入"} · ${cls === "done" ? "已完成" : cls === "current" ? "进行中" : "未开始"}</div>
            </div>`;
          })
          .join("")}
      </div>`;
  }

  function renderEmployees() {
    return `
      <p class="story">客户补充：每个员工一张<strong>工卡</strong>。收发台刷工卡识别身份，工人不自己操作系统。</p>
      <div class="badge-cards">
        ${state.employees
          .map(
            (e) => `
          <div class="emp-card">
            <div class="idcard">
              <div class="tiny">FACTORY WORK CARD · 工卡</div>
              <div class="code">${e.cardCode}</div>
              <div class="tiny" style="margin-top:6px">${e.badge}</div>
            </div>
            <div class="name">${e.name}</div>
            <div class="sub">${e.type} · 主工序 ${e.process}</div>
          </div>`
          )
          .join("")}
      </div>
      <div class="panel" style="margin-top:12px">
        <div class="panel-hd"><h3>工卡档案</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>工号</th><th>姓名</th><th>工卡条码</th><th>工牌号</th><th>类型</th><th>主工序</th></tr></thead>
            <tbody>
              ${state.employees
                .map((e) => `<tr><td>${e.id}</td><td>${e.name}</td><td>${e.cardCode}</td><td>${e.badge}</td><td>${e.type}</td><td>${e.process}</td></tr>`)
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderProducts() {
    return state.products
      .map(
        (p) => `
      <div class="panel">
        <div class="panel-hd">
          <h3>${p.name} · 工序流程</h3>
          <span style="font-size:12px;color:var(--muted)">单件 ${p.unitWeightG}g · 辅料 ${p.aux}</span>
        </div>
        <div class="panel-bd">
          <p style="margin:0 0 10px;font-size:12px;color:var(--muted)">客户反馈：多工序产品要把流程体现出来；每个环节有独立条码（料框/工序码）。</p>
          ${renderFlow(p)}
        </div>
      </div>`
      )
      .join("");
  }

  function simpleTable(headers, rows) {
    return `
      <div class="panel">
        <div class="panel-hd"><h3>档案列表</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
            <tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
      </div>`;
  }

  function scalePanel(extra = "") {
    return `
      <div class="scale-board">
        <div class="scale-live">
          <div class="scale-tabs">
            ${state.settings.scales
              .map(
                (s) =>
                  `<button type="button" class="scale-tab ${activeScale === s.id ? "active" : ""}" data-scale="${s.id}">${s.name}</button>`
              )
              .join("")}
          </div>
          <div class="row">
            <span class="label">自动称重净重</span>
            <span id="stableTag" class="stable-ok stable-wait">待机</span>
          </div>
          <div id="liveWeight" class="weight">0.0<span class="unit">g</span></div>
          <div id="livePcs" class="pcs">自动换算 ≈ 0 个</div>
          <div class="actions" style="margin-top:12px">
            <button type="button" class="btn btn-amber" id="readScale">读取稳定重量</button>
            <button type="button" class="btn btn-secondary" id="tareScale">去皮</button>
          </div>
        </div>
        <div>${extra}</div>
      </div>`;
  }

  function renderDispatch() {
    if (op) return renderOpForm(op);
    const hold = state.tasks.filter((t) => t.status === "员工持有").length;
    const owed = state.tasks.reduce((n, t) => n + (t.owed || 0), 0);
    const deer = state.products.find((p) => p.id === "P01");
    return `
      <p class="story">客户反馈：「流程差不多」——已补<strong>工序流程</strong>、<strong>每环节条码</strong>、<strong>员工工卡</strong>。样本：小鹿 1,000 个，打钉→串扣；小林串扣仍欠 150。</p>
      <div class="panel">
        <div class="panel-hd"><h3>小鹿挂件 · 工序流程（多环节可视化）</h3><span style="font-size:12px;color:var(--muted)">每环节独立条码</span></div>
        <div class="panel-bd">${renderFlow(deer)}</div>
      </div>
      <div class="grid-4">
        <div class="stat"><div class="k">来料入库</div><div class="v">${state.batch.inbound}</div><div class="s">个 · 小鹿</div></div>
        <div class="stat"><div class="k">员工持有单</div><div class="v">${hold}</div><div class="s">含外发</div></div>
        <div class="stat"><div class="k">欠货合计</div><div class="v">${owed}</div><div class="s">个</div></div>
        <div class="stat"><div class="k">计件累计</div><div class="v">${pieceSum()}</div><div class="s">件</div></div>
      </div>
      <div class="panel">
        <div class="panel-hd"><h3>现场收发操作</h3><span style="font-size:12px;color:var(--muted)">刷工卡 + 扫环节条码</span></div>
        <div class="panel-bd">
          <div class="ops">
            <button type="button" class="op-card" data-op="inbound"><span class="tag">IN</span><h4>来货入库</h4><p>取样 20 个打样 → 整批称重换算件数 · 银扣另记</p></button>
            <button type="button" class="op-card" data-op="pick"><span class="tag">领</span><h4>员工领料</h4><p>刷工牌 → 扫工序框码 → 自动称重 → 打小票</p></button>
            <button type="button" class="op-card" data-op="return"><span class="tag">交</span><h4>员工交货</h4><p>对照原单扣欠数 · 分次交回 · 损耗结清计件</p></button>
            <button type="button" class="op-card" data-op="ship"><span class="tag">OUT</span><h4>成品出货</h4><p>客户分批提货 · 打印两联交接单</p></button>
          </div>
        </div>
      </div>
      <div class="panel">
        <div class="panel-hd"><h3>最近收发流水</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>单号</th><th>类型</th><th>人员</th><th>明细</th><th>时间</th></tr></thead>
            <tbody>
              ${[...state.txns]
                .reverse()
                .slice(0, 8)
                .map((t) => `<tr><td>${t.id}</td><td>${t.type}</td><td>${t.who}</td><td>${t.detail}</td><td>${t.time}</td></tr>`)
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderOpForm(type) {
    const map = {
      inbound: { title: "来货入库 · 自动打样称重", tip: "数 20 个上秤读净重算单件克重，再整批称重换算入库件数" },
      pick: { title: "员工领料 · 刷牌 + 自动称重", tip: "串扣时系统提示应配银扣克数，边加边看，达标变绿" },
      return: { title: "员工交货 · 原单欠数", tip: "分次交回保留欠数；损耗在容差内可结清并计件" },
      ship: { title: "成品出货 · 分批提货", tip: "对上来料 / 出货 / 损耗；打印两联交接单" },
    };
    const m = map[type];
    const empOpts = state.employees.map((e) => `<option value="${e.id}">${e.name} · ${e.badge} · ${e.type}</option>`).join("");
    const holdTasks = state.tasks.filter((t) => t.status === "员工持有");
    const taskOpts = holdTasks.map((t) => `<option value="${t.id}">${t.id} · ${t.process} · ${t.heldBy} · 欠${t.owed}</option>`).join("");

    let fields = "";
    let side = `<div class="match-box"><div class="label" style="font-size:12px;color:var(--muted)">操作提示</div><div class="big" style="font-size:15px;font-weight:600;margin-top:8px">先选秤 → 点「读取稳定重量」→ 确认提交</div><div class="hint-line">旧秤无法直连时可授权手填净重并注明原因（演示用自动读数）。</div></div>`;

    if (type === "inbound") {
      fields = `
        <div class="field"><label>客户 / 款式</label><select id="fCust"><option>童趣礼品 · 小鹿挂件</option><option>星海玩具 · 小熊挂件</option></select></div>
        <div class="field"><label>批次</label><input id="fBatch" value="B-鹿-${new Date().toISOString().slice(5, 10).replace("-", "")}" /></div>
        <div class="field"><label>打样件数</label><input id="fSampleN" type="number" value="20" /></div>
        <div class="field"><label>打样净重(g) · 自动</label><input id="fSampleW" type="number" value="260" /></div>
        <div class="field"><label>整批净重(g) · 自动</label><input id="fBatchW" type="number" value="13000" /></div>
        <div class="field"><label>银扣另入库(个)</label><input id="fAux" type="number" value="1100" /></div>`;
      side = `<div class="match-box"><div style="font-size:12px;color:var(--muted)">单件克重</div><div class="big" id="unitCalc">13.0 g</div><div class="hint-line">260g ÷ 20 ≈ 13g/个；13000g ÷ 13g = 1000 个入库</div></div>`;
    } else     if (type === "pick") {
      const needG = 350 * 2.4;
      fields = `
        <div class="field full">
          <label>刷员工工卡</label>
          <div class="scan-row">
            <div class="field" style="margin:0"><input id="fCard" placeholder="扫工卡条码 EMP-xxxx" value="" /></div>
            <button type="button" class="btn btn-amber" id="scanCard">模拟刷工卡</button>
          </div>
        </div>
        <div class="field"><label>识别员工</label><select id="fEmp">${empOpts}</select></div>
        <div class="field">
          <label>扫工序环节条码</label>
          <select id="fProc">
            <option value="nail">打钉 · BC-鹿-钉</option>
            <option value="hook" selected>串扣 · BC-鹿-串</option>
          </select>
        </div>
        <div class="field"><label>公仔称重(g)</label><input id="fWeight" type="number" value="4550" /></div>
        <div class="field"><label>应配银扣(g)</label><input id="fNeed" type="number" value="${needG}" readonly /></div>
        <div class="field full"><label>实发银扣称重(g) · 跟秤</label><input id="fAuxW" type="number" value="0" /></div>`;
      side = `
        <div class="match-box" id="matchBox">
          <div style="font-size:12px;color:var(--muted)">当前环节条码</div>
          <div class="big" style="font-size:18px;letter-spacing:0.08em">BC-鹿-串</div>
          <div class="hint-line">多工序产品：扫对环节码才发料；错扫别家/别环节会拦截</div>
          <div style="margin-top:10px;font-size:12px;color:var(--muted)">辅料目标 ${needG} g</div>
          <div class="hint-line" id="matchStatus">切换 2号秤 · 边加扣边看，达标变绿</div>
          <span id="needAuxG" data-need="${needG}" hidden></span>
          <div id="matchWeight" hidden></div>
        </div>`;
    } else if (type === "return") {
      fields = `
        <div class="field full">
          <label>刷员工工卡</label>
          <div class="scan-row">
            <div class="field" style="margin:0"><input id="fCard" placeholder="扫工卡条码 EMP-xxxx" value="" /></div>
            <button type="button" class="btn btn-amber" id="scanCard">模拟刷工卡</button>
          </div>
        </div>
        <div class="field"><label>识别员工</label><select id="fEmp">${empOpts}</select></div>
        <div class="field"><label>原单（持有中）</label><select id="fTask">${taskOpts || "<option value=''>暂无持有单</option>"}</select></div>
        <div class="field"><label>交回净重(g)</label><input id="fWeight" type="number" value="1911" /></div>
        <div class="field"><label>交回件数</label><input id="fQty" type="number" value="147" /></div>
        <div class="field full"><label>结清方式</label><select id="fClose"><option value="keep">保留欠数（还有货在家）</option><option value="settle">确认做完 · 容差内记损耗结清</option></select></div>`;
      side = `<div class="match-box"><div style="font-size:12px;color:var(--muted)">原单追溯</div><div class="big" style="font-size:15px">工卡 + 环节条码 + 原领料单</div><div class="hint-line">交回后可转下一工序；点开数字可追到人·款·工序</div></div>`;
    } else {
      fields = `
        <div class="field"><label>客户</label><select id="fCust"><option>童趣礼品</option></select></div>
        <div class="field"><label>提货件数</label><input id="fQty" type="number" value="300" /></div>
        <div class="field"><label>交接确认</label><select id="fSign"><option>已打印两联 · 双方签字</option><option>待客户确认</option></select></div>
        <div class="field"><label>备注</label><input id="fNote" value="第一批提货" /></div>`;
    }

    const deer = state.products.find((p) => p.id === "P01");
    const highlight = type === "pick" || type === "return" ? (type === "pick" ? "串扣" : "串扣") : type === "inbound" ? "来料入库" : "成品出货";
    return `
      <div class="panel">
        <div class="panel-hd">
          <h3>${m.title}</h3>
          <button type="button" class="btn btn-secondary" id="backOp">返回调度台</button>
        </div>
        <div class="panel-bd">
          <p style="margin:0 0 12px;font-size:12px;color:var(--muted)">${m.tip}</p>
          <div style="margin-bottom:12px">${renderFlow(deer, highlight)}</div>
          ${scalePanel(side)}
          <div class="form-grid">${fields}</div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" id="manualWeight">授权手填净重</button>
            <button type="button" class="btn btn-primary" id="submitOp">确认提交并打单</button>
          </div>
        </div>
      </div>`;
  }

  function renderSettings() {
    return `
      <div class="panel">
        <div class="panel-hd"><h3>工位 · 多秤 · 硬件（可替换）</h3></div>
        <div class="panel-bd">
          <div class="form-grid">
            <div class="field"><label>收发台</label><input id="setStation" value="${state.settings.station}" /></div>
            <div class="field"><label>称重容差(%)</label><input id="setTol" type="number" step="0.1" value="${state.settings.weighTol}" /></div>
            <div class="field"><label>损耗容差(个)</label><input id="setLoss" type="number" value="${state.settings.lossTol}" /></div>
            <div class="field"><label>扫码枪</label><input id="setScanner" value="${state.settings.scannerModel}" /></div>
          </div>
          <div class="table-wrap" style="margin-top:12px">
            <table>
              <thead><tr><th>秤位</th><th>预设</th><th>型号（可换）</th></tr></thead>
              <tbody>
                ${state.settings.scales.map((s) => `<tr><td>${s.name}</td><td>${s.preset}</td><td>${s.model}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-primary" id="saveSettings">保存设置</button>
          </div>
          <p style="margin:12px 0 0;font-size:12px;color:var(--muted)">客户确认称重需自动化；一个收发台可放多台秤轮流称不同配件。无协议旧秤可授权手填。</p>
        </div>
      </div>`;
  }

  function renderProduction() {
    const codeOf = (proc) => {
      if (proc === "打钉") return "BC-鹿-钉";
      if (proc === "串扣") return "BC-鹿-串";
      if (proc === "粘合") return "BC-熊-粘";
      return "-";
    };
    return `
      <div class="panel">
        <div class="panel-hd"><h3>任务 · 欠数 · 转工序</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>单号</th><th>工序</th><th>环节条码</th><th>产品</th><th>持有人</th><th>领数</th><th>欠数</th><th>已计件</th><th>状态</th></tr></thead>
            <tbody>
              ${state.tasks
                .map(
                  (t) => `<tr>
                  <td>${t.id}</td><td>${t.process}</td><td>${codeOf(t.process)}</td><td>${t.product}</td><td>${t.heldBy}</td>
                  <td>${t.qty}</td><td>${t.owed}</td><td>${t.piece || 0}</td>
                  <td><span class="badge ${statusBadge(t.status)}">${t.status}</span></td>
                </tr>`
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderInventory() {
    const block = (title, rows, cols) => `
      <div class="panel">
        <div class="panel-hd"><h3>${title}</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
    return (
      block(
        "主料 / 辅料",
        state.inventory.main
          .map((r) => `<tr><td>${r.name}</td><td>${r.qty}</td><td>${r.grams || "-"}</td><td>${r.unit}</td></tr>`)
          .join(""),
        ["物料", "件数余额", "克重余额", "单位"]
      ) +
      block(
        "成品",
        state.inventory.finished.map((r) => `<tr><td>${r.name}</td><td>${r.qty}</td><td>${r.unit}</td></tr>`).join(""),
        ["成品", "余额", "单位"]
      )
    );
  }

  function renderReports() {
    const remain = state.batch.inbound - state.batch.shipped - state.batch.loss;
    return `
      <div class="grid-4">
        <div class="stat"><div class="k">来料</div><div class="v">${state.batch.inbound}</div></div>
        <div class="stat"><div class="k">出货</div><div class="v">${state.batch.shipped}</div></div>
        <div class="stat"><div class="k">损耗</div><div class="v">${state.batch.loss}</div></div>
        <div class="stat"><div class="k">仍在厂</div><div class="v">${remain}</div></div>
      </div>
      <div class="panel">
        <div class="panel-hd"><h3>原单流水 / 计件明细（可追到人·款·工序）</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>单号</th><th>类型</th><th>人员</th><th>明细</th><th>计件</th><th>时间</th></tr></thead>
            <tbody>
              ${[...state.txns]
                .reverse()
                .map((t) => `<tr><td>${t.id}</td><td>${t.type}</td><td>${t.who}</td><td>${t.detail}</td><td>${t.piece || "-"}</td><td>${t.time}</td></tr>`)
                .join("")}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function bindPc() {
    frame.querySelectorAll("[data-page]").forEach((btn) => {
      btn.addEventListener("click", () => {
        page = btn.dataset.page;
        op = null;
        render();
      });
    });
    frame.querySelectorAll("[data-op]").forEach((btn) => {
      btn.addEventListener("click", () => {
        op = btn.dataset.op;
        activeScale = op === "pick" ? "S2" : "S1";
        render();
      });
    });
    const back = frame.querySelector("#backOp");
    if (back) back.addEventListener("click", () => { op = null; render(); });

    frame.querySelectorAll("[data-scale]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeScale = btn.dataset.scale;
        const tabs = frame.querySelectorAll("[data-scale]");
        tabs.forEach((t) => t.classList.toggle("active", t === btn));
        toast(`已切换 ${btn.textContent}`);
      });
    });

    const scanCard = frame.querySelector("#scanCard");
    if (scanCard) {
      scanCard.addEventListener("click", () => {
        const empSel = frame.querySelector("#fEmp");
        const cardInput = frame.querySelector("#fCard");
        const emp = state.employees.find((e) => e.id === empSel.value) || state.employees[0];
        if (empSel) empSel.value = emp.id;
        if (cardInput) cardInput.value = emp.cardCode;
        toast(`已刷工卡 ${emp.cardCode} → ${emp.name}`);
      });
    }

    const procSel = frame.querySelector("#fProc");
    if (procSel) {
      procSel.addEventListener("change", () => {
        const code = procSel.value === "nail" ? "BC-鹿-钉" : "BC-鹿-串";
        const box = frame.querySelector("#matchBox .big");
        if (box) box.textContent = code;
        toast(`已扫环节条码 ${code}`);
      });
    }

    const readBtn = frame.querySelector("#readScale");
    if (readBtn) {
      readBtn.addEventListener("click", () => {
        let target = 4550;
        if (op === "inbound") target = activeScale === "S1" ? 260 : 2640;
        if (op === "pick") target = activeScale === "S2" ? 849.6 : 4550;
        if (op === "return") target = 1911;
        if (op === "ship") target = 3900;
        startScaleSim(target);
        toast("正在自动读取秤重…稳定后可确认");
      });
    }
    const tare = frame.querySelector("#tareScale");
    if (tare) tare.addEventListener("click", () => { liveWeightG = 0; stable = false; toast("已去皮"); render(); });

    const manual = frame.querySelector("#manualWeight");
    if (manual) {
      manual.addEventListener("click", () => {
        const w = frame.querySelector("#fWeight") || frame.querySelector("#fSampleW") || frame.querySelector("#fAuxW");
        if (w) {
          w.value = String(liveWeightG || w.value);
          toast("已授权手填：写入当前读数并留痕（演示）");
        }
      });
    }

    // sync live weight into aux field while matching
    const auxObserver = frame.querySelector("#fAuxW");
    if (auxObserver) {
      const sync = setInterval(() => {
        if (!frame.contains(auxObserver)) {
          clearInterval(sync);
          return;
        }
        if (activeScale === "S2" && liveWeightG > 0) auxObserver.value = String(liveWeightG);
        updateMatchUI();
      }, 200);
    }

    const sampleW = frame.querySelector("#fSampleW");
    const sampleN = frame.querySelector("#fSampleN");
    const unitCalc = frame.querySelector("#unitCalc");
    const syncUnit = () => {
      if (!unitCalc || !sampleW || !sampleN) return;
      const n = Number(sampleN.value) || 1;
      const u = Number(sampleW.value) / n;
      unitCalc.textContent = `${u.toFixed(1)} g`;
    };
    if (sampleW) sampleW.addEventListener("input", syncUnit);
    if (sampleN) sampleN.addEventListener("input", syncUnit);

    const submit = frame.querySelector("#submitOp");
    if (submit) submit.addEventListener("click", () => submitOp());

    const saveSet = frame.querySelector("#saveSettings");
    if (saveSet) {
      saveSet.addEventListener("click", () => {
        state.settings.station = frame.querySelector("#setStation").value.trim() || state.settings.station;
        state.settings.weighTol = Number(frame.querySelector("#setTol").value) || state.settings.weighTol;
        state.settings.lossTol = Number(frame.querySelector("#setLoss").value) || state.settings.lossTol;
        state.settings.scannerModel = frame.querySelector("#setScanner").value.trim() || state.settings.scannerModel;
        save();
        toast("设置已保存");
        render();
      });
    }
  }

  function submitOp() {
    if (op === "inbound") {
      const sampleN = Number(frame.querySelector("#fSampleN").value);
      const sampleW = Number(frame.querySelector("#fSampleW").value);
      const batchW = Number(frame.querySelector("#fBatchW").value);
      const aux = Number(frame.querySelector("#fAux").value);
      const unit = sampleW / sampleN;
      const pcs = Math.round(batchW / unit);
      state.batch.inbound = pcs;
      state.inventory.main = [
        { name: "小鹿半成品公仔", qty: pcs, unit: "个", grams: batchW },
        { name: "银色龙虾扣", qty: aux, unit: "个", grams: Math.round(aux * 2.4) },
      ];
      state.txns.push({
        id: uid("X"),
        type: "来货入库",
        who: "收发员",
        detail: `打样 ${unit.toFixed(1)}g × 入库 ${pcs} · 银扣 ${aux}`,
        time: nowTime(),
        piece: 0,
      });
      toast(`入库完成：公仔 ${pcs} 个，银扣 ${aux} 个`);
    } else if (op === "pick") {
      const emp = state.employees.find((e) => e.id === frame.querySelector("#fEmp").value);
      const proc = frame.querySelector("#fProc").value;
      const weight = Number(frame.querySelector("#fWeight").value);
      const auxW = Number(frame.querySelector("#fAuxW").value);
      const pcs = Math.round(weight / 13);
      const auxPcs = Math.round(auxW / 2.4) || Math.round(pcs * 1.01);
      if (proc === "hook") {
        const need = pcs * 2.4;
        if (auxW > 0 && Math.abs(auxW - need) > need * 0.08) {
          toast("银扣重量未达标，请继续加扣至变绿");
          return;
        }
        const doll = state.inventory.main.find((m) => m.name.includes("公仔"));
        const buckle = state.inventory.main.find((m) => m.name.includes("银"));
        if (doll) doll.qty = Math.max(0, doll.qty - pcs);
        if (buckle) buckle.qty = Math.max(0, buckle.qty - auxPcs);
        state.tasks.unshift({
          id: uid("T-串-"),
          product: "小鹿挂件",
          process: "串扣",
          customer: "童趣礼品",
          status: "员工持有",
          qty: pcs,
          owed: pcs,
          heldBy: emp.name,
          piece: 0,
        });
        state.txns.push({
          id: uid("X"),
          type: "员工领料",
          who: emp.name,
          detail: `串扣领 ${pcs} 公仔 + 银扣 ${auxPcs} · 小票已打`,
          time: nowTime(),
          piece: 0,
        });
      } else {
        state.tasks.unshift({
          id: uid("T-钉-"),
          product: "小鹿挂件",
          process: "打钉",
          customer: "童趣礼品",
          status: "员工持有",
          qty: pcs,
          owed: pcs,
          heldBy: emp.name,
          piece: 0,
        });
        state.txns.push({
          id: uid("X"),
          type: "员工领料",
          who: emp.name,
          detail: `打钉领公仔 ${pcs} 个`,
          time: nowTime(),
          piece: 0,
        });
      }
      toast(`领料完成：${emp.name}`);
    } else if (op === "return") {
      const emp = state.employees.find((e) => e.id === frame.querySelector("#fEmp").value);
      const task = state.tasks.find((t) => t.id === frame.querySelector("#fTask").value);
      const qty = Number(frame.querySelector("#fQty").value);
      const close = frame.querySelector("#fClose").value;
      if (!task) {
        toast("请选择原单");
        return;
      }
      task.owed = Math.max(0, task.owed - qty);
      task.piece = (task.piece || 0) + qty;
      if (task.process === "串扣") {
        const fin = state.inventory.finished.find((f) => f.name.includes("小鹿"));
        if (fin) fin.qty += qty;
      }
      if (close === "settle") {
        if (task.owed <= state.settings.lossTol) {
          state.batch.loss += task.owed;
          task.owed = 0;
          task.status = "已完成";
          toast(`已结清：计件 ${task.piece}，损耗已记`);
        } else {
          toast("欠数超出损耗容差，不能强行结清（需权限）");
          save();
          render();
          return;
        }
      } else {
        toast(`已交 ${qty}，原单仍欠 ${task.owed}`);
      }
      state.txns.push({
        id: uid("X"),
        type: "员工交货",
        who: emp.name,
        detail: `${task.process} 交 ${qty} · 原单 ${task.id} · 欠 ${task.owed}`,
        time: nowTime(),
        piece: qty,
      });
    } else if (op === "ship") {
      const qty = Number(frame.querySelector("#fQty").value);
      const sign = frame.querySelector("#fSign").value;
      if (!sign.includes("双方签字")) {
        toast("需双方确认后方可出库");
        return;
      }
      const fin = state.inventory.finished.find((f) => f.name.includes("小鹿"));
      const available = fin ? fin.qty : 0;
      const shipQty = Math.min(qty, available || qty);
      if (fin) fin.qty = Math.max(0, fin.qty - shipQty);
      state.batch.shipped += shipQty;
      state.txns.push({
        id: uid("X"),
        type: "成品出货",
        who: "童趣礼品",
        detail: `提货 ${shipQty} · 两联交接单已打`,
        time: nowTime(),
        piece: 0,
      });
      toast(`出货 ${shipQty} 个，交接单已打印`);
    }
    save();
    op = null;
    page = "dispatch";
    render();
  }

  viewSwitch.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-view]");
    if (!btn) return;
    view = btn.dataset.view;
    viewSwitch.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b === btn));
    render();
  });

  resetBtn.addEventListener("click", () => {
    stopScaleSim();
    state = seed();
    save();
    page = "dispatch";
    op = null;
    toast("演示数据已重置为小鹿挂件样本");
    render();
  });

  render();
})();
