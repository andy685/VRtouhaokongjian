interface NoticeDefinition {
  id: string
  role: string
  title: string
  trigger: string
  recipients: string
  template: string
  values: Record<string, string>
}

export const noticeCatalog: NoticeDefinition[] = [
  {
    id: 'ai-report',
    role: '商家',
    title: 'AI 诊断报告可查看提醒',
    trigger: '报告生成成功并同步到商户后台后，按店铺、报告和版本通知一次',
    recipients: '有该店铺报告查看权限的商家管理员和店长',
    template: '{店铺}的{周期} AI 经营诊断报告已同步，请查看经营分析和改进建议。',
    values: { 店铺: '深圳福田旗舰店', 周期: '2026年8月' }
  },
  {
    "id": "large",
    "role": "平台",
    "title": "大额订单",
    "trigger": "支付金额达到订单监控阈值",
    "recipients": "平台订单监控人员",
    "template": "{店铺}订单 {单号} 实付 {金额} 元，请核对订单。",
    "values": {
      "店铺": "恒然科技园店",
      "单号": "OD121601",
      "金额": "3500.00"
    }
  },
  {
    "id": "refund-alert",
    "role": "平台",
    "title": "异常退款",
    "trigger": "退款命中风控规则",
    "recipients": "平台风控人员",
    "template": "退款单 {单号} 命中「{原因}」，请复核。",
    "values": {
      "单号": "RF121602",
      "原因": "同一订单重复申请"
    }
  },
  {
    "id": "offline",
    "role": "平台",
    "title": "设备异常离线",
    "trigger": "设备持续离线达到运维告警时长",
    "recipients": "负责该门店的平台运维人员",
    "template": "{店铺}{设备}已离线 {时长} 分钟，请检查设备连接。",
    "values": {
      "店铺": "恒然科技园店",
      "设备": "本机",
      "时长": "30"
    }
  },
  {
    "id": "settlement-alert",
    "role": "平台",
    "title": "结算异常",
    "trigger": "结算打款返回失败",
    "recipients": "平台结算人员",
    "template": "结算单 {单号} 打款失败，原因是{原因}。请核查后重试。",
    "values": {
      "单号": "ST121602",
      "原因": "收款账户异常"
    }
  },
  {
    "id": "review",
    "role": "平台",
    "title": "待审核事项",
    "trigger": "申请进入待审核队列",
    "recipients": "有该事项审核权限的平台人员",
    "template": "{申请方}提交了{事项}，请前往审核。",
    "values": {
      "申请方": "星河工作室",
      "事项": "《星际探险》版本审核申请"
    }
  },
  {
    "id": "shop-withdraw",
    "role": "商家",
    "title": "提现结果",
    "trigger": "提现申请收到最终处理结果",
    "recipients": "该商家的提现申请人及授权财务人员",
    "template": "提现单 {单号}（申请金额 {金额} 元）{处理结果}。",
    "values": {
      "单号": "TX121607",
      "金额": "800.00",
      "处理结果": "已打款"
    }
  },
  {
    "id": "shop-paid",
    "role": "商家",
    "title": "商家结算到账",
    "trigger": "结算款确认到账",
    "recipients": "对应商家的财务人员",
    "template": "{周期}结算款已到账，实收 {金额} 元，结算单 {单号}。",
    "values": {
      "周期": "11月",
      "金额": "8620.00",
      "单号": "JS120801"
    }
  },
  {
    "id": "shop-auth",
    "role": "商家",
    "title": "游戏授权到期提醒",
    "trigger": "游戏授权进入到期提醒期",
    "recipients": "持有授权的商家管理员",
    "template": "《{游戏}》授权将于 {日期} 到期，请及时处理续期。",
    "values": {
      "游戏": "星际探险",
      "日期": "12月31日"
    }
  },
  {
    "id": "agent-withdraw",
    "role": "代理商",
    "title": "提现结果",
    "trigger": "提现申请收到最终处理结果",
    "recipients": "该代理商的提现申请人及授权财务人员",
    "template": "提现单 {单号}（申请金额 {金额} 元）{处理结果}。",
    "values": {
      "单号": "TX121607",
      "金额": "800.00",
      "处理结果": "已打款"
    }
  },
  {
    "id": "agent-income",
    "role": "代理商",
    "title": "新增预估分润",
    "trigger": "该代理商名下新增有效分润明细",
    "recipients": "分润明细归属的代理商",
    "template": "{月份}新增预估分润 {金额} 元，最终金额以月度结算单为准。",
    "values": {
      "月份": "12月",
      "金额": "50.00"
    }
  },
  {
    "id": "agent-bill",
    "role": "代理商",
    "title": "月度分润结算",
    "trigger": "月度分润结算单进入公示期",
    "recipients": "该结算单所属代理商",
    "template": "{月份}分润结算单已生成，应结 {金额} 元，请于 {截止日} 前核对。",
    "values": {
      "月份": "11月",
      "金额": "1250.00",
      "截止日": "12月7日"
    }
  },
  {
    "id": "agent-merchant",
    "role": "代理商",
    "title": "新增签约商家",
    "trigger": "商家签约生效且代理归属确认",
    "recipients": "签约商家所属代理商",
    "template": "{商家}已于 {日期} 签约生效，已纳入您的辖区。",
    "values": {
      "商家": "恒然集团",
      "日期": "12月16日"
    }
  },
  {
    "id": "agent-expiry",
    "role": "代理商",
    "title": "代理授权到期提醒",
    "trigger": "代理授权进入到期提醒期",
    "recipients": "授权对应的代理商",
    "template": "您的{区域}代理授权将于 {日期} 到期，请及时办理续期。",
    "values": {
      "区域": "深圳市",
      "日期": "12月31日"
    }
  },
  {
    "id": "cp-withdraw",
    "role": "游戏供应商",
    "title": "提现结果",
    "trigger": "提现申请收到最终处理结果",
    "recipients": "该游戏供应商的提现申请人及授权财务人员",
    "template": "提现单 {单号}（申请金额 {金额} 元）{处理结果}。",
    "values": {
      "单号": "TX121607",
      "金额": "800.00",
      "处理结果": "已打款"
    }
  },
  {
    "id": "cp-review",
    "role": "游戏供应商",
    "title": "游戏审核",
    "trigger": "对应游戏审核结果生效",
    "recipients": "该游戏所属供应商",
    "template": "《{游戏}》{版本}{结果}。",
    "values": {
      "游戏": "星际探险",
      "版本": "v1.2 ",
      "结果": "已通过"
    }
  },
  {
    "id": "cp-version",
    "role": "游戏供应商",
    "title": "版本审核",
    "trigger": "对应版本审核结果生效",
    "recipients": "该游戏所属供应商",
    "template": "《{游戏}》{版本}{结果}。",
    "values": {
      "游戏": "星际探险",
      "版本": "v1.2 ",
      "结果": "未通过，请补充版本说明"
    }
  },
  {
    "id": "cp-status",
    "role": "游戏供应商",
    "title": "游戏上架或下架",
    "trigger": "对应游戏上架或下架结果生效",
    "recipients": "该游戏所属供应商",
    "template": "《{游戏}》{版本}{结果}。",
    "values": {
      "游戏": "星际探险",
      "版本": "v1.2 ",
      "结果": "已上架"
    }
  },
  {
    "id": "cp-income",
    "role": "游戏供应商",
    "title": "收益结算",
    "trigger": "供应商收益结算单生成",
    "recipients": "该结算单所属供应商",
    "template": "{周期}内容收益结算单已生成，应结 {金额} 元，请核对明细。",
    "values": {
      "周期": "11月",
      "金额": "3200.00"
    }
  },
  {
    "id": "maintenance",
    "role": "点播系统",
    "title": "系统升级维护",
    "trigger": "维护计划生效且进入提醒时段",
    "recipients": "维护计划覆盖的点播设备",
    "template": "{日期} {时段} 将进行系统升级，期间暂停点播。",
    "values": {
      "日期": "12月20日",
      "时段": "02:00–04:00"
    }
  },
  {
    "role": "商家",
    "id": "shop-empty",
    "title": "游戏豆耗尽",
    "trigger": "账户游戏豆从正数降至零",
    "recipients": "商家财务人员或专用账户所属店铺的授权负责人",
    "template": "{账户}的游戏豆已用完，请及时充值。",
    "values": {
      "账户": "恒然科技园店专用游戏豆账户"
    }
  },
  {
    "role": "商家",
    "id": "shop-restored",
    "title": "游戏豆恢复",
    "trigger": "账户游戏豆从零恢复至正数",
    "recipients": "商家财务人员或专用账户所属店铺的授权负责人",
    "template": "{账户}已恢复可用，当前余额 {余额} 游戏豆。",
    "values": {
      "账户": "恒然科技园店专用游戏豆账户",
      "余额": "500"
    }
  },
  {
    "role": "点播系统",
    "id": "vod-empty",
    "title": "游戏豆耗尽",
    "trigger": "设备可用游戏豆降至零且游戏启动受限",
    "recipients": "因游戏豆耗尽无法启动游戏的设备",
    "template": "{设备}可用游戏豆已耗尽，需消耗游戏豆的游戏暂时无法启动。",
    "values": {
      "设备": "本机"
    }
  },
  {
    "role": "点播系统",
    "id": "vod-restored",
    "title": "游戏豆恢复",
    "trigger": "因游戏豆耗尽受限的设备重新通过游戏启动校验",
    "recipients": "已解除游戏豆限制的设备",
    "template": "{设备}已解除游戏豆限制，可恢复启动游戏。",
    "values": {
      "设备": "本机"
    }
  },
  {
    "role": "点播系统",
    "id": "vod-expiry",
    "title": "游戏授权即将到期",
    "trigger": "游戏授权进入到期提醒期",
    "recipients": "使用该授权的点播设备",
    "template": "《{游戏名}》授权将于 {到期时间} 到期，届时若未续期，将暂停点播。",
    "values": {
      "游戏名": "星际探险",
      "到期时间": "12月31日 23:59"
    }
  },
  {
    "role": "点播系统",
    "id": "vod-update",
    "title": "点播系统版本更新",
    "trigger": "新版本已向设备开放且设备版本低于目标版本",
    "recipients": "本次发布范围内待更新的点播设备",
    "template": "点播系统 {版本} 已可更新。更新内容：{更新内容}。",
    "values": {
      "版本": "v2.2.0",
      "更新内容": "优化游戏加载速度"
    }
  },
  {
    "id": "start-timeout",
    "role": "平台",
    "title": "支付成功未开局",
    "trigger": "支付成功后超过等待时间仍未开局且未退款",
    "recipients": "订单监控人员",
    "template": "订单 {订单} 已支付 {分钟} 分钟，仍未开局，请核查履约状态。",
    "values": {
      "订单": "OD121605",
      "分钟": "5"
    }
  },
  {
    "id": "auto-refund",
    "role": "平台",
    "title": "自动退款失败",
    "trigger": "自动退款返回失败",
    "recipients": "退款处理人员",
    "template": "订单 {订单} 自动退款失败，原因：{原因}。请人工核查。",
    "values": {
      "订单": "OD121605",
      "原因": "支付通道超时"
    }
  },
  {
    "id": "bean-error",
    "role": "平台",
    "title": "游戏豆账务异常",
    "trigger": "扣减、退回或冲正失败",
    "recipients": "平台账务人员",
    "template": "订单 {订单} 的游戏豆{操作}失败，请核对流水。",
    "values": {
      "订单": "OD121605",
      "操作": "退回"
    }
  },
  {
    "id": "outage",
    "role": "平台",
    "title": "门店设备集中离线",
    "trigger": "同店在统计窗口内离线设备达到阈值",
    "recipients": "所属区域运维人员",
    "template": "{门店}有 {数量} 台设备集中离线，请检查门店网络。",
    "values": {
      "门店": "恒然科技园店",
      "数量": "5"
    }
  },
  {
    "id": "transfer",
    "role": "商家",
    "title": "游戏豆转入与转出",
    "trigger": "游戏豆转移成功，按账户方向通知",
    "recipients": "转出及转入账户负责人",
    "template": "{账户}已{方向} {数量} 游戏豆，余额 {余额} 游戏豆。",
    "values": {
      "账户": "恒然科技园店专用账户",
      "方向": "转入",
      "数量": "500",
      "余额": "620"
    }
  },
  {
    "id": "recharge-error",
    "role": "商家",
    "title": "游戏豆充值异常",
    "trigger": "支付失败或付款后超时仍未入账",
    "recipients": "相关账户的授权财务人员",
    "template": "充值单 {单号} {原因}，请核对付款及入账状态。",
    "values": {
      "单号": "CZ121604",
      "原因": "付款后仍未入账"
    }
  },
  {
    "id": "order-error",
    "role": "商家",
    "title": "异常订单",
    "trigger": "已支付订单履约失败或开局超时",
    "recipients": "订单所属门店负责人",
    "template": "订单 {订单} {原因}，请核查订单处理进度。",
    "values": {
      "订单": "OD121605",
      "原因": "已支付但未开局"
    }
  },
  {
    "id": "refund-result",
    "role": "商家",
    "title": "退款处理结果",
    "trigger": "退款状态变为成功、失败或待人工处理",
    "recipients": "订单所属店铺的授权财务人员",
    "template": "订单 {订单} 退款 {金额} 元，{结果}。",
    "values": {
      "订单": "OD121605",
      "金额": "39.00",
      "结果": "已原路退回"
    }
  },
  {
    "id": "shop-bill",
    "role": "商家",
    "title": "结算单生成",
    "trigger": "商家结算单可核对",
    "recipients": "相关账户的授权财务人员",
    "template": "{周期}结算单 {单号} 已生成，请核对明细。",
    "values": {
      "周期": "11月",
      "单号": "JS120601"
    }
  },
  {
    "id": "shop-ended",
    "role": "商家",
    "title": "游戏授权已到期",
    "trigger": "授权到期且未续期",
    "recipients": "授权所属商家管理员",
    "template": "《{游戏}》授权已到期，相关设备已暂停点播。",
    "values": {
      "游戏": "星际探险"
    }
  },
  {
    "id": "commission-paid",
    "role": "代理商",
    "title": "分润到账",
    "trigger": "分润打款确认到账",
    "recipients": "结算单所属代理商财务人员",
    "template": "{周期}分润已到账，实收 {金额} 元。",
    "values": {
      "周期": "11月",
      "金额": "1200.00"
    }
  },
  {
    "id": "commission-failed",
    "role": "代理商",
    "title": "分润打款失败",
    "trigger": "分润打款返回失败",
    "recipients": "结算单所属代理商财务人员",
    "template": "{周期}分润打款失败，{原因}，请核对收款信息。",
    "values": {
      "周期": "11月",
      "原因": "收款账户异常"
    }
  },
  {
    "id": "carry",
    "role": "代理商",
    "title": "分润累计至下月",
    "trigger": "应结金额低于结算系统最低打款金额",
    "recipients": "结算单所属代理商财务人员",
    "template": "{周期}应结 {金额} 元，低于最低打款金额 {门槛} 元，已累计至下月。",
    "values": {
      "周期": "11月",
      "金额": "85.00",
      "门槛": "100.00"
    }
  },
  {
    "id": "cp-paid",
    "role": "游戏供应商",
    "title": "收益结算到账",
    "trigger": "实际打款确认到账",
    "recipients": "结算单所属供应商财务人员",
    "template": "{周期}收益结算款已到账，实收 {金额} 元。",
    "values": {
      "周期": "11月",
      "金额": "3168.00"
    }
  },
  {
    "id": "cp-failed",
    "role": "游戏供应商",
    "title": "结算打款失败",
    "trigger": "收益结算打款失败",
    "recipients": "结算单所属供应商财务人员",
    "template": "结算单 {单号} 打款失败，原因：{原因}。请核对收款信息。",
    "values": {
      "单号": "CP121604",
      "原因": "收款账户异常"
    }
  },
  {
    "id": "cp-feedback",
    "role": "游戏供应商",
    "title": "游戏异常反馈",
    "trigger": "问题反馈指派给供应商",
    "recipients": "游戏所属供应商技术负责人",
    "template": "《{游戏}》收到问题反馈 {工单}：{摘要}。请跟进。",
    "values": {
      "游戏": "星际探险",
      "工单": "TK121602",
      "摘要": "启动后黑屏"
    }
  },
  {
    "id": "cp-error",
    "role": "游戏供应商",
    "title": "游戏启动异常",
    "trigger": "统计窗口内启动样本充足且失败率达到阈值",
    "recipients": "游戏所属供应商技术负责人",
    "template": "《{游戏}》启动失败率达到 {比例}%，请检查版本运行情况。",
    "values": {
      "游戏": "星际探险",
      "比例": "10"
    }
  },
  {
    "id": "vod-short",
    "role": "点播系统",
    "title": "游戏豆不足以开局",
    "trigger": "本机可用量大于零但不足以支付本次开局",
    "recipients": "本次请求开局的设备",
    "template": "启动《{游戏}》需要 {所需} 游戏豆，当前可用 {可用} 游戏豆，本次无法开局。",
    "values": {
      "游戏": "星际探险",
      "所需": "20",
      "可用": "15"
    }
  },
  {
    "id": "vod-transfer",
    "role": "点播系统",
    "title": "游戏豆转入到账",
    "trigger": "店铺专用账户收到游戏豆转入",
    "recipients": "该账户关联设备",
    "template": "已转入 {数量} 游戏豆，本机可用 {可用} 游戏豆。",
    "values": {
      "数量": "500",
      "可用": "620"
    }
  },
  {
    "id": "vod-ended",
    "role": "点播系统",
    "title": "游戏授权已到期",
    "trigger": "授权到期并停止点播",
    "recipients": "该授权影响的设备",
    "template": "《{游戏}》授权已到期，已暂停点播。",
    "values": {
      "游戏": "星际探险"
    }
  },
  {
    "id": "game-update",
    "role": "点播系统",
    "title": "游戏版本更新",
    "trigger": "已安装游戏有适用的新版本",
    "recipients": "安装该游戏且版本较旧的设备",
    "template": "《{游戏}》可更新至 {版本}。",
    "values": {
      "游戏": "星际探险",
      "版本": "v1.3"
    }
  },
  {
    "id": "game-update-error",
    "role": "点播系统",
    "title": "游戏更新失败",
    "trigger": "下载、安装或升级失败",
    "recipients": "更新失败的设备",
    "template": "《{游戏}》{阶段}失败，{原因}。请处理后重试。",
    "values": {
      "游戏": "星际探险",
      "阶段": "安装",
      "原因": "磁盘空间不足"
    }
  }
]
