<template>
  <n-space vertical size="large">
    <n-space justify="space-between" align="center">
      <n-h2 style="margin:0">自动消息配置</n-h2>
      <router-link to="/platform/notice/records">自动消息记录 →</router-link>
    </n-space>
    <n-text depth="3">配置保存在当前浏览器，试发仅模拟本地收件。AI 报告同步已联动本地消息，跨终端投递待接入。</n-text>
    <n-tabs v-model:value="selectedRole" type="line">
      <n-tab v-for="role in roles" :key="role" :name="role">{{ role }}（{{ count(role) }}）</n-tab>
    </n-tabs>
    <n-space align="center">
      <n-input v-model:value="keyword" clearable placeholder="搜索消息名称或触发条件" style="width:260px" />
      <n-select v-model:value="status" :options="statuses" style="width:130px" />
      <n-text depth="3">共 {{ visibleRules.length }} 条</n-text>
      <n-button @click="showHistory = true">配置修改记录</n-button>
    </n-space>
    <n-data-table :columns="columns" :data="visibleRules" :row-key="row => row.id"
      :pagination="{ page, pageSize: 10, onChange: changePage }" :scroll-x="940" />
    <n-drawer :show="!!draft" width="min(560px, 96vw)" @update:show="draft = null">
      <n-drawer-content v-if="draft" :title="draft.title" closable>
        <div class="delivery">
          <n-text depth="3">状态</n-text>
          <n-switch v-model:value="draft.enabled" style="justify-self:start">
            <template #checked>启用</template><template #unchecked>关闭</template>
          </n-switch>
          <n-text depth="3">触发条件</n-text><span>{{ draft.trigger }}</span>
          <n-text depth="3">接收对象</n-text><strong>{{ draft.role }} · {{ draft.recipients }}</strong>
          <n-text depth="3">接收渠道</n-text><span>{{ channels[draft.role] }}</span>
        </div>
        <n-alert v-if="draft.id === 'ai-report'" style="margin-bottom:14px">
          此开关只控制报告同步后的消息提醒。
          <router-link to="/platform/ai-diagnostic/config">查看报告生成与同步设置</router-link>
        </n-alert>
        <n-form-item v-if="draft.days" label="到期提醒时间（可多选，续期后取消旧提醒）">
          <n-checkbox-group v-model:value="draft.days">
            <n-checkbox v-for="d in [30,7,3,1,0]" :key="d" :value="d">{{ d ? '提前'+d+'天' : '当天' }}</n-checkbox>
          </n-checkbox-group>
        </n-form-item>
        <n-grid cols="2" :x-gap="14">
          <n-form-item-gi v-for="field in draft.fields" :key="field.label" :label="field.label">
            <n-input-number v-model:value="field.value" :min="field.min" :max="field.max" :precision="0" />
          </n-form-item-gi>
        </n-grid>
        <template v-if="draft.popular">
          <n-form-item label="榜单范围"><n-radio-group v-model:value="draft.popular.scope">
            <n-radio v-for="scope in ['本店','同商家','全平台']" :key="scope" :value="scope">{{ scope }}</n-radio>
          </n-radio-group></n-form-item>
          <n-form-item label="排行依据"><n-radio-group v-model:value="draft.popular.metric">
            <n-radio value="有效点播次数">有效点播次数</n-radio><n-radio value="体验人数">体验人数</n-radio>
          </n-radio-group></n-form-item>
          <n-form-item label="推送时间"><n-space>
            <n-select v-model:value="draft.popular.frequency" :options="frequencies" style="width:145px" />
            <n-time-picker v-model:formatted-value="draft.popular.time" format="HH:mm" />
          </n-space></n-form-item>
          <n-checkbox v-model:checked="draft.popular.skip">榜单未变化时跳过发送</n-checkbox>
          <p>仅推荐本机已授权、已上架且支持的游戏。</p>
        </template>
        <n-form-item label="同一对象每日提醒上限（0 表示不限）">
          <n-input-number v-model:value="draft.dailyLimit" :min="0" :precision="0" />
        </n-form-item>
        <n-checkbox v-model:checked="draft.limited">限定发送时段（时段外延至下次开始）</n-checkbox>
        <n-space v-if="draft.limited" style="margin-top:10px">
          <n-time-picker v-model:formatted-value="draft.start" format="HH:mm" />
          至
          <n-time-picker v-model:formatted-value="draft.end" format="HH:mm" />
        </n-space>
        <h4>消息模板</h4><p>{{ draft.template }}</p>
        <n-text depth="3">消息预览 · 示例数据</n-text>
        <n-alert v-for="sample in previews(draft)" :key="sample.label" :title="sample.label" style="margin-top:10px">{{ sample.body }}</n-alert>
        <template #footer>
          <n-space>
            <n-button @click="draft = null">取消</n-button>
            <n-button @click="simulate(draft)">模拟试发</n-button>
            <n-button type="primary" @click="save(draft)">保存规则</n-button>
          </n-space>
        </template>
      </n-drawer-content>
    </n-drawer>
    <n-drawer v-model:show="showHistory" width="min(570px,96vw)">
      <n-drawer-content title="配置修改记录" closable>
        <p v-if="!history.length">暂无修改记录</p>
        <div v-for="(entry,index) in history" :key="index">
          <strong>{{ entry.title }}</strong>
          <p>{{ entry.time }} · {{ entry.actor }}</p>
          <p v-for="line in entry.changes" :key="line">{{ line }}</p><hr />
        </div>
      </n-drawer-content>
    </n-drawer>
  </n-space>
