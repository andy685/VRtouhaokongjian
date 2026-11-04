<template>
  <div class="page-container animate-fade-in">
    <div class="page-header">
      <div>
        <h1>游戏库</h1>
        <p class="header-desc">{{ showcaseMode ? '游戏内容、版本与门店分发统一管理' : '管理平台所有VR游戏内容' }}</p>
      </div>
      <n-space>
        <n-input v-model:value="searchText" placeholder="搜索游戏名称..." size="small" style="width: 200px;">
          <template #prefix><n-icon :component="SearchOutline" /></template>
        </n-input>
        <n-select v-model:value="filterStatus" placeholder="全部状态" :options="statusOptions" size="small" style="width: 120px;" clearable />
        <n-select v-model:value="filterUploadSource" placeholder="全部上传来源" :options="uploadSourceOptions" size="small" style="width: 140px;" clearable />
        <n-select v-model:value="filterCp" :options="cpOptions" placeholder="全部供应商" size="small" style="width: 140px;" clearable />
        <n-select v-model:value="sortField" :options="sortOptions" size="small" style="width: 140px;" />
        <n-button size="small" :type="sortAsc ? 'default' : 'primary'" secondary @click="sortAsc = !sortAsc">
          <template #icon><n-icon :component="sortAsc ? ArrowUpOutline : ArrowDownOutline" /></template>
        </n-button>
        <n-button type="primary" @click="$router.push('/platform/games/add')">
          <template #icon><n-icon :component="AddOutline" /></template> 添加游戏
        </n-button>
      </n-space>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #3B82F6, #2563EB);">
          <n-icon :component="GameControllerOutline" size="22" color="#fff" />
        </div>
        <div class="stat-content">
          <span class="label">游戏总数</span>
          <span class="value">{{ showcaseMode ? 186 : 48 }}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #10B981, #059669);">
          <n-icon :component="CheckmarkCircleOutline" size="22" color="#fff" />
        </div>
        <div class="stat-content">
          <span class="label">已上线</span>
          <span class="value">{{ showcaseMode ? 172 : 42 }}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #6B7280, #4B5563);">
          <n-icon :component="PencilOutline" size="22" color="#fff" />
        </div>
        <div class="stat-content">
          <span class="label">草稿</span>
          <span class="value muted">{{ showcaseMode ? 8 : 3 }}</span>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" style="background: linear-gradient(135deg, #8B5CF6, #7C3AED);">
          <n-icon :component="EyeOutline" size="22" color="#fff" />
        </div>
        <div class="stat-content">
          <span class="label">累计体验</span>
          <span class="value">{{ showcaseMode ? '386,240' : '2.8M' }}</span>
        </div>
      </div>
    </div>

    <!-- 紧凑游戏网格：一行两个 -->
    <div class="game-grid">
      <div v-for="game in filteredGames" :key="game.id" class="game-item" :class="{ disabled: game.status === 'offline' }">
        <div class="game-thumb" :style="{ background: game.gradient }">
          <img v-if="showcaseMode" :src="showcaseCover(game.id)" :alt="game.name" style="width:100%;height:100%;object-fit:cover" /><span v-else class="game-icon">{{ game.icon }}</span>
          <div class="game-badge" :class="game.status">{{ game.statusText }}</div>
        </div>
        <div class="game-item-main">
          <h4 class="game-name" :title="game.name">{{ game.name }}</h4>
          <div class="game-rating">
            <n-rate :value="game.rating" size="small" readonly allow-half />
            <span>{{ game.rating }}</span>
          </div>
          <div class="game-bean">
            {{ game.gameBeanCost ? `${game.gameBeanCost} 豆/次` : '免费' }}
          </div>
          <div class="game-cats">
            <n-tag size="tiny" :bordered="false" :type="uploadSourceOf(game) === 'platform' ? 'info' : 'warning'">{{ uploadSourceLabel(game) }}</n-tag>
            <n-tag v-for="cat in (game.categories || []).map(c => categoryLabelMap[c] || c)" :key="cat" size="tiny" :bordered="false" class="sub-tag tag-category">{{ cat }}</n-tag>
          </div>
        </div>
        <div class="game-item-actions">
          <n-button size="tiny" quaternary @click="$router.push(`/platform/games/${game.id}`)">详情</n-button>
          <n-button size="tiny" secondary @click="$router.push(`/platform/games/${game.id}?edit=1`)">编辑</n-button>
          <n-button size="tiny" type="primary" :disabled="game.status === 'draft'" @click="$router.push(`/platform/games/${game.id}?mode=update`)">更新版本</n-button>
          <n-button size="tiny" type="error" quaternary @click="deleteGame(game)">删除</n-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  NButton, NInput, NSelect, NTag, NRate, NIcon, NSpace, useMessage, useDialog
} from 'naive-ui'
import {
  SearchOutline, AddOutline, GameControllerOutline, CheckmarkCircleOutline,
  PencilOutline, EyeOutline, ArrowUpOutline, ArrowDownOutline
} from '@vicons/ionicons5'

