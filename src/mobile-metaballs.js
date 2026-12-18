// Mobile keeps the field calculation on the GPU instead of reading/writing
// a full ImageData buffer for every moving ball on every frame.
export function createMobileMetaballs() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', {
    alpha: true, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const limit = 64;
  const shaders = [];
  let program;
  try {
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Metaball shader unavailable');
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, `#version 300 es
      void main() {
        vec2 point = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        gl_Position = vec4(point * 2.0 - 1.0, 0.0, 1.0);
      }
    `);
    const fragment = compile(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      uniform vec2 viewport;
      uniform float resolution;
      uniform int count;
      uniform vec4 shapes[64]; // center, radius, wobble
      uniform vec4 colors[64]; // RGB, outline-wave phase
      uniform vec2 rotations[64];
      uniform vec2 ballEffects[64]; // ripple scale, grain frame
      uniform float liquid;
      uniform float ripple;
      uniform float opacity;
      uniform float grainAmount;
      uniform float grainDensity;
      out vec4 outputColor;
      float noise(vec2 point, float grainFrame) {
        vec3 p = fract(vec3(point.xyx) * .1031 + grainFrame * .013);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float grainAt(vec2 point, float frame) {
        vec2 pixel = floor(point * .65);
        if (grainDensity < 1.0 && noise(pixel + vec2(127.0, 47.0), frame) >= grainDensity) return 0.0;
        float fine = noise(pixel, frame) + noise(pixel + vec2(71.0, 113.0), frame) - 1.0;
        float coarse = 2.0 * noise(floor(point * .4), frame) - 1.0;
        return mix(coarse, fine, .5);
      }
      void main() {
        vec2 point = vec2(gl_FragCoord.x / resolution, viewport.y - gl_FragCoord.y / resolution);
        float field = 0.0;
        float strongest = 0.0;
        float grainFrame = 0.0;
        float nextStrongest = 0.0;
        float nextFrame = 0.0;
        vec3 color = vec3(0.0);
        for (int i = 0; i < 64; i++) {
          if (i >= count) break;
          vec4 shape = shapes[i];
          vec2 delta = point - shape.xy;
          float waveAmplitude = ripple * ballEffects[i].x;
          float support = 2.0 * shape.z + waveAmplitude;
          if (dot(delta, delta) > support * support * 1.1) continue;
          vec2 rotation = rotations[i];
          vec2 local = vec2(dot(delta, rotation), dot(delta, vec2(-rotation.y, rotation.x)));
          local *= vec2(1.0 / (1.0 + shape.w), 1.0 + shape.w);
          float squaredDistance = dot(local, local);
          if (waveAmplitude > 0.0 && squaredDistance > 0.0) {
            float distance = sqrt(squaredDistance);
            vec2 n = local / distance;
            vec2 n2 = n * n;
            float sin7 = n.y * (7.0 - 56.0 * n2.y + 112.0 * n2.y * n2.y - 64.0 * n2.y * n2.y * n2.y);
            float cos7 = n.x * (64.0 * n2.x * n2.x * n2.x - 112.0 * n2.x * n2.x + 56.0 * n2.x - 7.0);
            float offset = (sin7 * cos(colors[i].a) + cos7 * sin(colors[i].a)) * waveAmplitude;
            float adjusted = max(0.0, distance - offset);
            squaredDistance = adjusted * adjusted;
          }
          float normalized = squaredDistance / (4.0 * shape.z * shape.z);
          float base = max(0.0, 1.0 - normalized);
          float contribution = base * base * base;
          field += contribution;
          if (contribution > strongest) {
            nextStrongest = strongest;
            nextFrame = grainFrame;
            strongest = contribution;
            grainFrame = ballEffects[i].y;
          } else if (contribution > nextStrongest) {
            nextStrongest = contribution;
            nextFrame = ballEffects[i].y;
          }
          color += colors[i].rgb * contribution;
        }
        float surface = mix(strongest, field, liquid);
        float threshold = .421875;
        float feather = max(fwidth(surface), .001);
        float edge = smoothstep(threshold - feather, threshold + feather, surface);
        if (field <= 0.0 || edge <= 0.0) { outputColor = vec4(0.0); return; }
        float grain = 0.0;
        if (grainAmount > 0.0) {
          grain = grainAt(point, grainFrame);
          float blend = max(0.0, nextStrongest / strongest - .5);
          if (blend > 0.0 && grainFrame != nextFrame) grain = mix(grain, grainAt(point, nextFrame), blend);
          grain *= grainAmount;
        }
        outputColor = vec4(clamp(color / field + grain, 0.0, 1.0), opacity * edge);
      }
    `);
    program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Metaball program unavailable');
  } catch {
    if (program) gl.deleteProgram(program);
    shaders.forEach((shader) => gl.deleteShader(shader));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return null;
  }
  shaders.forEach((shader) => gl.deleteShader(shader));
  const uniforms = Object.fromEntries(['viewport', 'resolution', 'count', 'shapes[0]', 'colors[0]', 'rotations[0]',
    'liquid', 'ripple', 'ballEffects[0]', 'opacity', 'grainAmount', 'grainDensity'].map((name) => [name, gl.getUniformLocation(program, name)]));
  const shapes = new Float32Array(limit * 4);
  const colors = new Float32Array(limit * 4);
  const rotations = new Float32Array(limit * 2);
  const ballEffects = new Float32Array(limit * 2);
  // WebGL discards its drawing buffer after presentation. Retain only the
  // settled painting in a 2D surface so the grid can still animate behind it.
  const snapshot = document.createElement('canvas');
  let snapshotKey;
  let lost = false;
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); lost = true; });
  // Fall back to the CPU path if a context is lost. A fresh page can retry GPU.
  return {
    draw(ctx, circles, { width, height, now, liquid, ripple, rippleTime, motion, settings, opacity, composite, painting = false,
      grainFrame = motion ? 0 : Math.floor(now * settings.circleGrainFPS / 1000), grainAmount = settings.circleGrain, grainDensity = 1, perBallGrain = false }) {
      if (lost || gl.isContextLost() || circles.length > limit) return false;
      const resolution = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.ceil(width * resolution);
      const h = Math.ceil(height * resolution);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      let x = 0, y = 0, right = w, bottom = h;
      let key;
      if (painting) {
        x = w; y = h; right = bottom = 0;
        for (const circle of circles) {
          // The shader rejects samples outside twice the radius (plus
          // wobble tolerance). Include neighboring pixels for fwidth.
          const reach = circle.renderRadius * 2.1 + 2;
          x = Math.min(x, Math.floor((circle.renderX - reach) * resolution));
          y = Math.min(y, Math.floor((circle.renderY - reach) * resolution));
          right = Math.max(right, Math.ceil((circle.renderX + reach) * resolution));
          bottom = Math.max(bottom, Math.ceil((circle.renderY + reach) * resolution));
        }
        x = Math.max(0, x); y = Math.max(0, y);
        right = Math.min(w, right); bottom = Math.min(h, bottom);
        if (right <= x || bottom <= y) return true;
        if (circles.every(c => c.landed && c.retireAt === undefined)) {
          const state = [width, height, resolution, opacity, grainAmount, grainDensity];
          for (const c of circles) state.push(c.renderX, c.renderY, c.renderRadius, c.color, grainAmount ? c.noiseFrame : 0);
          key = state.join('|');
        }
      }
      const sw = right - x, sh = bottom - y;
      function compositeRegion(source, sx, sy) {
        ctx.save();
        ctx.globalCompositeOperation = composite;
        ctx.drawImage(source, sx, sy, sw, sh, x * width / w, y * height / h, sw * width / w, sh * height / h);
        ctx.restore();
      }
      if (key && key === snapshotKey) {
        compositeRegion(snapshot, 0, 0);
        return true;
      }
      for (let i = 0; i < circles.length; i++) {
        const circle = circles[i];
        const { renderWobble: wobble, renderRotation: rotation } = circle;
        circle.rgb ??= circle.color.split(',').map(Number);
        shapes.set([circle.renderX, circle.renderY, circle.renderRadius, wobble], i * 4);
        colors.set([...circle.rgb.map((channel) => channel / 255), circle.ripplePhase ?? circle.wobblePhase - rippleTime * Math.PI * 6], i * 4);
        ballEffects[i * 2] = circle.rippleScale ?? 1;
        ballEffects[i * 2 + 1] = perBallGrain ? circle.noiseFrame : grainFrame;
        rotations.set([Math.cos(rotation), Math.sin(rotation)], i * 2);
      }
      gl.viewport(0, 0, w, h);
      gl.useProgram(program);
      gl.uniform2f(uniforms.viewport, width, height);
      gl.uniform1f(uniforms.resolution, resolution);
      gl.uniform1i(uniforms.count, circles.length);
      gl.uniform4fv(uniforms['shapes[0]'], shapes);
      gl.uniform4fv(uniforms['colors[0]'], colors);
      gl.uniform2fv(uniforms['rotations[0]'], rotations);
      gl.uniform2fv(uniforms['ballEffects[0]'], ballEffects);
      gl.uniform1f(uniforms.liquid, liquid);
      gl.uniform1f(uniforms.ripple, ripple * settings.liquidRippleAmplitude);
      gl.uniform1f(uniforms.opacity, opacity);
      gl.uniform1f(uniforms.grainAmount, grainAmount / 255);
      gl.uniform1f(uniforms.grainDensity, grainDensity);
      if (painting) {
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x, h - bottom, sw, sh);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (painting) gl.disable(gl.SCISSOR_TEST);
      if (key) {
        if (snapshot.width !== sw) snapshot.width = sw;
        if (snapshot.height !== sh) snapshot.height = sh;
        const copy = snapshot.getContext('2d');
        copy.globalCompositeOperation = 'copy';
        copy.drawImage(canvas, x, y, sw, sh, 0, 0, sw, sh);
        snapshotKey = key;
        compositeRegion(snapshot, 0, 0);
      } else {
        compositeRegion(canvas, x, y);
      }
      return true;
    },
  };
}