</template>
<script setup lang="ts">
import { useRoute } from 'vue-router'
import { noticeCatalog } from './noticeCatalog'
import { recordTrial } from './noticeDelivery'
import { computed, ref, h, watch } from 'vue'
import {
  NAlert, NButton, NCheckbox, NCheckboxGroup, NDataTable, NDrawer, NDrawerContent,
  NFormItem, NFormItemGi, NGrid, NH2, NInput, NInputNumber, NRadio, NRadioGroup,
  NSelect, NSpace, NSwitch, NTab, NTabs, NText, NTimePicker, useMessage, type DataTableColumns,
} from 'naive-ui'
import { storageKey, readConfig, cancelPending } from './noticeDelivery'
const showHistory = ref(false)
const history = ref(readConfig().history)
const message = useMessage()
const accountRecipients = '全局账户通知商家财务人员，店铺专用账户通知该店有账户权限的负责人'
const definitions = [
  { id: 'recharge', recipients: accountRecipients, title: '商家游戏豆充值到账', trigger: '商家全局或店铺专用游戏豆账户充值确认到账后，每笔通知一次', fields: [] },
  {
    id: 'vod-recharge',
    title: '游戏豆充值到账',
    recipients: '商家全局账户通知该商家旗下使用该账户的点播设备，店铺专用账户仅通知该店使用该账户的点播设备',
    trigger: '游戏豆充值确认入账后，每笔充值向每台关联设备通知一次',
    fields: [],
  },
  {
    id: 'vod-balance', title: '游戏豆余额预警',
    recipients: '可用游戏豆达到预警条件的点播设备',
    trigger: '设备可用游戏豆从高于预警值降至预警值或以下且仍有余额时触发，耗尽时单独提醒',
    fields: [
      { label: '预警数量（游戏豆）', value: 20, min: 1 },
      { label: '最短提醒间隔（小时）', value: 24, min: 1 },
    ],
  },
  { id: 'balance', recipients: accountRecipients, title: '商家游戏豆余量预警', trigger: '游戏豆账户余额从高于预警值降至预警值或以下时触发', fields: [
    { label: '预警数量（游戏豆）', value: 20, min: 0 },
    { label: '最短提醒间隔（小时）', value: 24, min: 1 },
  ] },
  { id: 'new-game', recipients: '上新门店内可点播该游戏的设备', title: '游戏上新', trigger: '游戏首次进入门店可点播列表时触发', fields: [] },
  { id: 'popular', recipients: '生成榜单的店铺内所有点播设备', title: '热门推荐', trigger: '按配置的范围和周期统计，达到最低样本量后生成推荐', fields: [
    { label: '统计周期（天）', value: 7, min: 1 },
    { label: '最低点播次数', value: 20, min: 1 },
    { label: '推荐游戏数量', value: 3, min: 1, max: 20 },
  ] },
  { id: 'game-status', recipients: '该游戏暂停或恢复点播所影响的设备', title: '游戏暂停与恢复', trigger: '门店游戏可点播状态变化时触发', fields: [] },
  { id: 'device-status', recipients: '设备所属店铺的设备管理员', title: '设备离线与恢复', trigger: '设备持续离线达到阈值，或离线告警后恢复在线', fields: [
    { label: '离线预警时长（分钟）', value: 30, min: 1 },
  ] },
]

