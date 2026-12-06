<template>
  <Teleport to="body">
    <div
      v-if="items.length > 0"
      @click="$emit('dismiss')"
      class="fixed inset-0 z-[9999] flex items-center justify-center p-6 bg-slate-950/25 backdrop-blur-[1px] cursor-pointer select-none"
    >
      <!-- Confetti Canvas -->
      <canvas
        ref="confettiCanvas"
        class="fixed inset-0 w-full h-full pointer-events-none"
      />

      <!-- Floating Comic-Font Celebration Text (No Box / No Buttons) -->
      <div class="relative z-10 text-center space-y-4 max-w-3xl pointer-events-none">
        <div
          class="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-pink-500 via-amber-400 to-cyan-400 bg-clip-text text-transparent drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
          style="font-family: 'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', cursive, sans-serif;"
        >
          🎉 {{ items.length === 1 ? 'Patient Checked In!' : `${items.length} Patients Checked In!` }}
        </div>

        <!-- Single Patient Name -->
        <div
          v-if="items.length === 1"
          class="text-5xl sm:text-7xl font-black tracking-wide bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-400 to-indigo-500 bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)] animate-bounce"
          style="font-family: 'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', cursive, sans-serif;"
        >
          {{ items[0].title }}
        </div>

        <!-- Multiple Small Name Boards -->
        <div
          v-else
          class="flex flex-wrap items-center justify-center gap-3 pt-1"
        >
          <div
            v-for="(item, idx) in items"
            :key="item.id"
            class="px-5 py-2.5 rounded-2xl bg-white/90 dark:bg-slate-900/90 border-2 shadow-lg text-2xl sm:text-3xl font-extrabold"
            :class="[
              ['border-pink-400', 'border-amber-400', 'border-emerald-400', 'border-indigo-400', 'border-cyan-400'][idx % 5]
            ]"
            style="font-family: 'Comic Sans MS', 'Comic Neue', 'Chalkboard SE', cursive, sans-serif;"
          >
            <span
              class="bg-gradient-to-r bg-clip-text text-transparent"
              :class="[
                ['from-pink-500 to-amber-500', 'from-amber-500 to-emerald-500', 'from-emerald-500 to-cyan-500', 'from-cyan-500 to-indigo-500', 'from-indigo-500 to-pink-500'][idx % 5]
              ]"
            >
              {{ item.title }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount, nextTick } from 'vue';

export interface CelebrationItem {
  id: number;
  title: string;
  body: string;
  link?: string | null;
}

const props = defineProps<{
  items: CelebrationItem[];
}>();

const emit = defineEmits<{
  (e: 'dismiss'): void;
  (e: 'open-item', item: CelebrationItem): void;
}>();

const confettiCanvas = ref<HTMLCanvasElement | null>(null);
let rafId: number | null = null;
let autoDismissTimer: ReturnType<typeof setTimeout> | null = null;

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  life: number;
}

const COLORS = ['#0d9488', '#10b981', '#14b8a6', '#f59e0b', '#ec4899', '#6366f1', '#facc15'];

function stopConfetti() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (autoDismissTimer !== null) {
    clearTimeout(autoDismissTimer);
    autoDismissTimer = null;
  }
}

function startConfetti() {
  stopConfetti();
  const canvas = confettiCanvas.value;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles: Particle[] = [];
  const spawnBurst = (originX: number, originY: number, count: number, spreadX: number, baseVy: number) => {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: originX,
        y: originY,
        vx: (Math.random() - 0.5) * spreadX,
        vy: baseVy - Math.random() * 10,
        size: 6 + Math.random() * 7,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25,
        life: 170 + Math.random() * 90,
      });
    }
  };

  spawnBurst(canvas.width * 0.15, canvas.height * 0.65, 75, 18, -13);
  spawnBurst(canvas.width * 0.85, canvas.height * 0.65, 75, 18, -13);
  spawnBurst(canvas.width * 0.5, canvas.height * 0.2, 80, 22, -5);

  const tick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.28;
      p.vx *= 0.99;
      p.rotation += p.vRot;
      p.life -= 1;

      if (p.life <= 0 || p.y > canvas.height + 30) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.min(1, p.life / 40);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  rafId = requestAnimationFrame(tick);

  autoDismissTimer = setTimeout(() => {
    emit('dismiss');
  }, 4500);
}

watch(
  () => props.items.length,
  async (len) => {
    if (len > 0) {
      await nextTick();
      startConfetti();
    } else {
      stopConfetti();
    }
  },
  { immediate: true }
);

onBeforeUnmount(stopConfetti);
</script>