const message = useMessage()
const searchText = ref('')
const filterStatus = ref<string | null>(null)
const filterUploadSource = ref<string | null>(null)
const filterCp = ref<string | null>(null)
const sortField = ref('id')
const sortAsc = ref(true)

const cpOptions = [
  { label: '极境互动科技', value: '极境互动科技' },
  { label: '闪耀游戏工作室', value: '闪耀游戏工作室' },
  { label: '乐游网络', value: '乐游网络' },
  { label: '星际科技', value: '星际科技' },
  { label: '未来幻境', value: '未来幻境' },
  { label: '幻视科技', value: '幻视科技' },
  { label: '星辰游戏', value: '星辰游戏' },
]

const uploadSourceOptions = [
  { label: '超管上传', value: 'platform' },
  { label: 'CP上传', value: 'cp' },
]

const sortOptions = [
  { label: '游戏名称', value: 'name' },
  { label: '体验次数', value: 'playCountNum' },
  { label: '消耗游戏豆', value: 'gameBeanCost' },
  { label: '游戏分类', value: 'category' },
  { label: '星级', value: 'rating' },
  { label: '上架时间', value: 'id' },
]

const statusOptions = [
  { label: '已上线', value: 'online' },
  { label: '草稿', value: 'draft' },
  { label: '待审核', value: 'pending' },
  { label: '已下架', value: 'offline' },
]

