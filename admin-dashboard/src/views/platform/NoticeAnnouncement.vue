<template>
  <div class="page-container animate-fade-in">
    <div class="page-header">
      <div>
        <h1>公告管理</h1>
        <p class="header-desc">向全平台或指定角色发布公告通知</p>
      </div>
      <n-space>
        <n-button type="primary" @click="openEditor()">
          <template #icon><n-icon :component="CreateOutline" /></template> 发布公告
        </n-button>
      </n-space>
    </div>

    <!-- 筛选 -->
    <div class="filter-card">
      <n-input v-model:value="searchKey" placeholder="搜索公告标题..." clearable style="width: 260px;" />
      <n-select v-model:value="statusFilter" :options="[{label:'全部',value:null},{label:'已发布',value:'published'},{label:'草稿',value:'draft'}]" placeholder="状态" clearable style="width: 140px;" />
      <n-select v-model:value="targetFilter" :options="targetOptions" placeholder="目标对象" clearable style="width: 150px;" />
      <n-button @click="handleFilter">查询</n-button>
    </div>

    <!-- 公告列表 -->
    <DeliveryList source="公告" @resume="resume" />
    <div class="content-card">
      <n-data-table
        :columns="columns"
        :data="filteredData"
        :pagination="{ pageSize: 10 }"
        striped
        :row-key="noticeRowKey"
      />
    </div>

    <!-- 发布/编辑公告弹窗 -->
    <n-modal v-model:show="showEditor" preset="card" :title="editId ? '编辑公告' : '发布公告'" style="width: 720px;" :bordered="false">
      <n-form label-placement="top" style="margin-top: 16px;">
        <n-form-item label="公告标题">
          <n-input v-model:value="form.title" placeholder="请输入公告标题" maxlength="100" show-count />
        </n-form-item>
        <n-form-item label="公告子类型">
          <n-radio-group v-model:value="form.subType">
            <n-radio-button v-for="st in ANNOUNCEMENT_SUB_TYPES" :key="st.value" :value="st.value">{{ st.label }}</n-radio-button>
          </n-radio-group>
        </n-form-item>
        <n-form-item label="目标对象">
          <n-checkbox-group v-model:value="form.targets">
            <n-checkbox value="merchant">商家</n-checkbox>
            <n-checkbox value="agent">代理商</n-checkbox>
            <n-checkbox value="supplier">供应商</n-checkbox>
            <n-checkbox value="shop">店员</n-checkbox>
            <n-checkbox value="vod">头号空间点播设备</n-checkbox>
          </n-checkbox-group>
        </n-form-item>
        <template v-if="form.targets.includes('vod')">
          <n-form-item label="点播设备范围" required>
            <VodTargets v-model="form.ids" />
          </n-form-item>
        </template>
        <n-form-item label="重要程度">
          <n-select v-model:value="form.priority" :options="priorities" />
        </n-form-item>
        <n-space>
          <n-form-item label="生效时间"><n-date-picker v-model:value="form.start" type="datetime" clearable placeholder="立即生效" /></n-form-item>
          <n-form-item label="失效时间"><n-date-picker v-model:value="form.expires" type="datetime" clearable placeholder="长期有效" /></n-form-item>
        </n-space>
        <n-form-item label="置顶">
          <n-switch v-model:value="form.pinned">
            <template #checked>置顶</template>
            <template #unchecked>不置顶</template>
          </n-switch>
        </n-form-item>
        <n-form-item label="正文内容">
          <n-input v-model:value="form.content" type="textarea" :rows="10" placeholder="请输入公告正文内容" />
        </n-form-item>
      </n-form>
      <template #footer>
        <n-space justify="end">
          <n-button @click="showEditor = false">取消</n-button>
          <n-button v-if="!editing" secondary @click="saveDraft">存为草稿</n-button>
          <n-button @click="previewDraft">发布预览</n-button>
          <n-button type="primary" @click="publish">{{ form.start ? '定时发布' : '立即发布' }}</n-button>
        </n-space>
      </template>
    </n-modal>

    <!-- 预览弹窗 -->
    <n-modal v-model:show="showPreview" preset="card" title="公告预览" style="width: 600px;" :bordered="false">
      <div class="preview-body">
        <n-radio-group v-if="previewData" v-model:value="previewTarget">
          <n-radio v-for="target in previewData.targets" :key="target" :value="target">{{ targetOptions.find(option => option.value === target)?.label || '全部' }}</n-radio>
        </n-radio-group>
        <p>{{ previewTarget === 'vod' ? '点播系统 · 通知与公告' : '后台 · 消息中心' }} · {{ previewData?.priority || '普通' }}</p>
        <h2>{{ previewData?.title }}</h2>
        <div class="preview-meta">
          <n-tag :type="subTypeTagType(previewData?.subType ?? 'normal')" size="small">{{ subTypeLabel(previewData?.subType ?? 'normal') }}</n-tag>
          <span>{{ previewData?.author }} · {{ previewData?.createdAt }}</span>
        </div>
        <n-divider />
        <p style="white-space: pre-wrap;">{{ previewData?.content }}</p>
      </div>
    </n-modal>
  </div>
