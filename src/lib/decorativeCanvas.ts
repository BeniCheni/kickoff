import { fragment, vertex } from './decorativeShader'
import { wallFragment } from './wallShader'

export function createPipeline(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: false })
  if (!gl) return null
  const lose = gl.getExtension('WEBGL_lose_context')
  // A context we cannot explicitly release is ineligible for this layer.
  if (!lose) return null
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  function release() {
    if (gl!.isContextLost()) return
    gl!.deleteBuffer(buffer)
    gl!.deleteProgram(program)
    if (!gl!.isContextLost()) lose!.loseContext()
  }
  if (!program || !buffer) { release(); return null }
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex],[gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { release(); return null }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { release(); return null }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program,'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
  const location = (name: string) => gl.getUniformLocation(program,name)
  const size = location('size'), time = location('time'), sky = location('skyTime')
  const mask = location('coverMask'), stages = location('stageAge')
  const mode = location('kind'), pulse = location('burst'), cross = location('crossing')
  return {
    release,
    draw(width: number, height: number, kind: number, ms: number, skyMs: number, burst: number, crossing: number, skyHeight: number, bleedTop: number) {
      // A half-resolution field is sufficient for haze. Pixel masks use CSS dimensions.
      const w = Math.max(1,Math.ceil(width/2)), h = Math.max(1,Math.ceil(height/2))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0,0,w,h)
      gl.uniform2f(size,width,height)
      gl.uniform2f(mask,skyHeight,bleedTop)
      gl.uniform3f(stages, Math.max(0,ms-220)/1000, Math.max(0,ms-600)/1000, Math.max(0,ms-3200)/1000)
      gl.uniform1f(time,(ms/1000)%1800)
      gl.uniform1f(sky,(skyMs/1000)%1800)
      gl.uniform1f(mode,kind)
      gl.uniform1f(pulse,burst)
      gl.uniform1f(cross,crossing)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
  }
}

/** The gallery wall's layer. Where the centre book hangs, in CSS px from the wall's top left. */
/** `fire` is 1 where the rim fire burns, and 0 on a phone wall, which has none (G7-3). */
export type WallFrame = { time: number; drift: number; lit: number; flare: number; fire: number; centre: { left: number; top: number; width: number; height: number } }

export function createWallPipeline(canvas: HTMLCanvasElement) {
  // Premultiplied: the three effects are composed in the shader and laid over the wall once.
  const gl = canvas.getContext('webgl', { alpha: true, depth: false, stencil: false, antialias: false, premultipliedAlpha: true })
  if (!gl) return null
  const lose = gl.getExtension('WEBGL_lose_context')
  if (!lose) return null
  const program = gl.createProgram()
  const buffer = gl.createBuffer()
  function release() {
    if (gl!.isContextLost()) return
    gl!.deleteBuffer(buffer)
    gl!.deleteProgram(program)
    if (!gl!.isContextLost()) lose!.loseContext()
  }
  if (!program || !buffer) { release(); return null }
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex],[gl.FRAGMENT_SHADER, wallFragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) { release(); return null }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { release(); return null }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program,'corner')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0)
  const location = (name: string) => gl.getUniformLocation(program,name)
  const size = location('size'), centre = location('centre'), scale = location('scale')
  const time = location('time'), drift = location('drift'), lit = location('lit'), flare = location('flare'), fire = location('fire')
  return {
    release,
    draw(width: number, height: number, frame: WallFrame) {
      // Half resolution, as the Rack's layer: smoke and flame have no edge that needs more.
      const w = Math.max(1,Math.ceil(width/2)), h = Math.max(1,Math.ceil(height/2))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0,0,w,h)
      gl.uniform2f(size,width,height)
      gl.uniform1f(scale,width/w)
      // The shader counts up from the wall's foot.
      gl.uniform4f(centre,frame.centre.left,height-frame.centre.top-frame.centre.height,frame.centre.width,frame.centre.height)
      gl.uniform1f(time,frame.time%1800)
      gl.uniform1f(drift,frame.drift)
      gl.uniform1f(lit,frame.lit)
      gl.uniform1f(flare,frame.flare)
      gl.uniform1f(fire,frame.fire)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
  }
}
