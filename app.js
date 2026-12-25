(() => {
  const STORE_KEY = "factory-dispatch-demo-v1";
  const frame = document.getElementById("stageFrame");
  const viewSwitch = document.getElementById("viewSwitch");
  const resetBtn = document.getElementById("resetBtn");

  const seed = () => ({
    employees: [
      { id: "E001", name: "张伟", badge: "BD-1001", type: "正式工", process: "车床" },
      { id: "E002", name: "李娜", badge: "BD-1002", type: "计件工", process: "抛光" },
      { id: "E003", name: "王强", badge: "BD-1003", type: "计件工", process: "组装" },
    ],
    customers: [
      { id: "C01", name: "华信精密", style: "HX-A12", material: "铝合金棒" },
      { id: "C02", name: "远航机电", style: "YH-B08", material: "不锈钢板" },
    ],
    products: [
      { id: "P01", name: "法兰盘半成品", route: "下料→车削→抛光", unitWeight: 0.085, need: "铝合金棒" },
      { id: "P02", name: "连接件成品", route: "冲压→去毛刺→组装", unitWeight: 0.042, need: "不锈钢板" },
    ],
    settings: {
      weighTol: 2.5,
      scaleModel: "XK3190（可替换）",
      scannerModel: "Honeywell 1900（可替换）",
      station: "调度台-01",
    },
    inventory: {
      main: [{ name: "铝合金棒", qty: 126.4, unit: "kg" }, { name: "不锈钢板", qty: 88.2, unit: "kg" }],
      aux: [{ name: "包装袋", qty: 2400, unit: "个" }],
      finished: [{ name: "法兰盘半成品", qty: 320, unit: "件" }, { name: "连接件成品", qty: 180, unit: "件" }],
    },
    tasks: [
      { id: "T1001", product: "法兰盘半成品", customer: "华信精密", status: "待领", qty: 200, heldBy: "-" },
      { id: "T1002", product: "连接件成品", customer: "远航机电", status: "员工持有", qty: 150, heldBy: "李娜" },
      { id: "T1003", product: "法兰盘半成品", customer: "华信精密", status: "已完成", qty: 100, heldBy: "张伟" },
    ],
    txns: [
      { id: "X9001", type: "来货入库", who: "仓管", detail: "铝合金棒 50kg / 批 B260325", time: "09:12", piece: 0 },
      { id: "X9002", type: "员工领料", who: "李娜", detail: "连接件 · 6.30kg ≈ 150件", time: "09:40", piece: 0 },
      { id: "X9003", type: "员工交货", who: "张伟", detail: "法兰盘 · 原单 T1003 · 100件", time: "11:05", piece: 100 },
    ],
    alerts: [
      { text: "远航机电 YH-B08 交期临近", level: "warn" },
      { text: "不锈钢板库存低于安全线", level: "risk" },
      { text: "T1002 抛光工序待交回", level: "warn" },
    ],
  });

  let state = load();
  let view = "pc";
  let page = "dispatch";
  let op = null;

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
    setTimeout(() => el.remove(), 2200);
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

  function render() {
    if (view === "boss") {
      frame.innerHTML = renderBoss();
      return;
    }
    frame.innerHTML = renderPc();
    bindPc();
  }

  function renderBoss() {
    const wait = state.tasks.filter((t) => t.status === "待领").length;
    const hold = state.tasks.filter((t) => t.status === "员工持有").length;
    const done = state.tasks.filter((t) => t.status === "已完成").length;
    const shortage = state.inventory.main.filter((m) => m.qty < 100).length;
    return `
      <div class="boss-shell">
        <div class="boss-notch"></div>
        <div class="boss-screen">
          <div class="boss-hd">
            <div class="sub">老板手机看板 · 实时预警</div>
            <h2>今日车间概览</h2>
          </div>
          <div class="boss-cards">
            <div class="boss-card"><div class="k">待领任务</div><div class="v">${wait}</div></div>
            <div class="boss-card"><div class="k">员工持有</div><div class="v">${hold}</div></div>
            <div class="boss-card"><div class="k">已完成</div><div class="v">${done}</div></div>
            <div class="boss-card"><div class="k">缺料预警</div><div class="v">${shortage}</div></div>
          </div>
          <div class="boss-list">
            <h3>催交 / 缺料 / 进度</h3>
            ${state.alerts
              .map(
                (a) => `
              <div class="alert-row">
                <span>${a.text}</span>
                <span class="${a.level === "risk" ? "r" : "w"}">${a.level === "risk" ? "缺料" : "催交"}</span>
              </div>`
              )
              .join("")}
            <div class="alert-row">
              <span>今日计件累计</span>
              <span class="w">${pieceSum()} 件</span>
            </div>
            <p class="empty" style="padding-top:18px">数据来自调度中心收发流水，可催交与查缺料。</p>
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
          <div class="titlebar-name">工厂调度中心 · PC 管理端</div>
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
          <section class="main">
            ${renderMain()}
          </section>
        </div>
      </div>`;
  }

  function renderMain() {
    const titles = {
      dispatch: ["调度中心", "现场收发：来货入库 / 员工领料 / 员工交货 / 成品出货"],
      employees: ["员工管理", "工号 · 工牌 · 用工类型，刷卡识别员工"],
      customers: ["客户管理", "客户下的款号 / 物料，领料交回时核对"],
      products: ["产品管理", "工序路线 · 单件重量 · 物料需求"],
      settings: ["系统设置", "操作权限 · 称重误差 · 工位设备（硬件可替换）"],
      production: ["生产管理", "任务：待领 / 员工持有 / 已完成，转工序"],
      inventory: ["库存管理", "主料 · 辅料 · 成品余额，记收发"],
      reports: ["数据报表", "原单流水 · 计件汇总 · 损耗报表"],
    };
    const [title, sub] = titles[page] || titles.dispatch;
    return `
      <div class="main-top">
        <div>
          <h2>${title}</h2>
          <p>${sub}</p>
        </div>
        <div class="hw-chip"><span class="pulse"></span>秤 ${state.settings.scaleModel} · 枪 ${state.settings.scannerModel}</div>
      </div>
      <div class="main-scroll">${pageContent()}</div>`;
  }

  function pageContent() {
    if (page === "dispatch") return renderDispatch();
    if (page === "employees") return simpleTable(["工号", "姓名", "工牌", "类型", "主工序"], state.employees.map((e) => [e.id, e.name, e.badge, e.type, e.process]));
    if (page === "customers") return simpleTable(["客户", "款号", "关联物料"], state.customers.map((c) => [c.name, c.style, c.material]));
    if (page === "products") return simpleTable(["产品", "工序路线", "单件重(kg)", "物料需求"], state.products.map((p) => [p.name, p.route, p.unitWeight, p.need]));
    if (page === "settings") return renderSettings();
    if (page === "production") return renderProduction();
    if (page === "inventory") return renderInventory();
    if (page === "reports") return renderReports();
    return "";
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

  function renderDispatch() {
    if (op) return renderOpForm(op);
    const wait = state.tasks.filter((t) => t.status === "待领").length;
    const hold = state.tasks.filter((t) => t.status === "员工持有").length;
    return `
      <div class="grid-4">
        <div class="stat"><div class="k">今日流水</div><div class="v">${state.txns.length}</div><div class="s">含入库/领料/交货/出货</div></div>
        <div class="stat"><div class="k">待领任务</div><div class="v">${wait}</div><div class="s">可刷卡领料</div></div>
        <div class="stat"><div class="k">员工持有</div><div class="v">${hold}</div><div class="s">待交回</div></div>
        <div class="stat"><div class="k">计件累计</div><div class="v">${pieceSum()}</div><div class="s">件 · 可对账</div></div>
      </div>
      <div class="panel">
        <div class="panel-hd"><h3>现场收发操作</h3><span style="font-size:12px;color:var(--muted)">统一视图 · 原单可追溯</span></div>
        <div class="panel-bd">
          <div class="ops">
            <button type="button" class="op-card" data-op="inbound"><span class="tag">IN</span><h4>来货入库</h4><p>取样 → 称重 → 登记批次，写入主料库存</p></button>
            <button type="button" class="op-card" data-op="pick"><span class="tag">领</span><h4>员工领料</h4><p>刷工牌 → 扫框码 → 称重换算件数 → 打小票</p></button>
            <button type="button" class="op-card" data-op="return"><span class="tag">交</span><h4>员工交货</h4><p>对照原单 → 扣减待交 → 转工序 / 记计件</p></button>
            <button type="button" class="op-card" data-op="ship"><span class="tag">OUT</span><h4>成品出货</h4><p>按批出库 → 双方确认签收 → 扣成品库存</p></button>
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
      inbound: { title: "来货入库", tip: "取样称重后登记批次，硬件型号可在系统设置中替换" },
      pick: { title: "员工领料", tip: "识别员工 + 核对客户款号 + 按单件重换算件数" },
      return: { title: "员工交货", tip: "对照原领料单扣待交，汇总计件" },
      ship: { title: "成品出货", tip: "按批出库，双方确认后扣减成品" },
    };
    const m = map[type];
    const empOpts = state.employees.map((e) => `<option value="${e.id}">${e.name} · ${e.badge}</option>`).join("");
    const custOpts = state.customers.map((c) => `<option value="${c.id}">${c.name} · ${c.style}</option>`).join("");
    const prodOpts = state.products.map((p) => `<option value="${p.id}">${p.name} · ${p.unitWeight}kg</option>`).join("");
    const taskOpts = state.tasks
      .filter((t) => (type === "pick" ? t.status === "待领" : type === "return" ? t.status === "员工持有" : true))
      .map((t) => `<option value="${t.id}">${t.id} · ${t.product} · ${t.status}</option>`)
      .join("");

    let fields = "";
    if (type === "inbound") {
      fields = `
        <div class="field"><label>物料</label><select id="fMaterial"><option>铝合金棒</option><option>不锈钢板</option></select></div>
        <div class="field"><label>称重(kg)</label><input id="fWeight" type="number" step="0.1" value="25.0" /></div>
        <div class="field"><label>批次号</label><input id="fBatch" value="B${Date.now().toString().slice(-6)}" /></div>
        <div class="field"><label>取样结果</label><select id="fSample"><option>合格</option><option>待复检</option></select></div>`;
    } else if (type === "pick") {
      fields = `
        <div class="field"><label>员工（刷工牌）</label><select id="fEmp">${empOpts}</select></div>
        <div class="field"><label>客户款号</label><select id="fCust">${custOpts}</select></div>
        <div class="field"><label>任务单</label><select id="fTask">${taskOpts || "<option value=''>暂无待领任务</option>"}</select></div>
        <div class="field"><label>称重(kg)</label><input id="fWeight" type="number" step="0.01" value="8.50" /></div>
        <div class="field full"><label>框码</label><input id="fBin" value="BIN-${Math.floor(Math.random() * 900) + 100}" /></div>`;
    } else if (type === "return") {
      fields = `
        <div class="field"><label>员工</label><select id="fEmp">${empOpts}</select></div>
        <div class="field"><label>原单（持有中）</label><select id="fTask">${taskOpts || "<option value=''>暂无持有任务</option>"}</select></div>
        <div class="field"><label>交回重量(kg)</label><input id="fWeight" type="number" step="0.01" value="6.30" /></div>
        <div class="field"><label>良品件数</label><input id="fQty" type="number" value="150" /></div>`;
    } else {
      fields = `
        <div class="field"><label>成品</label><select id="fProd">${prodOpts}</select></div>
        <div class="field"><label>客户</label><select id="fCust">${custOpts}</select></div>
        <div class="field"><label>出货件数</label><input id="fQty" type="number" value="50" /></div>
        <div class="field"><label>双方确认</label><select id="fSign"><option>已双方签字</option><option>待客户确认</option></select></div>`;
    }

    return `
      <div class="panel">
        <div class="panel-hd">
          <h3>${m.title}</h3>
          <button type="button" class="btn btn-secondary" id="backOp">返回调度台</button>
        </div>
        <div class="panel-bd">
          <p style="margin:0 0 12px;font-size:12px;color:var(--muted)">${m.tip}</p>
          <div class="form-grid">${fields}</div>
          <div class="actions">
            <button type="button" class="btn btn-ghost" id="simScan">模拟扫码/称重</button>
            <button type="button" class="btn btn-primary" id="submitOp">确认提交</button>
          </div>
        </div>
      </div>`;
  }

  function renderSettings() {
    return `
      <div class="panel">
        <div class="panel-hd"><h3>工位与硬件</h3></div>
        <div class="panel-bd">
          <div class="form-grid">
            <div class="field"><label>工位名称</label><input id="setStation" value="${state.settings.station}" /></div>
            <div class="field"><label>称重误差(%)</label><input id="setTol" type="number" step="0.1" value="${state.settings.weighTol}" /></div>
            <div class="field"><label>电子秤型号（可替换）</label><input id="setScale" value="${state.settings.scaleModel}" /></div>
            <div class="field"><label>扫码枪型号（可替换）</label><input id="setScanner" value="${state.settings.scannerModel}" /></div>
          </div>
          <div class="actions">
            <button type="button" class="btn btn-primary" id="saveSettings">保存设置</button>
          </div>
          <p style="margin:12px 0 0;font-size:12px;color:var(--muted)">客户确认：硬件型号可换；有通讯协议更佳，本演示以串口/HID 抽象接入。</p>
        </div>
      </div>`;
  }

  function renderProduction() {
    return `
      <div class="panel">
        <div class="panel-hd"><h3>生产任务状态</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>任务</th><th>产品</th><th>客户</th><th>数量</th><th>持有人</th><th>状态</th></tr></thead>
            <tbody>
              ${state.tasks
                .map(
                  (t) => `<tr>
                  <td>${t.id}</td><td>${t.product}</td><td>${t.customer}</td><td>${t.qty}</td><td>${t.heldBy}</td>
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
    const block = (title, rows) => `
      <div class="panel">
        <div class="panel-hd"><h3>${title}</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>物料/成品</th><th>余额</th><th>单位</th></tr></thead>
            <tbody>${rows.map((r) => `<tr><td>${r.name}</td><td>${r.qty}</td><td>${r.unit}</td></tr>`).join("")}</tbody>
          </table>
        </div>
      </div>`;
    return block("主料", state.inventory.main) + block("辅料", state.inventory.aux) + block("成品", state.inventory.finished);
  }

  function renderReports() {
    return `
      <div class="grid-4">
        <div class="stat"><div class="k">流水笔数</div><div class="v">${state.txns.length}</div></div>
        <div class="stat"><div class="k">计件合计</div><div class="v">${pieceSum()}</div><div class="s">件</div></div>
        <div class="stat"><div class="k">损耗估计</div><div class="v">1.2</div><div class="s">%</div></div>
        <div class="stat"><div class="k">可追溯单</div><div class="v">${state.txns.length}</div><div class="s">原单查询</div></div>
      </div>
      <div class="panel">
        <div class="panel-hd"><h3>原单流水 / 计件明细</h3></div>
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
        render();
      });
    });
    const back = frame.querySelector("#backOp");
    if (back) back.addEventListener("click", () => { op = null; render(); });

    const sim = frame.querySelector("#simScan");
    if (sim) {
      sim.addEventListener("click", () => {
        const w = frame.querySelector("#fWeight");
        if (w) w.value = (Number(w.value) + (Math.random() * 0.4 - 0.1)).toFixed(2);
        toast("已模拟称重读数 / 扫码枪输入");
      });
    }

    const submit = frame.querySelector("#submitOp");
    if (submit) submit.addEventListener("click", () => submitOp());

    const saveSet = frame.querySelector("#saveSettings");
    if (saveSet) {
      saveSet.addEventListener("click", () => {
        state.settings.station = frame.querySelector("#setStation").value.trim() || state.settings.station;
        state.settings.weighTol = Number(frame.querySelector("#setTol").value) || state.settings.weighTol;
        state.settings.scaleModel = frame.querySelector("#setScale").value.trim() || state.settings.scaleModel;
        state.settings.scannerModel = frame.querySelector("#setScanner").value.trim() || state.settings.scannerModel;
        save();
        toast("系统设置已保存（硬件可替换）");
        render();
      });
    }
  }

  function submitOp() {
    if (op === "inbound") {
      const material = frame.querySelector("#fMaterial").value;
      const weight = Number(frame.querySelector("#fWeight").value);
      const batch = frame.querySelector("#fBatch").value;
      const sample = frame.querySelector("#fSample").value;
      if (sample !== "合格") {
        toast("取样未合格，已登记待复检（未入库）");
        return;
      }
      const row = state.inventory.main.find((m) => m.name === material);
      if (row) row.qty = Number((row.qty + weight).toFixed(1));
      state.txns.push({
        id: uid("X"),
        type: "来货入库",
        who: "仓管",
        detail: `${material} ${weight}kg / 批 ${batch}`,
        time: nowTime(),
        piece: 0,
      });
      toast("来货入库完成");
    } else if (op === "pick") {
      const empId = frame.querySelector("#fEmp").value;
      const taskId = frame.querySelector("#fTask").value;
      const weight = Number(frame.querySelector("#fWeight").value);
      const emp = state.employees.find((e) => e.id === empId);
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) {
        toast("请选择待领任务");
        return;
      }
      const prod = state.products.find((p) => p.name === task.product);
      const pcs = prod ? Math.round(weight / prod.unitWeight) : task.qty;
      task.status = "员工持有";
      task.heldBy = emp.name;
      task.qty = pcs;
      const inv = state.inventory.main.find((m) => m.name === (prod ? prod.need : ""));
      if (inv) inv.qty = Number(Math.max(0, inv.qty - weight).toFixed(1));
      state.txns.push({
        id: uid("X"),
        type: "员工领料",
        who: emp.name,
        detail: `${task.product} · ${weight}kg ≈ ${pcs}件 · 小票已打`,
        time: nowTime(),
        piece: 0,
      });
      toast(`领料完成：${emp.name} 持有 ${pcs} 件`);
    } else if (op === "return") {
      const empId = frame.querySelector("#fEmp").value;
      const taskId = frame.querySelector("#fTask").value;
      const qty = Number(frame.querySelector("#fQty").value);
      const emp = state.employees.find((e) => e.id === empId);
      const task = state.tasks.find((t) => t.id === taskId);
      if (!task) {
        toast("请选择持有中的原单");
        return;
      }
      task.status = "已完成";
      task.heldBy = emp.name;
      const fin = state.inventory.finished.find((f) => f.name === task.product);
      if (fin) fin.qty += qty;
      state.txns.push({
        id: uid("X"),
        type: "员工交货",
        who: emp.name,
        detail: `${task.product} · 原单 ${task.id} · ${qty}件`,
        time: nowTime(),
        piece: qty,
      });
      toast("交货完成，已记计件并转工序");
    } else if (op === "ship") {
      const prodId = frame.querySelector("#fProd").value;
      const custId = frame.querySelector("#fCust").value;
      const qty = Number(frame.querySelector("#fQty").value);
      const sign = frame.querySelector("#fSign").value;
      if (sign !== "已双方签字") {
        toast("需双方确认后方可出库");
        return;
      }
      const prod = state.products.find((p) => p.id === prodId);
      const cust = state.customers.find((c) => c.id === custId);
      const fin = state.inventory.finished.find((f) => f.name === prod.name);
      if (fin) fin.qty = Math.max(0, fin.qty - qty);
      state.txns.push({
        id: uid("X"),
        type: "成品出货",
        who: cust.name,
        detail: `${prod.name} · ${qty}件 · 双方确认`,
        time: nowTime(),
        piece: 0,
      });
      toast("成品出货完成");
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
    state = seed();
    save();
    page = "dispatch";
    op = null;
    toast("演示数据已重置");
    render();
  });

  render();
})();
