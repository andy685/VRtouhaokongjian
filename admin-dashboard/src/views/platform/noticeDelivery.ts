import { hosts } from './vodHosts'

const deliveryKey = 'vr-notice-deliveries-v1'
export type Receipt = { name: string; status: '待接收' | '已接收' | '已读' | '失败'; retries: number }
export interface Delivery {
  id: string
  source: '公告' | '人工消息' | '自动消息试发' | '业务触发' | '演示数据'
  title: string
  body: string
  channel: string
  created: number
  scheduled: number
  receipts: Receipt[]
  events: string[]
  business?: string
  link?: string
  reason?: string
  expires?: number
  cancelled?: boolean
  priority?: string
  audience?: string[]
  form?: Record<string, unknown>
  trace?: string[]
}

export function deliveries(): Delivery[] {
  const rows: Delivery[] = JSON.parse(localStorage.getItem(deliveryKey) || '[]')
  return [...rows, ...examples.filter(example => !rows.some(row => row.id === example.id))]
}

function commit(rows: Delivery[]) {
  localStorage.setItem(deliveryKey, JSON.stringify(rows))
  window.dispatchEvent(new Event('notice-change'))
}

export function recordManual(source: '公告' | '人工消息', title: string, body: string,
  targets: string[], channel: string, scheduled = 0,
  options: Pick<Delivery, 'audience' | 'expires' | 'priority' | 'form'> = {}, editId = '') {
  const rows = deliveries()
  const receipts = [...new Set(targets)].map((name): Receipt => ({ name, status: '待接收', retries: 0 }))
  if (editId) {
    const index = rows.findIndex(item => item.id === editId && item.source === source)
    if (index < 0 || rows[index].scheduled <= Date.now() || rows[index].cancelled) throw new Error('任务状态已变化')
    rows.splice(index, 1)
  }
  rows.unshift({ ...options, id: editId || crypto.randomUUID(), source, title, body, channel, created: Date.now(),
    scheduled, receipts, events: [] })
  commit(rows)
  return rows[0].id
}

interface TrialRule { id: string; title: string; role: string; recipients: string; trigger: string }
export function recordTrial(rule: TrialRule, body: string) {
  const rows = deliveries()
  const now = Date.now()
  const devices = hosts.value.filter(host => host.tokenStatus === 'active' && host.store !== '--')
  const first = devices[0]
  const recipients = rule.role === '点播系统'
    ? devices.filter(host => host.store === first.store && host.merchant === first.merchant)
        .slice(0, ['vod-short','game-update-error'].includes(rule.id) ? 1 : 3)
        .map(host => host.store + ' · ' + host.serialNo)
    : [rule.recipients]
  if (!recipients.length) throw new Error('无试发对象')
  const receipts = recipients.map((name, index): Receipt => ({
    name, status: index === 0 ? '已接收' : index === 1 ? '待接收' : '失败', retries: 0,
  }))
  const groups = [
    ['vod-balance', 'vod-empty'], ['balance', 'shop-empty'], ['game-status', 'vod-ended'],
    ['vod-recharge','vod-restored'], ['recharge','shop-restored'],
  ]
  const related = groups.find(group => group.includes(rule.id)) || [rule.id]
  const trial = rows.find(row => row.source === '自动消息试发' && row.channel === rule.role &&
    now - row.created < 60000 && row.events.some(id => related.includes(id)) &&
    (rule.role !== '点播系统' || row.receipts.map(r => r.name).join() === recipients.join()))
  // 同一组模拟设备在一分钟内共用一次事件，便于验证重放与状态合并。
  if (trial && trial.events.includes(rule.id) && trial.body.includes(body)) {
    trial.trace = [...(trial.trace || []), '相同试发事件已去重']
    commit(rows)
    return '相同试发事件已去重'
  }
  const group = groups.slice(0, 3).find(ids => ids.includes(rule.id) && trial?.events.some(id => ids.includes(id)))
  const merge = groups.slice(3).some(ids =>
    ids.includes(rule.id) && trial?.events.some(id => id !== rule.id && ids.includes(id)))
  if (trial && (merge || group)) {
    if (group && group[0] === rule.id && trial.events.includes(group[1])) return '已保留优先级较高的通知'
    if (!trial.events.includes(rule.id)) trial.events.push(rule.id)
    trial.trace = [...(trial.trace || []), '合并：' + rule.title]
    trial.body = merge ? trial.body + ' ' + body : body
    trial.title = merge ? '游戏豆充值到账并恢复' : rule.title
    trial.receipts = receipts
  } else {
    rows.unshift({ id: crypto.randomUUID(), source: '自动消息试发', title: rule.title, body,
      reason: rule.trigger, business: 'TEST-' + now,
      channel: rule.role, created: now, scheduled: 0, events: [rule.id], receipts })
  }
  commit(rows)
  return trial && (merge || group) ? '已合并同一事件的试发记录' : '已生成本地试发记录，可在自动消息记录查看'
}

