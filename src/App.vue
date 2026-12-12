<script setup lang="ts">
import { reactive } from 'vue'
import {
  Archive,
  CircleDot,
  Crosshair,
  Diamond,
  Focus,
  Play,
  RotateCcw,
  ScanLine,
  Zap,
} from '@lucide/vue'
import Tools from './Tools.vue'
import Level from './Level.vue'
import { contracts } from './game/hotel'
import { useStage } from './game/stage'
import { initial, controls, city } from './game/city'
const hud = reactive(initial()),
  input = reactive(controls())
let look = -1,
  lastX = 0,
  lastY = 0
function release() {
  Object.assign(input, controls())
  look = -1
}
const {
  level,
  choose,
  quality,
  resolution,
  cycleQuality,
  canvas,
  phase,
  start,
  pause,
  volume,
  expand,
  full,
  canExpand,
  muted,
  best,
  touch,
  press,
  held,
  key,
  again,
} = useStage('meridian', contracts.length, (host) => city(host, hud, input), release)
function aim(e: PointerEvent) {
  if (phase.value !== 'playing') return
  if (e.type === 'pointerdown') {
    canvas.value!.setPointerCapture(e.pointerId)
    look = e.pointerId
    lastX = e.clientX
    lastY = e.clientY
    if (e.pointerType === 'mouse' && e.button === 0) key('Space')
    if (e.button === 2) input.zoom = true
  }
  if (e.pointerId === look) {
    const sensitivity = (input.zoom ? 0.78 : 1.5) / Math.min(innerHeight, innerWidth)
    input.dx += (e.clientX - lastX) * sensitivity
    input.dy += (e.clientY - lastY) * sensitivity
    lastX = e.clientX
    lastY = e.clientY
  }
}
function drop(e: PointerEvent) {
  if (look === e.pointerId) {
    held.delete('Space')
    look = -1
    input.zoom = false
  }
}
function walk(e: PointerEvent) {
  const el = e.currentTarget as HTMLElement
  if (e.type === 'pointerdown') el.setPointerCapture(e.pointerId)
  if (!el.hasPointerCapture(e.pointerId)) return
  const rect = el.getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    y = e.clientY - rect.top - rect.height / 2
  const d = Math.max(36, Math.hypot(x, y))
  input.x = x / d
  input.y = y / d
}
</script>
<template>
  <main :data-state="phase" @contextmenu.prevent>
    <canvas
      ref="canvas"
      aria-label="破拆行动"
      @pointerdown="aim"
      @pointermove="aim"
      @lostpointercapture="drop"
    />
    <img
      src="/pulse.webp"
      alt=""
      class="device"
      :style="{ transform: `translateY(${hud.pulse * 12}%) rotate(${hud.pulse * 5}deg)` }"
    />
    <Tools
      :playing="phase === 'playing'"
      v-bind="{ muted, full, canExpand, quality, resolution }"
      @quality="cycleQuality"
      @volume="volume"
      @expand="expand"
      @pause="pause"
    />
    <aside>
      <Diamond />
      <div>
        <strong>{{
          phase === 'ready'
            ? '破拆行动'
            : hud.open
              ? '回收保险箱'
              : `回收 ${hud.collected}/${contracts[level].targets.length}`
        }}</strong>
        <small>{{ phase === 'ready' ? '子午线酒店' : `破拆 ${hud.broken}/72` }}</small>
      </div>
      <b>{{ hud.seconds }}s</b>
    </aside>
    <Level
      v-if="phase === 'ready'"
      :level="level"
      :name="contracts[level].name"
      :best="best"
      @choose="choose"
      >{{ contracts[level].targets.length }} 个保险箱</Level
    >
    <button v-if="phase === 'ready'" class="primary begin" @click="start"><Play />开始行动</button>
    <template v-else-if="phase === 'playing'">
      <Crosshair class="aim" />
      <span class="objective" v-if="!hud.open" :style="{ left: hud.tx + '%', top: hud.ty + '%' }"
        ><Diamond />{{ hud.range }} m</span
      >
      <output v-if="hud.chain > 1">连锁破拆 ×{{ hud.chain }}</output>
      <button
        v-if="hud.open"
        class="pickup"
        :disabled="!hud.ready"
        @click="key('KeyE')"
        :style="{ left: hud.tx + '%', top: hud.ty + '%' }"
      >
        <Archive />{{ hud.ready ? '回收' : hud.range + ' m' }}
      </button>
      <template v-if="touch">
        <button
          title="移动"
          class="pad walk"
          @pointerdown="walk"
          @pointermove="walk"
          @lostpointercapture="input.x = input.y = 0"
        >
          <CircleDot :style="{ transform: `translate(${input.x * 29}px,${input.y * 29}px)` }" />
        </button>
        <button title="脉冲" class="pad burst" @pointerdown="press($event, 'Space')"><Zap /></button>
      </template>
      <button title="变焦" class="focus" @click="input.zoom = !input.zoom">
        <ScanLine v-if="input.zoom" /><Focus v-else />
      </button>
    </template>
    <div v-else class="dialog">
      <h1>
        {{
          {
            loading: '正在进入街区',
            paused: '已暂停',
            won: '保险箱已回收',
            lost: '行动超时',
            error: '无法加载，请检查网络和 WebGL 2',
          }[phase]
        }}
      </h1>
      <p v-if="phase !== 'loading' && phase !== 'error'">
        {{ contracts[level].name }}　已回收 {{ hud.collected }}/{{ contracts[level].targets.length
        }}<br />破拆 {{ hud.broken }}/72　脉冲 {{ hud.shots }} 次
      </p>
      <p v-if="best" class="best">最快回收　{{ best.toFixed(2) }} 秒</p>
      <button class="primary" v-if="phase === 'paused'" @click="start"><Play />继续</button>
      <button
        class="primary"
        v-if="phase === 'won' && level < contracts.length - 1"
        @click="choose(level + 1)"
      >
        下一关
      </button>
      <button v-if="['won', 'lost', 'paused'].includes(phase)" @click="choose(level)">返回选关</button>
      <button
        v-if="phase !== 'error' && phase !== 'loading'"
        :class="{ primary: phase === 'lost' || (phase === 'won' && level === contracts.length - 1) }"
        @click="again"
      >
        <RotateCcw />重新行动
      </button>
    </div>
  </main>