const games = ref([
  { id: 1, name: '过山车VR', icon: '🎢', duration: 10, playCount: '15.8k', playCountNum: 15800, rating: 4.9, sortOrder: 1, recommended: true, gradient: 'linear-gradient(135deg, #667eea, #764ba2)', status: 'online', statusText: '已上线', categories: ['extreme'], tags: ['刺激', '热门', '全年龄'], emojis: ['😱', '🎢', '🤯', '💫', '🌪️', '⚡', '🥳'], runPlatform: 'host', gameBeanCost: 20, presetPrice: 38, gameType: 'standalone', payMode: 'single', timeLimitEnabled: true, timeLimitMinutes: 10, cpName: '极境互动科技' },
  { id: 2, name: '恐怖医院', icon: '🏥', duration: 15, playCount: '12.3k', playCountNum: 12300, rating: 4.7, sortOrder: 3, recommended: true, gradient: 'linear-gradient(135deg, #f093fb, #f5576c)', status: 'online', statusText: '已上线', categories: ['horror'], tags: ['恐怖', '成人', '沉浸'], emojis: ['😱', '👻', '🧟', '💀', '🩸', '🕯️', '🔪', '🦇'], runPlatform: 'host', gameBeanCost: 25, presetPrice: 48, gameType: 'standalone', payMode: 'single', timeLimitEnabled: true, timeLimitMinutes: 15, cpName: '闪耀游戏工作室' },
  { id: 3, name: '极速赛车', icon: '🏎️', duration: 8, playCount: '10.5k', playCountNum: 10500, rating: 4.8, sortOrder: 2, recommended: false, gradient: 'linear-gradient(135deg, #4facfe, #00f2fe)', status: 'online', statusText: '已上线', categories: ['extreme'], tags: ['竞速', '热门', '全年龄'], emojis: ['🏎️', '💨', '🏁', '🔥', '⚡', '🏆', '😎'], runPlatform: 'host', gameBeanCost: 15, presetPrice: 30, gameType: 'standalone', payMode: 'single', timeLimitEnabled: true, timeLimitMinutes: 8, cpName: '乐游网络' },
  { id: 4, name: '海洋世界', icon: '🐳', duration: 20, playCount: '8.9k', playCountNum: 8900, rating: 4.6, sortOrder: 4, recommended: false, gradient: 'linear-gradient(135deg, #43e97b, #38f9d7)', status: 'online', statusText: '已上线', categories: ['ocean', 'family'], tags: ['科普', '亲子', '放松', '治愈'], emojis: ['🐳', '🐬', '🐠', '🦈', '🐙', '🦀', '🌊', '🤿'], runPlatform: 'allInOne', gameBeanCost: 10, presetPrice: 25, gameType: 'standalone', payMode: 'single', timeLimitEnabled: false, timeLimitMinutes: 20, cpName: '星际科技' },
  { id: 5, name: '恐龙王国', icon: '🦖', duration: 12, playCount: '7.2k', playCountNum: 7200, rating: 4.5, sortOrder: 5, recommended: false, gradient: 'linear-gradient(135deg, #fa709a, #fee140)', status: 'draft', statusText: '草稿', categories: ['family', 'scifi'], tags: ['冒险', '亲子', '科普'], emojis: ['🦖', '🦕', '🥚', '🌋', '🦴', '🌿', '🐾'], runPlatform: 'allInOne', gameBeanCost: 0, presetPrice: null, gameType: 'standalone', payMode: 'single', timeLimitEnabled: false, timeLimitMinutes: 12, uploadSource: 'platform', cpName: '' },
  { id: 6, name: 'CS对战', icon: '🔫', duration: 30, playCount: '6.8k', playCountNum: 6800, rating: 4.8, sortOrder: 6, recommended: false, gradient: 'linear-gradient(135deg, #a18cd1, #fbc2eb)', status: 'online', statusText: '已上线', categories: ['extreme'], tags: ['射击', '多人', '竞技'], emojis: ['🔫', '💥', '🎯', '🛡️', '💣', '⚔️', '🏆', '😎'], runPlatform: 'host', gameBeanCost: 35, presetPrice: 58, gameType: 'standalone', payMode: 'multi', timeLimitEnabled: true, timeLimitMinutes: 30, cpName: '幻视科技' },
  { id: 7, name: '音乐节VR', icon: '🎵', duration: 25, playCount: '5.4k', playCountNum: 5400, rating: 4.4, sortOrder: 7, recommended: false, gradient: 'linear-gradient(135deg, #ff9a9e, #fecfef)', status: 'offline', statusText: '已下架', categories: ['rhythm'], tags: ['音乐', '休闲', '放松'], emojis: ['🎵', '🎸', '🥁', '🎤', '🕺', '💃', '🎉', '🎶'], runPlatform: 'allInOne', gameBeanCost: 0, presetPrice: 22, gameType: 'online', payMode: 'single', timeLimitEnabled: false, timeLimitMinutes: 25, cpName: '极境互动科技' },
  { id: 8, name: '太空漫步', icon: '🚀', duration: 18, playCount: '4.2k', playCountNum: 4200, rating: 4.3, sortOrder: 8, recommended: false, gradient: 'linear-gradient(135deg, #0c3483, #a2b6df)', status: 'online', statusText: '已上线', categories: ['scifi'], tags: ['科幻', '探索', '沉浸'], emojis: ['🚀', '🪐', '🌌', '⭐', '👽', '🛸', '🌠', '🌙'], runPlatform: 'allInOne', gameBeanCost: 18, presetPrice: 35, gameType: 'online', payMode: 'multi', timeLimitEnabled: true, timeLimitMinutes: 18, cpName: '闪耀游戏工作室' },
])