const templates: Record<string, string> = {
  recharge: '{账户}于{到账时间}充值到账 {到账数量} 游戏豆，到账后余额 {余额} 游戏豆。',
  'vod-recharge': '充值到账 {到账数量} 游戏豆，本机当前可用 {可用数量} 游戏豆。',
  'vod-balance': '本机当前可用 {可用数量} 游戏豆，已达到预警值 {预警值} 游戏豆，部分游戏可能无法启动。',
  balance: '{账户}当前余额 {余额} 游戏豆，已达到预警值 {预警值} 游戏豆，请及时补充游戏豆。',
  'new-game': '{店铺}已上线《{游戏名}》，现已开放点播。',
  popular: '近{统计天数}天，{榜单范围}人气游戏有{热门游戏}。',
  'game-status': '《{游戏名}》{游戏状态}。',
  'device-status': '{设备名}{设备状态}。',
}

interface Field { label: string; value: number; min: number; max?: number }
const minutes = (value: number) => ({ label: '等待时长（分钟）', value, min: 1 })
const interval = { label: '最短提醒间隔（分钟）', value: 30, min: 1 }
const windowMinutes = { label: '统计窗口（分钟）', value: 10, min: 1 }
const parameters: Record<string, Field[]> = {
  large: [{ label: '订单金额阈值（元）', value: 2000, min: 1 }],
  offline: [minutes(30)],
  'start-timeout': [minutes(5)],
  'order-error': [minutes(5)],
  'recharge-error': [minutes(10)],
  'vod-short': [interval],
  outage: [windowMinutes, { label: '离线设备数（台）', value: 5, min: 2 }, interval],
  'cp-error': [windowMinutes, { label: '最低启动次数', value: 20, min: 1 },
    { label: '启动失败率（%）', value: 10, min: 1, max: 100 }, interval],
  maintenance: [{ label: '提前提醒（分钟）', value: 60, min: 1 }],
}
const frequencies = ['每日','每周一','每周二','每周三','每周四','每周五','每周六','每周日'].map(value => ({ label: value, value }))
const defaults = [
  ...definitions.map(rule => ({
    ...rule, template: templates[rule.id],
    role: ['recharge', 'balance', 'device-status'].includes(rule.id) ? '商家' : '点播系统',
  })),
  ...noticeCatalog.map(rule => ({ ...rule, fields: parameters[rule.id] || [] })),
].map(rule => ({
  ...rule, enabled: false, dailyLimit: 0, limited: false, start: '09:00', end: '21:00',
  fields: rule.fields.map((field): Field => ({ ...field })),
  days: ['shop-auth', 'agent-expiry', 'vod-expiry'].includes(rule.id) ? [7, 1] : undefined,
  popular: rule.id === 'popular' ? { scope: '本店', metric: '有效点播次数', frequency: '每日', time: '10:00', skip: true } : undefined,
}))
type Rule = typeof defaults[number]

const channels: Record<string, string> = {
  平台: '平台后台 · 系统通知',
  商家: '商家后台 · 消息中心',
  代理商: '代理商后台 · 消息中心',
  游戏供应商: '供应商后台 · 消息通知',
  点播系统: '点播系统 · 通知与公告',
}