</template>

<script setup lang="ts">
import DeliveryList from './DeliveryList.vue'
import { NDatePicker } from 'naive-ui'
import { recordManual, type Delivery } from './noticeDelivery'
import VodTargets from './VodTargets.vue'
import { ref, computed, h, watch } from 'vue'
import { NButton, NIcon, NTag, NSpace, useMessage } from 'naive-ui'
import type { DataTableColumns } from 'naive-ui'
import { CreateOutline, EyeOutline, TrashOutline, PencilOutline, PinOutline } from '@vicons/ionicons5'
import { ANNOUNCEMENT_SUB_TYPES, subTypeLabel, subTypeTagType, categoryLabel, categoryTagType } from '../../constants/noticeTypes'

const message = useMessage()
const searchKey = ref('')
const statusFilter = ref<string | null>(null)
const targetFilter = ref<string | null>(null)
const showEditor = ref(false)
const showPreview = ref(false)
const editId = ref<number | null>(null)

const targetOptions = [
  { label: '头号空间点播设备', value: 'vod' },
  { label: '商家', value: 'merchant' },
  { label: '代理商', value: 'agent' },
  { label: '供应商', value: 'supplier' },
  { label: '店员', value: 'shop' },
]

const editing = ref('')
const priorities = ['普通','重要','紧急'].map(value => ({ label:value, value }))
const form = ref({
  priority: '普通', start: null as number | null, expires: null as number | null,
  title: '',
  subType: 'normal' as string,
  ids: [] as string[],
  targets: ['merchant'] as string[],
  pinned: false,
  content: '',
})

interface NoticeItem {
  priority?: string
  start?: number | null
  expires?: number | null
  id: number
  title: string
  category: string    // 消息中心一级分类，公告统一为 'announcement'
  subType: string     // 公告子类型：normal / urgent / maintain
  ids?: string[]
  targets: string[]
  pinned: boolean
  author: string
  createdAt: string
  status: string
  content: string
  reads: number
}

const noticeList = ref<NoticeItem[]>([
  { id: 1, title: '关于系统升级维护的通知', category: 'announcement', subType: 'maintain', targets: ['all'], pinned: true, author: '运维团队', createdAt: '2026-04-29', status: 'published', content: '计划于2026年5月2日02:00-06:00进行系统升级维护，期间部分功能将不可用，请提前做好准备。', reads: 3420 },
  { id: 2, title: '新版结算规则上线说明', category: 'announcement', subType: 'normal', targets: ['merchant', 'agent'], pinned: false, author: '产品组', createdAt: '2026-04-25', status: 'published', content: '自2026年5月1日起，新的结算规则正式生效：T+7改为T+5，分润比例调整详见附件。', reads: 1890 },
  { id: 3, title: '紧急：支付通道临时故障排查中', category: 'announcement', subType: 'urgent', targets: ['merchant'], pinned: true, author: '技术支持', createdAt: '2026-04-23', status: 'published', content: '支付宝渠道出现偶发性支付失败，正在紧急排查修复，预计30分钟内恢复。', reads: 5670 },
  { id: 4, title: '五一假期活动安排公告', category: 'announcement', subType: 'normal', targets: ['all'], pinned: false, author: '运营组', createdAt: '2026-04-20', status: 'draft', content: '五一期间各门店活动安排及促销方案...', reads: 0 },
])

const draftKey = 'vr-announcement-drafts-v1'
const savedDrafts: NoticeItem[] = JSON.parse(localStorage.getItem(draftKey) || '[]')
noticeList.value.unshift(...savedDrafts)
watch(noticeList, list => {
  localStorage.setItem(draftKey, JSON.stringify(list.filter(item => item.status === 'draft' && item.id >= 100)))
}, { deep:true })
const previewData = ref<NoticeItem | null>(null)

