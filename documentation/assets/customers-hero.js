/**
 * The hero on /customers: every customer as a book on a wheel that turns slowly behind glass.
 *
 * Only the top of the wheel shows. The books are links with a drawn cover each, laid out by the
 * stylesheet in customers.md; this script turns the wheel, opens the book under the pointer, and
 * draws the glass along the foot of the frame, where the books leave.
 *
 * A book opens under the pointer or when it takes focus: it comes to the front, the wheel stops,
 * its cover starts to move, and the page's heading and the sentence under it change to say what
 * that customer uses Scalar for. It closes, the wheel goes on, and the page's own words come back,
 * when the pointer or the focus leaves the book, or on Escape. A finger opens a book with its
 * first tap and follows it with the second.
 *
 * The glass is the lens of the hero on /products/agent (agent-hero.js), with the same numbers. The
 * books are drawn a second time, crisp, into a texture, and that texture goes to a canvas over the
 * foot of the frame through the lens: towards the edge it magnifies more and more, and it bends
 * red, green and blue by slightly different amounts, so the covers are drawn out into comets of
 * their own colours on their way out. Without WebGL2 the books fade into the page there instead.
 *
 * The page's content is replaced wholesale when the app hydrates and again on every page change.
 * So the pointer and the keyboard are listened to on the document, the state is attributes in the
 * page (data-open on the hero, data-on on the open book and on its words), and a wheel is bound by
 * a MutationObserver that also lets go of one that has left.
 */