function samples(rule: Rule): Array<{ label: string, values: Record<string, string> }> {
  const entry = noticeCatalog.find(item => item.id === rule.id)
  if (entry) {
    const values = { ...entry.values }
    const [first, second, third] = rule.fields
    if (rule.id === 'offline') values.设备 = '3 号机'
    if (rule.id === 'large') values.金额 = Math.max(first.value, 3500).toFixed(2)
    if (rule.id === 'start-timeout') values.分钟 = String(first.value)
    if (rule.id === 'offline') values.时长 = String(first.value)
    if (rule.id === 'outage') values.数量 = String(second.value)
    if (rule.id === 'cp-error') values.比例 = String(third.value)
    const alternatives: Record<string, string[]> = {
      处理结果: ['已打款', '打款失败，请核对收款账户'],
      方向: ['转入', '转出'],
      结果: rule.id === 'refund-result' ? ['已原路退回', '退款失败', '待人工处理']
        : rule.id === 'cp-status' ? ['已上架','已下架'] : ['审核通过','审核未通过，请补充版本说明'],
    }
    const key = Object.keys(values).find(name => alternatives[name])
    if (key) return alternatives[key].map(value => ({ label: rule.title + ' · ' + value, values: { ...values, [key]: value } }))
    return [{ label: rule.title, values }]
  }
  const game = '星际探险'
  switch (rule.id) {
    case 'vod-recharge':
      return [{ label: rule.title, values: { 到账数量: '500', 可用数量: '620' } }]
    case 'vod-balance': {
      const threshold = rule.fields[0].value
      return [{ label: rule.title, values: {
        可用数量: String(Math.max(1, threshold - 2)), 预警值: String(threshold ?? '—'),
      } }]
    }
    case 'recharge':
      return [{ label: '游戏豆充值到账', values: {
        账户: '恒然科技园店专用游戏豆账户', 到账时间: '12月16日 14:30', 到账数量: '500', 余额: '620',
      } }]
    case 'balance': {
      const threshold = rule.fields[0].value
      return [{ label: '游戏豆余额预警', values: {
        账户: '恒然科技园店专用游戏豆账户', 余额: String(Math.max(0, threshold - 2)), 预警值: String(threshold ?? '—'),
      } }]
    }
    case 'popular': {
      const [days, , count] = rule.fields
      const examples = ['星际探险', '深海奇遇', '云端竞速']
      const games = Array.from({ length: Math.min(count.value, 20) }, (_, index) => examples[index] || '示例游戏' + (index + 1))
      return [{ label: '本店热门推荐', values: {
        榜单范围: rule.popular?.scope || '本店', 统计天数: String(days.value ?? '—'),
        热门游戏: games.map(name => '《' + name + '》').join('、') + (count.value > games.length ? '等' : ''),
      } }]
    }
    case 'game-status':
      return ['已暂停点播', '已恢复点播'].map((status, index) => ({
        label: index ? '游戏恢复' : '游戏暂停', values: { 游戏名: game, 游戏状态: status },
      }))
    case 'device-status':
      return ['已离线', '已恢复在线'].map((status, index) => ({
        label: index ? '设备恢复' : '设备离线', values: { 设备名: '3 号机', 设备状态: status },
      }))
    default:
      return [{ label: '游戏上新', values: { 店铺: '恒然科技园店', 游戏名: game } }]
  }
}

function previews(rule: Rule) {
  return samples(rule).map(({ label, values }) => ({
    label,
    body: rule.template.replace(/[{]([^{}]+)[}]/g, (match, key) => values[key] ?? match),
  }))
}

function loadRules(): typeof defaults {
  try {
    const saved = readConfig().rules as typeof defaults
    return defaults.map(rule => {
      const previous = saved.find(item => item.id === rule.id)
      if (!previous) return rule
      return {
        ...rule,
        enabled: previous.enabled === true && (previous.role ?? '点播系统') === rule.role,
        dailyLimit: previous.dailyLimit ?? 0, limited: previous.limited ?? false,
        start: previous.start || rule.start, end: previous.end || rule.end,
        days: rule.days && (previous.days ?? rule.days),
        popular: rule.popular && { ...rule.popular, ...previous.popular },
        fields: rule.fields.map(field => {
          const savedField = previous.fields.find(item =>
            item.label.replace('（豆）', '（游戏豆）') === field.label)
          return savedField ? { ...field, value: savedField.value } : field
        }),
      }
    })
  } catch {
    return defaults
  }
}

