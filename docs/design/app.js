/* DebugEverything 管理台 · 原型交互（无框架、无构建、file:// 可直接打开） */
(function () {
  var D = window.DH_DATA;

  var S = {
    route: 'overview',
    incidentId: 'INC-2041',
    demo: 'normal', // normal | empty | loading | error | noperm
    anno: false,
    evidence: 'log',
    tab: 'timeline',
    step: 1,
    reportStep: 1,
    notice: '',
  };

  var STATE_LABEL = {
    Reported: '已上报',
    Analyzing: '分析中',
    AwaitingBranch: '待指定分支',
    Reproduced: '已复现',
    FixProposed: '已修复待确认',
    FixApproved: '修复已批准',
    Releasing: '发布中',
    Released: '已发布',
    RolledBack: '已回滚',
    Closed: '已关闭',
    Rejected: '已拒绝',
    Cancelled: '已取消',
  };

  var STATE_TAG = {
    Reported: 'tag-orange',
    Analyzing: 'tag-blue',
    AwaitingBranch: 'tag-orange',
    Reproduced: 'tag-purple',
    FixProposed: 'tag-blue',
    FixApproved: 'tag-blue',
    Releasing: 'tag-blue',
    Released: 'tag-green',
    RolledBack: 'tag-red',
    Closed: 'tag-default',
    Rejected: 'tag-default',
    Cancelled: 'tag-default',
  };

  var CRUMB = {
    overview: '现场 / 总览',
    sites: '现场 / 列表',
    onboarding: '现场 / 接入程序',
    incidents: '运营 / 工单',
    incident: '运营 / 工单 / 详情',
    report: '现场端 / 本地报障页',
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function siteName(id) {
    var s = D.sites.filter(function (x) {
      return x.id === id;
    })[0];
    return s ? s.name : id;
  }

  function appName(id) {
    var a = D.apps.filter(function (x) {
      return x.id === id;
    })[0];
    return a ? a.name : id;
  }

  function tag(text, cls) {
    return '<span class="tag ' + cls + '">' + esc(text) + '</span>';
  }

  function sev(p) {
    return '<span class="sev sev-' + p + '">' + p + '</span>';
  }

  function anno(text) {
    return '<span class="anno">' + esc(text) + '</span>';
  }

  /* ── 五态包装 ─────────────────────────────────────────── */
  function emptyState(title, desc, action) {
    return (
      '<div class="state">' +
      '<div class="icon">🗂</div>' +
      '<div class="title">' + esc(title) + '</div>' +
      '<div class="desc">' + esc(desc) + '</div>' +
      (action || '') +
      '</div>'
    );
  }

  function errorState() {
    return (
      '<div class="state">' +
      '<div class="icon">⚠️</div>' +
      '<div class="title">加载失败：无法连接服务端</div>' +
      '<div class="desc">已重试 2 次，最近一次 3 秒前。可能是现场网络中断或服务端未启动。' +
      '请检查网络后重试，或查看 <a href="#">服务状态页</a>。</div>' +
      '<button class="btn btn-primary" data-act="retry">重新加载</button>' +
      '</div>'
    );
  }

  function nopermState(title, need) {
    return (
      '<div class="state">' +
      '<div class="icon">🔒</div>' +
      '<div class="title">没有访问「' + esc(title) + '」的权限</div>' +
      '<div class="desc">该页面需要「' + esc(need) + '」角色。请联系平台管理员为你的账号授予该角色，' +
      '或切换到一个有权限的现场。</div>' +
      '<button class="btn">申请权限</button>' +
      '</div>'
    );
  }

  function skeletonCard(rows) {
    var out = '<div class="card"><div class="skeleton" style="width:180px;height:20px"></div>';
    for (var i = 0; i < rows; i++) {
      out += '<div class="skeleton" style="width:' + (90 - i * 8) + '%"></div>';
    }
    return out + '</div>';
  }

  /* ── P02 总览 ─────────────────────────────────────────── */
  function renderOverview() {
    if (S.demo === 'empty') {
      return (
        '<h1 class="page-title">总览</h1>' +
        '<p class="page-desc">还没有任何现场接入。</p>' +
        emptyState(
          '还没有现场',
          '接入第一个现场程序后，这里会显示现场健康、待处理工单与发布进度。',
          '<button class="btn btn-primary" data-route="onboarding">接入第一个程序</button>'
        )
      );
    }

    var online = D.sites.filter(function (s) {
      return s.online;
    }).length;

    var stats =
      '<div class="grid grid-4" style="margin-bottom:16px">' +
      stat('现场在线', online + ' / ' + D.sites.length, '2 个现场 24h 内有上报', false) +
      stat('待处理工单', '5', '其中 P1 有 2 条', false) +
      stat('P0 / P1 工单', '2', '需要今天处理', true) +
      stat('进行中发布', '1', 'MES 2.3.2 · 灰度 2/12', false) +
      '</div>';

    var siteRows = D.sites
      .map(function (s) {
        return (
          '<tr>' +
          '<td>' + esc(s.name) + '</td>' +
          '<td class="muted">' + esc(s.region) + '</td>' +
          '<td>' + s.apps + '</td>' +
          '<td class="mono">' + esc(s.agentVersion) + '</td>' +
          '<td>' + (s.online ? tag('● 在线', 'tag-green') : tag('● 离线', 'tag-default')) + '</td>' +
          '<td class="muted">' + esc(s.lastSeen) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    var incRows = D.incidents
      .slice(0, 3)
      .map(function (i) {
        return (
          '<div class="row" style="padding:10px 0;border-bottom:1px solid var(--c-border-2);align-items:flex-start">' +
          '<div>' + sev(i.severity) + '</div>' +
          '<div style="flex:1;min-width:0">' +
          '<div style="cursor:pointer" data-open="' + i.id + '">' + esc(i.title) + '</div>' +
          '<div class="small muted mt-1">' + esc(siteName(i.siteId)) + ' · ' + esc(appName(i.appId)) + '</div>' +
          '</div>' +
          '<div>' + tag(STATE_LABEL[i.state], STATE_TAG[i.state]) + '</div>' +
          '</div>'
        );
      })
      .join('');

    return (
      '<h1 class="page-title">总览</h1>' +
      '<p class="page-desc">最近 24 小时的现场健康、待处理工单与发布进度。</p>' +
      stats +
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-title">现场健康<span class="extra">' +
      '<a href="#" data-route="sites">查看全部</a></span></div>' +
      '<table class="table"><thead><tr><th>现场</th><th>地区</th><th>程序</th><th>Agent</th><th>状态</th><th>最近上报</th></tr></thead>' +
      '<tbody>' + siteRows + '</tbody></table></div>' +
      '<div class="card"><div class="card-title">待处理工单<span class="extra">' +
      '<a href="#" data-route="incidents">查看全部</a></span></div>' + incRows + '</div>' +
      '</div>'
    );
  }

  function stat(label, value, sub, danger) {
    return (
      '<div class="stat' + (danger ? ' danger' : '') + '">' +
      '<div class="label">' + esc(label) + '</div>' +
      '<div class="value">' + esc(value) + '</div>' +
      '<div class="sub">' + esc(sub) + '</div>' +
      '</div>'
    );
  }

  /* ── P03 现场列表 ─────────────────────────────────────── */
  function renderSites() {
    if (S.demo === 'empty') {
      return (
        '<h1 class="page-title">现场</h1>' +
        '<p class="page-desc">管理所有接入的现场与 Agent 状态。</p>' +
        emptyState('还没有现场', '接入第一个现场后，可以在这里看到 Agent 版本与在线状态。',
          '<button class="btn btn-primary" data-route="onboarding">+ 接入程序</button>')
      );
    }

    var rows = D.sites
      .map(function (s) {
        return (
          '<tr>' +
          '<td>' + esc(s.name) + '</td>' +
          '<td class="muted">' + esc(s.region) + '</td>' +
          '<td>' + s.apps + '</td>' +
          '<td class="mono">' + esc(s.agentVersion) + '</td>' +
          '<td>' + (s.online ? tag('● 在线', 'tag-green') : tag('● 离线', 'tag-default')) + '</td>' +
          '<td class="muted">' + esc(s.lastSeen) + '</td>' +
          '<td class="actions"><a href="#" data-route="onboarding">详情</a></td>' +
          '</tr>'
        );
      })
      .join('');

    return (
      '<div class="row">' +
      '<div><h1 class="page-title">现场</h1>' +
      '<p class="page-desc">管理所有接入的现场与 Agent 状态；一个现场可以同时挂 WebUI 与 WindowsUI 程序。</p></div>' +
      '<span class="spacer" style="flex:1"></span>' +
      '<button class="btn btn-primary" data-route="onboarding">+ 接入程序</button>' +
      '</div>' +
      '<div class="card"><table class="table">' +
      '<thead><tr><th>现场</th><th>地区</th><th>程序数</th><th>Agent 版本</th><th>状态</th><th>最近上报</th><th>操作</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>'
    );
  }

  /* ── P05 接入向导 ─────────────────────────────────────── */
  function renderOnboarding() {
    var steps =
      '<div class="steps">' +
      ['1 选择现场', '2 填写契约', '3 安装 Agent']
        .map(function (t, i) {
          return '<div class="step' + (S.step === i + 1 ? ' active' : '') + '">' + t + '</div>';
        })
        .join('') +
      '</div>';

    if (S.demo === 'loading') {
      return '<h1 class="page-title">接入程序</h1>' + steps + skeletonCard(6);
    }

    if (S.step === 1) {
      var opts = D.sites
        .map(function (s) {
          return '<option>' + esc(s.name) + '（' + esc(s.region) + '）</option>';
        })
        .join('');
      return (
        '<h1 class="page-title">接入程序</h1>' +
        '<p class="page-desc">接入只需要填一份契约，平台不改代码。AI 模式决定采集能力。</p>' +
        steps +
        '<div class="card">' +
        field('现场', '<select class="select">' + opts + '</select>', true) +
        field('程序名称', '<input class="input" value="MES 主系统" />', true) +
        field('UI 模式', '<div class="row">' +
          '<button class="btn btn-primary btn-sm">WebUI</button>' +
          '<button class="btn btn-sm">WindowsUI</button>' +
          '</div>' +
          '<div class="small muted mt-1">WebUI 支持页面快照；WindowsUI 支持会话内截图与事件日志。</div>', true) +
        '<div class="row end mt-4"><button class="btn btn-primary" data-act="step2">下一步</button></div>' +
        '</div>'
      );
    }

    if (S.step === 2) {
      return (
        '<h1 class="page-title">接入程序</h1>' + steps +
        '<div class="card">' +
        (S.notice ? '<div class="err-msg" style="margin-bottom:12px">' + esc(S.notice) + '</div>' : '') +
        '<div class="grid grid-2">' +
        '<div>' +
        field('程序目录', '<input class="input" value="" placeholder="/opt/mes" />', true, '必填：程序所在目录，Agent 从这里开始自动分析') +
        field('版本来源', '<select class="select"><option>文件（VERSION）</option><option>环境变量</option><option>git 提交</option><option>程序集版本</option></select>', true) +
        field('日志路径', '<input class="input" value="logs/*.log" />', true) +
        '</div>' +
        '<div>' +
        field('SQLite 数据库文件', '<input class="input" value="data/app.db" />', true, 'v1 只支持 SQLite，直接给库文件路径') +
        field('健康检查地址', '<input class="input" value="http://127.0.0.1:8080/health" />', true) +
        field('启动 / 停止命令', '<input class="input" value="systemctl start mes" />', false) +
        '</div></div>' +
        '<div class="divider"></div>' +
        '<div class="card-title" style="font-size:14px">升级与回滚（三个脚本都必须存在，否则包会被判非法）</div>' +
        '<div class="grid grid-2">' +
        field('安装脚本', '<input class="input" value="scripts/install.sh" />', true) +
        field('健康检查脚本', '<input class="input" value="scripts/health.sh" />', true) +
        field('回滚脚本', '<input class="input" value="scripts/rollback.sh" />', true) +
        '</div>' +
        '<div class="row end mt-4">' +
        '<button class="btn" data-act="step1">上一步</button>' +
        '<button class="btn btn-primary" data-act="validate">校验并保存' + anno('SaveContract → 校验') + '</button>' +
        '</div></div>'
      );
    }

    return (
      '<h1 class="page-title">接入程序</h1>' + steps +
      '<div class="card">' +
      '<div class="card-title">契约已保存，复制下列命令到现场服务器执行</div>' +
      '<pre class="log-view" style="max-height:220px">curl -fsSL https://debugeverything.example.com/install.sh | sh -s -- \\\n' +
      '  --server https://debugeverything.example.com \\\n' +
      '  --token dh_site_7f3c9a2b1e \\\n' +
      '  --app mes-main</pre>' +
      '<div class="small muted mt-3">安装后 Agent 会自动注册并开始心跳；契约可在管理台随时修改，旧契约自动失效。</div>' +
      '<div class="row end mt-4"><button class="btn btn-primary" data-route="sites">完成，回到现场列表</button></div>' +
      '</div>'
    );
  }

  function field(label, control, required, hint) {
    return (
      '<div class="form-row">' +
      '<label class="form-label">' + (required ? '<span class="req">*</span>' : '') + esc(label) +
      (hint ? '<span class="hint">' + esc(hint) + '</span>' : '') + '</label>' +
      control +
      '</div>'
    );
  }

  /* ── P06 工单列表 ─────────────────────────────────────── */
  function renderIncidents() {
    if (S.demo === 'empty') {
      return (
        '<h1 class="page-title">工单</h1>' +
        '<p class="page-desc">所有现场问题的处理进度。</p>' +
        emptyState('还没有工单', '工单会在现场 Agent 发现异常、或现场运维提交报障时自动创建。',
          '<button class="btn btn-primary" data-route="onboarding">接入一个程序</button>')
      );
    }

    var rows = D.incidents
      .map(function (i) {
        return (
          '<tr class="inc-row" data-open="' + i.id + '" style="cursor:pointer">' +
          '<td class="mono">' + i.id + '</td>' +
          '<td>' + esc(i.title) + '</td>' +
          '<td>' + esc(siteName(i.siteId)) + '</td>' +
          '<td>' + esc(appName(i.appId)) + '</td>' +
          '<td>' + sev(i.severity) + '</td>' +
          '<td>' + tag(STATE_LABEL[i.state], STATE_TAG[i.state]) + '</td>' +
          '<td class="muted">' + (i.trigger === 'auto' ? '自动发现' : '用户报障') + '</td>' +
          '<td class="muted">' + esc(i.createdAt) + '</td>' +
          '</tr>'
        );
      })
      .join('');

    return (
      '<h1 class="page-title">工单</h1>' +
      '<p class="page-desc">所有现场问题的处理进度；点击任意一行进入详情。</p>' +
      '<div class="card tight">' +
      '<div class="row" style="flex-wrap:wrap">' +
      '<input class="input" style="width:240px" placeholder="搜索标题 / 编号" />' +
      '<select class="select" style="width:150px"><option>全部状态</option><option>分析中</option><option>已复现</option></select>' +
      '<select class="select" style="width:130px"><option>全部级别</option><option>P1</option><option>P2</option></select>' +
      '<select class="select" style="width:150px"><option>全部现场</option></select>' +
      '</div></div>' +
      '<div class="card"><table class="table">' +
      '<thead><tr><th>编号</th><th>标题</th><th>现场</th><th>程序</th><th>级别</th><th>状态</th><th>触发</th><th>创建时间</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="row end mt-3"><span class="small muted">共 ' + D.incidents.length + ' 条</span></div>' +
      '</div>'
    );
  }

  /* ── P07 工单详情 ─────────────────────────────────────── */
  function renderIncident() {
    var inc = D.incidents.filter(function (x) {
      return x.id === S.incidentId;
    })[0] || D.incidents[0];

    if (S.demo === 'loading') {
      return '<h1 class="page-title">加载中…</h1>' + skeletonCard(8);
    }

    var tabs = [
      ['timeline', '时间线'],
      ['evidence', '证据'],
      ['repro', '复现报告'],
      ['fix', '修复审阅'],
      ['release', '发布记录'],
    ]
      .map(function (t) {
        return '<div class="tab' + (S.tab === t[0] ? ' active' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</div>';
      })
      .join('');

    var head =
      '<div class="row" style="align-items:flex-start">' +
      '<div style="flex:1">' +
      '<h1 class="page-title">' + esc(inc.title) + '</h1>' +
      '<div class="row small muted mt-1">' + sev(inc.severity) + tag(STATE_LABEL[inc.state], STATE_TAG[inc.state]) +
      '<span>' + esc(siteName(inc.siteId)) + '</span><span>·</span><span>' + esc(appName(inc.appId)) + '</span>' +
      '<span>·</span><span class="mono">v' + esc(inc.version) + ' / ' + esc(inc.commit || '—') + '</span>' +
      '<span>·</span><span>' + esc(inc.createdAt) + '</span></div>' +
      '</div>' +
      '<div class="row">' +
      '<button class="btn" data-act="branch">指定分支' + anno('SpecifyBranch → Analyzing') + '</button>' +
      '<button class="btn btn-danger" data-act="rollback">回滚' + anno('Rollback → RolledBack') + '</button>' +
      '</div></div>';

    var body = '';
    if (S.tab === 'timeline') body = renderTimeline(inc);
    if (S.tab === 'evidence') body = renderEvidence();
    if (S.tab === 'repro') body = renderRepro(inc);
    if (S.tab === 'fix') body = renderFix(inc);
    if (S.tab === 'release') body = renderRelease();

    return head + '<div class="tabs">' + tabs + '</div>' + body;
  }

  function renderTimeline(inc) {
    var items = D.timeline[inc.id] || [
      { at: inc.createdAt, actor: 'system', from: '—', to: STATE_LABEL[inc.state], reason: inc.summary },
    ];
    var lis = items
      .map(function (t) {
        return (
          '<li><div class="tl-title">' + esc(t.to) + '</div>' +
          '<div class="tl-meta">' + esc(t.at) + ' · ' + esc(t.actor) + ' · ' + esc(t.reason) + '</div></li>'
        );
      })
      .join('');
    return (
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-title">状态时间线</div><ul class="timeline">' + lis + '</ul></div>' +
      '<div class="card"><div class="card-title">操作</div>' +
      '<p class="small muted">每个操作都对应状态机的一个事件；不在迁移表里的按钮不会出现。</p>' +
      '<div class="row" style="flex-wrap:wrap">' +
      '<button class="btn btn-primary" data-act="analyze">开始分析' + anno('StartAnalysis → Analyzing') + '</button>' +
      '<button class="btn" data-act="reproduced">标记已复现' + anno('MarkReproduced → Reproduced') + '</button>' +
      '<button class="btn" data-act="propose">提出修复' + anno('ProposeFix → FixProposed') + '</button>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="small muted">当前状态：' + esc(STATE_LABEL[inc.state]) + '</div>' +
      '</div></div>'
    );
  }

  function renderEvidence() {
    var list = D.evidence.items
      .map(function (it) {
        var icon = { log: '📄', sqlite: '🗄', page: '🖼', state: '🧩' }[it.kind] || '📄';
        return (
          '<div class="evidence-item' + (S.evidence === it.id ? ' active' : '') + '" data-ev="' + it.id + '">' +
          '<span>' + icon + '</span><span style="flex:1;min-width:0">' + esc(it.name.split('/').pop()) + '</span>' +
          '<span class="kind">' + it.kind + '</span></div>'
        );
      })
      .join('');

    var body = '';
    if (S.evidence === 'log') {
      body =
        '<div class="row" style="margin-bottom:8px">' +
        '<input class="input" style="width:220px" placeholder="过滤关键字（如 500）" />' +
        '<span class="small muted">共 11 行 · 命中 1 处</span></div>' +
        '<div class="log-view">' +
        D.logLines
          .map(function (l) {
            var cls = /ERROR/.test(l) ? 'err' : /WARN/.test(l) ? 'warn' : '';
            return '<div class="' + cls + '">' + esc(l) + '</div>';
          })
          .join('') +
        '</div>';
    } else if (S.evidence === 'db') {
      body =
        '<div class="small muted" style="margin-bottom:8px">在线备份 · 12 张表 · 156 MB · 含 Orders / WorkOrders / Users</div>' +
        '<table class="table"><thead><tr><th>表</th><th>行数</th><th>采样</th></tr></thead><tbody>' +
        '<tr><td class="mono">Orders</td><td>51,203</td><td class="muted">前 20 行已随包</td></tr>' +
        '<tr><td class="mono">WorkOrders</td><td>8,441</td><td class="muted">前 20 行已随包</td></tr>' +
        '<tr><td class="mono">Users</td><td>312</td><td class="muted">前 20 行已随包</td></tr>' +
        '</tbody></table>';
    } else if (S.evidence === 'page') {
      body =
        '<div class="small muted" style="margin-bottom:8px">无头浏览器按证据重放后的页面快照（用户当时看到的画面）</div>' +
        '<div class="snapshot">' + fakePageSnapshot() + '</div>';
    } else {
      body =
        '<div class="small muted" style="margin-bottom:8px">进程 / 端口 / 内存 / 磁盘</div>' +
        '<pre class="log-view" style="max-height:300px">' +
        esc('{\n  "process": { "pid": 4412, "name": "mes-api", "cpu": "38%", "rss": "1.2GB", "uptime": "6d4h" },\n  "ports": [8080, 5432],\n  "disk": { "data": "82%", "logs": "91%" },\n  "health": { "url": "/health", "lastStatus": 200, "latencyMs": 12 }\n}') +
        '</pre>';
    }

    return (
      '<div class="card">' +
      '<div class="card-title">证据包 <span class="extra mono">b-7f3c9a · 212 MB · gzip' +
      (D.evidence.degraded ? ' · 不完整' : ' · 完整') + '</span></div>' +
      '<div class="evidence-grid"><div class="evidence-list">' + list + '</div>' +
      '<div class="evidence-body">' + body + '</div></div></div>'
    );
  }

  function fakePageSnapshot() {
    return (
      '<svg width="100%" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="360" fill="#ffffff"/>' +
      '<rect width="640" height="44" fill="#f0f2f5"/>' +
      '<rect x="16" y="14" width="120" height="16" rx="3" fill="#d9d9d9"/>' +
      '<rect x="24" y="72" width="180" height="12" rx="2" fill="#e6e6e6"/>' +
      '<rect x="24" y="96" width="592" height="1" fill="#f0f0f0"/>' +
      '<rect x="24" y="112" width="120" height="13" rx="2" fill="#e6e6e6"/>' +
      '<rect x="24" y="140" width="592" height="36" fill="#fafafa" stroke="#f0f0f0"/>' +
      '<rect x="24" y="188" width="592" height="36" fill="#ffffff" stroke="#f0f0f0"/>' +
      '<rect x="24" y="236" width="592" height="36" fill="#fafafa" stroke="#f0f0f0"/>' +
      '<rect x="200" y="150" width="420" height="140" rx="6" fill="#fff2f0" stroke="#ffccc7"/>' +
      '<text x="410" y="196" text-anchor="middle" font-size="34" font-weight="700" fill="#cf1322">500</text>' +
      '<text x="410" y="224" text-anchor="middle" font-size="13" fill="#cf1322">导出失败：请求超时</text>' +
      '<text x="410" y="248" text-anchor="middle" font-size="11" fill="#8c8c8c">请稍后重试，或联系管理员</text>' +
      '</svg>'
    );
  }

  function renderRepro(inc) {
    var r = D.repro;
    return (
      '<div class="grid grid-2">' +
      '<div class="card"><div class="card-title">复现报告 <span class="extra">' +
      tag('复现成功', 'tag-green') + '</span></div>' +
      '<div class="small muted">最小复现步骤</div>' +
      '<ol class="small" style="line-height:2">' +
      r.steps.map(function (s) { return '<li>' + esc(s.replace(/^\d+\.\s*/, '')) + '</li>'; }).join('') +
      '</ol>' +
      '<div class="divider"></div>' +
      '<div class="small muted">根因</div><div>' + esc(r.rootCause) + '</div>' +
      '</div>' +
      '<div class="card"><div class="card-title">修复方案</div>' +
      '<div>' + esc(r.fix) + '</div>' +
      '<div class="divider"></div>' +
      '<div class="small muted">回归测试</div><div>' + esc(r.tests) + '</div>' +
      '<div class="row end mt-4"><button class="btn btn-primary" data-act="propose">生成修复并提交' +
      anno('ProposeFix → FixProposed') + '</button></div>' +
      '</div></div>'
    );
  }

  function renderFix(inc) {
    var diff = D.diff
      .map(function (d) {
        var bg = d.t === 'add' ? '#f6ffed' : d.t === 'del' ? '#fff2f0' : '#fff';
        var color = d.t === 'add' ? '#389e0d' : d.t === 'del' ? '#cf1322' : '#595959';
        return '<div style="background:' + bg + ';color:' + color + ';padding:2px 8px">' + esc(d.text) + '</div>';
      })
      .join('');
    return (
      '<div class="card"><div class="card-title">修复审阅' +
      '<span class="extra">fix/INC-2041 · 1 个文件 · +2 / -1</span></div>' +
      '<div class="mono" style="border:1px solid var(--c-border-2);border-radius:6px;overflow:hidden">' + diff + '</div>' +
      '<div class="row mt-4">' +
      '<span class="small muted">审阅人不能是提交者（自审会被拒绝）</span><span style="flex:1"></span>' +
      '<button class="btn danger" data-act="reject">打回' + anno('Reject → Rejected') + '</button>' +
      '<button class="btn btn-primary" data-act="approve">批准放行' + anno('ApproveFix → FixApproved') + '</button>' +
      '</div></div>'
    );
  }

  function renderRelease() {
    var r = D.releases[0];
    return (
      '<div class="card"><div class="card-title">发布记录<span class="extra">' + tag(r.status === 'RollingOut' ? '灰度中' : r.status, 'tag-blue') + '</span></div>' +
      '<table class="table"><thead><tr><th>发布</th><th>版本</th><th>范围</th><th>健康</th><th>说明</th></tr></thead><tbody>' +
      '<tr><td class="mono">' + r.id + '</td><td>v' + esc(r.version) + '</td><td>' + esc(r.canary) + '</td>' +
      '<td>' + tag(r.health, 'tag-green') + '</td><td class="muted">' + esc(r.note) + '</td></tr>' +
      '</tbody></table>' +
      '<div class="row mt-4">' +
      '<span class="small muted">健康检查窗口 10 分钟；超窗未确认自动回滚</span><span style="flex:1"></span>' +
      '<button class="btn btn-primary" data-act="release">开始灰度' + anno('StartRelease → Releasing') + '</button>' +
      '<button class="btn danger" data-act="rollback">立即回滚' + anno('Rollback → RolledBack') + '</button>' +
      '</div></div>'
    );
  }

  /* ── P13 现场报障页 ───────────────────────────────────── */
  function renderReport() {
    var step = S.reportStep;
    if (step === 3) {
      return (
        '<div class="report-shell"><div class="card">' +
        '<div class="receipt"><div class="icon" style="font-size:36px">✅</div>' +
        '<div class="title" style="font-size:16px;font-weight:600;margin-top:8px">已提交</div>' +
        '<div class="muted small" style="margin-top:8px">现场运维可通过回执编号在管理台查询进度</div>' +
        '<div class="code">R-20261119-0421</div>' +
        '<div class="small muted">证据收集已开始，预计 1 分钟内上传完成</div></div>' +
        '</div></div>'
      );
    }
    return (
      '<div class="report-shell">' +
      '<div class="report-head"><div class="logo">DebugEverything 现场报障</div>' +
      '<div class="sub">MES 主系统 · 杭州一厂 · Agent 1.4.2</div></div>' +
      '<div class="card">' +
      '<div class="steps">' +
      '<div class="step' + (step === 1 ? ' active' : '') + '">1 描述问题</div>' +
      '<div class="step' + (step === 2 ? ' active' : '') + '">2 附加信息</div>' +
      '<div class="step">3 提交</div>' +
      '</div>' +
      (step === 1
        ? field('现象描述', '<textarea class="textarea" placeholder="例如：点击导出后一直转圈，最后提示失败"></textarea>', true, '越具体越好：在哪个页面、点了什么、看到了什么') +
          '<div class="grid grid-2">' +
          field('报障人', '<input class="input" placeholder="例如：李师傅" />', true) +
          field('工位号', '<input class="input" placeholder="例如：A-12" />', false) +
          '</div>'
        : '<div class="form-row"><label class="form-label">同时收集</label>' +
          check('日志（默认，最近 30 分钟）', true) +
          check('SQLite 数据库快照', true) +
          check('页面快照（无头浏览器重放）', true) +
          check('进程与系统状态', true) +
          '</div>' +
          '<div class="form-row"><label class="form-label">上传截图（可选）</label>' +
          '<div style="border:1px dashed var(--c-border);border-radius:6px;padding:24px;text-align:center;color:var(--c-text-3)">' +
          '拖拽图片到这里，或点击选择文件</div></div>') +
      '<div class="row end mt-4">' +
      '<button class="btn" data-act="report-prev"' + (step === 1 ? ' disabled' : '') + '>上一步</button>' +
      '<button class="btn btn-primary" data-act="report-next">' +
      (step === 1 ? '下一步' : '提交报障') + '</button>' +
      '</div></div></div>'
    );
  }

  function check(label, checked) {
    return (
      '<label class="checkbox-row"><input type="checkbox"' + (checked ? ' checked' : '') + '/>' +
      esc(label) + '</label>'
    );
  }

  /* ── 占位页（其余 8 页）──────────────────────────────── */
  function renderPlaceholder(title) {
    return (
      '<h1 class="page-title">' + esc(title) + '</h1>' +
      '<p class="page-desc">该页面在第一版原型中只做导航占位。</p>' +
      '<div class="card">' +
      emptyState(title + ' 设计稿待补',
        '第一版只交付 6 个核心页面（总览、现场、接入向导、工单列表、工单详情、报障页）。' +
        '其余页面的布局与交互在风格确认后补齐，避免一次返工全部页面。',
        '<button class="btn" data-route="overview">回到总览</button>')
      + '</div>'
    );
  }

  /* ── 路由与渲染 ───────────────────────────────────────── */
  var PENDING = { publish: '发布', policy: '策略', audit: '审计' };

  function currentTitle(key) {
    var map = {
      overview: '总览',
      sites: '现场',
      onboarding: '接入程序',
      incidents: '工单',
      incident: '工单详情',
      report: '现场报障页',
    };
    return map[key] || PENDING[key] || '';
  }

  function render() {
    var app = document.getElementById('app');
    var key = S.route;
    var html = '';

    if (S.demo === 'error') {
      html = '<h1 class="page-title">' + esc(currentTitle(key)) + '</h1>' + errorState();
    } else if (S.demo === 'noperm') {
      html = '<h1 class="page-title">' + esc(currentTitle(key)) + '</h1>' + nopermState(currentTitle(key), '平台管理员');
    } else if (key === 'overview') html = renderOverview();
    else if (key === 'sites') html = renderSites();
    else if (key === 'onboarding') html = renderOnboarding();
    else if (key === 'incidents') html = renderIncidents();
    else if (key === 'incident') html = renderIncident();
    else if (key === 'report') html = renderReport();
    else html = renderPlaceholder(PENDING[key] || key);

    app.innerHTML = (S.notice ? noticeBar() : '') + html;
    document.getElementById('crumb').textContent =
      key === 'incident' ? '运营 / 工单 / ' + S.incidentId : CRUMB[key] || '';

    // 导航高亮
    var items = document.querySelectorAll('.nav-item');
    for (var i = 0; i < items.length; i++) {
      var k = items[i].getAttribute('data-key');
      items[i].className = 'nav-item' + (k === key || (key === 'incident' && k === 'incidents') ? ' active' : '');
    }
    document.body.className = S.anno ? 'show-anno' : '';
  }

  function noticeBar() {
    return '<div class="card tight" style="background:#f6ffed;border:1px solid #b7eb8f">' +
      '<span class="small">✅ ' + esc(S.notice) + '</span></div>';
  }

  /* ── 事件 ─────────────────────────────────────────────── */
  function buildNav() {
    var nav = document.getElementById('nav');
    var html = '';
    D.nav.forEach(function (g) {
      html += '<div class="nav-group">' + esc(g.group) + '</div>';
      g.items.forEach(function (it) {
        html +=
          '<div class="nav-item" data-key="' + it.key + '" data-route="' + it.key + '">' +
          esc(it.label) + (it.pending ? '<span class="pending">待补</span>' : '') + '</div>';
      });
    });
    nav.innerHTML = html;
  }

  function buildDemo() {
    var wrap = document.getElementById('demo-states');
    var states = [
      ['normal', '正常'],
      ['empty', '空'],
      ['loading', '加载'],
      ['error', '错误'],
      ['noperm', '无权限'],
    ];
    wrap.innerHTML = states
      .map(function (s) {
        return '<button class="chip' + (S.demo === s[0] ? ' active' : '') + '" data-demo="' + s[0] + '">' + s[1] + '</button>';
      })
      .join('');
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-route],[data-demo],[data-act],[data-open],[data-tab],[data-ev],#toggle-anno') : null;
    if (!t) return;

    if (t.id === 'toggle-anno') {
      S.anno = !S.anno;
      t.textContent = S.anno ? '隐藏操作标注' : '显示操作标注';
      render();
      return;
    }

    var route = t.getAttribute('data-route');
    var demo = t.getAttribute('data-demo');
    var act = t.getAttribute('data-act');
    var open = t.getAttribute('data-open');
    var tab = t.getAttribute('data-tab');
    var ev = t.getAttribute('data-ev');

    if (route) {
      e.preventDefault();
      S.route = route;
      S.notice = '';
      if (route === 'onboarding') S.step = 1;
      render();
      return;
    }
    if (demo) {
      S.demo = demo;
      buildDemo();
      render();
      return;
    }
    if (open) {
      S.incidentId = open;
      S.route = 'incident';
      S.tab = 'timeline';
      render();
      return;
    }
    if (tab) {
      S.tab = tab;
      render();
      return;
    }
    if (ev) {
      S.evidence = ev;
      render();
      return;
    }
    if (act) {
      e.preventDefault();
      handleAction(act);
    }
  });

  function handleAction(act) {
    if (act === 'step1') S.step = 1;
    else if (act === 'step2') S.step = 2;
    else if (act === 'validate') {
      // 简化：演示字段级校验（AC-001）
      S.step = 3;
      S.notice = '契约校验通过，已生成安装命令（示例）';
    } else if (act === 'retry') {
      S.demo = 'normal';
    } else if (act === 'analyze') {
      S.notice = '已触发开始分析（Start分析 → Analyzing）';
    } else if (act === 'reproduced') {
      S.notice = '已标记为已复现（MarkReproduced → Reproduced）';
    } else if (act === 'propose') {
      S.notice = '已生成修复并提交（ProposeFix → FixProposed）';
    } else if (act === 'approve') {
      S.notice = '已批准放行（ApproveFix → FixApproved）';
    } else if (act === 'reject') {
      S.notice = '已打回（Reject → Rejected）';
    } else if (act === 'release') {
      S.notice = '已开始灰度发布（StartRelease → Releasing）';
    } else if (act === 'rollback') {
      S.notice = '已回滚到上一版本（Rollback → RolledBack）';
    } else if (act === 'branch') {
      S.notice = '已指定分支（SpecifyBranch → Analyzing）';
    } else if (act === 'report-next') {
      S.reportStep = Math.min(3, S.reportStep + 1);
    } else if (act === 'report-prev') {
      S.reportStep = Math.max(1, S.reportStep - 1);
    }
    render();
  }

  buildNav();
  buildDemo();
  render();
})();