;(() => {
  // The docs run a route's scripts again on every visit. The first run watches the page for
  // good, so a later one has nothing to add.
  if (window.__scalarCustomersHero) {
    return
  }
  window.__scalarCustomersHero = true

  const PREFERS_REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)')

  /** How long the wheel takes to go round once, in seconds. */
  const TURN = 80
  /** Places on the wheel. There are half as many books, so the lower half stays empty. */
  const PLACES = 22
  /** From the middle of the wheel to a book's top edge, and the room over it, as in the stylesheet. */
  const RADIUS = 2.75
  const HEAD = 24

  // ------------------------------------------------------------------------------- the lens

  /** The lens of agent-hero.js, which explains each of these. */
  const LENS_IN = 0.72
  const BEND = 3.2
  const SPLIT = 0.05
  const ALONG = 0.05
  const SOFTEN = 3
  /** The foot of its stage fades into the page over this share of the height. */
  const FADE = 0.12
  /** The canvas starts this many pixels over the lens and fades in across them, so the drawn books
      take over from the real ones without a line. */
  const LEAD = 8
  /** Room round a cover in its picture, for its pages and its shadow, in hundredths of its width. */
  const PAD = { top: 10, right: 24, bottom: 32, left: 18 }

  const SCENE_VERT = `#version 300 es
  uniform vec2 u_size;    // the scene, in pixels
  uniform vec2 u_middle;  // the middle of the wheel in it
  uniform vec4 u_box;     // the book's picture, from the middle of the wheel, before it is turned
  uniform vec2 u_turn;    // cosine and sine
  out vec2 v_uv;
  void main() {
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 p = mix(u_box.xy, u_box.zw, corner);
    vec2 at = u_middle + vec2(p.x * u_turn.x - p.y * u_turn.y, p.x * u_turn.y + p.y * u_turn.x);
    v_uv = corner;
    gl_Position = vec4(at.x / u_size.x * 2.0 - 1.0, 1.0 - at.y / u_size.y * 2.0, 0.0, 1.0);
  }`

  const SCENE_FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D u_book;
  in vec2 v_uv;
  out vec4 o;
  void main() {
    o = texture(u_book, v_uv);
  }`

  const LENS_VERT = `#version 300 es
  void main() {
    // One triangle that covers the canvas.
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
  }`

  const LENS_FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D u_scene;
  uniform vec2 u_size;    // the scene, in pixels
  uniform vec2 u_origin;  // where the canvas starts in it
  uniform float u_height; // the canvas
  uniform vec2 u_centre;  // the middle of the lens, in the canvas
  uniform float u_half;
  uniform float u_in;
  uniform float u_bend;
  uniform float u_split;
  uniform float u_along;
  uniform float u_soften;
  uniform float u_fade;
  uniform float u_lead;
  uniform vec3 u_page;
  out vec4 o;

  const int TAPS = 7;

  vec2 uvOf(vec2 px) {
    vec2 p = px + u_origin;
    return vec2(p.x / u_size.x, 1.0 - p.y / u_size.y);
  }

  void main() {
    vec2 px = vec2(gl_FragCoord.x, u_height - gl_FragCoord.y);
    vec2 d = px - u_centre;
    float v = max(d.y / u_half, 1e-4);
    float t = clamp((v - u_in) / (1.0 - u_in), 0.0, 1.0);
    if (t <= 0.0) {
      float shown = clamp(px.y / u_lead, 0.0, 1.0);
      o = vec4(textureLod(u_scene, uvOf(px), 0.0).rgb * shown, shown);
      return;
    }

    float vs = u_in + (1.0 - u_in) * (1.0 - exp(-u_bend * t)) / u_bend;
    vec2 src = d * (vs / v);
    vec2 dir = normalize(d);
    float split = u_split * sqrt(t);
    float along = u_along * t;
    float lod = u_soften * t * t;

    vec3 acc = vec3(0.0);
    for (int i = 0; i < TAPS; i++) {
      float f = (float(i) + 0.5) / float(TAPS) - 0.5;
      vec2 off = dir * (f * along);
      acc.r += textureLod(u_scene, uvOf(u_centre + src * (1.0 + split) + off), lod).r;
      acc.g += textureLod(u_scene, uvOf(u_centre + src + off), lod).g;
      acc.b += textureLod(u_scene, uvOf(u_centre + src * (1.0 - split) + off), lod).b;
    }
    float shown = clamp((u_height - px.y) / u_fade, 0.0, 1.0);
    o = vec4(mix(u_page, acc / float(TAPS), shown), 1.0);
  }`

  const link = (gl, vert, frag) => {
    const program = gl.createProgram()
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    return program
  }

  /** Resolves once the programs are ready, without making the page wait for the compiler. */
  const whenLinked = async (gl, programs) => {
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    while (
      parallel &&
      !gl.isContextLost() &&
      !programs.every((p) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))
    ) {
      await new Promise((resolve) => setTimeout(resolve, 16))
    }
    for (const p of programs) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(p) || 'link failed')
      }
    }
  }

  // ----------------------------------------------------------------------------- the covers

  const picture = async (url) => {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  }

  /** The rules the covers are drawn by, from the page's own stylesheet: a cover drawn as a picture
      is a document of its own, and sees none of the page's. */
  const coverRules = () => {
    const wanted = []
    for (const sheet of document.styleSheets) {
      let rules
      try {
        rules = sheet.cssRules
      } catch {
        // (a stylesheet of another site's keeps its rules to itself)
        continue
      }
      for (const rule of rules) {
        const drawn =
          rule instanceof CSSStyleRule
            ? /\.cust-(art text|mark|book--)/.test(rule.selectorText) && !/data-on|:hover/.test(rule.selectorText)
            : rule instanceof CSSKeyframesRule && rule.name.startsWith('cust-')
        if (drawn) {
          wanted.push(rule.cssText)
        }
      }
    }
    return wanted.join('\n')
  }

  /**
   * A cover as a document of its own, in two halves with the moment to show between them. Every
   * animation in it stands still, that long after its start.
   */
  const coverSource = (book, rules, width, still) => {
    const art = book.querySelector('.cust-art')
    const copy = art.cloneNode(true)
    const from = art.querySelectorAll('*')
    copy.querySelectorAll('*').forEach((node, index) => {
      const style = getComputedStyle(from[index])
      if (style.animationName !== 'none') {
        node.style.animationDelay = style.animationDelay
          .split(',')
          .map((delay) => `calc(${delay.trim()} - var(--cust-moment))`)
          .join(', ')
        node.style.animationPlayState = 'paused'
      }
    })
    copy.setAttribute('width', '100%')
    copy.setAttribute('height', '100%')
    const css = `${rules}${still ? '\n* { animation: none !important; }' : ''}`
    const drawing = new XMLSerializer().serializeToString(copy)
    return [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${width * 1.55}" class="${book.getAttribute('class')}" style="--cust-w:${width}px;--cust-moment:`,
      `ms"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${drawing}</svg>`,
    ]
  }

  const canvasOf = (width, height) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(width))
    canvas.height = Math.max(1, Math.round(height))
    return canvas
  }

  /**
   * What every cover shares, painted once for this size and theme: the shadow and the pages under
   * it, and the paper and the scuffs over it. It follows .cust-cover in the stylesheet line by
   * line, because the drawn books meet the real ones at the top of the glass.
   */
  const paintPaper = async (hero, u, scale, dark) => {
    const style = getComputedStyle(hero)
    const tile = async (name, size) => {
      const url = style
        .getPropertyValue(name)
        .trim()
        .replace(/^url\((['"]?)([\s\S]*)\1\)$/, '$2')
      const canvas = canvasOf(size * scale, size * scale)
      canvas.getContext('2d').drawImage(await picture(url), 0, 0, canvas.width, canvas.height)
      return canvas
    }
    const [grain, scuff] = await Promise.all([tile('--cust-grain', 180), tile('--cust-scuff', 240)])

    const w = 100 * u
    const h = 155 * u
    const outline = (ctx, x, y, grow = 0) => {
      const r = (corner) => Math.max(0, corner * u + (grow < 0 ? grow : 0))
      ctx.beginPath()
      ctx.roundRect(x - grow, y - grow, w + 2 * grow, h + 2 * grow, [r(1), r(2), r(2), r(1)])
    }

    const under = canvasOf((100 + PAD.left + PAD.right) * u, (155 + PAD.top + PAD.bottom) * u)
    const below = under.getContext('2d')
    const x = PAD.left * u
    const y = PAD.top * u
    // The shape a shadow is thrown by is drawn far off to the left, so only the shadow lands here.
    const away = 4 * under.width
    for (const [dx, dy, blur, spread, alpha] of dark
      ? [
          [3, 9, 18, -4, 0.7],
          [0, 1, 2, 0, 0.5],
        ]
      : [
          [3, 9, 18, -4, 0.28],
          [0, 1, 2, 0, 0.16],
        ]) {
      below.save()
      below.shadowColor = `rgb(0 0 0 / ${alpha})`
      below.shadowBlur = blur * u
      below.shadowOffsetX = away + dx * u
      below.shadowOffsetY = dy * u
      outline(below, x - away, y, spread * u)
      below.fill()
      below.restore()
    }
    const pages = dark ? ['#a59b84', '#dcd4c1', '#b9b09b', '#e4dccb'] : ['#c9bea4', '#efe7d4', '#d9cfb8', '#f3ecdc']
    ;[3.4, 2.7, 1.8, 0.9].forEach((step, index) => {
      below.fillStyle = pages[index]
      outline(below, x + step * u, y + step * u)
      below.fill()
    })

    const paper = canvasOf(w, h)
    const over = paper.getContext('2d')
    over.fillStyle = over.createPattern(grain, 'repeat')
    over.fillRect(0, 0, w, h)
    const hinge = over.createLinearGradient(0, 0, w, 0)
    hinge.addColorStop(0, 'rgb(0 0 0 / 0.2)')
    hinge.addColorStop(0.016, 'rgb(255 255 255 / 0.16)')
    hinge.addColorStop(0.042, 'rgb(0 0 0 / 0.1)')
    hinge.addColorStop(0.075, 'rgb(0 0 0 / 0)')
    over.fillStyle = hinge
    over.fillRect(0, 0, w, h)
    // the worn edge: the shadow of everything that is not the cover
    over.save()
    over.shadowColor = 'rgb(60 40 10 / 0.16)'
    over.shadowBlur = 9 * u
    over.shadowOffsetX = 4 * w
    over.beginPath()
    over.rect(-5 * w, -h, 3 * w, 3 * h)
    over.roundRect(-4 * w, 0, w, h, [u, 2 * u, 2 * u, u])
    over.fill('evenodd')
    over.restore()

    const worn = canvasOf(w, h)
    const flecks = worn.getContext('2d')
    flecks.fillStyle = flecks.createPattern(scuff, 'repeat')
    flecks.fillRect(0, 0, w, h)
    return { under, paper, worn, outline }
  }

  // ------------------------------------------------------------------------------ the glass

  /** The glass over the foot of a frame, or nothing where WebGL2 is not to be had. */
  const createGlass = (hero, fan, books) => {
    const canvas = fan.querySelector('.cust-glass')
    // Transparent until the first frame is drawn, as in agent-hero.js.
    const gl = canvas?.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true })
    if (!gl) {
      return null
    }
    const scene = link(gl, SCENE_VERT, SCENE_FRAG)
    const lens = link(gl, LENS_VERT, LENS_FRAG)
    const vao = gl.createVertexArray()
    const sceneTexture = gl.createTexture()
    const target = gl.createFramebuffer()
    /** Where each uniform of the two programs is, by its name without the u_. */
    const inScene = {}
    const inLens = {}
    let ready = false
    let alive = true

    /* the size of things, in device pixels */
    let width = 0
    let height = 0
    let sceneWidth = 0
    let sceneHeight = 0
    let scale = 1
    let bookWidth = 0
    /** Where the canvas starts, down from the top of the frame. */
    let top = 0
    let page = [1, 1, 1]

    let paper = null
    /** One per book: its two halves of source, its texture, the animation that tells its time, and
        whether its picture was painted while it moved. */
    let covers = books.map(() => null)
    let painting = 0
    let painted = ''
    const sheet = canvasOf(1, 1)
    const ctx = sheet.getContext('2d')

    const sample = (min) => {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    }

    /** Reads the sizes again. Says whether they changed, which empties the canvas. */
    const measure = () => {
      const rect = canvas.getBoundingClientRect()
      scale = Math.min(window.devicePixelRatio || 1, 2)
      bookWidth = Number.parseFloat(getComputedStyle(books[0]).width) || 0
      top = (rect.top - fan.getBoundingClientRect().top) * scale
      const nextWidth = Math.max(2, Math.round(rect.width * scale))
      const nextHeight = Math.max(2, Math.round(rect.height * scale))
      if (nextWidth === width && nextHeight === height) {
        return false
      }
      width = nextWidth
      height = nextHeight
      canvas.width = width
      canvas.height = height
      /* The lens looks no further than a little way past its own top edge, so that strip is all of
         the wheel that is drawn, with room round it for the colours and the softening to reach. */
      const room = Math.round(64 * scale)
      sceneWidth = width + 2 * room
      sceneHeight = Math.round((LEAD + (height / scale - LEAD) * 0.4) * scale) + 2 * room
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sceneWidth, sceneHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      sample(gl.LINEAR_MIPMAP_LINEAR)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      return true
    }

    /** The page's colour, which the glass is laid on. */
    const readPage = () => {
      const probe = canvasOf(1, 1).getContext('2d', { willReadFrequently: true })
      probe.fillStyle = getComputedStyle(document.body).backgroundColor
      probe.fillStyle = getComputedStyle(hero).getPropertyValue('--scalar-background-1').trim() || probe.fillStyle
      probe.fillRect(0, 0, 1, 1)
      const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data
      page = a === 0 ? [1, 1, 1] : [r / 255, g / 255, b / 255]
    }

    /** Paints one book as it looks at a moment of its animation, and hands it to the glass. */
    const paintCover = async (index, moment, run) => {
      const cover = covers[index]
      const { under, paper: grain, worn, outline } = paper
      const image = await picture(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cover.source.join(String(Math.round(moment))))}`,
      )
      if (!alive || run !== painting) {
        return
      }
      const u = under.width / (100 + PAD.left + PAD.right)
      const x = PAD.left * u
      const y = PAD.top * u
      if (sheet.width !== under.width || sheet.height !== under.height) {
        sheet.width = under.width
        sheet.height = under.height
      }
      ctx.clearRect(0, 0, sheet.width, sheet.height)
      ctx.drawImage(under, 0, 0)
      ctx.save()
      outline(ctx, x, y)
      ctx.clip()
      ctx.drawImage(image, x, y, 100 * u, 155 * u)
      ctx.globalCompositeOperation = 'multiply'
      ctx.drawImage(grain, x, y, 100 * u, 155 * u)
      ctx.globalCompositeOperation = 'screen'
      ctx.globalAlpha = 0.3
      ctx.drawImage(worn, x, y, 100 * u, 155 * u)
      ctx.restore()
      cover.texture ??= gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, cover.texture)
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
      gl.generateMipmap(gl.TEXTURE_2D)
      sample(gl.LINEAR_MIPMAP_LINEAR)
    }

    /** How long this book's cover has been moving, in milliseconds: it keeps its place when it stops. */
    const momentOf = (index) => {
      const cover = covers[index]
      if (!cover.motion || cover.motion.playState === 'idle') {
        cover.motion = books[index].querySelector('.cust-art')?.getAnimations({ subtree: true })[0]
      }
      return Number(cover.motion?.currentTime) || 0
    }

    /** Paints every book, one in a task, when the size, the theme or the motion setting has changed. */
    const paint = async () => {
      const dark = 0.2126 * page[0] + 0.7152 * page[1] + 0.0722 * page[2] < 0.5
      const still = PREFERS_REDUCED.matches
      const wanted = [bookWidth, scale, dark, still].join()
      if (!ready || !bookWidth || wanted === painted) {
        return false
      }
      painted = wanted
      const run = ++painting
      const rules = coverRules()
      const fresh = await paintPaper(hero, (bookWidth * scale) / 100, scale, dark)
      if (!alive || run !== painting) {
        return false
      }
      paper = fresh
      covers = books.map((book, index) => ({
        ...covers[index],
        source: coverSource(book, rules, bookWidth, still),
      }))
      for (const index of books.keys()) {
        await paintCover(index, momentOf(index), run)
        await new Promise((resolve) => setTimeout(resolve, 0))
        if (!alive || run !== painting) {
          return false
        }
      }
      return true
    }

    /* The open book's cover is moving, so its picture is painted again and again, one at a time and
       at most twenty times a second: behind this glass no more can be seen. Each is painted for the
       moment it will be on screen, which is as long after it was asked for as the last one took. A
       book that has just closed is painted once more, for the moment its cover stopped at. */
    let following = false
    let took = 20
    let since = 0
    const follow = (open, now) => {
      if (following || now - since < 50) {
        return
      }
      const stopped = covers.findIndex((cover, index) => cover?.loose && index !== open)
      const index = stopped >= 0 ? stopped : open
      const cover = covers[index]
      if (!cover?.texture || !painted) {
        return
      }
      const moving = index === open
      following = true
      since = now
      cover.loose = moving
      paintCover(index, momentOf(index) + (moving ? took : 0), painting)
        .then(() => {
          took += (Math.min(performance.now() - now, 100) - took) * 0.3
        })
        .catch(() => {
          // the picture before this one stays
        })
        .finally(() => {
          following = false
        })
    }

    /** Draws the books, given in the order they lie, each with how far it is turned. */
    const draw = (order) => {
      if (!ready || !order.every(([index]) => covers[index]?.texture)) {
        return false
      }
      const room = (sceneWidth - width) / 2
      const w = bookWidth * scale
      const u = w / 100
      const radius = RADIUS * w

      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.viewport(0, 0, sceneWidth, sceneHeight)
      gl.clearColor(page[0], page[1], page[2], 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.useProgram(scene)
      gl.uniform1i(inScene.book, 0)
      gl.uniform2f(inScene.size, sceneWidth, sceneHeight)
      gl.uniform2f(inScene.middle, room + width / 2, room - top + HEAD * scale + radius)
      gl.uniform4f(
        inScene.box,
        -w / 2 - PAD.left * u,
        -radius - PAD.top * u,
        w / 2 + PAD.right * u,
        -radius + 155 * u + PAD.bottom * u,
      )
      for (const [index, turned] of order) {
        gl.bindTexture(gl.TEXTURE_2D, covers[index].texture)
        gl.uniform2f(inScene.turn, Math.cos(turned), Math.sin(turned))
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      }

      // The lens softens by reading lower mip levels, so they are rebuilt from this frame.
      gl.bindTexture(gl.TEXTURE_2D, sceneTexture)
      gl.generateMipmap(gl.TEXTURE_2D)
      const half = (height - LEAD * scale) / (1 - LENS_IN)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, width, height)
      gl.disable(gl.BLEND)
      gl.useProgram(lens)
      gl.uniform1i(inLens.scene, 0)
      gl.uniform2f(inLens.size, sceneWidth, sceneHeight)
      gl.uniform2f(inLens.origin, room, room)
      gl.uniform1f(inLens.height, height)
      gl.uniform2f(inLens.centre, width / 2, height - half)
      gl.uniform1f(inLens.half, half)
      gl.uniform1f(inLens.in, LENS_IN)
      gl.uniform1f(inLens.bend, BEND)
      gl.uniform1f(inLens.split, SPLIT)
      gl.uniform1f(inLens.along, ALONG * 2 * half)
      gl.uniform1f(inLens.soften, SOFTEN + Math.log2(scale))
      gl.uniform1f(inLens.fade, FADE * 2 * half)
      gl.uniform1f(inLens.lead, LEAD * scale)
      gl.uniform3f(inLens.page, page[0], page[1], page[2])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      canvas.dataset.on = ''
      return true
    }

    const compiled = whenLinked(gl, [scene, lens]).then(() => {
      for (const [program, places] of [
        [scene, inScene],
        [lens, inLens],
      ]) {
        const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
        for (let index = 0; index < count; index++) {
          const { name } = gl.getActiveUniform(program, index)
          places[name.slice(2)] = gl.getUniformLocation(program, name)
        }
      }
      ready = alive
    })

    const destroy = () => {
      alive = false
      painting += 1
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
    return { canvas, compiled, measure, readPage, paint, follow, draw, destroy }
  }

  // ------------------------------------------------------------------------------ the wheel

  /** How far the wheel has turned, in places. It outlives the wheel in the page, so the one that
      replaces it when the app hydrates carries on from where the first one was. */
  let turned = 0
  /** The wheel in the page: how to tell it that a book has opened or closed, and to bring one up. */
  let current = null

  const init = (fan) => {
    if (fan.dataset.custBound === 'true') {
      return
    }
    const hero = fan.closest('.cust-hero')
    const wheel = fan.querySelector('.cust-wheel')
    const books = [...fan.querySelectorAll('.cust-book')]
    if (!hero || !wheel || books.length === 0) {
      return
    }
    fan.dataset.custBound = 'true'

    const middle = Math.floor(books.length / 2)
    const seats = books.map((_, index) => index - middle)
    let glass = null
    try {
      glass = createGlass(hero, fan, books)
    } catch (error) {
      console.warn('[customers-hero]', error)
    }

    let alive = true
    let inView = false
    let frame = 0
    let last = 0
    /** How fast it goes now, from 0 (stopped) to 1. */
    let pace = 0
    /** Where it is being turned to, for a book in focus. */
    let goal = null
    /** Whether the frame has had its size once, and the wait for a new one to settle. */
    let sized = false
    let settling = 0

    /* At its steady pace the browser turns the wheel by itself, and the script only reads how far it
       has come, to draw the glass. The covers are hundreds of small moving parts, and a wheel that is
       turned from here makes the browser sort them all again in every frame. So the script sets the
       angle only while the wheel gathers pace, slows down, or turns to a book in focus. */
    const spin = wheel.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], {
      duration: TURN * 1000,
      iterations: Number.POSITIVE_INFINITY,
    })
    spin.pause()
    const steady = () => spin.playState === 'running'
    const read = () => {
      turned = (Number(spin.currentTime) / 1000 / TURN) * PLACES
    }
    const halt = () => {
      if (steady()) {
        read()
        spin.pause()
      }
    }

    const place = () => {
      if (!steady()) {
        spin.currentTime = (turned / PLACES) * TURN * 1000
      }
      /* Every book sits in the upper half: one that has gone down on the right takes the free place
         on the left. Both are well out of sight. */
      const round = turned % PLACES
      books.forEach((book, index) => {
        const from = index - middle
        const seat = from - books.length * Math.round((from + round) / books.length)
        if (seats[index] !== seat) {
          seats[index] = seat
          book.style.setProperty('--seat', seat)
        }
      })
    }

    const draw = () => {
      const open = books.findIndex((book) => book.hasAttribute('data-on'))
      const round = turned % PLACES
      const order = books
        .map((_, index) => [index, ((seats[index] + round) * 2 * Math.PI) / PLACES])
        .sort((a, b) => a[1] - b[1])
      if (open >= 0) {
        // the open book lies over all the others
        const at = order.findIndex(([index]) => index === open)
        order.push(...order.splice(at, 1))
      }
      try {
        glass?.draw(order)
      } catch (error) {
        console.warn('[customers-hero]', error)
      }
      return open
    }

    const going = () => !hero.hasAttribute('data-open') && !PREFERS_REDUCED.matches

    const tick = (now) => {
      frame = 0
      const passed = Math.min(Math.max(now - last, 0), 50)
      last = now
      if (steady() && going() && goal === null) {
        read()
      } else {
        halt()
        const aim = going() ? 1 : 0
        const near = 1 - Math.exp(-passed / 130)
        pace += (aim - pace) * near
        if (Math.abs(aim - pace) < 0.005) {
          pace = aim
        }
        if (goal !== null) {
          turned += (goal - turned) * near
          if (Math.abs(goal - turned) < 0.001) {
            turned = goal
            goal = null
          }
        } else {
          turned += ((passed * pace) / 1000 / TURN) * PLACES
        }
      }
      place()
      if (pace === 1 && goal === null && going() && !steady()) {
        spin.play()
      }
      glass?.follow(draw(), now)
      sync()
    }

    /** Runs the wheel while there is anything to see: a hero that is scrolled away, or in a background
        tab, or standing still, costs nothing. */
    const sync = () => {
      if (!alive || frame) {
        return
      }
      if (!inView || document.hidden) {
        halt()
        return
      }
      if (going() || pace > 0 || goal !== null || (hero.hasAttribute('data-open') && !PREFERS_REDUCED.matches)) {
        if (!last || performance.now() - last > 100) {
          last = performance.now()
        }
        frame = requestAnimationFrame(tick)
      }
    }

    /** Something other than the turning has changed: one frame, whether the wheel turns or not. */
    const refresh = () => {
      if (alive && !frame) {
        if (steady()) {
          read()
        }
        place()
        draw()
        sync()
      }
    }

    /** Turns a book to the top, whichever way round is shorter. */
    const bring = (book) => {
      halt()
      const from = books.indexOf(book) - middle + turned
      goal = turned - (from - books.length * Math.round(from / books.length))
      if (goal < 0) {
        // (a whole turn on is the same place, and the count does not run below nothing)
        goal += PLACES
        turned += PLACES
        place()
      }
      if (PREFERS_REDUCED.matches) {
        turned = goal
        goal = null
      }
      refresh()
    }

    const repaint = () => {
      glass
        ?.paint()
        .then((painted) => painted && refresh())
        .catch((error) => console.warn('[customers-hero]', error))
    }

    const seen = new IntersectionObserver((entries) => {
      // a quick scroll away and back can arrive as two entries, and the last is how it stands now
      inView = entries[entries.length - 1].isIntersecting
      sync()
    })
    const resized = new ResizeObserver(() => {
      // Resizing a canvas empties it, so it is drawn again before this frame reaches the screen.
      if (glass?.measure()) {
        draw()
      }
      // The covers are painted again for their new size once the window has stopped changing.
      clearTimeout(settling)
      settling = setTimeout(repaint, sized ? 150 : 0)
      sized = true
    })
    const retheme = () => {
      glass?.readPage()
      repaint()
      refresh()
    }
    // The docs switch theme with a class on the body; the root and the system setting are watched too.
    const themed = new MutationObserver(retheme)
    const scheme = window.matchMedia('(prefers-color-scheme: dark)')
    const lost = (event) => {
      // The browser can take the drawing context back. The books then fade into the page instead.
      event.preventDefault()
      if (alive && glass) {
        delete glass.canvas.dataset.on
        glass = null
      }
    }

    place()
    seen.observe(fan)
    document.addEventListener('visibilitychange', sync)
    PREFERS_REDUCED.addEventListener('change', retheme)
    if (glass) {
      const { canvas } = glass
      canvas.addEventListener('webglcontextlost', lost)
      glass.readPage()
      glass.measure()
      glass.compiled
        .then(() => {
          if (!alive) {
            return
          }
          // the theme can have changed while the browser compiled
          glass?.readPage()
          resized.observe(fan)
          // In device pixels where the browser reports them, so a move to a sharper screen counts.
          try {
            resized.observe(canvas, { box: 'device-pixel-content-box' })
          } catch {
            // the size of the frame is enough there
          }
          for (const target of [document.documentElement, document.body]) {
            themed.observe(target, { attributes: true, attributeFilter: ['class'] })
          }
          scheme.addEventListener('change', retheme)
        })
        // (a wheel that has left the page took its drawing context with it, which is no error)
        .catch((error) => alive && console.warn('[customers-hero]', error))
    }

    const release = () => {
      if (fan.isConnected || !alive) {
        return
      }
      alive = false
      cancelAnimationFrame(frame)
      clearTimeout(settling)
      halt()
      spin.cancel()
      seen.disconnect()
      resized.disconnect()
      themed.disconnect()
      scheme.removeEventListener('change', retheme)
      PREFERS_REDUCED.removeEventListener('change', retheme)
      document.removeEventListener('visibilitychange', sync)
      glass?.canvas.removeEventListener('webglcontextlost', lost)
      glass?.destroy()
      wheels.delete(release)
      if (current === handle) {
        current = null
      }
    }
    const handle = { refresh, bring }
    current = handle
    wheels.add(release)

    // A hook for captures and tests: stand the wheel at an angle.
    fan.custSeek = (degrees) => {
      halt()
      turned = (((degrees % 360) + 360) % 360) * (PLACES / 360)
      place()
      draw()
      sync()
    }
  }

  /** Each bound wheel's release(), which lets it go once it has left the page. */
  const wheels = new Set()

  // ------------------------------------------------------------------------------ the books

  /** The words that show: the page's own while no book is open, and that book's while one is. */
  const wordsOf = (hero) =>
    [...hero.querySelectorAll('.cust-swap > *')].filter((words) =>
      hero.hasAttribute('data-open') ? words.hasAttribute('data-on') : !words.dataset.for,
    )

  /**
   * Changes the heading and the sentence under it, like a small flip board: the old words go up a
   * few pixels as they fade, and the new ones come up from a few pixels below. The heading and the
   * sentence move as one, since a sentence that lands after its heading reads as lagging behind.
   * Which words show is attributes (see the stylesheet), changed in between; this only plays the way
   * from one to the other. A change that comes before the last has finished goes on from wherever
   * the words had got to.
   */
  const FLIP = { rise: 6, leave: 120, arrive: 320, wait: 100 }
  const flipWords = (hero, change) => {
    const old = wordsOf(hero).map((words) => {
      const { opacity, translate } = getComputedStyle(words)
      return { words, opacity, translate }
    })
    change()
    const fresh = wordsOf(hero)
    for (const words of [...old.map((was) => was.words), ...fresh]) {
      words.getAnimations().forEach((animation) => animation.cancel())
    }
    if (PREFERS_REDUCED.matches) {
      return
    }
    for (const { words, opacity, translate } of old) {
      if (!fresh.includes(words) && Number(opacity) > 0) {
        words.animate(
          [
            { opacity, translate, visibility: 'visible' },
            { opacity: 0, translate: `0 ${-FLIP.rise}px`, visibility: 'visible' },
          ],
          { duration: FLIP.leave, easing: 'ease-out' },
        )
      }
    }
    fresh.forEach((words) => {
      words.animate(
        [
          { opacity: 0, translate: `0 ${FLIP.rise}px` },
          { opacity: 1, translate: '0 0' },
        ],
        {
          duration: FLIP.arrive,
          delay: FLIP.wait,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        },
      )
    })
  }

  const closeBooks = () => {
    const open = document.querySelectorAll('.cust-hero[data-open]')
    open.forEach((hero) => {
      flipWords(hero, () => {
        hero.removeAttribute('data-open')
        hero
          .querySelectorAll('[data-for][data-on], .cust-wheel [data-on]')
          .forEach((on) => on.removeAttribute('data-on'))
      })
    })
    if (open.length > 0) {
      current?.refresh()
    }
  }

  const openBook = (book) => {
    const hero = book.closest('.cust-hero')
    if (!hero || book.hasAttribute('data-on')) {
      return
    }
    flipWords(hero, () => {
      hero.querySelectorAll('[data-for][data-on], .cust-wheel [data-on]').forEach((on) => on.removeAttribute('data-on'))
      book.setAttribute('data-on', '')
      // Its heading and its sentence are already in the page, one of each per book: showing them is
      // an attribute, and no node comes or goes.
      hero.querySelectorAll(`[data-for="${book.dataset.book}"]`).forEach((words) => words.setAttribute('data-on', ''))
      hero.setAttribute('data-open', '')
    })
    current?.refresh()
  }

  const listen = () => {
    /** How the pointer that last went down did so: a finger opens before it follows. */
    let pointer = 'mouse'
    /** Whether the open book was opened from the keyboard. It then stays open until the mouse really
        moves: the page scrolls and the wheel turns under a mouse that lies still, and the browser
        reports that as the pointer being over something new. */
    let held = false
    // (the lists further down the page show the same covers, but those are pictures over a link
    // and no part of the wheel)
    const bookAt = (target) => (target instanceof Element ? target.closest('.cust-wheel .cust-book') : null)

    const pointAt = (target) => {
      const book = bookAt(target)
      if (book) {
        openBook(book)
      } else {
        closeBooks()
      }
    }

    document.addEventListener('pointerdown', (event) => {
      pointer = event.pointerType || 'mouse'
    })
    // The pointer: over a book opens it, off the books closes it. A finger does not hover; its
    // taps are further down.
    document.addEventListener('pointerover', (event) => {
      if (event.pointerType !== 'touch' && !held) {
        pointAt(event.target)
      }
    })
    document.addEventListener('pointermove', (event) => {
      if (held && event.pointerType !== 'touch' && (event.movementX || event.movementY)) {
        held = false
        pointAt(event.target)
      }
    })
    // leaving the window altogether
    document.documentElement.addEventListener('pointerleave', (event) => {
      if (event.pointerType !== 'touch' && !held) {
        closeBooks()
      }
    })
    // The keyboard: focus on a book opens it and turns it to the top, since it may be anywhere on
    // the wheel; focus anywhere else closes it.
    document.addEventListener('focusin', (event) => {
      const book = bookAt(event.target)
      if (!book) {
        held = false
        closeBooks()
      } else if (book.matches(':focus-visible')) {
        held = true
        openBook(book)
        current?.bring(book)
        // The browser scrolls to where the book was when it took focus, which in a short window can
        // be so far down the wheel that the top of the hero leaves the window. The book is on its way
        // to the top of the wheel, so the page goes back to the words about it.
        const copy = book.closest('.cust-hero')?.querySelector('.cust-copy')
        requestAnimationFrame(() => copy?.scrollIntoView({ block: 'nearest' }))
      }
    })
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        held = false
        closeBooks()
      }
    })
    // A finger: a tap anywhere off the books closes the open one. (Not a click, which an iPhone does
    // not send for a tap on plain text or on the empty page. A scroll ends in a pointercancel, so it
    // closes nothing.)
    document.addEventListener('pointerup', (event) => {
      if (event.pointerType === 'touch' && !bookAt(event.target)) {
        closeBooks()
      }
    })
    // The first tap on a book opens it, and the second follows it. This listens on the way down, and
    // the first tap goes no further: a book that leads to a page of this site (Warp, PAR) is also a
    // link the router answers for, and it would leave for the story before the book had opened.
    document.addEventListener(
      'click',
      (event) => {
        const book = pointer === 'touch' ? bookAt(event.target) : null
        if (book && !book.hasAttribute('data-on')) {
          event.preventDefault()
          event.stopPropagation()
          openBook(book)
        }
      },
      true,
    )
  }

  const run = () => {
    wheels.forEach((release) => release())
    document.querySelectorAll('.cust-fan').forEach(init)
  }

  listen()
  new MutationObserver(run).observe(document.documentElement, { childList: true, subtree: true })
  run()
})()