const rules = ref(loadRules())
const roles = ['全部', ...Object.keys(channels)]
const selectedRole = ref('全部')
const keyword = ref('')
const status = ref('全部状态')
const statuses = ['全部状态','已启用','已关闭'].map(value => ({ label: value, value }))
const page = ref(1)
function changePage(value: number) { page.value = value }
watch([keyword, status, selectedRole], () => changePage(1))
const draft = ref<Rule | null>(null)
const routeId = useRoute().query.rule
const requested = rules.value.find(rule => rule.id === routeId)
if (requested) {
  selectedRole.value = requested.role
  draft.value = JSON.parse(JSON.stringify(requested))
}
const visibleRules = computed(() => rules.value.filter(rule =>
  (selectedRole.value === '全部' || rule.role === selectedRole.value) &&
  (status.value === '全部状态' || rule.enabled === (status.value === '已启用')) &&
  (rule.title + rule.trigger).includes(keyword.value.trim())
))
function count(role: string) {
  return rules.value.filter(rule => role === '全部' || rule.role === role).length
}
const columns: DataTableColumns<Rule> = [
  { title: '消息名称', key: 'title', width: 185 },
  { title: '接收对象', key: 'role', width: 105 },
  { title: '触发条件', key: 'trigger', ellipsis: { tooltip: true } },
  { title: '接收渠道', key: 'channel', width: 205, render: row => channels[row.role] },
  { title: '状态', key: 'enabled', width: 85, render: row => h(NSwitch, {
    value: row.enabled, 'aria-label': row.title, onUpdateValue: enabled => save({ ...row, enabled }),
  }) },
  { title: '操作', key: 'actions', width: 105, fixed: 'right', render: row => h(NButton, {
    text: true, type: 'primary', onClick: () => { draft.value = JSON.parse(JSON.stringify(row)) },
  }, () => '查看配置') },
]
function valid(rule: Rule) {
  if (rule.dailyLimit == null || (rule.limited && (!rule.start || !rule.end || rule.start === rule.end)) || rule.days?.length === 0 || (rule.popular && !rule.popular.time) ||
    rule.fields.some(field => !Number.isInteger(field.value) || field.value < field.min || field.value > (field.max ?? Number.MAX_SAFE_INTEGER))) {
    message.warning('请检查提醒时间和参数范围')
    return false
  }
  return true
}
function simulate(rule: Rule) {
  if (!valid(rule)) return
  try {
    message.success(recordTrial(rule, previews(rule)[0].body))
  } catch {
    message.error('无法保存试发记录')
  }
}
function summary(rule: Rule): Record<string, string> {
  return {
    状态: rule.enabled ? '开启' : '关闭',
    每日上限: String(rule.dailyLimit || '不限'),
    发送时段: rule.limited ? rule.start + '–' + rule.end : '全天',
    ...Object.fromEntries(rule.fields.map(field => [field.label, String(field.value)])),
    ...(rule.days ? { 提前天数: rule.days.join('、') } : {}),
    ...(rule.popular ? { 榜单: [rule.popular.scope, rule.popular.metric, rule.popular.frequency, rule.popular.time,
      rule.popular.skip ? '跳过重复' : '允许重复'].join(' · ') } : {}),
  }
}
function save(rule: Rule) {
  if (!valid(rule)) return
  try {
    const current = loadRules()
    const previous = current.find(item => item.id === rule.id)!
    const before = summary(previous)
    const after = summary(rule)
    const changes = Object.keys(after).filter(key => after[key] !== before[key])
      .map(key => key + '：' + before[key] + ' → ' + after[key])
    const next = current.map(item => item.id === rule.id ? rule : item)
    const settings = next.map(({ id, role, enabled, fields, days, popular, dailyLimit, limited, start, end }) =>
      ({ id, role, enabled, fields, days, popular, dailyLimit, limited, start, end }))
    const log = readConfig().history
    if (changes.length) log.unshift({ title: rule.role + ' · ' + rule.title, actor: '管理员（本地原型）',
      time: new Date().toLocaleString('zh-CN'), changes })
    localStorage.setItem(storageKey, JSON.stringify({ rules: settings, history: log }))
    history.value = log
    if (previous.enabled && !rule.enabled) cancelPending(rule.id)
    rules.value = next
    draft.value = null
    page.value = Math.min(page.value, Math.max(1, Math.ceil(visibleRules.value.length / 10)))
    message.success('规则已保存到当前浏览器')
  } catch {
    message.error('浏览器无法保存规则')
  }
}
</script>

<style scoped>
.delivery {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 6px 14px;
  margin-bottom: 16px;
}
</style>