const previewTarget = ref('')
watch(previewData, item => { previewTarget.value = item?.targets[0] || '' })
const filteredData = computed(() => {
  let list = noticeList.value
  if (searchKey.value) {
    const kw = searchKey.value.toLowerCase()
    list = list.filter(n => n.title.toLowerCase().includes(kw))
  }
  if (statusFilter.value) list = list.filter(n => n.status === statusFilter.value)
  if (targetFilter.value) list = list.filter(n => n.targets.includes(targetFilter.value ?? ''))
  return list
})

const columns: DataTableColumns<NoticeItem> = [
  { title: 'ID', key: 'id', width: 50 },
  {
    title: '标题',
    key: 'title',
    ellipsis: { tooltip: true },
    render(row) {
      return h('span', {}, [
        row.pinned ? h(NIcon, { component: PinOutline, size: 14, style: 'margin-right:4px;vertical-align:-2px;color:#F59E0B;' }) : null,
        row.title,
      ])
    }
  },
  {
    title: '消息分类', key: 'category', width: 100,
    render(row) { return h(NTag, { size: 'small', type: categoryTagType(row.category), bordered: false }, () => categoryLabel(row.category)) }
  },
  {
    title: '公告子类型', key: 'subType', width: 100,
    render(row) { return h(NTag, { size: 'small', type: subTypeTagType(row.subType), bordered: false }, () => subTypeLabel(row.subType)) }
  },
  { title: '目标', key: 'targets', width: 190, ellipsis: { tooltip: true },
    render: row => row.targets.map(key => {
      if (key === 'vod') return '头号空间点播设备 · ' + row.ids?.join('、')
      return targetOptions.find(option => option.value === key)?.label || '全部'
    }).join('、')
  },
  {
    title: '状态', key: 'status', width: 80,
    render(row) { return h(NTag, { size: 'small', type: row.status === 'published' ? 'success' : 'default', bordered: false }, () => row.status === 'published' ? '已发布' : '草稿') }
  },
  { title: '阅读量', key: 'reads', width: 80, sorter: (a, b) => a.reads - b.reads },
  { title: '发布时间', key: 'createdAt', width: 120 },
  {
    title: '操作', key: 'actions', width: 240,
    render(row) {
      const btns: any[] = []
      // 预览 - 所有状态都有
      btns.push(h(NButton, { text: true, size: 'small', type: 'primary', onClick: () => { previewData.value = row; showPreview.value = true } }, () => [h(NIcon, { component: EyeOutline }), ' 预览']))
      if (row.status === 'draft') {
        // 草稿：编辑 + 发布 + 删除
        btns.push(h(NButton, { text: true, size: 'small', type: 'warning', onClick: () => openEditor(row) }, () => [h(NIcon, { component: PencilOutline })]))
        btns.push(h(NButton, { text: true, size: 'small', type: 'success', onClick: () => publishDraft(row) }, () => '发布'))
        btns.push(h(NButton, { text: true, size: 'small', type: 'error', onClick: () => deleteNotice(row) }, () => [h(NIcon, { component: TrashOutline })]))
      } else {
        // 已发布：取消置顶 + 删除
        if (row.pinned) {
          btns.push(h(NButton, { text: true, size: 'small', type: 'warning', onClick: () => unpinNotice(row) }, () => '取消置顶'))
        }
        btns.push(h(NButton, { text: true, size: 'small', type: 'error', onClick: () => deleteNotice(row) }, () => [h(NIcon, { component: TrashOutline })]))
      }
      return h(NSpace, null, () => btns)
    }
  },
]

let nextId = Math.max(99, ...noticeList.value.map(item => item.id)) + 1

function resume(row: Delivery) {
  openEditor()
  editing.value = row.id
  const { title, subType, ids, targets, pinned, content, start, expires, priority } = row.form as typeof form.value
  form.value = { title, subType, ids, targets, pinned, content, start, expires, priority }
}

function previewDraft() {
  previewData.value = { ...form.value, id:0, category:'announcement', status:'draft', author:'当前用户', createdAt:'发布预览', reads:0 }
  showPreview.value = true
}

