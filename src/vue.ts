import { defineComponent, h, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue';
import { animate, gesture, onScroll, renderTarget, type AnimationOptions, type GestureOptions, type Target } from './index.js';

export const Motion = defineComponent({
  name: 'Motion',
  props: {
    as: { type: [String, Object] as PropType<string | object>, default: 'div' },
    initial: Object as PropType<Target>, animate: Object as PropType<Target>, transition: Object as PropType<AnimationOptions>,
    whileInView: Object as PropType<Target>, viewport: Object as PropType<{ once?: boolean }>, drag: [String, Boolean] as PropType<GestureOptions['drag']>,
  },
  setup(props, { slots, attrs }) {
    const element = ref<HTMLElement>(); let cleanup: (() => void) | undefined;
    onMounted(() => { if (!element.value) return; if (props.initial) renderTarget(element.value, props.initial); if (props.animate) animate(element.value, props.animate, props.transition); if (props.drag) cleanup = gesture(element.value, { drag: props.drag }); if (props.whileInView) cleanup = onScroll(element.value, { ...props.viewport, onProgress: p => { if (p > 0) animate(element.value!, props.whileInView!, props.transition); } }); });
    watch(() => props.animate, target => { if (element.value && target) animate(element.value, target, props.transition); }, { deep: true });
    onBeforeUnmount(() => cleanup?.());
    return () => h(props.as, { ...attrs, ref: element }, slots.default?.());
  }
});
export { animate, renderTarget };
