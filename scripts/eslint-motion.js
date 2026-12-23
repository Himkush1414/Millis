/**
 * Two lint rules for mistakes that only show up on a phone.
 *
 * worklet-captures: a worklet that reads `thing.field` captures all of `thing`. Native copies it
 *   once, or cannot copy it at all and hands the worklet `undefined`.
 * layout-animation-wrapper: entering, exiting and layout animations take over opacity and
 *   transform, so they need a view of their own, not the one with the animated style.
 */
const HOOKS = new Set(['useAnimatedStyle', 'useDerivedValue', 'useAnimatedProps', 'useAnimatedReaction', 'useFrameCallback', 'useAnimatedScrollHandler', 'runOnUI', 'scheduleOnUI']);
/** Reads that are fine on a captured value: shared values and arrays. */
const FINE = new Set(['value', 'get', 'set', 'length']);
const LIBRARIES = new Set(['react-native-reanimated', 'react-native-worklets']);

function isWorklet(fn) {
  const p = fn.parent;
  if (p.type === 'CallExpression' && p.arguments.includes(fn) && p.callee.type === 'Identifier' && HOOKS.has(p.callee.name)) return true;
  const first = fn.body.type === 'BlockStatement' ? fn.body.body[0] : undefined;
  return first?.type === 'ExpressionStatement' && first.expression.type === 'Literal' && first.expression.value === 'worklet';
}

const inside = (node, outer) => node.range[0] >= outer.range[0] && node.range[1] <= outer.range[1];

const workletCaptures = {
  meta: { type: 'problem', schema: [], messages: { object: "This worklet captures the object '{{name}}'. Copy '{{field}}' into a constant before the worklet (src/anim/worklets.ts)." } },
  create(context) {
    const check = (fn) => {
      if (!isWorklet(fn)) return;
      for (const ref of context.sourceCode.scopeManager.acquire(fn).through) {
        const v = ref.resolved;
        if (!v || v.defs.length === 0) continue; // a global such as Math
        const def = v.defs[0];
        if (inside(def.name, fn)) continue;
        if (def.type === 'ImportBinding' && LIBRARIES.has(def.parent.source.value)) continue;
        const m = ref.identifier.parent;
        if (m.type !== 'MemberExpression' || m.object !== ref.identifier || m.computed || FINE.has(m.property.name)) continue;
        context.report({ node: m, messageId: 'object', data: { name: v.name, field: m.property.name } });
      }
    };
    return { ArrowFunctionExpression: check, FunctionExpression: check, FunctionDeclaration: check };
  },
};

const layoutAnimationWrapper = {
  meta: { type: 'problem', schema: [], messages: { shared: "'{{prop}}' overwrites the animated style on the same view. Move it to a wrapper view (FadeAway in src/anim/motion.tsx)." } },
  create(context) {
    const fromHook = (id) => {
      let scope = context.sourceCode.getScope(id);
      while (scope) {
        const v = scope.set.get(id.name);
        const init = v?.defs[0]?.node.init;
        if (v) return init?.type === 'CallExpression' && init.callee.name === 'useAnimatedStyle';
        scope = scope.upper;
      }
      return false;
    };
    const animated = (n) => {
      if (!n) return false;
      if (n.type === 'JSXExpressionContainer') return animated(n.expression);
      if (n.type === 'ArrayExpression') return n.elements.some(animated);
      if (n.type === 'ConditionalExpression') return animated(n.consequent) || animated(n.alternate);
      if (n.type === 'LogicalExpression') return animated(n.left) || animated(n.right);
      if (n.type === 'Identifier') return fromHook(n);
      if (n.type === 'ObjectExpression') return n.properties.some((p) => p.key && (p.key.name === 'opacity' || p.key.name === 'transform'));
      return false;
    };
    return {
      JSXOpeningElement(node) {
        const attr = (name) => node.attributes.find((a) => a.type === 'JSXAttribute' && a.name.name === name);
        const layout = attr('entering') ?? attr('exiting') ?? attr('layout');
        const style = attr('style');
        if (layout && style && animated(style.value)) context.report({ node: layout, messageId: 'shared', data: { prop: layout.name.name } });
      },
    };
  },
};

module.exports = { rules: { 'worklet-captures': workletCaptures, 'layout-animation-wrapper': layoutAnimationWrapper } };