export function simulateReceipt(id: string, name: string) {
  const rows = deliveries()
  const row = rows.find(item => item.id === id && item.events.length > 0)
  const receipt = row?.receipts.find(item => item.name === name)
  if (!receipt || receipt.status === '已读') return
  if (receipt.status === '失败') receipt.retries++
  receipt.status = receipt.status === '已接收' ? '已读' : '已接收'
  commit(rows)
}

export const storageKey = 'vr-platform-automatic-notice-rules-v1'
interface Setting {
  id: string
  enabled: boolean
  dailyLimit: number
  limited: boolean
  start: string
  end: string
}
interface Change { title: string; actor: string; time: string; changes: string[] }
export function readConfig(): { rules: Setting[]; history: Change[] } {
  const value = JSON.parse(localStorage.getItem(storageKey) || '[]')
  return Array.isArray(value) ? { rules: value, history: [] } : value
}

export function stateOf(item: Delivery, now = Date.now()) {
  if (item.cancelled) return item.source === '公告' ? '已撤回' : '已取消'
  if (item.expires && now >= item.expires) return '已过期'
  return item.scheduled > now ? '定时待发' : '已生效'
}

export function cancelPending(ruleId: string) {
  const rows = deliveries()
  for (const row of rows) {
    if (row.source === '业务触发' && row.events.includes(ruleId) && row.scheduled > Date.now()) {
      row.cancelled = true
      row.trace = [...(row.trace || []), '规则已关闭，取消待发提醒']
    }
  }
  commit(rows)
}

export function cancelDelivery(id: string) {
  const rows = deliveries()
  const row = rows.find(item => item.id === id)
  if (!row || (row.source !== '公告' && row.scheduled <= Date.now())) return
  row.cancelled = true
  commit(rows)
}

export function markReceipts(ids: string[], role: string, read: boolean) {
  const rows = deliveries()
  let changed = false
  for (const row of rows) {
    if (!ids.includes(row.id) || stateOf(row) !== '已生效') continue
    for (const receipt of row.receipts) {
      if (!matches(row, receipt, role) || receipt.status === '失败') continue
      if (receipt.status === '待接收' || (read && receipt.status === '已接收')) {
        receipt.status = read ? '已读' : '已接收'
        changed = true
      }
    }
  }
  if (changed) commit(rows)
}

export function matches(row: Delivery, receipt: Receipt, role: string) {
  if (row.events.length) {
    if (row.source === '自动消息试发') return false
    return row.channel === '点播系统' ? receipt.name === role : row.channel === role
  }
  if (row.channel === '短信') return false
  if (role.startsWith('PCT-')) return receipt.name === role
  if (receipt.name.startsWith('PCT-')) return false
  if (row.audience?.length === 1) return row.audience[0] === role
  return receipt.name === '全部' || receipt.name.startsWith(role) ||
    (role === '平台' && receipt.name === '平台运营') ||
    (role === '游戏供应商' && receipt.name === '供应商') ||
    (role === '商家' && receipt.name === '店员')
}