</template>
<style scoped>
main {
  --accent: #ffcd58;
}
.device {
  position: absolute;
  bottom: -2%;
  left: 57%;
  width: min(54%, 89vh);
  height: 31%;
  transform-origin: bottom right;
  filter: drop-shadow(0 0 2px #090709ab);
}
aside {
  pointer-events: none;
  position: absolute;
  top: var(--y);
  left: var(--x);
  display: flex;
  align-items: center;
  gap: 13px;
  background: #121621e3;
  padding: 12px 17px;
  line-height: 1.35;
}
aside svg {
  color: var(--accent);
}
aside b {
  color: var(--accent);
  font-size: 16px;
  margin-left: 14px;
}
aside strong {
  font-weight: 750;
  font-size: 18px;
}
aside small {
  display: block;
  color: #e4e7ed;
  font-size: 13px;
}
.begin {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  bottom: max(10%, var(--b));
  box-shadow: 1px 2px 12px #0006;
}
.aim {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  filter: drop-shadow(0 1px 2px black);
}
.pickup {
  position: absolute;
  transform: translate(-50%, -50%);
  background: #11141dee;
  color: var(--accent);
  border: 1px solid currentColor;
  padding: 6px 10px;
}
.objective,
output {
  position: absolute;
  pointer-events: none;
  color: var(--accent);
  translate: -50% -50%;
  font-weight: bold;
  text-shadow: 1px 1px 2px #060708;
  filter: drop-shadow(0 1px 3px #000a);
}
.objective svg {
  display: block;
  margin: auto;
  fill: #ffbb1433;
}
output {
  top: 25%;
  left: 50%;
}
@media (max-width: 375px) {
  aside svg,
  aside b {
    display: none;
  }
}
@media (min-height: 1350px) {
  aside,
  .begin,
  .pickup,
  .objective,
  output {
    zoom: 1.6;
  }
}
.walk {
  left: var(--x);
  width: 100px;
  height: 100px;
}
.burst {
  right: var(--x);
  color: var(--accent);
  width: 82px;
  height: 82px;
}
.focus {
  position: absolute;
  right: var(--x);
  top: 40%;
  background: #121621e3;
  border-radius: 4px;
}
@media (max-width: 600px), (max-height: 450px) {
  aside {
    padding: 8px 9px;
    gap: 6px;
  }
  aside b {
    font-size: 12px;
    margin-left: 3px;
  }
  aside strong {
    font-size: 14px;
  }
  aside small {
    font-size: 11px;
  }
}
@media (max-aspect-ratio: 1/1) {
  .device {
    width: 108%;
    height: 23%;
    left: 50%;
  }
  .begin {
    bottom: 26%;
  }
}
</style>