const showcaseMode = new URLSearchParams(window.location.search).get('showcase') === '1'
const showcaseGames = [["Beat Saber", "beat-saber", "节奏光剑"], ["Half-Life: Alyx", "half-life-alyx", "半衰期：爱莉克斯"], ["SUPERHOT VR", "superhot-vr", "燥热VR"], ["Arizona Sunshine", "arizona-sunshine", "亚利桑那阳光"], ["Walkabout Mini Golf", "walkabout-mini-golf", "迷你高尔夫"], ["Pistol Whip", "pistol-whip", "节奏枪神"], ["BONEWORKS", "boneworks", "骨骼工坊"], ["Blade and Sorcery", "blade-and-sorcery", "剑与魔法"], ["Skyrim VR", "skyrim-vr", "上古卷轴5：天际VR"], ["Pavlov", "pavlov-vr", "巴甫洛夫VR"]]
const showcaseCover = (id: number) => `/design/alpha-space-v1/game-covers/${showcaseGames[(id - 1) % showcaseGames.length][1]}.jpg`
if (showcaseMode) {
  games.value = showcaseGames.map((_item, index) => ({...games.value[index % games.value.length], id: index + 1,
    name: showcaseGames[index][2], cpName: '热门游戏展示示例', uploadSource: 'platform', presetPrice: null,
    status:'online', statusText:'已上线', categories: [['音乐节奏'],['科幻冒险'],['动作射击'],['生存射击'],['休闲运动'],['音乐射击'],['物理冒险'],['动作冒险'],['角色扮演'],['多人射击']][index],
    rating:[4.9,4.9,4.8,4.7,4.9,4.8][index % 6], gameBeanCost:[20,30,15,25,15,20][index % 6],
  }))
}

const dialog = useDialog()
function deleteGame(game: any) {
  dialog.warning({
    title: '删除游戏',
    content: `确认删除游戏「${game.name}」？删除后该游戏将从游戏库移除，且不可恢复。`,
    positiveText: '确认删除',
    negativeText: '再想想',
    onPositiveClick: () => {
      games.value = games.value.filter(g => g.id !== game.id)
      message.success(`「${game.name}」已删除`)
    },
  })
}

function uploadSourceOf(game: any): 'platform' | 'cp' {
  return game.uploadSource || (game.cpName ? 'cp' : 'platform')
}

function uploadSourceLabel(game: any) {
  return uploadSourceOf(game) === 'platform' ? '超管上传' : 'CP上传'
}

// 题材 code -> 中文（与 GameDetail.vue 的 categoryOptions 保持一致）
const categoryLabelMap: Record<string, string> = {
  scifi: '科幻冒险',
  extreme: '极限运动',
  ocean: '海洋探索',
  family: '亲子娱乐',
  horror: '恐怖惊悚',
  rhythm: '音乐节奏',
}

const filteredGames = computed(() => {
  let data = [...games.value]
  if (searchText.value) {
    data = data.filter(g => g.name.includes(searchText.value))
  }
  if (filterStatus.value) {
    data = data.filter(g => g.status === filterStatus.value)
  }
  if (filterUploadSource.value) {
    data = data.filter(g => uploadSourceOf(g) === filterUploadSource.value)
  }
  if (filterCp.value) {
    data = data.filter(g => g.cpName === filterCp.value)
  }
  // Sort: recommended always first, then by selected field
  const categoryLabel = (g: any) => categoryLabelMap[(g.categories || [])[0]] || (g.categories || [])[0] || g.name
  data.sort((a, b) => {
    if (a.recommended !== b.recommended) return a.recommended ? -1 : 1
    const dir = sortAsc.value ? 1 : -1
    if (sortField.value === 'category') {
      return dir * categoryLabel(a).localeCompare(categoryLabel(b), 'zh-CN')
    }
    const field = sortField.value as keyof typeof a
    const av = a[field], bv = b[field]
    if (typeof av === 'string' && typeof bv === 'string') return dir * av.localeCompare(bv)
    return dir * ((av as number) - (bv as number))
  })
  return data
})


</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-muted); margin-top: 4px; display: block; }

.stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 24px; }
.stat-card { background: white; border-radius: 14px; padding: 20px; border: 1px solid var(--border-color); display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-content { display: flex; flex-direction: column; }
.stat-content .label { font-size: 12px; color: var(--text-muted); }
.stat-content .value { font-family: 'Orbitron', sans-serif; font-size: 22px; font-weight: 700; color: var(--text-primary); }
.stat-content .value.warning { color: #F59E0B; }

/* 紧凑游戏网格：一行两个 */
.game-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
.game-item { display: flex; gap: 14px; background: white; border-radius: 12px; border: 1px solid var(--border-color); padding: 12px; transition: border-color .2s, box-shadow .2s; box-shadow: 0 1px 2px rgba(0,0,0,0.04); }
.game-item:hover { border-color: #c7d2fe; box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
.game-item.disabled { opacity: 0.55; }
.game-thumb { width: 84px; height: 112px; border-radius: 8px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
.game-thumb .game-icon { font-size: 32px; }
.game-item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 6px; }
.game-name { font-size: 14px; font-weight: 600; color: var(--text-primary); margin: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.game-bean { font-size: 12px; color: #b45309; font-weight: 600; }
.game-cats { display: flex; gap: 4px; flex-wrap: wrap; }
.game-item-actions { display: flex; flex-direction: column; justify-content: center; gap: 6px; flex-shrink: 0; }
.game-item-actions .n-button { justify-content: center; }
.game-icon { font-size: 48px; }
.game-badge { position: absolute; top: 10px; right: 10px; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 600; color: white; }
.game-badge.online { background: rgba(16,185,129,0.9); }
.game-badge.draft { background: rgba(107,114,128,0.9); }
.game-badge.pending { background: rgba(245,158,11,0.9); }
.game-badge.offline { background: rgba(100,116,139,0.9); }

.game-info { padding: 14px; }
.list-main { min-width: 0; display: flex; flex-direction: column; justify-content: center; }
.list-side { display: flex; flex-direction: column; justify-content: center; gap: 10px; }
.game-title-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.game-title-row h4 { font-size: 14px; font-weight: 600; color: var(--text-primary); margin: 0; flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.4; }
.sort-order { font-size: 11px; color: var(--text-muted); font-family: monospace; }
.rec-badge { position: absolute; top: 10px; left: 10px; background: #f59e0b; color: #fff; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; box-shadow: 0 2px 6px rgba(245,158,11,0.4); }
.cover-hover-actions { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.2s; background: rgba(0,0,0,0.5); }
.game-cover:hover .cover-hover-actions { opacity: 1; }
.quick-rec-btn { font-size: 11px; }
.game-meta { display: flex; gap: 10px; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; flex-wrap: nowrap; align-items: center; overflow: hidden; }
.game-card .game-meta { gap: 8px; font-size: 11px; flex-wrap: wrap; overflow: visible; }
.game-card .game-meta span { white-space: nowrap; }
.meta-time { color: #6366f1; font-weight: 500; }
.cp-tag { font-size: 11px; color: #3B82F6; background: #EFF6FF; padding: 1px 8px; border-radius: 10px; font-weight: 500; white-space: nowrap; }
.game-meta-sub { display: flex; gap: 5px; flex-wrap: nowrap; margin-bottom: 8px; overflow: hidden; }
.sub-tag { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 10px; font-weight: 500; background: #f0f0f0; color: #666; }
.more-tag { cursor: pointer; }
.sub-tag.tag-host { background: #e8f4fd; color: #0284c7; }
.sub-tag.tag-allinone { background: #f0fdf4; color: #15803d; }
.sub-tag.tag-standalone { background: #fef3c7; color: #b45309; }
.sub-tag.tag-online { background: #fdf2f8; color: #be185d; }
.sub-tag.tag-single { background: #f0fdf4; color: #15803d; }
.sub-tag.tag-multi { background: #fdf2f8; color: #be185d; }
.sub-tag.tag-time { background: #f5f3ff; color: #6d28d9; }
.game-rating { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--text-muted); margin-bottom: 8px; }
.game-tags { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 10px; }
.waterfall-tags { flex-wrap: nowrap; }
.sub-tag.tag-category { background: #eff6ff; color: #1d4ed8; }
.sub-tag.tag-custom { background: #fff7ed; color: #c2410c; }
.game-actions { display: flex; gap: 8px; }

.detail-cover { aspect-ratio: 3 / 4; display: flex; align-items: center; justify-content: center; border-radius: 12px; }
.detail-icon { font-size: 64px; }

@media (max-width: 900px) {
  .game-grid { grid-template-columns: 1fr; }
}
</style>