const examples: Delivery[] = [
  ['平台','支付成功未开局','OD121605','恒然科技园店订单 OD121605 已支付 5 分钟，仍未开局。','订单监控人员','支付后超过 5 分钟未开局','/platform/order-flow/vod'],
  ['商家','AI 诊断报告可查看提醒','futian-202608','深圳福田旗舰店的2026年8月 AI 经营诊断报告已同步。','卓远娱乐 · 深圳福田旗舰店店长','报告已同步至商户后台','/shop/ai-diagnostic'],
  ['代理商','分润累计至下月','JS-202611','11月应结 85 元，低于最低打款金额 100 元，累计至下月。','深圳区域代理','结算金额低于最低打款金额',''],
  ['游戏供应商','游戏审核','CP-1216','《星际探险》v1.2 审核通过。','星河工作室','审核结果生效',''],
  ['点播系统','游戏豆余额预警','CZ-121604','本机可用 15 游戏豆，已达到预警值 20 游戏豆。','PCT-006','可用游戏豆从 25 降至 15','/platform/device-config'],
  ['商家','游戏豆充值到账','CZ-121605','恒然集团全局账户充值到账 500 游戏豆。','恒然集团财务','充值确认入账',''],
].map(([channel,title,business,body,name,reason,link],index) => ({
  id: 'demo-' + business, source: '演示数据', title, business, body, channel, reason, link,
  created: new Date('2026-12-16T09:00:00+08:00').getTime() - index * 3600000,
  scheduled: 0, events: ['demo'], receipts: [{ name, status: '已接收', retries: 0 }],
}))
examples[4].receipts.push({ name:'PCT-011', status:'待接收', retries:0 }, { name:'PCT-016', status:'失败', retries:0 })

export function notifyDiagnostic(id: string, store: string, period: string, version: string, visible: boolean) {
  const rule = readConfig().rules.find(item => item.id === 'ai-report')
  if (!visible || !rule?.enabled) return
  const rows = deliveries()
  const business = id + '/' + version
  if (rows.some(row => row.source === '业务触发' && row.business === business)) return
  const now = new Date()
  const time = now.toTimeString().slice(0, 5)
  const start = new Date(now)
  if (rule.limited) {
    const outside = rule.start < rule.end ? time < rule.start || time >= rule.end : time < rule.start && time >= rule.end
    if (outside) {
      if (time >= rule.start) start.setDate(start.getDate() + 1)
      const [hour, minute] = rule.start.split(':').map(Number)
      start.setHours(hour, minute, 0, 0)
    }
  }
  const name = store + ' · 商家管理员及店长'
  const limitReached = rule.dailyLimit && rows.filter(row => row.events.includes('ai-report') &&
    row.source === '业务触发' && !row.cancelled && row.receipts[0]?.name === name &&
    new Date(row.scheduled || row.created).toDateString() === start.toDateString()).length >= rule.dailyLimit
  if (limitReached) {
    rows.unshift({ id: crypto.randomUUID(), source: '业务触发', channel: '商家', title: 'AI 诊断报告可查看提醒',
      body: store + ' · ' + period, business, reason: '已达到每日提醒上限', created: now.getTime(), scheduled: 0,
      events: ['ai-report'], receipts: [], trace: ['跳过发送：' + name] })
    commit(rows)
    return
  }
  rows.unshift({ id: crypto.randomUUID(), source: '业务触发', channel: '商家',
    title: 'AI 诊断报告可查看提醒', body: store + '的' + period + ' AI 经营诊断报告已同步，请查看经营分析和改进建议。',
    created: now.getTime(), scheduled: start > now ? start.getTime() : 0, events: ['ai-report'],
    reason: '报告已对商户可见', business, link: '/shop/ai-diagnostic',
    receipts: [{ name, status: '待接收', retries: 0 }] })
  commit(rows)
}

export function retryReceipt(id: string, name: string) {
  const rows = deliveries()
  const row = rows.find(item => item.id === id)
  const receipt = row?.receipts.find(item => item.name === name)
  if (!row || stateOf(row) !== '已生效' || receipt?.status !== '失败') return
  receipt.status = '待接收'
  receipt.retries++
  commit(rows)
}