function openEditor(data?: NoticeItem) {
  editing.value = ''
  if (data) {
    editId.value = data.id
    form.value = { priority:data.priority || '普通', start:data.start || null, expires:data.expires || null, title: data.title, subType: data.subType, ids: [...(data.ids || [])], targets: [...data.targets], pinned: data.pinned, content: data.content }
  } else {
    editId.value = null
    form.value = { priority:'普通', start:null, expires:null, title: '', subType: 'normal', ids: [] as string[], targets: ['merchant'], pinned: false, content: '' }
  }
  showEditor.value = true
}

function handleFilter() {}

function saveDraft() {
  if (!form.value.targets.length) return message.warning('请选择目标对象')
  if (form.value.targets.includes('vod') && !form.value.ids.length) {
    return message.warning('请勾选点播设备')
  }
  if (!form.value.title.trim()) { message.warning('请输入公告标题'); return }

  if (editId.value) {
    // 更新已有草稿
    const item = noticeList.value.find(n => n.id === editId.value)
    if (item) {
      Object.assign(item, form.value)
      item.title = form.value.title
      item.subType = form.value.subType
      item.ids = form.value.ids
      item.targets = [...form.value.targets]
      item.pinned = form.value.pinned
      item.content = form.value.content
    }
    message.success('草稿已更新')
  } else {
    // 新建草稿
    noticeList.value.unshift({
      ...form.value,
      id: nextId++,
      title: form.value.title,
      category: 'announcement',
      subType: form.value.subType,
      ids: [...form.value.ids],
      targets: [...form.value.targets],
      pinned: form.value.pinned,
      author: '当前用户',
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'draft',
      content: form.value.content,
      reads: 0,
    })
    message.success('已存为草稿')
  }
  showEditor.value = false
}

function logAnnouncement(item: Pick<NoticeItem, 'title' | 'content' | 'targets' | 'ids' | 'priority' | 'start' | 'expires'>, taskId = '') {
  const targets = item.targets.flatMap(key => key === 'vod' ? item.ids || [] :
    [targetOptions.find(option => option.value === key)?.label || '全部'])
  try {
    if (!item.content.trim() || !targets.length || (item.start && item.start <= Date.now()) ||
      (item.expires && item.expires <= (item.start || Date.now()))) {
      message.warning('请检查正文、接收范围及生效时间，失效时间须晚于生效时间')
      return false
    }
    recordManual('公告', item.title, item.content, targets, '公告', item.start || 0,
      { priority:item.priority || '普通', expires:item.expires || 0, form:{ ...item } }, taskId)
    return true
  } catch {
    message.error('无法保存公告发送记录')
    return false
  }
}

function publish() {
  if (!form.value.targets.length) return message.warning('请选择目标对象')
  if (form.value.targets.includes('vod') && !form.value.ids.length) {
    return message.warning('请勾选点播设备')
  }
  if (!form.value.title.trim()) { message.warning('请输入公告标题'); return }
  if (!form.value.content.trim()) { message.warning('请输入正文内容'); return }

  if (!logAnnouncement(form.value, editing.value)) return
  if (editId.value) deleteNotice(editId.value, true)
  message.success(form.value.start ? '已登记定时公告' : '公告已发布至本地原型')
  showEditor.value = false
}

function publishDraft(row: NoticeItem) {
  if (!logAnnouncement(row)) return
  deleteNotice(row.id, true)
  message.success('草稿已发布')
}

function unpinNotice(row: NoticeItem) {
  row.pinned = false
  message.success('已取消置顶')
}

function deleteNotice(row: NoticeItem | number, silent = false) {
  noticeList.value = noticeList.value.filter(n => n.id !== (typeof row === 'number' ? row : row.id))
  if (silent) return
  message.success('已删除')
}

const noticeRowKey = (row: any) => row.id
</script>

<style scoped>
.page-container { padding: 24px; background: var(--color-bg-base); min-height: calc(100vh - 64px); }
.page-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }
.page-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0 0 4px 0; }
.header-desc { font-size: 14px; color: var(--text-muted); margin: 0; }
.filter-card { display: flex; align-items: center; gap: 12px; padding: 16px 20px; background: white; border-radius: 12px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); margin-bottom: 16px; }
.content-card { background: white; border-radius: 12px; border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); padding: 20px; }
.preview-body h2 { margin: 0 0 10px; font-size: 18px; }
.preview-meta { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--text-muted); }
</style>
